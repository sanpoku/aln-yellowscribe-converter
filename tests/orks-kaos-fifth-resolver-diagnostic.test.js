const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-kaos-2073152-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Kaos fifth Orks V11 roster exposes exact resolver outcomes against the pinned catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed,pack);

  assert.equal(parsed.points,1990);
  assert.equal(parsed.units.length,15);
  assert.equal(resolution.reports.length,15);

  const snapshot = resolution.reports.map(report => ({
    unit:report.unit,
    catalogueUnitName:report.catalogueUnitName,
    ready:report.ready,
    models:report.models,
    issues:report.issues
  }));
  console.log("KAOS_ORKS_RESOLUTION=" + JSON.stringify({
    ready:resolution.ready,
    readyCount:resolution.reports.filter(report => report.ready).length,
    blockedCount:resolution.reports.filter(report => !report.ready).length,
    reports:snapshot
  }));

  assert.ok(snapshot.every(report => report.unit));
  assert.ok(resolution.reports.some(report => report.unit === "Kopters d'la Mort"));
  assert.ok(resolution.reports.some(report => report.unit === "Boyz"));
});
