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
      path.join(FIXTURES, "aln-orks-bobshink-1929690-2000-points-v11.html"),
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

test("BobShink thirteenth Orks roster preserves all eighteen catalogue routes and source blockers", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 73);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.matched === true).length, 16);
  assert.equal(resolution.reports.filter(report => report.matched !== true).length, 2);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 0);
  assert.equal(resolution.resolvedUnits.length, 0);

  const missing = resolution.reports
    .filter(report => report.matched !== true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(missing, [
    "Chariot d'guerre",
    "Gorkanaute"
  ]);

  const kariol = reportFor(resolution, "Kariol' Kichass'");
  assert.equal(kariol.matched, true,
    "The source Kill Rig label and base profile should resolve to the named catalogue candidate.");
  assert.equal(kariol.catalogueUnitName, "Kill Rig");
  assert.equal(kariol.ready, false,
    "The Lobeur Lourd and conditional Kanon kipik' differences must still block export.");
  assert.ok(hasIssue(kariol, "unmatched_equipment", "Lobeur Lourd"));
  assert.ok(!hasIssue(kariol, "unmatched_equipment", "Kanon kipik'"),
    "Keep the roster-level diagnostic scoped to the mismatches the resolver currently reports; the conditional rider remains locked by the dedicated profile test.");
  assert.ok(!hasIssue(kariol, "unmatched_equipment", "Lames de scie"),
    "BobShink's AP-2 Saw Blades profile matches the catalogue and must not be reported as a conflict.");

  const mozrog = reportFor(resolution, "Mozrog Skragbad");
  assert.equal(mozrog.catalogueUnitName, "Mozrog Skragbad");
  assert.ok(issueDetails(mozrog, "unresolved_models").some(detail =>
    detail.sourceName === "Mozrog Skragbad" &&
    detail.sourceStats?.T === "8" && detail.sourceStats?.W === "8" &&
    detail.catalogueStats?.T === "9" && detail.catalogueStats?.W === "10"
  ));
  for (const name of ["Fuzi kikogn'", "Étripeur", "Mâchoires de Gros Krok'"]) {
    assert.ok(hasIssue(mozrog, "unmatched_equipment", name));
  }

  const beastboss = reportFor(resolution, "Boss Dresseur");
  assert.equal(beastboss.catalogueUnitName, "Beastboss");
  assert.ok(issueDetails(beastboss, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Dresseur" &&
    detail.sourceStats?.T === "5" && detail.catalogueStats?.T === "6"
  ));
  for (const name of ["Fling'", "Kikoup' de Dresseur", "Pince d'Alpagueur"]) {
    assert.ok(hasIssue(beastboss, "unmatched_equipment", name));
  }

  const megaMek = reportFor(resolution, "Gros Mek en Méga-armure");
  assert.equal(megaMek.catalogueUnitName, "Big Mek in Mega Armour");
  assert.ok(hasIssue(megaMek, "unmatched_equipment", "Méga-klateur kustom"));
  assert.ok(hasIssue(megaMek, "unmatched_equipment", "Pince énergetik'"));

  const mek = reportFor(resolution, "Mek");
  assert.equal(mek.catalogueUnitName, "Mek");
  assert.ok(issueDetails(mek, "unmatched_equipment").some(detail =>
    detail.name === "Méga kalibr' kustom" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
    detail.candidateOptionNames?.includes("Kustom Mega-Slugga")
  ));
  assert.ok(issueDetails(mek, "unmatched_equipment").some(detail =>
    detail.name === "Klé à molett’" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
    detail.candidateOptionNames?.includes("Mek's Toolz")
  ));

  const boyz = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyz.length, 2);
  for (const report of boyz) {
    assert.ok(issueDetails(report, "unresolved_models").some(detail =>
      detail.sourceName === "Boss Nob" &&
      detail.sourceStats?.W === "2" && detail.catalogueStats?.W === "3"
    ));
    assert.ok(issueDetails(report, "unmatched_equipment").some(detail =>
      detail.reason === "model-specific ALN equipment has no unique catalogue model match"
    ));
    assert.ok(hasIssue(report, "unmatched_equipment", "Kikoup'"));
  }

  const snagga = resolution.reports.filter(report => report.unit === "Boyz Alpagueurs");
  assert.equal(snagga.length, 2);
  for (const report of snagga) {
    assert.ok(issueDetails(report, "unresolved_models").some(detail =>
      detail.sourceName === "Nob Alpagueur" &&
      detail.reason === "no unique catalogue model match"
    ));
    assert.ok(issueDetails(report, "unmatched_equipment").some(detail =>
      detail.reason === "model-specific ALN equipment has no unique catalogue model match"
    ));
    assert.ok(hasIssue(report, "unmatched_equipment", "Kikoup'"));
  }

  const gretchins = reportFor(resolution, "Gretchins");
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
  for (const name of ["Pétoire grot", "Arme de corps à corps"]) {
    assert.ok(hasIssue(gretchins, "unmatched_equipment", name));
  }

  const meganobz = reportFor(resolution, "Méganobz");
  assert.equal(meganobz.catalogueUnitName, "Meganobz");
  assert.ok(hasIssue(meganobz, "unmatched_equipment", "Fling' kustom"));
  assert.ok(issueDetails(meganobz, "unmatched_equipment").some(detail =>
    detail.name === "Pince énergetik'" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
    detail.candidateOptionNames?.includes("Power Klaw")
  ));

  const squighogs = reportFor(resolution, "Boyz sur Squigliers");
  assert.equal(squighogs.catalogueUnitName, "Squighog Boyz");
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Boyz sur Squigliers" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Nob sur Squig Krazeur" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));
  for (const name of [
    "Armes de grot de selle",
    "Kipik'",
    "Mâchoires de Squiglier",
    "Squig-bombe"
  ]) {
    assert.ok(hasIssue(squighogs, "unmatched_equipment", name));
  }

  const kans = reportFor(resolution, "Boit'kitu");
  assert.equal(kans.catalogueUnitName, "Killa Kans");
  assert.ok(issueDetails(kans, "unresolved_models").some(detail =>
    detail.sourceName === "Boit'kitu" &&
    detail.sourceStats?.M === "6" && detail.sourceStats?.T === "6" &&
    detail.catalogueStats?.M === "8\"" && detail.catalogueStats?.T === "7"
  ));
  assert.ok(hasIssue(kans, "unmatched_equipment", "Fling' de Boit'"));
  assert.ok(hasIssue(kans, "unmatched_equipment", "Pince de Boit'"));

  const dreads = resolution.reports.filter(report => report.unit === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  for (const dread of dreads) {
    assert.equal(dread.catalogueUnitName, "Deff Dread");
    assert.ok(issueDetails(dread, "unmatched_equipment").some(detail =>
      detail.name === "Pince de dread" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Dread Klaws")
    ));
    assert.ok(hasIssue(dread, "unmatched_equipment", "Pieds kikraz’"));
  }

  const kopters = reportFor(resolution, "Kopters d'la Mort");
  assert.equal(kopters.catalogueUnitName, "Deffkoptas");
  assert.ok(issueDetails(kopters, "unmatched_equipment").some(detail =>
    detail.name === "Rokettes de kopter" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));
  assert.ok(issueDetails(kopters, "unmatched_equipment").some(detail =>
    detail.name === "Lames kitourn'" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));
  assert.ok(issueDetails(kopters, "ambiguous_equipment").some(detail =>
    detail.sourceName === "Kalibr'" && detail.candidateEntryIds?.length === 2
  ));

  assert.ok(resolution.reports.every(report => report.ready !== true));
});

test("BobShink complete eighteen-card roster is rejected and creates no partial ROSZ", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 18);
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
