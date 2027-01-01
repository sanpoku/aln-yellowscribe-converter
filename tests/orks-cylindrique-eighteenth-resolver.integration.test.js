const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(FIXTURES, "aln-orks-cylindrique-2079581-ork-v11.html"),
    "utf8"
  ));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Cylindrique eighteenth Orks source is routed through the pinned catalogue without forced completeness", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : Ork v11 [2000 points]");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const audit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    issues: report.issues || [],
    warnings: report.warnings || []
  }));
  console.log("[Cylindrique eighteenth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false,
    "The resolver must not mark the source complete without exact profile and loadout proof.");
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );
});
