const { normalizeCatalogueName } = require("./catalogue-resolver");

function parseEquipmentItem(value) {
  if (value && typeof value === "object") {
    const name = String(value.name || value.label || "").trim();
    if (!name) return null;
    const count = Number(value.count || value.quantity || 1);
    return { ...value, name, count: Number.isFinite(count) && count > 0 ? count : 1 };
  }
  const text = String(value || "").trim();
  if (!text) return null;
  let match = text.match(/^(.*?)\s*\((\d+)\)\s*$/);
  if (match) return { name: match[1].trim(), count: Number(match[2]) };
  match = text.match(/^(\d+)\s*[x×]\s*(.+)$/i);
  if (match) return { name: match[2].trim(), count: Number(match[1]) };
  match = text.match(/^(.+?)\s*[x×]\s*(\d+)$/i);
  if (match) return { name: match[1].trim(), count: Number(match[2]) };
  return { name: text, count: 1 };
}

function isReliableModelComposition(unit) {
  const models = Math.max(1, Number(unit?.models) || 1);
  const rows = Array.isArray(unit?.modelBreakdown) ? unit.modelBreakdown : [];
  if (models === 1) return rows.length === 1 && Number(rows[0].count || 1) === 1;
  if (!rows.length) return false;
  const total = rows.reduce((sum, row) => sum + Math.max(0, Number(row.count) || 0), 0);
  if (total !== models || rows.some(row => !row.name || !Number.isInteger(Number(row.count)) || !(Number(row.count) > 0))) return false;
  const allHaveStats = rows.every(row => row.stats && Object.keys(row.stats).length > 0);
  if (allHaveStats) return true;
  const uniqueNames = new Set(rows.map(row => normalizeCatalogueName(row.name)));
  return rows.length > 1 && uniqueNames.size === rows.length;
}

function normalizeLegacyAlnList(parsed) {
  const units = (parsed.units || []).map(unit => {
    const modelCount = Math.max(1, Number(unit.models) || 1);
    const sourceName = String(unit.sourceName || unit.name || "").trim();
    // Legacy ALN headings may include a trailing model-count annotation.
    // Keep the exact original heading in sourceName for diagnostics and aliases.
    let name = String(unit.name || sourceName)
      .replace(/\s*\(\s*\d+(?:\s*\+\s*\d+)*\s*\)\s*$/, "")
      .trim();
    let roleLabel = String(unit.roleLabel || "");
    let warlordLabel = String(unit.warlordLabel || "");
    // Legacy ALN headings can prefix the unit name with role/Warlord labels.
    // Normalize those labels here while retaining the verbatim sourceName.
    let strippedPrefix = true;
    while (strippedPrefix) {
      strippedPrefix = false;
      const warlordMatch = name.match(/^\[(Seigneur\s+de\s+Guerre|Warlord)\]\s*/i);
      if (warlordMatch) {
        warlordLabel = warlordLabel || warlordMatch[1];
        name = name.slice(warlordMatch[0].length).trim();
        strippedPrefix = true;
        continue;
      }
      const roleMatch = name.match(/^(Meneur|Leader|Appui|Support)\s*:\s*/i);
      if (roleMatch) {
        roleLabel = roleLabel || roleMatch[1];
        name = name.slice(roleMatch[0].length).trim();
        strippedPrefix = true;
      }
    }
    const modelBreakdown = modelCount === 1 && unit.stats && Object.keys(unit.stats).length
      ? [{ name, count: 1, stats: unit.stats }]
      : [];
    return {
      ...unit,
      name,
      sourceName,
      ...(roleLabel ? {
        roleLabel,
        isLeader: /^(Meneur|Leader)$/i.test(roleLabel),
        isSupport: /^(Appui|Support)$/i.test(roleLabel)
      } : {}),
      ...(warlordLabel ? { warlordLabel, isWarlord: true } : {}),
      copies: 1,
      models: modelCount,
      modelCounts: [modelCount],
      modelBreakdown,
      modelCompositionKnown: isReliableModelComposition({ models: modelCount, modelBreakdown }),
      equipmentItems: (unit.equipment || []).flatMap(item => {
        if (item && typeof item === "object") {
          const parsedItem = parseEquipmentItem(item);
          return parsedItem ? [parsedItem] : [];
        }
        return String(item || "").split(/[,;]/)
          .map(part => parseEquipmentItem(part))
          .filter(Boolean);
      }),
      modelEquipment: [],
      enhancements: Array.isArray(unit.enhancements) ? unit.enhancements : [],
      factionKeywords: Array.isArray(unit.factionKeywords) ? unit.factionKeywords : [],
      warnings: Array.isArray(unit.warnings) ? unit.warnings : []
    };
  });
  return { ...parsed, units };
}

function mergeAlnParserResults(structural, legacy) {
  const structuralUnits = Array.isArray(structural?.units) ? structural.units : [];
  const legacyUnits = Array.isArray(legacy?.units) ? legacy.units : [];
  const legacyByName = new Map();
  for (const unit of legacyUnits) {
    const key = normalizeCatalogueName(unit.sourceName || unit.name);
    if (!key) continue;
    if (!legacyByName.has(key)) legacyByName.set(key, []);
    legacyByName.get(key).push(unit);
  }

  const structuralCounts = new Map();
  for (const unit of structuralUnits) {
    const key = normalizeCatalogueName(unit.sourceName || unit.name);
    structuralCounts.set(key, (structuralCounts.get(key) || 0) + 1);
  }

  const usedByName = new Map();
  const mergedUnits = structuralUnits.map(unit => {
    const key = normalizeCatalogueName(unit.sourceName || unit.name);
    const index = usedByName.get(key) || 0;
    usedByName.set(key, index + 1);
    const legacyMatches = legacyByName.get(key) || [];
    // Enrich by occurrence only when both parsers found the same number of
    // same-name cards. Otherwise the legacy match is ambiguous.
    const fallback = legacyMatches.length === structuralCounts.get(key)
      ? legacyMatches[index]
      : null;
    if (!fallback) {
      const models = Math.max(1, Number(unit.models) || 1);
      return {
        ...unit,
        modelCompositionKnown: isReliableModelComposition({ models, modelBreakdown: unit.modelBreakdown })
      };
    }

    const models = Math.max(1, Number(unit.models) || Number(fallback.models) || 1);
    const modelBreakdown = Array.isArray(unit.modelBreakdown) && unit.modelBreakdown.length
      ? unit.modelBreakdown
      : (models === 1 ? fallback.modelBreakdown || [] : []);
    const structuralFactionKeywords = Array.isArray(unit.factionKeywords) ? unit.factionKeywords : [];
    const fallbackFactionKeywords = Array.isArray(fallback.factionKeywords) ? fallback.factionKeywords : [];
    const factionKeywords = [...new Set([...fallbackFactionKeywords, ...structuralFactionKeywords])];
    // Prefer non-empty structural labels, but allow legacy metadata to enrich
    // headings whose structural card parser did not expose a role/Warlord tag.
    const roleLabel = String(unit.roleLabel || fallback.roleLabel || "").trim();
    const isLeader = roleLabel
      ? /^(Meneur|Leader)$/i.test(roleLabel)
      : unit.isLeader === true || fallback.isLeader === true;
    const isSupport = roleLabel
      ? /^(Appui|Support)$/i.test(roleLabel)
      : unit.isSupport === true || fallback.isSupport === true;
    const warlordLabel = String(unit.warlordLabel || fallback.warlordLabel || "").trim();
    const isWarlord = Boolean(warlordLabel) || unit.isWarlord === true || fallback.isWarlord === true;

    return {
      ...fallback,
      ...unit,
      sourceName: unit.sourceName || fallback.sourceName || unit.name,
      roleLabel,
      isLeader,
      isSupport,
      warlordLabel,
      isWarlord,
      points: Number(unit.points) > 0 ? unit.points : Number(fallback.points) || 0,
      models,
      stats: unit.stats && Object.keys(unit.stats).length ? unit.stats : fallback.stats,
      weapons: Array.isArray(unit.weapons) && unit.weapons.length ? unit.weapons : fallback.weapons || [],
      abilities: Array.isArray(unit.abilities) && unit.abilities.length ? unit.abilities : fallback.abilities || [],
      equipmentItems: Array.isArray(unit.equipmentItems) && unit.equipmentItems.length
        ? unit.equipmentItems
        : fallback.equipmentItems || [],
      modelBreakdown,
      modelEquipment: Array.isArray(unit.modelEquipment) && unit.modelEquipment.length
        ? unit.modelEquipment
        : fallback.modelEquipment || [],
      modelCompositionKnown: isReliableModelComposition({ models, modelBreakdown }),
      enhancements: Array.isArray(unit.enhancements) && unit.enhancements.length
        ? unit.enhancements
        : fallback.enhancements || [],
      factionKeywords,
      warnings: [...new Set([...(fallback.warnings || []), ...(unit.warnings || [])])]
    };
  });

  const structuralCounts = new Map();
  for (const unit of structuralUnits) {
    const key = normalizeCatalogueName(unit.sourceName || unit.name);
    structuralCounts.set(key, (structuralCounts.get(key) || 0) + 1);
  }
  const appendedCounts = new Map();
  for (const unit of legacyUnits) {
    const key = normalizeCatalogueName(unit.sourceName || unit.name);
    const index = appendedCounts.get(key) || 0;
    appendedCounts.set(key, index + 1);
    if (index >= (structuralCounts.get(key) || 0)) mergedUnits.push(unit);
  }

  // Both ALN parsers infer faction labels from unit cards. The unit-level
  // factionKeywords arrays above are authoritative; neither parser supplies
  // a distinct roster-wide faction field that is safe as a default.
  return {
    ...legacy,
    ...structural,
    faction: "Non spécifiée",
    points: Number(structural.points) > 0 ? structural.points : Number(legacy.points) || 0,
    units: mergedUnits,
    warnings: [...new Set([...(legacy.warnings || []), ...(structural.warnings || [])])]
  };
}

module.exports = {
  parseEquipmentItem,
  isReliableModelComposition,
  normalizeLegacyAlnList,
  mergeAlnParserResults
};
