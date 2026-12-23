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
    unresolvedCatalogueLinks: [],
    resolvedTargets: 0,
    unresolvedTargets: [],
    modelEntries: 0,
    modelsWithUnitProfiles: 0,
    modelsWithoutUnitProfiles: 0,
    linksWithoutModelEntries: []
  };

  const availableCatalogueIds = new Set([
    root.id,
    ...imported.pack.catalogues.map(catalogue => catalogue.id)
  ]);
  for (const catalogueLink of root.catalogueLinks || []) {
    if (!availableCatalogueIds.has(catalogueLink.targetId)) {
      report.unresolvedCatalogueLinks.push({
        name: catalogueLink.name,
        targetId: catalogueLink.targetId || null
      });
    }
  }

  for (const link of links) {
    const target = findCatalogueEntry(imported.pack.catalogues, link.targetId) ||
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
      if (hasUnitProfile) report.modelsWithUnitProfiles++;
      else report.modelsWithoutUnitProfiles++;
    }
  }
  return report;
}

async function main() {
  const reports = [];
  for (const faction of FACTION_CATALOGUES) {
    reports.push(await auditFaction(faction));
  }
  const summary = {
    source: "40kdc-data",
    factionRoots: reports.length,
    totalTopLevelLinks: reports.reduce((sum, item) => sum + item.topLevelLinks, 0),
    unresolvedTargets: reports.reduce((sum, item) => sum + item.unresolvedTargets.length, 0),
    unresolvedCatalogueLinks: reports.reduce((sum, item) => sum + item.unresolvedCatalogueLinks.length, 0),
    modelsWithoutUnitProfiles: reports.reduce((sum, item) => sum + item.modelsWithoutUnitProfiles, 0),
    reports
  };
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  if (summary.unresolvedTargets > 0 || summary.unresolvedCatalogueLinks > 0) process.exitCode = 1;
}

main().catch(error => {
  process.stderr.write((error.stack || error.message || String(error)) + "\n");
  process.exitCode = 1;
});
