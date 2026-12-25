const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const BLOOD_ANGELS = path.join(FIXTURES, "blood-angels-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-blood-angels-v11-peio.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(BLOOD_ANGELS, "Imperium - Blood Angels.cat"),
    supplementalCatalogueXmls: [
      readFixture(BLOOD_ANGELS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(BLOOD_ANGELS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Peio Blood Angels V11 source preserves its totals and diagnoses chapter catalogue coverage", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Blood Angels : V11 par Peio");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 14);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    49
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Blood Angels");
  assert.equal(pack.rootCatalogue.id, "4ef9-15ce-e3e6-36de");
  assert.equal(chapter.id, "blood-angels");
  assert.equal(chapter.name, "Blood Angels");

  console.log("BLOOD_ANGELS_PEIO_SOURCE_DIAGNOSTIC",JSON.stringify({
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

  console.log("BLOOD_ANGELS_PEIO_RESOLUTION_DIAGNOSTIC",JSON.stringify({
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

  assert.equal(resolution.reports.length,14);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(readyNames,[
    "[BA] Garde Sanguinienne",
    "[BA] Garde Sanguinienne",
    "[BA] Maître Archiviste Mephiston",
    "[BA] Prêtre Sanguinien",
    "[BA] Predator Baal",
    "[BA] Predator Baal",
    "Escouade Scout",
    "Escouade Scout"
  ].sort());
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.filter(report => !report.ready).length,6);

  const reportFor = name => resolution.reports.find(report => report.unit === name);
  const issueDetails = name => (reportFor(name)?.issues || [])
    .flatMap(issue => issue.details || []);

  assert.ok(
    issueDetails("Escouade d'assaut Intercessor").some(detail =>
      typeof detail === "string" && detail.includes("Wargear 1")
    ),
    "the Assault Intercessor Sergeant's two melee choices must not bypass the catalogue max-one constraint"
  );
  assert.ok(
    reportFor("Capitaine à réacteur dorsal")?.issues.some(issue =>
      issue.code === "ambiguous_equipment"
    ),
    "the Captain with Jump Pack's plasma pistol / relic shield / thunder hammer combination must remain unresolved"
  );
  assert.ok(
    issueDetails("[BA] Commandeur Dante").some(detail =>
      detail.name === "Pistolet de Perdition"
    ),
    "Dante's source Perdition Pistol profile must not be accepted against the differing pinned catalogue profile"
  );
  assert.ok(
    issueDetails("[BA] Lemartes").some(detail =>
      detail.name === "Crozius de Sang"
    ),
    "Lemartes' source Crozius profile must not be accepted against the differing pinned catalogue profile"
  );
  assert.ok(
    issueDetails("[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux")
      .some(detail => typeof detail === "string" &&
        detail.includes("multiple mutually exclusive equipment groups")),
    "Death Company pistol and melee totals must not be paired arbitrarily across independent model slots"
  );
  assert.ok(
    issueDetails("Escouade de Vétérans d'Avant-garde à réacteurs dorsaux").some(detail =>
      detail.name === "Pistolet à plasma"
    ),
    "the Vanguard Veteran Sergeant plasma pistol must remain blocked when its profile differs"
  );
});
