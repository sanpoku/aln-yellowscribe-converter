const {
  FACTION_CATALOGUES,
  SOURCE,
  loadFactionCataloguePack
} = require("../catalogue-source");
const {
  buildCatalogueEntryIndex,
  normalizeCatalogueName,
  resolveModelEntries
} = require("../catalogue-resolver");

function summarizeConstraints(constraints) {
  return (constraints || []).map(constraint => ({
    id: constraint.id || "",
    field: constraint.field || "",
    scope: constraint.scope || "",
    type: constraint.type || "",
    ...(Number.isFinite(constraint.value) ? { value: constraint.value } : {}),
    includeChildSelections: Boolean(constraint.includeChildSelections),
    includeChildForces: Boolean(constraint.includeChildForces),
    shared: Boolean(constraint.shared)
  }));
}

function summarizeProfiles(profiles) {
  return (profiles || []).map(profile => ({
    name: profile.name || "",
    typeName: profile.typeName || "",
    characteristics: { ...(profile.characteristics || {}) }
  }));
}

function summarizeOption(option) {
  return {
    name: option.name || "",
    entryPath: option.entryId || "",
    type: option.type || "",
    defaultAmount: Number.isFinite(option.number) ? option.number : 1,
    ...(option.parentOptionName ? { parentOptionName: option.parentOptionName } : {}),
    ...(option.parentOptionId ? { parentOptionId: option.parentOptionId } : {}),
    constraints: summarizeConstraints(option.constraints),
    quantityConstraints: summarizeConstraints(option.linkConstraints),
    profiles: summarizeProfiles(option.profiles)
  };
}

function summarizeSelectionGroup(group) {
  return {
    name: group.name || "",
    entryPath: group.entryGroupId || "",
    constraints: summarizeConstraints(group.constraints),
    ...(group.defaultSelectionEntryId
      ? { defaultSelectionEntryId: group.defaultSelectionEntryId }
      : {}),
    options: (group.options || []).map(summarizeOption),
    selectionGroups: (group.selectionGroups || []).map(summarizeSelectionGroup)
  };
}

function summarizeCategoryLinks(links) {
  return (links || []).map(link => ({
    name: link.name || "",
    targetId: link.targetId || "",
    primary: Boolean(link.primary)
  }));
}

/**
 * Collect entries exposed by a faction root, including entries imported through
 * BattleScribe importRootEntries links. Composite paths follow resolver rules.
 */
function collectCatalogueRootLinks(rootCatalogue, catalogues = []) {
  const records = [];
  const catalogueById = new Map(
    (catalogues || []).filter(item => item?.id).map(item => [item.id, item])
  );
  const visitedRecords = new Set();

  function visit(sourceCatalogue, prefixParts = [], ancestors = new Set()) {
    if (!sourceCatalogue) return;
    const catalogueKey = sourceCatalogue.id || sourceCatalogue.name || sourceCatalogue;
    if (ancestors.has(catalogueKey)) return;
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(catalogueKey);

    function add(link, direct) {
      if (!link?.id) return;
      const compositeId = [...prefixParts, link.id].filter(Boolean).join("::");
      const targetId = link.targetId || link.id;
      const recordKey = [
        sourceCatalogue.id || sourceCatalogue.name || "",
        compositeId,
        targetId,
        direct ? "direct" : "linked"
      ].join("|");
      if (visitedRecords.has(recordKey)) return;
      visitedRecords.add(recordKey);
      records.push({
        sourceCatalogue,
        direct,
        link: { ...link, id: compositeId }
      });
    }

    for (const link of sourceCatalogue.entryLinks || []) add(link, false);
    for (const entry of [
      ...(sourceCatalogue.selectionEntries || []),
      ...(sourceCatalogue.sharedSelectionEntries || [])
    ]) {
      add({
        id: entry.id,
        name: entry.name,
        targetId: entry.id,
        type: "selectionEntry"
      }, true);
    }

    for (const catalogueLink of sourceCatalogue.catalogueLinks || []) {
      if (!catalogueLink.importRootEntries ||
          !catalogueLink.targetId ||
          !catalogueLink.id) continue;
      const importedCatalogue = catalogueById.get(catalogueLink.targetId);
      if (importedCatalogue) {
        visit(
          importedCatalogue,
          [...prefixParts, catalogueLink.id],
          nextAncestors
        );
      }
    }
  }

  visit(rootCatalogue);
  return records;
}

function summarizeModel(model) {
  const ownUnitProfiles = (model.profiles || []).filter(profile =>
    normalizeCatalogueName(profile.typeName) === "unit"
  );
  const matchingUnitProfiles = (model.matchingProfiles || []).filter(profile =>
    normalizeCatalogueName(profile.typeName) === "unit"
  );

  return {
    name: model.name || "",
    entryPath: model.entryId || "",
    ...(model.group ? { compositionGroup: model.group } : {}),
    ownUnitProfiles: summarizeProfiles(ownUnitProfiles),
    matchingUnitProfiles: summarizeProfiles(matchingUnitProfiles),
    categoryLinks: summarizeCategoryLinks(model.categoryLinks),
    constraints: summarizeConstraints(model.constraints),
    directOptions: (model.directOptions || []).map(summarizeOption),
    selectionGroups: (model.selectionGroups || []).map(summarizeSelectionGroup)
  };
}

function summarizeCatalogueEntry(record, target, models) {
  return {
    name: target?.name || record.link.name || "",
    entryPath: record.link.id || "",
    targetId: record.link.targetId || target?.id || "",
    targetType: target?.type || record.link.type || "",
    sourceCatalogue: record.sourceCatalogue?.name || "",
    categoryLinks: summarizeCategoryLinks(target?.categoryLinks),
    constraints: summarizeConstraints(target?.constraints),
    profiles: summarizeProfiles(target?.profiles),
    modelCount: models.length,
    models: models.map(summarizeModel),
    inventoryStatus: !target
      ? "target_missing"
      : models.length
        ? "models_indexed"
        : "no_model_entries"
  };
}

function findDuplicateNames(entries) {
  const byName = new Map();
  for (const entry of entries) {
    const key = normalizeCatalogueName(entry.name);
    if (!key) continue;
    const list = byName.get(key) || [];
    list.push(entry);
    byName.set(key, list);
  }
  return [...byName.entries()]
    .filter(([, list]) => list.length > 1)
    .map(([normalizedName, list]) => ({
      normalizedName,
      entries: list.map(entry => ({
        name: entry.name,
        entryPath: entry.entryPath,
        targetId: entry.targetId,
        targetType: entry.targetType
      }))
    }))
    .sort((a, b) => a.normalizedName.localeCompare(b.normalizedName));
}

async function buildFactionMappingInventory() {
  const standaloneFactions = FACTION_CATALOGUES.filter(faction =>
    faction.id !== "unaligned-forces"
  );
  const factions = [];

  for (const faction of standaloneFactions) {
    const imported = await loadFactionCataloguePack(
      faction.name,
      [],
      { force: true }
    );
    const root = imported.pack.rootCatalogue;
    const catalogues = [root, ...(imported.pack.catalogues || [])];
    const localIndex = buildCatalogueEntryIndex([root]);
    const fullIndex = buildCatalogueEntryIndex(catalogues);
    const rootLinks = collectCatalogueRootLinks(root, catalogues);

    const entries = rootLinks.map(record => {
      const targetId = record.link.targetId || record.link.id;
      const target = localIndex.get(targetId) || fullIndex.get(targetId) || null;
      const models = target
        ? resolveModelEntries(record.link, target, catalogues, fullIndex)
        : [];
      return summarizeCatalogueEntry(record, target, models);
    }).sort((a, b) =>
      a.name.localeCompare(b.name) ||
      a.entryPath.localeCompare(b.entryPath)
    );

    factions.push({
      id: faction.id,
      name: faction.name,
      rootFile: faction.rootFile,
      catalogue: {
        id: root.id,
        name: root.name,
        revision: root.revision
      },
      catalogueDependencyCount: catalogues.length,
      topLevelEntryCount: entries.length,
      entriesWithModels: entries.filter(entry => entry.modelCount > 0).length,
      entriesWithoutModels: entries.filter(entry => entry.modelCount === 0).length,
      models: entries.reduce((sum, entry) => sum + entry.modelCount, 0),
      duplicateNormalizedNames: findDuplicateNames(entries),
      entries
    });
  }

  return {
    schemaVersion: 1,
    source: {
      name: SOURCE.name,
      repository: SOURCE.repository,
      revision: SOURCE.revision,
      releaseTag: SOURCE.releaseTag,
      archiveSha256: SOURCE.archiveSha256,
      license: SOURCE.license,
      licenseUrl: SOURCE.licenseUrl,
      attribution: SOURCE.attribution
    },
    gameSystem: {
      id: "sys-352e-adc2-7639-d610",
      edition: "Warhammer 40,000 11th Edition"
    },
    scope: {
      standaloneFactionRoots: factions.length,
      libraryOnlyCataloguesExcluded: ["unaligned-forces"],
      factionCountMeansCatalogueRootsNotCompletedFactionMappings: true
    },
    limitations: [
      "This is a catalogue-side inventory, not proof of ALN name, model-composition, equipment, enhancement, or quantity mapping coverage.",
      "A listed option is not considered mapped until an ALN source label resolves to the correct option and its catalogue constraints are respected.",
      "The inventory does not mark factions complete and does not replace regression cases or final YellowScribe/Tabletop Simulator acceptance."
    ],
    factions
  };
}

async function main() {
  const inventory = await buildFactionMappingInventory();
  process.stdout.write(JSON.stringify(inventory, null, 2) + "\n");
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write((error.stack || error.message || String(error)) + "\n");
    process.exitCode = 1;
  });
}

module.exports = {
  buildFactionMappingInventory,
  collectCatalogueRootLinks,
  summarizeOption,
  summarizeSelectionGroup,
  summarizeModel,
  summarizeCatalogueEntry,
  findDuplicateNames
};
