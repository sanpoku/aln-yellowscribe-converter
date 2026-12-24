const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const AELDARI = path.join(FIXTURES, "aeldari-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeAeldariPack() {
  return parseCataloguePack({
    rootXml: readFixture(AELDARI, "Aeldari - Craftworlds.cat"),
    libraryXmls: [
      readFixture(AELDARI, "Aeldari - Aeldari Library.cat")
    ],
    gameSystemXml: readFixture(AELDARI, "Warhammer 40,000.gst")
  });
}

test("public Aeldari ALN roster parses and resolves against the pinned Craftworlds catalogue", () => {
  const parsed = extractAlnListJson(readFixture(FIXTURES, "aln-aeldari-2000pt-v11.html"));
  const pack = makeAeldariPack();

  assert.equal(parsed.units.length, 17);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Asuryani")));
  assert.equal(pack.rootCatalogue.name, "Aeldari - Craftworlds");

  const result = resolveAlnCatalogueUnits({ units: parsed.units }, pack);
  assert.equal(result.reports.length, parsed.units.length);

  console.log("AELDARI_ROSTER_RESOLUTION", JSON.stringify({
    points: parsed.points,
    ready: result.reports.filter(report => report.ready).length,
    reports: result.reports.map(report => ({
      unit: report.unit,
      ready: report.ready,
      models: (report.models || []).map(model => [model.name, model.count]),
      issues: report.issues || []
    }))
  }));
});
