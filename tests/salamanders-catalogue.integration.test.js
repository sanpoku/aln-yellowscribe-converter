const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const SALAMANDERS = path.join(FIXTURES, "salamanders-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-salamanders-thurim-greenlight-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SALAMANDERS, "Imperium - Salamanders.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        SALAMANDERS,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Salamanders V11 roster is inspected against the pinned chapter/shared catalogue pack", t => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 17);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    48
  );
  assert.equal(resolution.reports.length, 17);
  assert.equal(pack.rootCatalogue.id, "2261-79a5-19d9-1668");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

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
      factionKeywords: unit.factionKeywords,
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
});
