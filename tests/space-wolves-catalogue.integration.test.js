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
  assert.equal(directBjorn?.name,"Bjorn the Fell-Handed");
  assert.equal(directBjorn?.target?.id,"c35a-6d78-2169-3d23");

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

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(readyNames,[
    "[SW] Arjac Rockfist",
    "[SW] Björn Main Funeste",
    "[SW] Chasseurs Gris",
    "[SW] Griffes Sanglantes",
    "[SW] Loups Fenrissiens",
    "[SW] Loups Fenrissiens",
    "[SW] Prêtre Loup",
    "[SW] Preneurs de Têtes Gardes Loups",
    "[SW] Preneurs de Têtes Gardes Loups",
    "[SW] Ragnar Blackmane",
    "Dreadnought Ballistus",
    "Dreadnought Brutalis"
  ].sort());

  const reportsFor = name => resolution.reports.filter(report => report.unit === name);
  const issueDetails = (report,code) => (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);

  const headtakers = reportsFor("[SW] Preneurs de Têtes Gardes Loups");
  assert.equal(headtakers.length,2);
  assert.ok(headtakers.every(report => report.ready));

  const scouts = reportsFor("[SW] Scouts Space Wolves");
  assert.equal(scouts.length,1);
  assert.equal(scouts[0].matched,true);
  assert.equal(scouts[0].ready,false);
  assert.ok(
    issueDetails(scouts[0],"unmatched_equipment").some(detail =>
      detail.name === "Couteau de combat"
    )
  );
  assert.ok(
    issueDetails(scouts[0],"ambiguous_equipment").some(detail =>
      detail.sourceName === "Pistolet à plasma" &&
      detail.candidateEntryIds?.length === 2
    )
  );

  const terminators = reportsFor("[SW] Terminators Gardes Loups");
  assert.equal(terminators.length,2);
  assert.ok(terminators.every(report =>
    report.matched && !report.ready &&
    report.issues.some(issue => issue.code === "ambiguous_equipment") &&
    report.issues.some(issue => issue.code === "catalogue_constraints_or_warnings")
  ));

  const logan = reportsFor("[SW] Logan Grimnar")[0];
  assert.ok(
    issueDetails(logan,"unmatched_equipment").some(detail =>
      detail.name === "Bolter Tempête"
    ),
    "the ALN Storm Bolter profile does not match the pinned catalogue BS characteristic"
  );

  const arjac = reportsFor("[SW] Arjac Rockfist")[0];
  assert.ok(
    issueDetails(arjac,"unmatched_equipment").some(detail =>
      detail.name === "Marteau à Ennemis"
    ),
    "the ALN Foehammer profiles must not bypass the differing catalogue range and Strength values"
  );

  assert.equal(resolution.reports.filter(report => report.ready).length,11);
  assert.equal(resolution.reports.filter(report => !report.ready).length,5);
});
