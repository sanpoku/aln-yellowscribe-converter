const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const TYRANIDS = path.join(FIXTURES, "tyranids-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-tyranids-areath-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(TYRANIDS, "Tyranids.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(TYRANIDS, "Library - Tyranids.cat"), "utf8"),
      fs.readFileSync(path.join(TYRANIDS, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(TYRANIDS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Tyranids V11 roster preserves its 2,000-point source totals and card composition", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 66);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Tyranides")));

  const lictors = parsed.units.filter(unit => unit.name === "Lictor");
  assert.equal(lictors.length, 2, "The two separate Lictor cards must not be collapsed.");

  const zoanthropes = parsed.units.find(unit => unit.name === "Zoanthropes");
  assert.ok(zoanthropes);
  assert.equal(zoanthropes.models, 3);

  assert.equal(resolveFactionCatalogue("Tyranids", parsed.units).id, "tyranids");
});

test("public Tyranids V11 roster is inspected against its pinned catalogue pack", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Tyranids");
  assert.equal(pack.rootCatalogue.id, "b984-7317-81cc-20f");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    ["Library - Tyranids", "Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 19);

  console.log("TYRANIDS_RESOLUTION", JSON.stringify(resolution.reports.map(report => ({
    sourceUnit: report.unit,
    catalogueUnit: report.catalogueUnitName,
    matched: Boolean(report.matched),
    ready: Boolean(report.ready),
    models: report.models,
    issues: (report.issues || []).map(issue => ({code:issue.code,details:issue.details,warning:issue.message}))
  }))));
});
