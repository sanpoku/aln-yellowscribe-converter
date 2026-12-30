const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("Killmut third Orks list parser and resolver diagnostic", () => {
  const parsed = extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8")
  );
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  console.log("KILLMUT_ORKS_DIAGNOSTIC", JSON.stringify({
    title: parsed.title,
    selections: parsed.units.length,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    ready: resolution.reports.filter(report => report.ready).length,
    total: resolution.reports.length,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      ready: report.ready,
      models: (report.models || []).map(model => ({
        name: model.name,
        count: model.count,
        equipment: model.equipment
      })),
      issues: report.issues
    }))
  }));

  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
  assert.equal(resolution.reports.length, 18);
});
