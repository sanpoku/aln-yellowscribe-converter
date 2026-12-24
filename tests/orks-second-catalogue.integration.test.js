const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { getDefaultFactionAliases } = require("../faction-aliases");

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

  const standardGrot = grotRows.find(unit => unit.models === 11);
  const grotProfile = standardGrot.modelBreakdown.find(model => model.name === "Gretchins");
  const runtherdProfile = standardGrot.modelBreakdown.find(model => model.name === "Fouettard");
  assert.ok(grotProfile);
  assert.ok(runtherdProfile);
  assert.equal(grotProfile.stats.SV, "7+");
  assert.equal(grotProfile.stats.CO, "2");
  assert.equal(runtherdProfile.stats.W, "2");

  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "orks");
});

test("second Orks roster's exact-profile weapon names have faction-scoped aliases", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  assert.equal(aliases.equipmentAliases["Armes de grot de selle"], "Saddlegit's Shiv");
  assert.equal(aliases.equipmentAliases["Mâchoires de Squiglier"], "Squig's Jaws");
  assert.equal(aliases.units["Boit'kitu"].equipmentAliases["Pince de Boit'"], "Kan klaw");

  const parsed = loadList();
  const kans = parsed.units.find(unit => unit.name === "Boit'kitu");
  assert.ok(kans);
  const pincer = kans.weapons.find(weapon => weapon.name === "Pince de Boit'");
  assert.ok(pincer);
  assert.deepEqual(
    { A: pincer.A, BSWS: pincer.BSWS, S: pincer.S, AP: pincer.AP, D: pincer.D },
    { A: "3", BSWS: "4+", S: "8", AP: "-2", D: "3" }
  );
});

test("second public Orks V11 roster is inspected against the pinned catalogue without forced mappings", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 21);
  assert.ok(resolution.reports.every(report => report.unit));
  assert.equal(resolution.reports.filter(report => report.ready).length, 1);
  assert.deepEqual(
    resolution.reports.filter(report => report.ready).map(report => report.unit),
    ["Zodgrod Wortsnagga"]
  );
  assert.equal(
    resolution.reports.filter(report => report.issues.some(issue => issue.code === "unit_not_found")).length,
    0,
    "All 21 ALN units should route to a catalogue unit even where model/equipment details remain blocked."
  );

  const gretchinReports = resolution.reports.filter(report => report.unit === "Gretchins avec Fouettard");
  assert.equal(gretchinReports.length, 2);
  assert.ok(gretchinReports.every(report => report.issues.some(issue => issue.code === "unresolved_models")));
  const squighogReports = resolution.reports.filter(report => report.unit === "Boyz sur Squigliers");
  assert.equal(squighogReports.length, 3);
  assert.ok(squighogReports.every(report => report.issues.some(issue => issue.code === "unresolved_models")));
  const warbossReports = resolution.reports.filter(report => report.unit === "Boss de Guerre");
  assert.equal(warbossReports.length, 3);
  assert.ok(warbossReports.every(report => report.issues.some(issue => issue.code === "unresolved_models")));
  const zodgrod = resolution.reports.find(report => report.unit === "Zodgrod Wortsnagga");
  assert.deepEqual(zodgrod.issues, []);


});
