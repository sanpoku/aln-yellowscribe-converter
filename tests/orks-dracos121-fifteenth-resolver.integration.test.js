const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { getSupportedFactions } = require("../catalogue-source");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");
const CHAOS_KNIGHTS = path.join(FIXTURES, "chaos-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-orks-dracos121-1879969-meks-mixed-faction.html")
  );
}

function makePack(rootXml, gameSystemXml, libraryXmls = []) {
  const pack = parseCataloguePack({
    rootXml,
    libraryXmls,
    gameSystemXml
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function loadMixedPacks() {
  const gameSystem = readFixture(ORKS, "Warhammer 40,000.gst");
  const orks = makePack(
    readFixture(ORKS, "Orks.cat"),
    gameSystem
  );
  const chaosKnights = makePack(
    readFixture(CHAOS_KNIGHTS, "Chaos - Chaos Knights.cat"),
    gameSystem,
    [readFixture(CHAOS_KNIGHTS, "Chaos - Chaos Knights Library.cat")]
  );

  return {
    Orks: {
      pack: orks,
      summary: { catalogue: { name: orks.rootCatalogue.name } }
    },
    "Chaos Knights": {
      pack: chaosKnights,
      summary: { catalogue: { name: chaosKnights.rootCatalogue.name } }
    }
  };
}

async function resolveMixedList(parsed) {
  const packs = loadMixedPacks();
  const supported = getSupportedFactions().filter(faction =>
    ["orks", "chaos-knights"].includes(faction.id)
  );

  return resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
}

function reportFor(reports, name, index = 0) {
  const matches = reports.filter(report => report.unit === name);
  assert.ok(matches.length > index, "Missing resolver report " + name + " #" + index);
  return matches[index];
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

test("Dracos121 mixed roster routes Orks and Chaos Knights to their own catalogue roots and preserves exact blockers", async () => {
  const parsed = loadList();
  const resolution = await resolveMixedList(parsed);

  assert.equal(parsed.points, 3035);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.equal(resolution.reports.length, 19);
  assert.deepEqual(
    resolution.selectedFactions.map(faction => faction.id).sort(),
    ["chaos-knights", "orks"]
  );
  assert.deepEqual(
    resolution.groups.map(group => [
      group.faction.id,
      group.resolution.reports.length
    ]).sort((a, b) => a[0].localeCompare(b[0])),
    [["chaos-knights", 1], ["orks", 18]]
  );

  const orksReports = resolution.reports.filter(report => report.factionId === "orks");
  const knightReports = resolution.reports.filter(report => report.factionId === "chaos-knights");
  assert.equal(orksReports.length, 18);
  assert.equal(knightReports.length, 1);
  assert.ok(orksReports.every(report => report.routingMethod === "unit_keyword"));
  assert.deepEqual(
    resolution.reports.map(report => report.sourceIndex),
    Array.from({ length: 19 }, (_, index) => index)
  );

  const knight = reportFor(resolution.reports, "Chevalier Tyran");
  assert.equal(knight.factionId, "chaos-knights");
  assert.equal(knight.routingMethod, "unit_keyword");
  assert.equal(knight.matched, false,
    "The French source label has no exact Knight Tyrant alias and must not be assigned to the Orks root.");
  assert.ok(knight.issues.some(issue => issue.code === "unit_not_found"));

  const orksNotFound = orksReports
    .filter(report => report.matched !== true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(orksNotFound, ["Gorkanaute", "Kariol' Kichass'"]);
  assert.equal(orksReports.filter(report => report.matched === true).length, 16);

  const orksResolution = { reports: orksReports };
  const ghaz = reportFor(orksResolution.reports, "Ghazghkull Thraka");
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Ghazghkull Thraka" &&
    detail.sourceStats?.T === "6" && detail.sourceStats?.W === "10" &&
    detail.catalogueStats?.T === "10" && detail.catalogueStats?.W === "16"
  ));
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Makari" &&
    detail.reason === "no unique catalogue model match"
  ));

  const bossDresseur = reportFor(orksResolution.reports, "Boss Dresseur");
  assert.ok(issueDetails(bossDresseur, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Dresseur" &&
    detail.sourceStats?.T === "5" && detail.catalogueStats?.T === "6"
  ));

  const meks = orksReports.filter(report => report.unit === "Mek");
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

  const boyz = reportFor(orksReports, "Boyz");
  assert.ok(issueDetails(boyz, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Nob" &&
    detail.sourceStats?.W === "2" && detail.catalogueStats?.W === "3"
  ));

  const gretchins = reportFor(orksReports, "Gretchins");
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Gretchins" &&
    detail.sourceStats?.SV === "7+" && detail.sourceStats?.OC === "2" &&
    detail.catalogueStats?.Sv === "6+" && detail.catalogueStats?.OC === "1"
  ));
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Fouettard" &&
    detail.reason === "no unique catalogue model match"
  ));

  const squighogs = reportFor(orksReports, "Boyz sur Squigliers");
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Boyz sur Squigliers" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));

  const kans = reportFor(orksReports, "Boit'kitu");
  assert.ok(issueDetails(kans, "unresolved_models").some(detail =>
    detail.sourceName === "Boit'kitu" &&
    detail.sourceStats?.M === "6" && detail.sourceStats?.T === "6" &&
    detail.catalogueStats?.M === "6\\\"" && detail.catalogueStats?.T === "7"
  ));

  const dreads = orksReports.filter(report => report.unit === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  assert.ok(issueDetails(dreads[0], "unmatched_equipment").some(detail =>
    detail.name === "Méga-klateur kustom" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));
  assert.ok(issueDetails(dreads[1], "unmatched_equipment").some(detail =>
    detail.name === "Pince de dread" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));

  const morkanaut = reportFor(orksReports, "Morkanaute");
  assert.equal(morkanaut.catalogueUnitName, "Morkanaut");
  assert.ok(issueDetails(morkanaut, "unresolved_models").some(detail =>
    detail.sourceName === "Morkanaute" &&
    detail.sourceStats?.M === "8" && detail.sourceStats?.SV === "3+/5++" &&
    detail.catalogueStats?.M === "9\\\"" && detail.catalogueStats?.Sv === "2+"
  ));

  assert.ok(resolution.reports.every(report => report.ready !== true));
  assert.equal(resolution.ready, false);
  assert.equal(resolution.forces.length, 0);

  const orksGroup = resolution.groups.find(group => group.faction.id === "orks");
  const knightsGroup = resolution.groups.find(group => group.faction.id === "chaos-knights");
  assert.equal(orksGroup.imported.pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(orksGroup.imported.pack.rootCatalogue.revision, "10602");
  assert.equal(knightsGroup.imported.pack.rootCatalogue.id, "46d8-abc8-ef3a-9f85");
  assert.equal(knightsGroup.imported.pack.rootCatalogue.revision, "10602");
});

test("Dracos121 complete mixed-faction roster is rejected by the multi-catalogue export gate", async () => {
  const parsed = loadList();
  const resolution = await resolveMixedList(parsed);

  assert.equal(parsed.points, 3035);
  assert.equal(parsed.units.length, 19);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.forces.length, 0);
  assert.equal(resolution.reports.length, 19);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );
});
