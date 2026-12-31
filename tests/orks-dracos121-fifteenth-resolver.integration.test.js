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
      path.join(FIXTURES, "aln-orks-dracos121-1879969-meks-mixed-faction.html"),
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

test("Dracos121 mixed-faction resolver only checks the Orks force and keeps the Chaos Knight separate", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 3035);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.equal(resolution.reports.length, 19);
  assert.equal(resolution.reports.filter(report => report.matched === true).length, 16);
  assert.equal(resolution.reports.filter(report => report.matched !== true).length, 3);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 0);
  assert.equal(resolution.resolvedUnits.length, 0);

  const chaosKnight = parsed.units.find(unit => unit.name === "Chevalier Tyran");
  assert.ok(chaosKnight);
  assert.deepEqual(chaosKnight.factionKeywords, ["Chevaliers du Chaos"]);

  const chaosReport = reportFor(resolution, "Chevalier Tyran");
  assert.notEqual(chaosReport.ready, true);
  assert.ok((chaosReport.issues || []).some(issue => issue.code === "unit_not_found"),
    "Chevalier Tyran is not an Orks catalogue miss; it belongs to a separate Chaos Knights faction root.");

  const orksWithoutRoots = resolution.reports
    .filter(report => report.matched !== true)
    .filter(report => report.unit !== "Chevalier Tyran")
    .map(report => report.unit)
    .sort();
  assert.deepEqual(orksWithoutRoots, ["Gorkanaute", "Kariol' Kichass'"]);

  const ghaz = reportFor(resolution, "Ghazghkull Thraka");
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Ghazghkull Thraka" &&
    detail.sourceStats?.T === "6" && detail.sourceStats?.W === "10" &&
    detail.catalogueStats?.T === "10" && detail.catalogueStats?.W === "16"
  ));
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Makari" &&
    detail.reason === "no unique catalogue model match"
  ));

  const bossDresseur = reportFor(resolution, "Boss Dresseur");
  assert.ok(issueDetails(bossDresseur, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Dresseur" &&
    detail.sourceStats?.T === "5" && detail.catalogueStats?.T === "6"
  ));

  const meks = resolution.reports.filter(report => report.unit === "Mek");
  assert.equal(meks.length, 3);
  for (const mek of meks) {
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
  }

  const boyz = reportFor(resolution, "Boyz");
  assert.ok(issueDetails(boyz, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Nob" &&
    detail.sourceStats?.W === "2" && detail.catalogueStats?.W === "3"
  ));

  const gretchins = reportFor(resolution, "Gretchins");
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Gretchins" &&
    detail.sourceStats?.SV === "7+" && detail.sourceStats?.OC === "2" &&
    detail.catalogueStats?.Sv === "6+" && detail.catalogueStats?.OC === "1"
  ));
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Fouettard" &&
    detail.reason === "no unique catalogue model match"
  ));

  const squighogs = reportFor(resolution, "Boyz sur Squigliers");
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Boyz sur Squigliers" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));

  const kans = reportFor(resolution, "Boit'kitu");
  assert.ok(issueDetails(kans, "unresolved_models").some(detail =>
    detail.sourceName === "Boit'kitu" &&
    detail.sourceStats?.M === "6" && detail.sourceStats?.T === "6" &&
    detail.catalogueStats?.M === "8\"" && detail.catalogueStats?.T === "7"
  ));

  const dreads = resolution.reports.filter(report => report.unit === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  assert.ok(issueDetails(dreads[0], "unmatched_equipment").some(detail =>
    detail.name === "Méga-klateur kustom" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));
  assert.ok(issueDetails(dreads[1], "unmatched_equipment").some(detail =>
    detail.name === "Pince de dread" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));

  const morkanaut = reportFor(resolution, "Morkanaute");
  assert.equal(morkanaut.catalogueUnitName, "Morkanaut");
  assert.ok(issueDetails(morkanaut, "unresolved_models").some(detail =>
    detail.sourceName === "Morkanaute" &&
    detail.sourceStats?.M === "8" && detail.sourceStats?.SV === "3+/5++" &&
    detail.catalogueStats?.M === "9\"" && detail.catalogueStats?.Sv === "2+"
  ));

  assert.ok(resolution.reports.every(report => report.ready !== true));
});

test("Dracos121 complete mixed-faction roster is rejected by an Orks-only resolver", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 3035);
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
