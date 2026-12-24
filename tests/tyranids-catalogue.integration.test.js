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

  const lictors = parsed.units.filter(unit => unit.name === "Lictor");
  assert.equal(lictors.length, 2, "The two separate Lictor cards must not be collapsed.");

  assert.ok(parsed.units.some(unit => unit.name === "Neurotyran"));
  assert.ok(parsed.units.some(unit => unit.name === "Emissaire Norne"));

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
  assert.ok(
    resolution.reports.every(report => report.matched),
    "Every selected Tyranids card should route to its pinned catalogue entry."
  );
  const tyranidsCoverage = {
    ready: resolution.reports.filter(report => report.ready).length,
    total: resolution.reports.length,
    blocked: resolution.reports.filter(report => !report.ready).map(report => ({
      unit: report.unit,
      issues: (report.issues || []).map(issue => issue.code)
    }))
  };
  console.log("TYRANIDS_COVERAGE", JSON.stringify(tyranidsCoverage));
  assert.equal(tyranidsCoverage.ready, 18);
  assert.deepEqual(
    tyranidsCoverage.blocked.map(report => report.unit),
    ["Genestealers"],
    "The source-profile mismatch must remain the only blocker in this roster."
  );
  const genestealers = resolution.reports.find(report => report.unit === "Genestealers");
  assert.ok(genestealers);
  assert.ok(
    genestealers.issues.some(issue => issue.code === "unmatched_equipment"),
    "The source S4 Genestealer weapon must not be forced onto the pinned S6 profile."
  );
  const deathleaper = resolution.reports.find(report => report.unit === "La Mort Subite");
  assert.equal(deathleaper.catalogueUnitName, "Deathleaper");
  const norn = resolution.reports.find(report => report.unit === "Emissaire Norne");
  assert.ok(norn);
  assert.ok(
    !norn.issues.some(issue => issue.code === "unmatched_equipment"),
    "All three psychic tendril profiles should resolve exactly."
  );
});
