const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-cocotier62-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("second public Orks V11 roster preserves list totals, copies and model counts", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orks\s*:\s*2000 v11/i);
  assert.equal(parsed.points, 1960);
  assert.equal(parsed.units.length, 21, "ALN reports 21 army units after expanding repeated and model-composition rows.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 94);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const warbosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");
  assert.equal(warbosses.length, 3);

  const kopters = parsed.units.filter(unit => unit.name === "Kopters d'la Mort");
  assert.equal(kopters.length, 2);
  assert.ok(kopters.every(unit => unit.models === 3));

  const grotRows = parsed.units.filter(unit => unit.name.startsWith("Gretchins avec Fouettard"));
  assert.equal(grotRows.length, 2);
  assert.deepEqual(grotRows.map(unit => unit.models).sort((a,b) => a-b), [11,22]);

  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "orks");
});

test("second public Orks V11 roster is inspected against the pinned catalogue without forced mappings", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const gretchinProbe = resolveAlnCatalogueUnits(parsed, pack, {
    modelAliases: { "Gretchins": "Gretchin" },
    equipmentAliases: {
      "Pétoire": "Grot Blasta",
      "Arme de corps à corps": "Scavenged Shivs"
    }
  });
  const gretchinReports = gretchinProbe.reports.filter(report =>
    report.unit === "Gretchins avec Fouettard"
  );
  console.log("ORKS_GRETCHIN_ALIAS_PROBE", JSON.stringify(gretchinReports.map(report => ({
    unit: report.unit,
    ready: report.ready,
    issues: report.issues
  }))));
  assert.equal(resolution.reports.length, 21);
  assert.ok(resolution.reports.every(report => report.unit));

  console.log("ORKS_SECOND_ROSTER_RESOLUTION", JSON.stringify({
    points: parsed.points,
    parsedSelections: parsed.units.length,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    ready: resolution.reports.filter(report => report.ready).length,
    total: resolution.reports.length,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      ready: report.ready,
      issues: report.issues
    }))
  }));
});
