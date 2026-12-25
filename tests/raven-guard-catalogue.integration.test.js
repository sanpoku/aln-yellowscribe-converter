const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const RAVEN_GUARD = path.join(FIXTURES, "raven-guard-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-raven-guard-dbunny-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(RAVEN_GUARD, "Imperium - Raven Guard.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        RAVEN_GUARD,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Raven Guard V11 roster maps against the pinned chapter/shared catalogue pack", t => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  t.diagnostic(JSON.stringify({
    catalogue: {
      id: pack.rootCatalogue.id,
      name: pack.rootCatalogue.name,
      revision: pack.rootCatalogue.revision
    },
    sharedCatalogue: {
      id: pack.catalogues[0]?.id,
      name: pack.catalogues[0]?.name
    },
    parsedUnits: parsed.units.map(unit => ({
      name: unit.name,
      sourceName: unit.sourceName,
      models: unit.models,
      stats: unit.stats,
      modelBreakdown: unit.modelBreakdown,
      modelEquipment: unit.modelEquipment,
      weapons: unit.weapons,
      equipmentItems: unit.equipmentItems
    })),
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      models: (report.models || []).map(model => ({
        name: model.name,
        count: model.count,
        equipment: (model.equipment || []).map(item => item.name)
      })),
      issues: (report.issues || []).map(issue => ({
        code: issue.code,
        details: (issue.details || []).map(detail => detail.name || detail),
        message: issue.message
      }))
    }))
  }, null, 2));

  assert.equal(parsed.points, 1915);
  assert.equal(parsed.units.length, 14);
  assert.equal(resolution.reports.length, 14);
  assert.equal(pack.rootCatalogue.id, "6e59-e1ee-47ad-6ce5");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");
});
