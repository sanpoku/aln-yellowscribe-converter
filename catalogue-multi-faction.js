const {
  resolveFactionCatalogue,
  resolveFactionKeyword,
  resolveFactionForUnit,
  loadFactionCataloguePack
} = require("./catalogue-source");
const { resolveAlnCatalogueUnits } = require("./catalogue-pipeline");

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
  if (direct?.id === "unaligned-forces") {
    let chapterFallback = null;
    try {
      const inferred = dependencies.resolveFactionCatalogue("Adeptus Astartes",data.units);
      if (inferred?.chapter) chapterFallback = inferred;
    } catch {
      // Multiple chapter identities are not a safe default for generic units.
    }
    return { faction: direct, chapterFallback, forced: false };
  }

  try {
    return {
      faction: dependencies.resolveFactionCatalogue(data.faction, data.units),
      forced: false
    };
  } catch {
    // Preserve a recognized list label as the default only when roster-wide
    // inference is ambiguous. Per-unit keywords still take precedence.
    return { faction: direct, forced: false };
  }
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
    resolveAlnCatalogueUnits: injected.resolveAlnCatalogueUnits || resolveAlnCatalogueUnits
  };

  const defaultResult = determineDefaultFaction(data, config, dependencies);
  const buckets = new Map();
  const reportsByIndex = new Array(data.units.length);
  const issues = [];

  data.units.forEach((unit, index) => {
    const routing = defaultResult.forced
      ? dependencies.resolveFactionForUnit(unit, defaultResult.faction, { force: true })
      : dependencies.resolveFactionForUnit(unit, {
          faction: defaultResult.faction,
          chapterFallback: defaultResult.chapterFallback || null
        });
    if (!routing.faction) {
      const issue = {
        code: routing.method === "ambiguous_chapter_keywords" ||
          routing.method === "ambiguous_faction_keywords"
          ? "ambiguous_unit_faction"
          : "unresolved_unit_faction",
        unit: unit.name || unit.sourceName || "Unnamed ALN unit",
        candidates: routing.candidates.map(item => ({
          id: item.id,
          name: item.name
        })),
        message: routing.method === "ambiguous_chapter_keywords" ||
          routing.method === "ambiguous_faction_keywords"
          ? "Several faction catalogues match this unit's ALN faction keywords."
          : "No standalone faction catalogue could be identified for this ALN unit."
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

    const bucket = buckets.get(routing.faction.id) || {
      faction: routing.faction,
      units: [],
      indexes: [],
      routingMethods: []
    };
    bucket.units.push(unit);
    bucket.indexes.push(index);
    bucket.routingMethods.push(routing.method);
    buckets.set(routing.faction.id, bucket);
  });

  const groups = await Promise.all([...buckets.values()].map(async bucket => {
    let imported;
    try {
      imported = await dependencies.loadFactionCataloguePack(
        bucket.faction.name,
        [],
        { force: true }
      );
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
        config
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

    resolution.reports.forEach((report, localIndex) => {
      const originalIndex = bucket.indexes[localIndex];
      reportsByIndex[originalIndex] = {
        ...report,
        faction: bucket.faction.name,
        factionId: bucket.faction.id,
        routingMethod: bucket.routingMethods[localIndex] || "unknown"
      };
    });
    issues.push(...resolution.issues.map(issue => ({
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
        forceEntryName: config.forceEntryName,
        ...(groups.length > 1 ? { forceName: group.faction.name } : {}),
        costTypeName: config.costTypeName || "pts"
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
  resolveAlnMultiFactionCatalogueUnits
};
