const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { findCatalogueEntry } = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const SALAMANDERS = path.join(FIXTURES, "salamanders-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-salamanders-thurim-greenlight-v11.html")
  );
}


function reportFor(reports, unitName, index = 0) {
  const matches = reports.filter(item => item.unit === unitName);
  const report = matches[index];
  assert.ok(report, "Missing Salamanders report for " + unitName + " (#" + index + ")");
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

function catalogueWeapon(pack, entryId, profileName) {
  const entry = findCatalogueEntry(
    [pack.rootCatalogue, ...pack.catalogues],
    entryId
  );
  assert.ok(entry, "Missing pinned catalogue entry " + entryId);
  const profile = (entry.profiles || []).find(item => item.name === profileName);
  assert.ok(profile, "Missing profile " + profileName + " in " + entryId);
  return profile.characteristics;
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SALAMANDERS, "Imperium - Salamanders.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        SALAMANDERS,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Salamanders V11 roster is inspected against the pinned chapter/shared catalogue pack", t => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 17);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    48
  );
  assert.equal(resolution.reports.length, 17);
  assert.equal(pack.rootCatalogue.id, "2261-79a5-19d9-1668");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

  t.diagnostic(JSON.stringify({
    catalogue: {
      id: pack.rootCatalogue.id,
      name: pack.rootCatalogue.name,
      revision: pack.rootCatalogue.revision
    },
    sharedCatalogue: {
      id: pack.catalogues[0]?.id,
      name: pack.catalogues[0]?.name
    },
    parsedUnits: parsed.units.map(unit => ({
      name: unit.name,
      sourceName: unit.sourceName,
      models: unit.models,
      stats: unit.stats,
      factionKeywords: unit.factionKeywords,
      modelBreakdown: unit.modelBreakdown,
      modelEquipment: unit.modelEquipment,
      weapons: unit.weapons,
      equipmentItems: unit.equipmentItems
    })),
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      models: (report.models || []).map(model => ({
        name: model.name,
        count: model.count,
        equipment: (model.equipment || []).map(item => item.name)
      })),
      issues: (report.issues || []).map(issue => ({
        code: issue.code,
        details: (issue.details || []).map(detail => detail.name || detail),
        message: issue.message
      }))
    }))
  }, null, 2));


  // The source roster is intentionally not considered exportable merely
  // because its French labels can be routed to the correct chapter catalogue.
  assert.equal(resolution.reports.filter(report => report.matched).length, 16);
  assert.equal(resolution.reports.filter(report => report.ready).length, 0);
  assert.equal(resolution.resolvedUnits.length, 0);
  assert.equal(resolution.ready, false);

  const infernusCards = resolution.reports.filter(report =>
    report.unit === "Escouade Infernus"
  );
  assert.equal(infernusCards.length, 2);
  assert.ok(infernusCards.every(report => report.matched && !report.ready));
  assert.ok(infernusCards.every(report =>
    issueFor(report, "unresolved_models") &&
    issueFor(report, "unmatched_equipment")
  ));

  const vulkan = reportFor(resolution.reports, "[SA] Vulkan He'stan");
  assert.equal(vulkan.catalogueUnitName, "Vulkan He'stan");
  assert.ok(issueFor(vulkan, "unresolved_models"));
  const vProfile = catalogueWeapon(pack, "76b1-5886-1825-8e3b", "Gauntlet of the Forge");
  const sourceVulkan = parsed.units.find(unit =>
    unit.name === "[SA] Vulkan He'stan"
  );
  const sourceGauntlet = sourceVulkan.weapons.find(weapon =>
    weapon.name === "Gantelet de la Forge"
  );
  assert.deepEqual(
    [sourceGauntlet.range, sourceGauntlet.a, sourceGauntlet.s, sourceGauntlet.ap, sourceGauntlet.d],
    ["12", "D6+3", "6", "-1", "1"]
  );
  assert.deepEqual(
    [vProfile.Range, vProfile.A, vProfile.S, vProfile.AP, vProfile.D],
    ['12"', "D6+3", "6", "-1", "1"]
  );

  const pyreSourceUnit = parsed.units.find(unit => unit.name === "Escouade Infernus");
  const pyreSource = pyreSourceUnit.weapons.find(weapon => weapon.name === "Pyro-éclateur");
  const pyreCatalogue = catalogueWeapon(pack, "5677-13d2-eaa2-9d92", "Pyreblaster");
  assert.deepEqual(
    [pyreSource.range, pyreSource.a, pyreSource.s, pyreSource.ap, pyreSource.d],
    ["12", "D6", "5", "-1", "1"]
  );
  assert.deepEqual(
    [pyreCatalogue.Range, pyreCatalogue.A, pyreCatalogue.S, pyreCatalogue.AP, pyreCatalogue.D],
    ['12"', "3", "5", "-1", "1"]
  );
  assert.notEqual(pyreSource.a, pyreCatalogue.A);

  const librarian = reportFor(resolution.reports, "Archiviste");
  assert.ok(issueFor(librarian, "unresolved_models"));
  const librarianSource = parsed.units.find(unit => unit.name === "Archiviste");
  const sourceSmite = librarianSource.weapons.find(weapon =>
    weapon.name === "Châtiment - Feu sorcier"
  );
  const catalogueSmite = catalogueWeapon(pack, "4aaa-f353-5fa5-fd92", "➤ Smite - Witchfire");
  assert.deepEqual(
    [sourceSmite.range, sourceSmite.a, sourceSmite.s, sourceSmite.ap, sourceSmite.d],
    ["24", "D6", "5", "-1", "D3"]
  );
  assert.deepEqual(
    [catalogueSmite.Range, catalogueSmite.A, catalogueSmite.S, catalogueSmite.AP, catalogueSmite.D],
    ['24"', "D6", "6", "-1", "2"]
  );

  const bladeguard = reportFor(
    resolution.reports,
    "Escouade de Vétérans Gardelames"
  );
  assert.ok(issueFor(bladeguard, "unresolved_models"));
  const captain = reportFor(
    resolution.reports,
    "Capitaine avec bouclier relique"
  );
  assert.ok(issueFor(captain, "unresolved_models"));
  const apothecaries = resolution.reports.filter(report =>
    report.unit === "Apothicaire Biologis"
  );
  assert.equal(apothecaries.length, 2);
  assert.ok(apothecaries.every(report =>
    issueFor(report, "unresolved_models")
  ));

  const aggressors = reportFor(resolution.reports, "Escouade Aggressor");
  assert.ok(aggressors.matched);
  assert.equal(aggressors.ready, false);
  assert.ok(issueFor(aggressors, "unmatched_equipment"));
  const flamestormSource = parsed.units.find(unit =>
    unit.name === "Escouade Aggressor"
  ).weapons.find(weapon => weapon.name === "Gantelets Flamestorm");
  const flamestormCatalogue = catalogueWeapon(
    pack,
    "dee9-387d-4e0c-8527",
    "➤ Flamestorm Gauntlets - Close Quarters"
  );
  assert.deepEqual(
    [flamestormSource.range, flamestormSource.a, flamestormSource.s, flamestormSource.ap, flamestormSource.d],
    ["12", "D6+1", "4", "0", "1"]
  );
  assert.deepEqual(
    [flamestormCatalogue.Range, flamestormCatalogue.A, flamestormCatalogue.S, flamestormCatalogue.AP, flamestormCatalogue.D],
    ['12"', "3", "4", "-1", "1"]
  );

  const eradicators = reportFor(resolution.reports, "Escouade Eradicator");
  assert.ok(eradicators.matched);
  assert.equal(eradicators.ready, false);
  assert.ok(issueFor(eradicators, "unmatched_equipment"));
  const sourceMultiMelta = parsed.units.find(unit =>
    unit.name === "Escouade Eradicator"
  ).weapons.find(weapon => weapon.name === "Multi-fuseur");
  const catalogueMultiMelta = catalogueWeapon(pack, "59c-91b5-f87b-1395", "Multi-melta");
  assert.deepEqual(
    [sourceMultiMelta.range, sourceMultiMelta.a, sourceMultiMelta.bsws, sourceMultiMelta.s, sourceMultiMelta.ap, sourceMultiMelta.d],
    ["18", "2", "4+", "9", "-4", "D6"]
  );
  assert.deepEqual(
    [catalogueMultiMelta.Range, catalogueMultiMelta.A, catalogueMultiMelta.BS, catalogueMultiMelta.S, catalogueMultiMelta.AP, catalogueMultiMelta.D],
    ['18"', "2", "3+", "10", "-3", "D3+2"]
  );

  const infiltrators = reportFor(resolution.reports, "Escouade Infiltrator");
  assert.ok(issueFor(infiltrators, "unresolved_models"));
  const phobosLibrarian = reportFor(
    resolution.reports,
    "Archiviste en Armure Phobos"
  );
  assert.ok(issueFor(phobosLibrarian, "unresolved_models"));

  const brutalis = reportFor(resolution.reports, "Dreadnought Brutalis");
  assert.ok(brutalis.matched);
  assert.equal(brutalis.ready, false);
  assert.ok(issueFor(brutalis, "unmatched_equipment"));
  const sourceIcarus = parsed.units.find(unit =>
    unit.name === "Dreadnought Brutalis"
  ).weapons.find(weapon => weapon.name === "Mitrailleuse Ironhail Icarus jumelée");
  const catalogueIcarus = catalogueWeapon(pack, "4290-63bb-ab92-09e6", "Twin Icarus Ironhail Heavy Stubber");
  assert.deepEqual(
    [sourceIcarus.range, sourceIcarus.a, sourceIcarus.bsws, sourceIcarus.s, sourceIcarus.ap, sourceIcarus.d],
    ["36", "3", "3+", "4", "0", "1"]
  );
  assert.deepEqual(
    [catalogueIcarus.Range, catalogueIcarus.A, catalogueIcarus.BS, catalogueIcarus.S, catalogueIcarus.AP, catalogueIcarus.D],
    ['36"', "3", "3+", "4", "-1", "1"]
  );

  const landRaider = reportFor(resolution.reports, "Land Raider Redeemer");
  assert.ok(landRaider.matched);
  assert.equal(landRaider.ready, false);
  assert.ok(issueFor(landRaider, "unmatched_equipment"));
  const sourceAssaultCannon = parsed.units.find(unit =>
    unit.name === "Land Raider Redeemer"
  ).weapons.find(weapon => weapon.name === "Canon d'assaut jumelé");
  const catalogueAssaultCannon = catalogueWeapon(pack, "7d8e-7138-c424-deaa", "Twin Assault Cannon");
  assert.deepEqual(
    [sourceAssaultCannon.range, sourceAssaultCannon.a, sourceAssaultCannon.s, sourceAssaultCannon.ap, sourceAssaultCannon.d],
    ["24", "6", "6", "0", "1"]
  );
  assert.deepEqual(
    [catalogueAssaultCannon.Range, catalogueAssaultCannon.A, catalogueAssaultCannon.S, catalogueAssaultCannon.AP, catalogueAssaultCannon.D],
    ['24"', "6", "6", "-2", "1"]
  );

  const repulsor = reportFor(resolution.reports, "Repulsor Executionner");
  assert.equal(repulsor.matched, false);
  assert.ok(issueFor(repulsor, "unit_not_found"));
});
