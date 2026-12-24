const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { getDefaultFactionAliases } = require("../faction-aliases");
const { buildCatalogueEntryIndex, resolveTopLevelEntry, resolveModelEntries } = require("../catalogue-resolver");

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
  assert.equal(grotProfile.stats.OC, "2");

  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "orks");
});

test("Orks Gretchin and Runtherd profiles preserve the current catalogue composition blocker", () => {
  const parsed = loadList();
  const pack = loadPack();
  const sourceUnit = parsed.units.find(unit =>
    unit.name === "Gretchins avec Fouettard" && unit.models === 11
  );
  assert.ok(sourceUnit);

  const sourceGretchin = sourceUnit.modelBreakdown.find(model => model.name === "Gretchins");
  const sourceRuntherd = sourceUnit.modelBreakdown.find(model => model.name === "Fouettard");
  assert.ok(sourceGretchin);
  assert.ok(sourceRuntherd);
  assert.deepEqual(
    { M: sourceGretchin.stats.M, T: sourceGretchin.stats.T, SV: sourceGretchin.stats.SV, W: sourceGretchin.stats.W, LD: sourceGretchin.stats.LD, OC: sourceGretchin.stats.OC },
    { M: "6", T: "2", SV: "7+", W: "1", LD: "8+", OC: "2" }
  );
  assert.deepEqual(
    { M: sourceRuntherd.stats.M, T: sourceRuntherd.stats.T, SV: sourceRuntherd.stats.SV, W: sourceRuntherd.stats.W, LD: sourceRuntherd.stats.LD, OC: sourceRuntherd.stats.OC },
    { M: "6", T: "5", SV: "5+", W: "2", LD: "7+", OC: "1" }
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const entry = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Gretchin",
    sourceUnit,
    [pack.rootCatalogue],
    entryIndex
  );
  assert.ok(entry);
  assert.equal(entry.target.id, "de8f-24f9-c543-92b7");

  const gretchinProfile = entry.target.profiles.find(profile =>
    profile.name === "Gretchin" && profile.typeName === "Unit"
  );
  const runtherdProfile = entry.target.profiles.find(profile =>
    profile.name === "Runtherd" && profile.typeName === "Unit"
  );
  assert.ok(gretchinProfile);
  assert.ok(runtherdProfile);
  assert.deepEqual(
    Object.fromEntries(["M", "T", "Sv", "W", "LD", "OC"].map(key => [key, gretchinProfile.characteristics[key]])),
    { M: "6\"", T: "2", Sv: "6+", W: "1", LD: "8+", OC: "1" }
  );
  assert.deepEqual(
    Object.fromEntries(["M", "T", "Sv", "W", "LD", "OC"].map(key => [key, runtherdProfile.characteristics[key]])),
    { M: "6\"", T: "5", Sv: "5+", W: "2", LD: "7+", OC: "1" }
  );

  const catalogueModels = resolveModelEntries(entry.entryId, entry.target, catalogueContext, entryIndex);
  assert.deepEqual(
    catalogueModels.map(model => model.name),
    ["Gretchin"],
    "The Gretchin unit's selectable Models group contains Gretchin, not a separate Runtherd model."
  );
  assert.notEqual(sourceGretchin.stats.SV, gretchinProfile.characteristics.Sv);
  assert.notEqual(sourceGretchin.stats.OC, gretchinProfile.characteristics.OC);
  assert.equal(sourceRuntherd.stats.W, runtherdProfile.characteristics.W);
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

test("Orks Trukk weapon candidates remain blocked when ALN and catalogue profiles differ", () => {
  const parsed = loadList();
  const pack = loadPack();
  const trukk = parsed.units.find(unit => unit.name === "Kamion");
  assert.ok(trukk);

  const sourceBigShoota = trukk.weapons.find(weapon => weapon.name === "Gros fling'");
  const sourceSpikedRam = trukk.weapons.find(weapon => weapon.name === "Roues kloutées");
  assert.ok(sourceBigShoota);
  assert.ok(sourceSpikedRam);
  assert.deepEqual(
    { A: sourceBigShoota.A, BSWS: sourceBigShoota.BSWS, S: sourceBigShoota.S, AP: sourceBigShoota.AP, D: sourceBigShoota.D },
    { A: "3", BSWS: "5+", S: "5", AP: "0", D: "1" }
  );
  assert.deepEqual(
    { A: sourceSpikedRam.A, BSWS: sourceSpikedRam.BSWS, S: sourceSpikedRam.S, AP: sourceSpikedRam.AP, D: sourceSpikedRam.D },
    { A: "3", BSWS: "4+", S: "6", AP: "0", D: "1" }
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const dualBigShoota = entryIndex.get("612a-fc1d-ef71-3d5b");
  const spikedRam = entryIndex.get("fc82-5e42-1496-1b05");
  assert.equal(dualBigShoota?.name, "Dual Big Shoota");
  assert.equal(spikedRam?.name, "Spiked Ram");
  const rangedProfile = dualBigShoota.profiles.find(profile => profile.typeName === "Ranged Weapons");
  const meleeProfile = spikedRam.profiles.find(profile => profile.typeName === "Melee Weapons");
  assert.ok(rangedProfile);
  assert.ok(meleeProfile);
  assert.deepEqual(
    Object.fromEntries(["A", "BS", "S", "AP", "D"].map(key => [key, rangedProfile.characteristics[key]])),
    { A: "6", BS: "5+", S: "5", AP: "0", D: "1" }
  );
  assert.deepEqual(
    Object.fromEntries(["A", "WS", "S", "AP", "D"].map(key => [key, meleeProfile.characteristics[key]])),
    { A: "3", WS: "3+", S: "6", AP: "0", D: "1" }
  );

  // The ranged catalogue option aggregates two Big Shootas; the ALN row is per-gun.
  // The melee option differs in WS. Neither row is an exact profile match.
  assert.notEqual(sourceBigShoota.A, rangedProfile.characteristics.A);
  assert.notEqual(sourceSpikedRam.BSWS, meleeProfile.characteristics.WS);

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const kamionReports = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(kamionReports.length, 3);
  assert.ok(kamionReports.every(report => !report.ready));
  assert.ok(kamionReports.every(report => report.issues.some(issue => issue.code === "unmatched_equipment")));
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
