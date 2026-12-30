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
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

test("Killmut third Orks roster resolves exact translated weapon profiles without bypassing exclusive choices", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);

  for (const unitName of ["Ghazghkull Thraka", "Gretchins", "Chariot d'guerre"]) {
    const report = resolution.reports.find(item => item.unit === unitName);
    assert.ok(report, "Missing " + unitName + " resolver report");
    assert.equal(report.ready, true, unitName + " should retain its fully verified loadout");
    assert.deepEqual(report.issues, []);
  }

  const wazdakka = resolution.reports.find(report => report.unit === "Wazdakka Gutsmek");
  assert.ok(wazdakka);
  assert.equal(wazdakka.ready, true);
  assert.deepEqual(wazdakka.issues, []);
  assert.ok(
    wazdakka.models.some(model =>
      model.equipment.some(item => item.name === "Grabba dragga")
    ),
    "The two exact Chop’-traîne profiles should select the required Grabba dragga catalogue option."
  );

  const bikeReports = resolution.reports.filter(report => report.unit === "Motards de guerre");
  assert.equal(bikeReports.length, 2);
  for (const report of bikeReports) {
    assert.ok(
      !issueDetails(report, "unmatched_equipment").some(detail =>
        detail.name === "Double Kombi-rokette"
      ),
      "Both source firing modes of Double Kombi-rokette should resolve to Dual Kombi-rokkit."
    );
    assert.ok(
      report.models.some(model =>
        model.equipment.some(item => item.name === "Dual Kombi-rokkit")
      ),
      "The Biker Nob loadout should retain the profile-verified Dual Kombi-rokkit selection."
    );
  }

  const gunwagon = resolution.reports.find(report => report.unit === "Kanonnière");
  assert.ok(gunwagon);
  assert.equal(gunwagon.ready, false);
  assert.ok(
    gunwagon.models.some(model =>
      model.name === "Gunwagon" &&
      model.equipment.some(item => item.name === "Kannon") &&
      model.equipment.some(item => item.name === "Zzap gun")
    ),
    "The source Kannon and Zzap gun names should be exposed as exact catalogue candidates."
  );
  assert.ok(
    !issueDetails(gunwagon, "unmatched_equipment").some(detail => detail.name === "Kanon"),
    "Kanon is a profile-exact candidate for Kannon, not an unknown weapon."
  );
  const exclusivityWarnings = (gunwagon.issues || [])
    .filter(issue => issue.code === "catalogue_constraints_or_warnings")
    .flatMap(issue => issue.details || []);
  assert.ok(
    exclusivityWarnings.some(warning => /Wargear 5.*max 1/i.test(warning)),
    "Kannon and Zzap gun are mutually exclusive in the Gunwagon Wargear 5 group."
  );

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );
});
