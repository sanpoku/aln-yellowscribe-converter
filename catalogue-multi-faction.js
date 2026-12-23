const {
  resolveFactionCatalogue,
  resolveFactionKeyword,
  resolveFactionForUnit,
  loadFactionCataloguePack,
  getSupportedFactions
} = require("./catalogue-source");
const { resolveAlnCatalogueUnits } = require("./catalogue-pipeline");
const { normalizeCatalogueName } = require("./catalogue-resolver");

const FACTION_CONFIG_MAP_KEYS = [
  "unitAliases",
  "units",
  "modelAliases",
  "equipmentAliases",
  "equipmentProfileAliases",
  "unitEquipmentAssignments",
  "modelCompositionAliases",
  "enhancementAliases"
];

function configRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function mergeConfigMap(sharedValue, localValue) {
  const merged = { ...configRecord(sharedValue) };
  const sharedKeys = Object.keys(merged);
  for (const [localKey, localEntry] of Object.entries(configRecord(localValue))) {
    const normalizedLocalKey = normalizeCatalogueName(localKey);
    for (const sharedKey of sharedKeys) {
      if (normalizeCatalogueName(sharedKey) === normalizedLocalKey) {
        delete merged[sharedKey];
      }
    }
    merged[localKey] = localEntry;
  }
  return merged;
}

/**
 * Merge shared resolver settings with the settings keyed to one stable
 * catalogue ID. This prevents identical ALN unit names in different factions
 * from sharing conflicting translations or model/equipment assignments.
 */
function validateFactionConfigScopes(config, supportedFactions) {
  const base = configRecord(config);
  if (base.factions == null) return;
  if (typeof base.factions !== "object" || Array.isArray(base.factions)) {
    throw new Error('The "factions" resolver setting must be an object keyed by catalogue ID.');
  }
  const knownIds = new Set(
    (Array.isArray(supportedFactions) ? supportedFactions : [])
      .map(faction => faction && faction.id)
      .filter(Boolean)
  );
  for (const [factionId, value] of Object.entries(base.factions)) {
    if (!knownIds.has(factionId)) {
      throw new Error(
        'Unknown faction catalogue ID in resolver settings: "' + factionId +
        '". Use one of the stable IDs returned by GET /api/catalogue/factions.'
      );
    }
    if (value == null || typeof value !== "object" || Array.isArray(value)) {
      throw new Error(
        'Faction resolver settings for "' + factionId + '" must be a JSON object.'
      );
    }
  }
}

function getFactionCatalogueConfig(config, faction) {
  const base = configRecord(config);
  const factionConfigs = configRecord(base.factions);
  const local = configRecord(factionConfigs[faction?.id]);
  const result = { ...base, ...local };
  delete result.factions;

  for (const key of FACTION_CONFIG_MAP_KEYS) {
    const sharedMap = configRecord(base[key]);
    const localMap = configRecord(local[key]);
    if (key === "units") {
      const mergedUnits = { ...sharedMap };
      const sharedUnitKeys = Object.keys(mergedUnits);
      for (const [unitName, localUnit] of Object.entries(localMap)) {
        const normalizedUnitName = normalizeCatalogueName(unitName);
        for (const sharedUnitName of sharedUnitKeys) {
          if (normalizeCatalogueName(sharedUnitName) === normalizedUnitName) {
            delete mergedUnits[sharedUnitName];
          }
        }
        const sharedUnit = configRecord(
          Object.entries(sharedMap).find(([name]) =>
            normalizeCatalogueName(name) === normalizedUnitName
          )?.[1]
        );
        const scopedUnit = configRecord(localUnit);
        const mergedUnit = { ...sharedUnit, ...scopedUnit };
        for (const nestedKey of [
          "modelAliases",
          "equipmentAliases",
          "equipmentProfileAliases",
          "unitEquipmentAssignments",
          "modelCompositionAliases",
          "enhancementAliases"
        ]) {
          const sharedNested = configRecord(sharedUnit[nestedKey]);
          const localNested = configRecord(scopedUnit[nestedKey]);
          if (Object.keys(sharedNested).length || Object.keys(localNested).length) {
            mergedUnit[nestedKey] = mergeConfigMap(sharedNested,localNested);
          }
        }
        mergedUnits[unitName] = mergedUnit;
      }
      result[key] = mergedUnits;
    } else {
      result[key] = mergeConfigMap(sharedMap,localMap);
    }
  }

  // Built-in ALN aliases are applied after shared and faction-scoped settings.
  // User-provided entries win on normalized-key collisions.
  if (faction?.id === "death-guard") {
    const currentUnits = configRecord(result.units);
    const matchingUnit = Object.entries(currentUnits).find(([name]) =>
      normalizeCatalogueName(name) === normalizeCatalogueName("Miasmic Malignifier")
    );
    const currentUnit = configRecord(matchingUnit?.[1]);
    const equipmentAliases = mergeConfigMap(
      { "Noxious stink": "Miasmic gouts" },
      currentUnit.equipmentAliases
    );
    if (matchingUnit) delete currentUnits[matchingUnit[0]];
    result.units = {
      ...currentUnits,
      "Miasmic Malignifier": {
        ...currentUnit,
        equipmentAliases
      }
    };
  }

  return result;
}

function collectChapterCandidates(units, resolveFactionKeyword) {
  const chapters = new Map();
  for (const unit of Array.isArray(units) ? units : []) {
    for (const keyword of Array.isArray(unit?.factionKeywords) ? unit.factionKeywords : []) {
      const match = resolveFactionKeyword(keyword);
      if (match?.chapter) chapters.set(match.id,match);
    }
  }
  return [...chapters.values()];
}

function inferChapterRosterContext(data, dependencies) {
  try {
    const inferred = dependencies.resolveFactionCatalogue("Adeptus Astartes",data.units);
    if (inferred?.chapter) {
      return { chapterFallback: inferred, chapterCandidates: [inferred] };
    }
  } catch {
    // Multiple chapters must not be collapsed into whichever appears first.
  }
  const candidates = collectChapterCandidates(
    data.units,
    dependencies.resolveFactionKeyword
  );
  return {
    chapterFallback: candidates.length === 1 ? candidates[0] : null,
    chapterCandidates: candidates.length > 1 ? candidates : []
  };
}

function determineDefaultFaction(data, config, dependencies) {
  const explicitName = typeof config?.faction === "string" ? config.faction.trim() : "";
  if (explicitName) {
    const faction = dependencies.resolveFactionCatalogue(explicitName, [], { force: true });
    if (!faction || faction.id === "unaligned-forces") {
      throw new Error(
        "Unaligned Forces is a mixed-list category, not a standalone faction force. " +
        "Select a concrete faction or allow per-unit faction routing."
      );
    }
    return { faction, forced: true };
  }

  const direct = dependencies.resolveFactionKeyword(data.faction);
  const chapterContext = inferChapterRosterContext(data,dependencies);

  if (direct?.id === "unaligned-forces") {
    return { faction: direct, ...chapterContext, forced: false };
  }

  if (direct?.id === "space-marines") {
    if (chapterContext.chapterFallback) {
      return {
        faction: chapterContext.chapterFallback,
        ...chapterContext,
        forced: false
      };
    }
    if (chapterContext.chapterCandidates.length > 1) {
      return { faction: null, ...chapterContext, forced: false };
    }
    return { faction: direct, ...chapterContext, forced: false };
  }

  // Structural ALN parsing does not provide a trustworthy roster-wide
  // faction. When it returns "Non spécifiée", per-unit faction keywords and
  // the unique chapter context above determine routing. Broad Imperium/Chaos
  // headings are never inferred from the majority of tagged units.
  return {
    faction: direct && direct.id !== "unaligned-forces" ? direct : null,
    ...chapterContext,
    forced: false
  };
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  const workerCount = Math.min(Math.max(1,limit),items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      try {
        results[index] = await worker(items[index],index);
      } catch (error) {
        results[index] = { error };
      }
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * Resolve an ALN list across all required catalogue roots. The same .gst
 * system and source archive are shared by the faction loader, while every
 * output force retains its own root catalogue and composite entry paths.
 */
async function resolveAlnMultiFactionCatalogueUnits(data, config = {}, injected = {}) {
  if (!data || !Array.isArray(data.units) || data.units.length === 0) {
    throw new Error("The ALN list does not contain any units to resolve.");
  }

  const dependencies = {
    resolveFactionCatalogue: injected.resolveFactionCatalogue || resolveFactionCatalogue,
    resolveFactionKeyword: injected.resolveFactionKeyword || resolveFactionKeyword,
    resolveFactionForUnit: injected.resolveFactionForUnit || resolveFactionForUnit,
    loadFactionCataloguePack: injected.loadFactionCataloguePack || loadFactionCataloguePack,
    getSupportedFactions: injected.getSupportedFactions || getSupportedFactions,
    resolveAlnCatalogueUnits: injected.resolveAlnCatalogueUnits || resolveAlnCatalogueUnits
  };

  validateFactionConfigScopes(config, dependencies.getSupportedFactions());
  const defaultResult = determineDefaultFaction(data, config, dependencies);
  const buckets = new Map();
  const reportsByIndex = new Array(data.units.length);
  const issues = [];
  const unresolvedIndexes = [];

  function addToBucket(faction, unit, index, routingMethod, imported = null) {
    const bucket = buckets.get(faction.id) || {
      faction,
      config: getFactionCatalogueConfig(config,faction),
      units: [],
      indexes: [],
      routingMethods: [],
      imported: null
    };
    bucket.units.push(unit);
    bucket.indexes.push(index);
    bucket.routingMethods.push(routingMethod);
    if (!bucket.imported && imported) bucket.imported = imported;
    buckets.set(faction.id,bucket);
  }

  data.units.forEach((unit,index) => {
    const routing = defaultResult.forced
      ? dependencies.resolveFactionForUnit(unit,defaultResult.faction,{force:true})
      : dependencies.resolveFactionForUnit(unit,{
          faction: defaultResult.faction,
          chapterFallback: defaultResult.chapterFallback || null,
          chapterCandidates: defaultResult.chapterCandidates || []
        });

    if (!routing.faction) {
      if (routing.method === "unresolved") {
        unresolvedIndexes.push(index);
        return;
      }
      const issue = {
        code: "ambiguous_unit_faction",
        unit: unit.name || unit.sourceName || "Unnamed ALN unit",
        candidates: routing.candidates.map(item => ({
          id: item.id,
          name: item.name
        })),
        message: "Several faction catalogues match this unit's ALN faction keywords."
      };
      issues.push(issue);
      reportsByIndex[index] = {
        unit: issue.unit,
        matched: false,
        ready: false,
        faction: null,
        routingMethod: routing.method,
        issues: [issue]
      };
      return;
    }
    addToBucket(routing.faction,unit,index,routing.method);
  });

  // Units without a usable faction keyword can still be routed when their
  // complete catalogue unit identity occurs in exactly one standalone root.
  // An incomplete catalogue scan is never treated as proof of uniqueness.
  if (unresolvedIndexes.length) {
    const standaloneFactions = dependencies.getSupportedFactions()
      .filter(faction => faction.standaloneForce !== false);
    const unresolvedUnits = unresolvedIndexes.map(index => data.units[index]);
    const scans = await mapWithConcurrency(standaloneFactions,4,async faction => {
      const imported = await dependencies.loadFactionCataloguePack(
        faction.name,[],{force:true}
      );
      const factionConfig = getFactionCatalogueConfig(config,faction);
      const resolution = dependencies.resolveAlnCatalogueUnits(
        { ...data,units:unresolvedUnits },
        imported.pack,
        factionConfig
      );
      if (!Array.isArray(resolution?.reports) ||
          resolution.reports.length !== unresolvedUnits.length) {
        throw new Error("The catalogue scan did not return one result per unresolved ALN unit.");
      }
      return { faction, imported, resolution };
    });
    const scanFailures = scans
      .map((scan,index) => scan?.error ? {
        faction: standaloneFactions[index].name,
        message: scan.error?.message || "Catalogue scan failed."
      } : null)
      .filter(Boolean);

    unresolvedIndexes.forEach((originalIndex,localIndex) => {
      const unit = data.units[originalIndex];
      const candidates = scans.filter(scan =>
        !scan?.error && scan.resolution.reports[localIndex]?.matched === true
      );
      if (scanFailures.length) {
        const issue = {
          code: "catalogue_discovery_incomplete",
          unit: unit.name || unit.sourceName || "Unnamed ALN unit",
          candidates: candidates.map(scan => ({
            id: scan.faction.id,
            name: scan.faction.name
          })),
          failedCatalogues: scanFailures,
          message: "At least one faction catalogue could not be checked, so a unique faction match cannot be guaranteed."
        };
        issues.push(issue);
        reportsByIndex[originalIndex] = {
          unit: issue.unit,
          matched: false,
          ready: false,
          faction: null,
          routingMethod: "catalogue_scan_incomplete",
          issues: [issue]
        };
        return;
      }

      if (candidates.length === 1) {
        const match = candidates[0];
        addToBucket(
          match.faction,
          unit,
          originalIndex,
          "catalogue_signature",
          match.imported
        );
        return;
      }

      const issue = {
        code: candidates.length > 1 ? "ambiguous_unit_faction" : "unresolved_unit_faction",
        unit: unit.name || unit.sourceName || "Unnamed ALN unit",
        candidates: candidates.map(scan => ({
          id: scan.faction.id,
          name: scan.faction.name
        })),
        message: candidates.length > 1
          ? "The unit matches more than one faction catalogue; no catalogue was selected."
          : "No standalone faction catalogue contains a confident match for this unit."
      };
      issues.push(issue);
      reportsByIndex[originalIndex] = {
        unit: issue.unit,
        matched: false,
        ready: false,
        faction: null,
        routingMethod: candidates.length > 1 ? "ambiguous_catalogue_signature" : "catalogue_signature_not_found",
        issues: [issue]
      };
    });
  }

  const groups = await Promise.all([...buckets.values()].map(async bucket => {
    let imported = bucket.imported;
    try {
      if (!imported) {
        imported = await dependencies.loadFactionCataloguePack(
          bucket.faction.name,
          [],
          { force: true }
        );
      }
    } catch (error) {
      const message = error?.message || "The faction catalogue could not be loaded.";
      for (const index of bucket.indexes) {
        const unit = data.units[index];
        const issue = {
          code: "faction_catalogue_load_failed",
          unit: unit.name || unit.sourceName || "Unnamed ALN unit",
          faction: bucket.faction.name,
          message
        };
        issues.push(issue);
        reportsByIndex[index] = {
          unit: issue.unit,
          matched: false,
          ready: false,
          faction: bucket.faction.name,
          factionId: bucket.faction.id,
          issues: [issue]
        };
      }
      return {
        faction: bucket.faction,
        imported: null,
        resolution: {
          ready: false,
          resolvedUnits: [],
          reports: [],
          issues: [{ code: "faction_catalogue_load_failed", faction: bucket.faction.name, message }]
        }
      };
    }

    let resolution;
    try {
      resolution = dependencies.resolveAlnCatalogueUnits(
        { ...data, units: bucket.units },
        imported.pack,
        bucket.config
      );
      if (!resolution || !Array.isArray(resolution.reports) ||
          !Array.isArray(resolution.resolvedUnits) ||
          resolution.reports.length !== bucket.units.length) {
        throw new Error(
          "Faction resolution did not return exactly one report for each ALN unit."
        );
      }
      if (resolution.ready && resolution.resolvedUnits.length !== bucket.units.length) {
        throw new Error(
          "Faction resolution marked the group ready without resolving every ALN unit."
        );
      }
    } catch (error) {
      const message = error?.message || "Faction unit resolution failed.";
      const failure = {
        code: "faction_resolution_failed",
        faction: bucket.faction.name,
        message
      };
      issues.push(failure);
      for (const index of bucket.indexes) {
        const unit = data.units[index];
        reportsByIndex[index] = {
          unit: unit.name || unit.sourceName || "Unnamed ALN unit",
          matched: false,
          ready: false,
          faction: bucket.faction.name,
          factionId: bucket.faction.id,
          issues: [failure]
        };
      }
      return {
        faction: bucket.faction,
        imported,
        resolution: {
          ready: false,
          resolvedUnits: [],
          reports: [],
          issues: [failure]
        }
      };
    }

    resolution.reports.forEach((report,localIndex) => {
      const originalIndex = bucket.indexes[localIndex];
      reportsByIndex[originalIndex] = {
        ...report,
        faction: bucket.faction.name,
        factionId: bucket.faction.id,
        routingMethod: bucket.routingMethods[localIndex] || "unknown"
      };
    });
    issues.push(...(resolution.issues || []).map(issue => ({
      ...issue,
      faction: issue.faction || bucket.faction.name
    })));

    return { faction: bucket.faction, imported, resolution };
  }));

  const ready = issues.length === 0 &&
    groups.length > 0 &&
    groups.every(group => group.imported && group.resolution.ready) &&
    reportsByIndex.every(report => report?.ready === true);
  const forces = ready
    ? groups.map(group => ({
        pack: group.imported.pack,
        units: group.resolution.resolvedUnits,
        forceEntryName: group.config.forceEntryName,
        ...(groups.length > 1
          ? { forceName: group.config.forceName || group.faction.name }
          : (group.config.forceName ? { forceName: group.config.forceName } : {})),
        costTypeName: group.config.costTypeName || "pts"
      }))
    : [];

  return {
    ready,
    defaultFaction: defaultResult.faction
      ? { id: defaultResult.faction.id, name: defaultResult.faction.name }
      : null,
    groups,
    forces,
    reports: reportsByIndex.filter(Boolean),
    issues,
    selectedFactions: groups.map(group => ({
      id: group.faction.id,
      name: group.faction.name,
      catalogue: group.imported?.summary?.catalogue || null
    }))
  };
}

module.exports = {
  determineDefaultFaction,
  getFactionCatalogueConfig,
  mapWithConcurrency,
  resolveAlnMultiFactionCatalogueUnits
};
