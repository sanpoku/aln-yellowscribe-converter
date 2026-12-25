const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveTopLevelEntry, buildCatalogueEntryIndex } = require("../catalogue-resolver");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-space-wolves-alexandre63-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SPACE_WOLVES, "Imperium - Space Wolves.cat"),
    supplementalCatalogueXmls: [
      readFixture(SPACE_WOLVES, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Alexandre63 Space Wolves V11 roster preserves source totals and routes the chapter catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const directBjorn = resolveTopLevelEntry(
    pack.rootCatalogue,catalogueContext,"Bjorn the Fell-Handed",parsed.units[0],
    pack.topLevelCatalogues,entryIndex
  );
  console.log("SPACE_WOLVES_ROOT_CATALOGUE_DEBUG",JSON.stringify({
    rootName:pack.rootCatalogue.name,
    rootId:pack.rootCatalogue.id,
    rootEntryLinks:(pack.rootCatalogue.entryLinks||[]).map(link=>({name:link.name,targetId:link.targetId,type:link.type})),
    catalogueLinks:(pack.rootCatalogue.catalogueLinks||[]).map(link=>({name:link.name,targetId:link.targetId,importRootEntries:link.importRootEntries})),
    importedCatalogues:catalogueContext.map(catalogue=>({name:catalogue.name,id:catalogue.id,entryLinks:(catalogue.entryLinks||[]).length})),
    directBjorn:directBjorn&&{name:directBjorn.name,type:directBjorn.type,entryId:directBjorn.entryId,targetId:directBjorn.target?.id}
  }));

  assert.equal(parsed.title, "Space wolves : V11 par Alexandre63");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    59
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Space Wolves");
  assert.equal(pack.rootCatalogue.id, "94bb-3284-ee14-57a1");
  assert.equal(chapter.id, "space-wolves");
  assert.equal(chapter.name, "Space Wolves");

  const wolfScoutsSource = parsed.units.find(unit =>
    unit.name === "[SW] Scouts Space Wolves"
  );
  assert.ok(wolfScoutsSource);
  assert.deepEqual(
    wolfScoutsSource.modelBreakdown
      .map(row => [row.name,row.count])
      .sort((left,right) => left[0].localeCompare(right[0])),
    [
      ["Chef de Meute Scout",1],
      ["Loup de Chasse",1],
      ["Scouts Space Wolves",4]
    ].sort((left,right) => left[0].localeCompare(right[0]))
  );
  assert.deepEqual(
    wolfScoutsSource.modelEquipment
      .map(item => [item.modelName,item.modelCount,item.items.map(entry => entry.name).sort()])
      .sort((left,right) => left[0].localeCompare(right[0])),
    [
      ["Chef de Meute Scout",1,["Arme énergétique","Pistolet à plasma"].sort()],
      ["Loup de Chasse",1,["Griffes et crocs"]]
    ].sort((left,right) => left[0].localeCompare(right[0]))
  );

  console.log("SPACE_WOLVES_SOURCE_DIAGNOSTIC",JSON.stringify({
    points:parsed.points,
    cardCount:parsed.units.length,
    models:parsed.units.reduce((sum,unit)=>sum+unit.models,0),
    units:parsed.units.map(unit=>({
      name:unit.name,
      sourceName:unit.sourceName,
      models:unit.models,
      modelCounts:unit.modelCounts,
      points:unit.points,
      isLeader:unit.isLeader,
      isSupport:unit.isSupport,
      isWarlord:unit.isWarlord,
      factionKeywords:unit.factionKeywords,
      equipmentItems:unit.equipmentItems,
      modelBreakdown:unit.modelBreakdown,
      modelEquipment:unit.modelEquipment,
      enhancements:unit.enhancements,
      weapons:(unit.weapons||[]).map(weapon=>({
        name:weapon.name,
        Range:weapon.Range,
        A:weapon.A,
        BSWS:weapon.BSWS,
        S:weapon.S,
        AP:weapon.AP,
        D:weapon.D,
        Keywords:weapon.Keywords
      }))
    }))
  }));

  console.log("SPACE_WOLVES_RESOLUTION_DIAGNOSTIC",JSON.stringify({
    ready:resolution.ready,
    resolvedCount:resolution.resolvedUnits.length,
    reports:resolution.reports.map(report=>({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      matched:report.matched,
      ready:report.ready,
      models:report.models,
      unitEquipment:report.unitEquipment,
      issues:report.issues?.map(issue=>({
        code:issue.code,
        message:issue.message,
        details:issue.details
      }))
    }))
  }));

  assert.equal(resolution.reports.length,16);
});
