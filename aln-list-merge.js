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
    // Legacy ALN headings keep the model count in the display name, unlike
    // the structural parser. Strip only the trailing count while preserving
    // the original heading for diagnostics and exact source-alias lookup.
    const name = String(unit.name || sourceName)
      .replace(/\\s*\\(\\s*\\d+(?:\\s*\\+\\s*\\d+)*\\s*\\)\\s*$/, "")
      .trim();
    const modelBreakdown = modelCount === 1 && unit.stats && Object.keys(unit.stats).length
      ? [{ name, count: 1, stats: unit.stats }]
      : [];
    return {
      ...unit,
      name,
      sourceName,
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
        // Legacy ALN layouts place the complete comma-separated equipment
        // line in one text node. Split it before parsing per-item quantities.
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
    // Only enrich by occurrence when both parsers agree on the number of
    // same-name cards. Reusing the first legacy card for extra structural
    // cards can copy one model's weapons/equipment onto a different instance.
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

    return {
      ...fallback,
      ...unit,
      sourceName: unit.sourceName || fallback.sourceName || unit.name,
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

  const appendedCounts = new Map();
  for (const unit of legacyUnits) {
    const key = normalizeCatalogueName(unit.sourceName || unit.name);
    const index = appendedCounts.get(key) || 0;
    appendedCounts.set(key, index + 1);
    if (index >= (structuralCounts.get(key) || 0)) mergedUnits.push(unit);
  }

  const faction = structural.faction && structural.faction !== "Non spécifiée"
    ? structural.faction
    : legacy.faction;
  return {
    ...legacy,
    ...structural,
    faction: faction || "Non spécifiée",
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
