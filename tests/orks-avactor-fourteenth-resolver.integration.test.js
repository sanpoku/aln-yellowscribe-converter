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
    fs.readFileSync(
      path.join(FIXTURES, "aln-orks-avactor-2042536-test-v11.html"),
      "utf8"
    )
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function reportFor(resolution, name, index = 0) {
  const reports = resolution.reports.filter(report => report.unit === name);
  assert.ok(reports.length > index, "Missing resolver report " + name + " #" + index);
  return reports[index];
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function hasIssue(report, code, name, reason) {
  return issueDetails(report, code).some(detail =>
    (detail.name === name || detail.sourceName === name) &&
    (!reason || detail.reason === reason)
  );
}

test("Avactor fourteenth Orks roster preserves all twenty-two cards and the exact missing catalogue root", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 22);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 90);
  assert.equal(resolution.reports.length, 22);
  assert.equal(resolution.reports.filter(report => report.matched === true).length, 19);
  assert.equal(resolution.reports.filter(report => report.matched !== true).length, 3);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 0);
  assert.equal(resolution.resolvedUnits.length, 0);

  const missing = resolution.reports
    .filter(report => report.matched !== true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(missing, [
    "Boosta-Klasta Kustom",
    "Boosta-Klasta Kustom",
    "Boosta-Klasta Kustom"
  ]);

  const wazdakka = reportFor(resolution, "Wazdakka Gutsmek");
  assert.equal(wazdakka.catalogueUnitName, "Wazdakka Gutsmek");
  assert.ok(hasIssue(
    wazdakka,
    "unmatched_equipment",
    "Masse filante et flammes d'échappement"
  ));

  const snikrot = reportFor(resolution, "Boss Snikrot");
  assert.equal(snikrot.catalogueUnitName, "Boss Snikrot");
  assert.ok(hasIssue(snikrot, "unmatched_equipment", "Kalibr'"));
  assert.ok(hasIssue(snikrot, "unmatched_equipment", "Crocs de Mork"));

  const mozrog = reportFor(resolution, "Mozrog Skragbad");
  assert.ok(issueDetails(mozrog, "unresolved_models").some(detail =>
    detail.sourceName === "Mozrog Skragbad" &&
    detail.sourceStats?.T === "8" && detail.sourceStats?.W === "8" &&
    detail.catalogueStats?.T === "9" && detail.catalogueStats?.W === "10"
  ));

  const boyz = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyz.length, 3);
  for (const report of boyz) {
    assert.ok(issueDetails(report, "unresolved_models").some(detail =>
      detail.sourceName === "Boss Nob" &&
      detail.sourceStats?.W === "2" && detail.catalogueStats?.W === "3"
    ));
    assert.ok(hasIssue(
      report,
      "unmatched_equipment",
      "Lance-rokettes",
      "ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(hasIssue(report, "unmatched_equipment", "Kikoup'"));
  }

  const trukks = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(trukks.length, 3);
  for (const report of trukks) {
    assert.equal(report.catalogueUnitName, "Trukk");
    assert.ok(hasIssue(
      report,
      "unmatched_equipment",
      "Gros fling'",
      "ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(hasIssue(
      report,
      "unmatched_equipment",
      "Roues kloutées",
      "ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(hasIssue(report, "unmatched_equipment", "Boule kikass'"));
  }

  const gretchins = reportFor(resolution, "Gretchins avec Fouettard");
  assert.equal(gretchins.catalogueUnitName, "Gretchin");
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Gretchins" &&
    detail.sourceStats?.SV === "7+" && detail.sourceStats?.OC === "2" &&
    detail.catalogueStats?.Sv === "6+" && detail.catalogueStats?.OC === "1"
  ));
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Fouettard" &&
    detail.reason === "no unique catalogue model match"
  ));

  const kommandos = resolution.reports.filter(report => report.unit === "Kommandos");
  assert.equal(kommandos.length, 2);
  for (const report of kommandos) {
    assert.ok(issueDetails(report, "unresolved_models").some(detail =>
      detail.sourceName === "Boss Nob" &&
      detail.sourceStats?.W === "2" && detail.catalogueStats?.W === "3"
    ));
    assert.ok(hasIssue(
      report,
      "unmatched_equipment",
      "Krameur",
      "ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(hasIssue(
      report,
      "unmatched_equipment",
      "Kikoup'",
      "ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(hasIssue(
      report,
      "unmatched_equipment",
      "Bélié",
      "ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(issueDetails(report, "ambiguous_equipment").some(detail =>
      detail.sourceName === "Kalibr'" && detail.candidateEntryIds?.length === 2
    ));
  }

  const squighogs = reportFor(resolution, "Boyz sur Squigliers");
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Boyz sur Squigliers" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Nob sur Squig Krazeur" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));

  const bikes = resolution.reports.filter(report => report.unit === "Motards de guerre");
  assert.equal(bikes.length, 3);
  for (const report of bikes) {
    assert.equal(report.catalogueUnitName, "Warbikers");
    for (const name of ["Dakkafling' jumelé", "Arme de corps à corps", "Gros kikoup'"]) {
      assert.ok(hasIssue(report, "unmatched_equipment", name));
    }
  }

  const wartrakks = reportFor(resolution, "Motoch'nill'");
  assert.equal(wartrakks.catalogueUnitName, "Wartrakks");
  assert.ok(issueDetails(wartrakks, "unmatched_equipment").some(detail =>
    detail.name === "Fling' kustom" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
    detail.candidateOptionNames?.includes("Kustom shoota")
  ));
  assert.ok(hasIssue(wartrakks, "unmatched_equipment", "Kikoup's"));

  const dakkarigs = resolution.reports.filter(report =>
    report.unit === "Mekadakka de gros mek"
  );
  assert.equal(dakkarigs.length, 2);
  for (const report of dakkarigs) {
    assert.equal(report.catalogueUnitName, "Big Mek Dakkarig");
    assert.ok(issueDetails(report, "unmatched_equipment").some(detail =>
      detail.name === "Canon Blitz" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Blitzkannon")
    ));
  }

  const klastas = resolution.reports.filter(report => report.unit === "Boosta-Klasta Kustom");
  assert.equal(klastas.length, 3);
  assert.ok(klastas.every(report => report.matched !== true));
  assert.ok(klastas.every(report =>
    (report.issues || []).some(issue => issue.code === "unit_not_found")
  ));

  assert.ok(resolution.reports.every(report => report.ready !== true));
});

test("Avactor full twenty-two-card roster is rejected and creates no partial ROSZ", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 22);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 0);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );
});
