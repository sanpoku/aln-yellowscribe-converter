const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const GREY_KNIGHTS = path.join(FIXTURES, "grey-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-grey-knights-v11-alexandre63.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
    libraryXmls: [
      readFixture(GREY_KNIGHTS, "Imperium - Agents of the Imperium library subset.cat")
    ],
    gameSystemXml: readFixture(GREY_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Alexandre63 Grey Knights V11.2 roster preserves current totals and catalogue diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Grey Knights : V11.2 par Alexandre63");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 12);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    45
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Grey Knights");
  assert.equal(pack.rootCatalogue.id, "50c4-3e83-fe54-97c4");
  assert.equal(chapter.id, "grey-knights");
  assert.equal(chapter.name, "Grey Knights");

  // Only cards with a unique, profile-consistent loadout are accepted.
  // Catalogue conflicts and aggregate model allocations remain visible blocks.
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.length,12);
  const readyReports = resolution.reports.filter(report => report.ready);
  assert.deepEqual(
    readyReports.map(report=>report.unit).sort(),
    [
      "Castellan Crowe",
      "Cuirassier Nemesis",
      "Grand Maître en Cuirasse Nemesis",
      "Grand Maître Voldus"
    ].sort()
  );

  const strikes = resolution.reports.filter(report =>
    report.unit === "Escouade d'Incursion"
  );
  assert.equal(strikes.length,3);
  assert.ok(strikes.every(report =>
    !report.ready && report.issues.some(issue => issue.code === "catalogue_constraints_or_warnings")
  ));

  const paladins = resolution.reports.filter(report =>
    report.unit === "Escouade Paladin"
  );
  assert.equal(paladins.length,2);
  assert.ok(paladins.every(report =>
    !report.ready && report.issues.some(issue => issue.code === "unresolved_models")
  ));

  const purifiers = resolution.reports.filter(report =>
    report.unit === "Escouade Purificator"
  );
  assert.equal(purifiers.length,2);
  assert.ok(purifiers.every(report =>
    !report.ready && report.issues.some(issue => issue.code === "ambiguous_equipment")
  ));

  const librarian = resolution.reports.find(report =>
    report.unit === "Archiviste de Confrérie"
  );
  assert.ok(librarian?.matched);
  assert.equal(librarian.ready,false);
  const librarianUnmatched = librarian.issues
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(item => item.name)
    .sort();
  assert.deepEqual(
    librarianUnmatched,
    ["Arme de Force Nemesis","Bolter Storm"].sort()
  );

  const regularDreadknight = resolution.reports.find(report =>
    report.unit === "Cuirassier Nemesis"
  );
  assert.ok(regularDreadknight?.ready);
  assert.deepEqual(
    regularDreadknight.models.flatMap(model=>model.equipment.map(item=>item.name)).sort(),
    ["Gatling psilencer","Heavy incinerator","Nemesis daemon greathammer"].sort()
  );

  console.log("GREY_KNIGHTS_ALEXANDRE63_SOURCE_DIAGNOSTIC",JSON.stringify({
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

  console.log("GREY_KNIGHTS_ALEXANDRE63_RESOLUTION_DIAGNOSTIC",JSON.stringify({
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

  assert.equal(resolution.reports.length,12);
});
