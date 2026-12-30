const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("diagnostic: fourth public Orks roster catalogue resolution snapshot", () => {
  const parsed = extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-bilhobbit-v11.html"), "utf8")
  );
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 94);
  assert.equal(resolution.reports.length, 15);

  const snapshot = resolution.reports.map(report => {
    const source = parsed.units.find(unit => unit.name === report.unit);
    return {
      unit: report.unit,
      models: source?.models,
      modelBreakdown: source?.modelBreakdown,
      modelEquipment: source?.modelEquipment,
      ready: report.ready,
      catalogueUnitName: report.catalogueUnitName,
      issues: report.issues
    };
  });
  console.log("BILHOBBIT_ORKS_RESOLUTION=" + JSON.stringify({
    ready: resolution.ready,
    readyCount: resolution.reports.filter(report => report.ready).length,
    blockedCount: resolution.reports.filter(report => !report.ready).length,
    reports: snapshot
  }));
});
