const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { findCatalogueEntry } = require("../catalogue-resolver");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const ULTRAMARINES = path.join(FIXTURES, "ultramarines-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-ultramarines-maxime6juninho-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(ULTRAMARINES, "Imperium - Ultramarines.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        ULTRAMARINES,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function reportFor(reports, unitName, index = 0) {
  const matches = reports.filter(item => item.unit === unitName);
  const report = matches[index];
  assert.ok(report, "Missing Ultramarines report for " + unitName + " (#" + index + ")");
  return report;
}

function issueFor(report, code) {
  return (report.issues || []).find(issue => issue.code === code);
}

function issueDetails(report, code) {
  return (report.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || [])
    .map(detail => typeof detail === "string" ? detail : detail?.name || JSON.stringify(detail));
}

function catalogueEntry(pack, entryId) {
  const entry = findCatalogueEntry(
    [pack.rootCatalogue, ...pack.catalogues],
    entryId
  );
  assert.ok(entry, "Missing pinned catalogue entry " + entryId);
  return entry;
}

function catalogueProfile(pack, entryId, profileName, typeName) {
  const entry = catalogueEntry(pack, entryId);
  const profile = (entry.profiles || []).find(item =>
    item.name === profileName && (!typeName || item.typeName === typeName)
  );
  assert.ok(
    profile,
    "Missing catalogue profile " + profileName + " (" + (typeName || "any type") + ") in " + entryId
  );
  return profile.characteristics;
}

test("Ultramarines V11 roster resolves five of eleven cards and preserves six blockers", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const allCatalogues = [pack.rootCatalogue, ...pack.catalogues];

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 11);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    43
  );
  assert.equal(resolution.reports.length, 11);
  assert.equal(pack.rootCatalogue.id, "4029-9237-e8db-af55");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

  assert.equal(resolution.reports.filter(report => report.matched).length, 11);
  assert.equal(resolution.reports.filter(report => report.ready).length, 5);
  assert.equal(resolution.resolvedUnits.length, 5);
  assert.equal(resolution.ready, false);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(readyNames, [
    "[UM] Marneus Calgar",
    "Dreadnought Redemptor",
    "Escouade Incursor",
    "Escouade Incursor",
    "Escouade de Vétérans Gardelames"
  ].sort());

  const guilliman = reportFor(resolution.reports, "[UM] Roboute Guilliman");
  assert.equal(guilliman.catalogueUnitName, "Roboute Guilliman");
  assert.equal(guilliman.ready, false);
  assert.ok(issueFor(guilliman, "unmatched_equipment"));
  assert.ok(issueDetails(guilliman, "unmatched_equipment").includes("Main de Domination"));
  const sourceGuilliman = parsed.units.find(unit =>
    unit.name === "[UM] Roboute Guilliman"
  );
  const sourceHand = sourceGuilliman.weapons.find(weapon =>
    weapon.name === "Main de Domination - Tir"
  );
  const catalogueHand = catalogueProfile(
    pack,
    "b5b2-5c6-e593-69a7",
    "➤ Hand of Dominion",
    "Ranged Weapons"
  );
  assert.deepEqual(
    [sourceHand.Range, sourceHand.A, sourceHand.BSWS, sourceHand.S, sourceHand.AP, sourceHand.D],
    ["30", "4", "2+", "6", "-2", "2"]
  );
  assert.deepEqual(
    [catalogueHand.Range, catalogueHand.A, catalogueHand.BS, catalogueHand.S, catalogueHand.AP, catalogueHand.D],
    ['36"', "4", "2+", "6", "-2", "2"]
  );

  const assaultTerminators = reportFor(
    resolution.reports,
    "Escouade d'Assaut Terminator"
  );
  assert.equal(assaultTerminators.ready, false);
  assert.ok(issueFor(assaultTerminators, "unresolved_models"));
  assert.ok(issueFor(assaultTerminators, "catalogue_constraints_or_warnings"));
  const sourceAssaultTerminator = parsed.units.find(unit =>
    unit.name === "Escouade d'Assaut Terminator"
  );
  assert.equal(sourceAssaultTerminator.stats.W, "4");
  const catalogueTerminator = catalogueProfile(
    pack,
    "0b74-6b9c-bee7-2a5e",
    "Terminator",
    "Unit"
  );
  assert.equal(catalogueTerminator.W, "3");

  const sternguard = reportFor(
    resolution.reports,
    "Escouade de Vétérans d'Appui"
  );
  assert.equal(sternguard.ready, false);
  assert.ok(issueFor(sternguard, "ambiguous_equipment"));
  assert.ok(issueFor(sternguard, "catalogue_constraints_or_warnings"));
  assert.equal(
    issueDetails(sternguard, "unmatched_equipment").includes("Arme à feu d'artificier"),
    false
  );
  const sourceArtificerProfiles = parsed.units.find(unit =>
    unit.name === "Escouade de Vétérans d'Appui"
  ).weapons.filter(weapon => weapon.name.startsWith("Arme à feu d'artificier -"));
  assert.equal(sourceArtificerProfiles.length, 3);
  const catalogueArtificerProfiles = catalogueEntry(
    pack,
    "874a-4375-dbc3-b412"
  ).profiles.filter(profile =>
    profile.name.startsWith("➤ Artificer Firearm -")
  );
  assert.equal(catalogueArtificerProfiles.length, 3);

  const bladeguard = reportFor(
    resolution.reports,
    "Escouade de Vétérans Gardelames"
  );
  assert.equal(bladeguard.ready, true);
  assert.equal(
    bladeguard.models.reduce((sum, model) => sum + model.count, 0),
    3
  );

  const eradicators = reportFor(
    resolution.reports,
    "Escouade Eradicator avec fusils fuseurs"
  );
  assert.equal(eradicators.ready, false);
  assert.ok(issueFor(eradicators, "unmatched_equipment"));
  const sourceEradicators = parsed.units.find(unit =>
    unit.name === "Escouade Eradicator avec fusils fuseurs"
  );
  const sourceMeltaRifle = sourceEradicators.weapons.find(weapon =>
    weapon.name === "Fusil fuseur"
  );
  const catalogueMeltaRifle = catalogueProfile(
    pack,
    "a192-05be-98a9-5e47",
    "➤ Melta Rifle",
    "Ranged Weapons"
  );
  assert.deepEqual(
    [sourceMeltaRifle.Range, sourceMeltaRifle.A, sourceMeltaRifle.BSWS, sourceMeltaRifle.S, sourceMeltaRifle.AP, sourceMeltaRifle.D],
    ["18", "1", "3+", "9", "-4", "D6"]
  );
  assert.deepEqual(
    [catalogueMeltaRifle.Range, catalogueMeltaRifle.A, catalogueMeltaRifle.BS, catalogueMeltaRifle.S, catalogueMeltaRifle.AP, catalogueMeltaRifle.D],
    ['18"', "1", "3+", "10", "-3", "D3+2"]
  );

  const incursors = resolution.reports.filter(report =>
    report.unit === "Escouade Incursor"
  );
  assert.equal(incursors.length, 2);
  assert.ok(incursors.every(report => report.ready));

  const terminators = reportFor(resolution.reports, "Escouade Terminator");
  assert.equal(terminators.ready, false);
  assert.ok(issueFor(terminators, "unresolved_models"));
  assert.ok(issueFor(terminators, "catalogue_constraints_or_warnings"));
  const sourceTerminator = parsed.units.find(unit =>
    unit.name === "Escouade Terminator"
  );
  const sourceAssaultCannon = sourceTerminator.weapons.find(weapon =>
    weapon.name === "Canon d'assaut"
  );
  const catalogueAssaultCannon = catalogueProfile(
    pack,
    "2de6-ff2-dc37-b20d",
    "Assault Cannon",
    "Ranged Weapons"
  );
  assert.deepEqual(
    [sourceAssaultCannon.Range, sourceAssaultCannon.A, sourceAssaultCannon.S, sourceAssaultCannon.AP, sourceAssaultCannon.D],
    ["24", "6", "6", "0", "1"]
  );
  assert.deepEqual(
    [catalogueAssaultCannon.Range, catalogueAssaultCannon.A, catalogueAssaultCannon.S, catalogueAssaultCannon.AP, catalogueAssaultCannon.D],
    ['24"', "6", "6", "-2", "1"]
  );

  const brutalis = reportFor(resolution.reports, "Dreadnought Brutalis");
  assert.equal(brutalis.ready, false);
  assert.ok(issueFor(brutalis, "unmatched_equipment"));
  const sourceBrutalis = parsed.units.find(unit =>
    unit.name === "Dreadnought Brutalis"
  );
  const sourceIcarus = sourceBrutalis.weapons.find(weapon =>
    weapon.name === "Mitrailleuse Ironhail Icarus jumelée"
  );
  const catalogueIcarus = catalogueProfile(
    pack,
    "4290-63bb-ab92-09e6",
    "Twin Icarus Ironhail Heavy Stubber",
    "Ranged Weapons"
  );
  assert.deepEqual(
    [sourceIcarus.Range, sourceIcarus.A, sourceIcarus.BSWS, sourceIcarus.S, sourceIcarus.AP, sourceIcarus.D],
    ["36", "3", "3+", "4", "0", "1"]
  );
  assert.deepEqual(
    [catalogueIcarus.Range, catalogueIcarus.A, catalogueIcarus.BS, catalogueIcarus.S, catalogueIcarus.AP, catalogueIcarus.D],
    ['36"', "3", "3+", "4", "-1", "1"]
  );

  const redemptor = reportFor(resolution.reports, "Dreadnought Redemptor");
  assert.equal(redemptor.ready, true);
  assert.equal(
    redemptor.models.reduce((sum, model) => sum + model.count, 0),
    1
  );
});

test("Ultramarines ROSZ export rejects the full roster but serializes the five verified cards", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 5);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 6);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  assert.equal(files[0].name, archive.filename.replace(/\.rosz$/i, ".ros"));

  const xml = await files[0].async("string");
  assert.ok(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
    "the ROS document must begin with a valid XML declaration and whitespace"
  );
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);

  const $ = cheerio.load(xml, { xmlMode: true });
  const topLevelSelections = $("force > selections > selection");
  const exportedUnitNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedUnitNames, [
    "Bladeguard Veteran Squad",
    "Incursor Squad",
    "Incursor Squad",
    "Marneus Calgar",
    "Redemptor Dreadnought"
  ].sort());
});
