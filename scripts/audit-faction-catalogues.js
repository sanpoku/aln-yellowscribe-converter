const {
  FACTION_CATALOGUES,
  loadFactionCataloguePack
} = require("../catalogue-source");
const {
  resolveModelEntries,
  normalizeCatalogueName
} = require("../catalogue-resolver");
const { listCatalogueUnitNames } = require("../catalogue-pack-archive");

const ENTRY_COLLECTION_KEYS = [
  "selectionEntries",
  "sharedSelectionEntries",
  "selectionEntryGroups",
  "sharedSelectionEntryGroups"
];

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

function indexEntryNodes(catalogues) {
  const entryById = new Map();
  const indexedNodes = new Set();

  function visit(node) {
    if (!node || typeof node !== "object" || indexedNodes.has(node)) return;
    indexedNodes.add(node);
    if (node.id && !entryById.has(node.id)) entryById.set(node.id,node);
    for (const key of ENTRY_COLLECTION_KEYS) {
      for (const child of node[key] || []) visit(child);
    }
  }

  for (const catalogue of catalogues) visit(catalogue);
  return { entryById, indexedNodes };
}

/**
 * Audit the shared imported catalogue graph once. Every faction pack contains
 * the same source catalogue set with one root promoted to rootCatalogue, so
 * repeating this walk per faction only multiplied work and duplicated errors.
 */
function auditCatalogueGraph(pack) {
  const catalogues = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const catalogueIds = new Set(catalogues.map(catalogue => catalogue.id).filter(Boolean));
  const { entryById } = indexEntryNodes(catalogues);

  const categoryEntries = [
    ...(pack.categoryEntries || []),
    ...(pack.gameSystem?.categoryEntries || []),
    ...catalogues.flatMap(catalogue => catalogue.categoryEntries || [])
  ];
  const availableCategoryIds = new Set(categoryEntries.map(entry => entry.id).filter(Boolean));
  const availableEntryIds = new Set(entryById.keys());

  const unresolvedCatalogueLinks = [];
  for (const catalogue of catalogues) {
    for (const link of catalogue.catalogueLinks || []) {
      if (!link.targetId || !catalogueIds.has(link.targetId)) {
        unresolvedCatalogueLinks.push({
          sourceCatalogue: catalogue.name,
          name: link.name,
          targetId: link.targetId || null
        });
      }
    }
  }

  const unresolvedEntryLinks = [];
  const unresolvedCategoryLinks = [];
  let nestedEntryLinks = 0;
  let categoryLinks = 0;
  const visitedNodes = new Set();

  function auditNode(node, sourceCatalogue, pathParts = []) {
    if (!node || typeof node !== "object" || visitedNodes.has(node)) return;
    visitedNodes.add(node);
    const nodeName = node.name || node.id || "(unnamed)";

    for (const link of node.entryLinks || []) {
      nestedEntryLinks++;
      if (!link.targetId || !availableEntryIds.has(link.targetId)) {
        unresolvedEntryLinks.push({
          sourceCatalogue: sourceCatalogue.name,
          parent: [...pathParts,nodeName].join(" / "),
          name: link.name,
          targetId: link.targetId || null
        });
      }
    }

    for (const link of node.categoryLinks || []) {
      categoryLinks++;
      if (!link.targetId || !availableCategoryIds.has(link.targetId)) {
        unresolvedCategoryLinks.push({
          sourceCatalogue: sourceCatalogue.name,
          parent: [...pathParts,nodeName].join(" / "),
          name: link.name,
          targetId: link.targetId || null
        });
      }
    }

    for (const key of ENTRY_COLLECTION_KEYS) {
      for (const child of node[key] || []) {
        auditNode(child,sourceCatalogue,[...pathParts,nodeName]);
      }
    }
  }

  for (const catalogue of catalogues) auditNode(catalogue,catalogue);

  return {
    catalogueFilesAudited:catalogues.length,
    catalogueCategoryEntries:availableCategoryIds.size,
    totalNestedEntryLinks:nestedEntryLinks,
    totalCategoryLinks:categoryLinks,
    unresolvedCatalogueLinks,
    unresolvedEntryLinks,
    unresolvedCategoryLinks,
    entryById
  };
}

function indexRootEntries(root) {
  return indexEntryNodes([root]).entryById;
}

async function auditFaction(faction,graph) {
  const imported = await loadFactionCataloguePack(faction.name,[],{force:true});
  const root = imported.pack.rootCatalogue;
  const links = getRootLinks(root);
  const localEntryById = indexRootEntries(root);
  const report = {
    id:faction.id,
    faction:faction.name,
    rootFile:faction.rootFile,
    unitNames:listCatalogueUnitNames(root).length,
    topLevelLinks:links.length,
    importedRootCatalogueLinks:(root.catalogueLinks || []).filter(link => link.importRootEntries).length,
    catalogueDependencies:imported.pack.catalogues.length + 1,
    resolvedTargets:0,
    unresolvedTargets:[],
    modelEntries:0,
    modelsWithUnitProfiles:0,
    modelsWithoutUnitProfiles:0,
    modelsWithoutUnitProfileEntries:[],
    linksWithoutModelEntries:[]
  };

  for (const link of links) {
    // Prefer the selected faction's own entry when IDs overlap; otherwise
    // resolve shared units through the imported cross-faction catalogue graph.
    const target = localEntryById.get(link.targetId) || graph.entryById.get(link.targetId);
    if (!target) {
      report.unresolvedTargets.push({name:link.name,targetId:link.targetId || null});
      continue;
    }

    report.resolvedTargets++;
    const models = resolveModelEntries(link,target,imported.pack.catalogues);
    if (!models.length) {
      if (target.type === "unit" || target.type === "model") {
        report.linksWithoutModelEntries.push({name:link.name,targetId:link.targetId});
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
          unit:link.name,
          model:model.name,
          entryId:model.entryId
        });
      }
    }
  }
  return report;
}

async function main() {
  if (FACTION_CATALOGUES.length === 0) {
    throw new Error("No faction catalogues are registered.");
  }

  // Load one complete pack first. Its root + dependencies contain the complete
  // pinned source catalogue set, which is sufficient for the shared graph audit.
  const sourcePack = await loadFactionCataloguePack(
    FACTION_CATALOGUES[0].name,
    [],
    {force:true}
  );
  const graph = auditCatalogueGraph(sourcePack.pack);
  const reports = [];
  for (const faction of FACTION_CATALOGUES) {
    reports.push(await auditFaction(faction,graph));
  }

  const unresolvedTargetRecords = reports.flatMap(item =>
    item.unresolvedTargets.map(issue => ({faction:item.faction,...issue}))
  );
  const linksWithoutModelEntryRecords = reports.flatMap(item =>
    item.linksWithoutModelEntries.map(issue => ({faction:item.faction,...issue}))
  );
  const summary = {
    source:"40kdc-data",
    factionRoots:reports.length,
    catalogueFilesAudited:graph.catalogueFilesAudited,
    catalogueCategoryEntries:graph.catalogueCategoryEntries,
    totalNestedEntryLinks:graph.totalNestedEntryLinks,
    totalCategoryLinks:graph.totalCategoryLinks,
    totalTopLevelLinks:reports.reduce((sum,item)=>sum+item.topLevelLinks,0),
    totalResolvedTargets:reports.reduce((sum,item)=>sum+item.resolvedTargets,0),
    unresolvedTargets:unresolvedTargetRecords.length,
    unresolvedCatalogueLinks:graph.unresolvedCatalogueLinks.length,
    unresolvedEntryLinks:graph.unresolvedEntryLinks.length,
    unresolvedCategoryLinks:graph.unresolvedCategoryLinks.length,
    linksWithoutModelEntries:linksWithoutModelEntryRecords.length,
    modelsWithoutUnitProfiles:reports.reduce((sum,item)=>sum+item.modelsWithoutUnitProfiles,0),
    modelsWithoutUnitProfileEntries:reports.flatMap(item =>
      item.modelsWithoutUnitProfileEntries.map(model=>({faction:item.faction,...model}))
    ),
    diagnostics:{
      unresolvedTargets:unresolvedTargetRecords.slice(0,20),
      unresolvedCatalogueLinks:graph.unresolvedCatalogueLinks.slice(0,20),
      unresolvedEntryLinks:graph.unresolvedEntryLinks.slice(0,20),
      unresolvedCategoryLinks:graph.unresolvedCategoryLinks.slice(0,20),
      linksWithoutModelEntries:linksWithoutModelEntryRecords.slice(0,20)
    },
    reports:reports.map(item=>({
      id:item.id,
      faction:item.faction,
      rootFile:item.rootFile,
      unitNames:item.unitNames,
      topLevelLinks:item.topLevelLinks,
      catalogueDependencies:item.catalogueDependencies,
      resolvedTargets:item.resolvedTargets,
      unresolvedTargets:item.unresolvedTargets.length,
      linksWithoutModelEntries:item.linksWithoutModelEntries.length,
      modelEntries:item.modelEntries,
      modelsWithUnitProfiles:item.modelsWithUnitProfiles,
      modelsWithoutUnitProfiles:item.modelsWithoutUnitProfiles
    }))
  };

  process.stdout.write(JSON.stringify(summary,null,2)+"\n");
  if (summary.unresolvedTargets > 0 ||
      summary.unresolvedCatalogueLinks > 0 ||
      summary.unresolvedEntryLinks > 0 ||
      summary.unresolvedCategoryLinks > 0 ||
      summary.linksWithoutModelEntries > 0) {
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main().catch(error=>{
    process.stderr.write((error.stack || error.message || String(error))+"\n");
    process.exitCode = 1;
  });
}

module.exports = {auditCatalogueGraph,indexEntryNodes,getRootLinks};
