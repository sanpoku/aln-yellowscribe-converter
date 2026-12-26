const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const GSC = path.join(FIXTURES, "genestealer-cults-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-genestealer-cults-bio-tibs.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(GSC, "Genestealer Cults.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(GSC, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(GSC, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Genestealer Cults ALN Bio roster preserves its 2,000-point, 102-model footer totals", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 102);
  assert.ok(parsed.units.length >= 16);
  assert.equal(resolveFactionCatalogue("Genestealer Cults", parsed.units).id, "genestealer-cults");
});

test("public Genestealer Cults ALN Bio roster resolves against the pinned faction catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Genestealer Cults");
  assert.equal(pack.rootCatalogue.id, "3bdf-a114-5035-c6ac");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name),
    ["Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  console.log("GSC_RESOLUTION_DIAGNOSTIC="+JSON.stringify({
    points: parsed.points,
    parsedRecords: parsed.units.length,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      issues: report.issues
    }))
  }));
  assert.equal(resolution.reports.length, parsed.units.length);
});
