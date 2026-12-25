const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const WE = path.join(FIXTURES, "world-eaters-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-world-eaters-hull-v11.html")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: readFixture(WE, "Chaos - World Eaters.cat"),
    libraryXmls: [
      readFixture(WE, "Chaos - World Eaters Library.cat"),
      readFixture(WE, "Chaos - Chaos Knights Library.cat"),
      readFixture(WE, "Library - Titans.cat"),
      readFixture(WE, "Library - Astartes Heresy Legends.cat"),
      readFixture(WE, "Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(WE, "Warhammer 40,000.gst")
  });
}

test("public World Eaters V11 roster parses its measured footer and catalogue dependencies", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(parsed.points, 1800);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 55);
  assert.equal(pack.rootCatalogue.name, "Chaos - World Eaters");
  assert.equal(pack.rootCatalogue.id, "df9a-59b2-f464-59ad");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(resolveFactionCatalogue("World Eaters", parsed.units).id, "world-eaters");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  console.log("WORLD_EATERS_DIAGNOSTIC", JSON.stringify({
    points: parsed.points,
    cardRecords: parsed.units.length,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    units: parsed.units.map(unit => ({
      name: unit.name,
      models: unit.models,
      isLeader: unit.isLeader,
      roleLabel: unit.roleLabel,
      factionKeywords: unit.factionKeywords,
      modelCompositionKnown: unit.modelCompositionKnown,
      modelBreakdown: unit.modelBreakdown,
      modelEquipment: unit.modelEquipment,
      equipment: unit.equipment,
      weapons: unit.weapons,
      enhancements: unit.enhancements
    })),
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      models: report.models?.map(model => ({
        name: model.name,
        count: model.count,
        equipment: model.equipment
      })),
      issues: report.issues
    }))
  }, null, 2));
  assert.equal(resolution.reports.length, parsed.units.length);
});
