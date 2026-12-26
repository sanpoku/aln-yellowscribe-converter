const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const VOTANN = path.join(FIXTURES, "leagues-of-votann-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-votann-2000p-lumiel.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(VOTANN, "Leagues of Votann.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(VOTANN, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(VOTANN, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Leagues of Votann ALN roster preserves the measured footer totals and card composition", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 1905);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 63);
  assert.equal(resolveFactionCatalogue("Leagues of Votann", parsed.units).id, "leagues-of-votann");

  const hekatons = parsed.units.filter(unit => unit.name === "Forteresse Mobile Hekaton");
  assert.equal(hekatons.length, 2, "The two separate Hekaton cards must not be collapsed.");
});

test("public Leagues of Votann ALN roster resolves against the pinned catalogue root", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Leagues of Votann");
  assert.equal(pack.rootCatalogue.id, "f616-3f08-ee8e-3349");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    ["Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  console.log("VOTANN_RESOLUTION_DIAGNOSTIC="+JSON.stringify(resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName,
    matched: report.matched,
    ready: report.ready,
    issues: (report.issues || []).map(issue => ({
      code: issue.code,
      unit: issue.unit,
      model: issue.model,
      equipment: issue.equipment,
      message: issue.message
    }))
  }))));
  assert.equal(resolution.reports.length, 18);
});
