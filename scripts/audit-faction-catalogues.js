const {
  FACTION_CATALOGUES,
  loadFactionCataloguePack
} = require("../catalogue-source");
const {
  findCatalogueEntry,
  resolveModelEntries,
  normalizeCatalogueName
} = require("../catalogue-resolver");
const { listCatalogueUnitNames } = require("../catalogue-pack-archive");

function getRootLinks(rootCatalogue) {
  const directEntries = [
    ...(rootCatalogue.selectionEntries || []),
    ...(rootCatalogue.sharedSelectionEntries || [])
  ].map(entry => ({
    id: entry.id,
    name: entry.name,
    targetId: entry.id,
    type: "selectionEntry"
  }));
  const seen = new Set();
  return [...(rootCatalogue.entryLinks || []), ...directEntries].filter(link => {
    const key = link.targetId || link.id;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function auditFaction(faction) {
  const imported = await loadFactionCataloguePack(faction.name, [], { force: true });
  const root = imported.pack.rootCatalogue;
  const links = getRootLinks(root);
  const report = {
    id: faction.id,
    faction: faction.name,
    rootFile: faction.rootFile,
    unitNames: listCatalogueUnitNames(root).length,
    topLevelLinks: links.length,
    importedRootCatalogueLinks: (root.catalogueLinks || []).filter(link => link.importRootEntries).length,
    catalogueDependencies: imported.pack.catalogues.length + 1,
    unresolvedCatalogueLinks: [],
    unresolvedEntryLinks: [],
    unresolvedCategoryLinks: [],
    nestedEntryLinks: 0,
    categoryLinks: 0,
    resolvedTargets: 0,
    unresolvedTargets: [],
    modelEntries: 0,
    modelsWithUnitProfiles: 0,
    modelsWithoutUnitProfiles: 0,
    modelsWithoutUnitProfileEntries: [],
    linksWithoutModelEntries: []
  };

  const availableCatalogueIds = new Set([
    root.id,
    ...imported.pack.catalogues.map(catalogue => catalogue.id)
  ]);
  // A faction pack retains every catalogue root and library as a dependency.
  // Audit links in the full imported source, not only the selected faction root.
  for (const sourceCatalogue of [root, ...imported.pack.catalogues]) {
    for (const catalogueLink of sourceCatalogue.catalogueLinks || []) {
      if (!availableCatalogueIds.has(catalogueLink.targetId)) {
        report.unresolvedCatalogueLinks.push({
          sourceCatalogue: sourceCatalogue.name,
          name: catalogueLink.name,
          targetId: catalogueLink.targetId || null
        });
      }
    }
  }

  // Inspect every nested entry link and category reference in every root and
  // library catalogue. The top-level unit scan alone cannot detect missing
  // targets buried inside a model's wargear groups.
  const allCatalogues = [root, ...imported.pack.catalogues];
  // Categories can be authored in the .gst, a faction root, or any library /
  // supplemental catalogue. Validate against the union rather than assuming
  // the pack-level convenience index is complete for every source layout.
  const categoryEntries = [
    ...(imported.pack.categoryEntries || []),
    ...(imported.pack.gameSystem?.categoryEntries || []),
    ...allCatalogues.flatMap(catalogue => catalogue.categoryEntries || [])
  ];
  const availableCategoryIds = new Set(categoryEntries.map(entry => entry.id).filter(Boolean));
  report.categoryEntries = availableCategoryIds.size;
  const visitedNodes = new Set();
  const entryCollectionKeys = [
    "selectionEntries",
    "sharedSelectionEntries",
    "selectionEntryGroups",
    "sharedSelectionEntryGroups"
  ];
  // Build a single ID-to-entry index for the full root + library pack. Reuse
  // it for both top-level and nested links instead of recursively searching
  // every catalogue for every one of the thousands of references.
  const entryById = new Map();
  const indexedNodes = new Set();
  function indexEntryNode(node) {
    if (!node || typeof node !== "object" || indexedNodes.has(node)) return;
    indexedNodes.add(node);
    if (node.id && !entryById.has(node.id)) entryById.set(node.id,node);
    for (const key of entryCollectionKeys) {
      for (const child of node[key] || []) indexEntryNode(child);
    }
  }
  for (const sourceCatalogue of allCatalogues) indexEntryNode(sourceCatalogue);
  const availableEntryIds = new Set(entryById.keys());

  function auditNestedNode(node, sourceCatalogue, pathParts = []) {
    if (!node || typeof node !== "object" || visitedNodes.has(node)) return;
    visitedNodes.add(node);
    const nodeName = node.name || node.id || "(unnamed)";
    for (const entryLink of node.entryLinks || []) {
      report.nestedEntryLinks++;
      if (!entryLink.targetId || !availableEntryIds.has(entryLink.targetId)) {
        report.unresolvedEntryLinks.push({
          sourceCatalogue: sourceCatalogue.name,
          parent: [...pathParts, nodeName].join(" / "),
          name: entryLink.name,
          targetId: entryLink.targetId || null
        });
      }
    }
    for (const categoryLink of node.categoryLinks || []) {
      report.categoryLinks++;
      if (!categoryLink.targetId || !availableCategoryIds.has(categoryLink.targetId)) {
        report.unresolvedCategoryLinks.push({
          sourceCatalogue: sourceCatalogue.name,
          parent: [...pathParts, nodeName].join(" / "),
          name: categoryLink.name,
          targetId: categoryLink.targetId || null
        });
      }
    }
    for (const key of entryCollectionKeys) {
      for (const child of node[key] || []) {
        auditNestedNode(child, sourceCatalogue, [...pathParts, nodeName]);
      }
    }
  }
  for (const sourceCatalogue of allCatalogues) {
    auditNestedNode(sourceCatalogue, sourceCatalogue);
  }

  for (const link of links) {
    const target = entryById.get(link.targetId) ||
      (root.sharedSelectionEntries || []).find(entry => entry.id === link.targetId) ||
      (root.selectionEntries || []).find(entry => entry.id === link.targetId) ||
      (root.sharedSelectionEntryGroups || []).find(entry => entry.id === link.targetId) ||
      (root.selectionEntryGroups || []).find(entry => entry.id === link.targetId);
    if (!target) {
      report.unresolvedTargets.push({
        name: link.name,
        targetId: link.targetId || null
      });
      continue;
    }
    report.resolvedTargets++;
    const models = resolveModelEntries(link, target, imported.pack.catalogues);
    if (!models.length) {
      if (target.type === "unit" || target.type === "model") {
        report.linksWithoutModelEntries.push({
          name: link.name,
          targetId: link.targetId
        });
      }
      continue;
    }
    for (const model of models) {
      report.modelEntries++;
      const hasUnitProfile = (model.profiles || []).some(profile =>
        normalizeCatalogueName(profile.typeName) === "unit"
      );
      if (hasUnitProfile) {
        report.modelsWithUnitProfiles++;
      } else {
        report.modelsWithoutUnitProfiles++;
        report.modelsWithoutUnitProfileEntries.push({
          unit: link.name,
          model: model.name,
          entryId: model.entryId
        });
      }
    }
  }
  return report;
}

async function main() {
  const reports = [];
  for (const faction of FACTION_CATALOGUES) {
    reports.push(await auditFaction(faction));
  }

  const unresolvedEntryLinkRecords = reports.flatMap(item =>
    item.unresolvedEntryLinks.map(issue => ({ faction: item.faction, ...issue }))
  );
  const unresolvedCategoryLinkRecords = reports.flatMap(item =>
    item.unresolvedCategoryLinks.map(issue => ({ faction: item.faction, ...issue }))
  );
  const unresolvedTargetRecords = reports.flatMap(item =>
    item.unresolvedTargets.map(issue => ({ faction: item.faction, ...issue }))
  );
  const unresolvedCatalogueLinkRecords = reports.flatMap(item =>
    item.unresolvedCatalogueLinks.map(issue => ({ faction: item.faction, ...issue }))
  );
  const linksWithoutModelEntryRecords = reports.flatMap(item =>
    item.linksWithoutModelEntries.map(issue => ({ faction: item.faction, ...issue }))
  );

  // Keep CI logs small and readable even when a bad source archive produces
  // thousands of diagnostics. Aggregate every count, but print only a bounded
  // sample for each class of issue so failures remain actionable.
  const summary = {
    source: "40kdc-data",
    factionRoots: reports.length,
    catalogueFilesAudited: reports[0]?.catalogueDependencies || 0,
    catalogueCategoryEntries: reports[0]?.categoryEntries || 0,
    totalNestedEntryLinks: reports[0]?.nestedEntryLinks || 0,
    totalCategoryLinks: reports[0]?.categoryLinks || 0,
    totalTopLevelLinks: reports.reduce((sum, item) => sum + item.topLevelLinks, 0),
    totalResolvedTargets: reports.reduce((sum, item) => sum + item.resolvedTargets, 0),
    unresolvedTargets: unresolvedTargetRecords.length,
    unresolvedCatalogueLinks: unresolvedCatalogueLinkRecords.length,
    unresolvedEntryLinks: unresolvedEntryLinkRecords.length,
    unresolvedCategoryLinks: unresolvedCategoryLinkRecords.length,
    linksWithoutModelEntries: linksWithoutModelEntryRecords.length,
    modelsWithoutUnitProfiles: reports.reduce((sum, item) => sum + item.modelsWithoutUnitProfiles, 0),
    modelsWithoutUnitProfileEntries: reports.flatMap(item => item.modelsWithoutUnitProfileEntries.map(model => ({
      faction: item.faction,
      ...model
    }))),
    diagnostics: {
      unresolvedTargets: unresolvedTargetRecords.slice(0, 20),
      unresolvedCatalogueLinks: unresolvedCatalogueLinkRecords.slice(0, 20),
      unresolvedEntryLinks: unresolvedEntryLinkRecords.slice(0, 20),
      unresolvedCategoryLinks: unresolvedCategoryLinkRecords.slice(0, 20),
      linksWithoutModelEntries: linksWithoutModelEntryRecords.slice(0, 20)
    },
    reports: reports.map(item => ({
      id: item.id,
      faction: item.faction,
      rootFile: item.rootFile,
      unitNames: item.unitNames,
      topLevelLinks: item.topLevelLinks,
      catalogueDependencies: item.catalogueDependencies,
      categoryEntries: item.categoryEntries,
      nestedEntryLinks: item.nestedEntryLinks,
      categoryLinks: item.categoryLinks,
      resolvedTargets: item.resolvedTargets,
      unresolvedTargets: item.unresolvedTargets.length,
      unresolvedCatalogueLinks: item.unresolvedCatalogueLinks.length,
      unresolvedEntryLinks: item.unresolvedEntryLinks.length,
      unresolvedCategoryLinks: item.unresolvedCategoryLinks.length,
      linksWithoutModelEntries: item.linksWithoutModelEntries.length,
      modelEntries: item.modelEntries,
      modelsWithUnitProfiles: item.modelsWithUnitProfiles,
      modelsWithoutUnitProfiles: item.modelsWithoutUnitProfiles
    }))
  };

  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  if (summary.unresolvedTargets > 0 ||
      summary.unresolvedCatalogueLinks > 0 ||
      summary.unresolvedEntryLinks > 0 ||
      summary.unresolvedCategoryLinks > 0 ||
      summary.linksWithoutModelEntries > 0) {
    process.exitCode = 1;
  }
}

main().catch(error => {
  process.stderr.write((error.stack || error.message || String(error)) + "\n");
  process.exitCode = 1;
});
