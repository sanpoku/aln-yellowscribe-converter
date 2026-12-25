const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchive, buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const IMPERIAL_FISTS = path.join(FIXTURES, "imperial-fists-11e");
const IMPERIAL_KNIGHTS = path.join(FIXTURES, "imperial-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-imperial-fists-lordstseb-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(IMPERIAL_FISTS, "Imperium - Imperial Fists.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        IMPERIAL_FISTS,
        "Imperium - Space Marines heroes subset.cat"
      )
    ],
    gameSystemXml: readFixture(IMPERIAL_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function reportFor(reports, unitName) {
  const report = reports.find(item => item.unit === unitName);
  assert.ok(report, `Missing Imperial Fists report for ${unitName}`);
  return report;
}

function equipmentNames(report) {
  return report.models.flatMap(model =>
    (model.equipment || []).map(item => item.name)
  ).sort();
}

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}

test("Imperial Fists named heroes resolve against the chapter root and imported Space Marines entries", () => {
  const parsed = loadList();
  const pack = loadPack();
  const heroes = parsed.units.filter(unit =>
    ["[IF] Tor Garadon", "[IF] Darnath Lysander"].includes(unit.name)
  );

  assert.equal(heroes.length, 2);
  assert.equal(pack.rootCatalogue.id, "5d6e-fd3-330a-11dd");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");

  const resolution = resolveAlnCatalogueUnits(
    { ...parsed, units: heroes },
    pack
  );
  assert.equal(resolution.reports.length, 2);
  assert.equal(resolution.ready, true);

  const tor = reportFor(resolution.reports, "[IF] Tor Garadon");
  assert.equal(tor.catalogueUnitName, "Tor Garadon");
  assert.equal(tor.matched, true);
  assert.equal(tor.ready, true);
  assert.deepEqual(unmatchedEquipmentNames(tor), []);
  assert.ok(equipmentNames(tor).includes("Artificer grav-gun"));
  assert.ok(equipmentNames(tor).includes("Hand of Defiance"));

  const lysander = reportFor(resolution.reports, "[IF] Darnath Lysander");
  assert.equal(lysander.catalogueUnitName, "Darnath Lysander");
  assert.equal(lysander.matched, true);
  assert.equal(lysander.ready, true);
  assert.deepEqual(unmatchedEquipmentNames(lysander), []);
  assert.ok(equipmentNames(lysander).includes("Fist of Dorn"));
});

test("full public Imperial Fists roster resolves eleven cards and preserves four profile blockers", (t) => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const allCatalogues = [pack.rootCatalogue, ...pack.catalogues];

  const summary = resolution.reports.map(report => ({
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
  }));
  t.diagnostic(JSON.stringify(summary));

  assert.equal(parsed.points, 1955);
  assert.equal(parsed.units.length, 15);
  assert.equal(resolution.reports.length, 15);
  assert.ok(resolution.reports.every(report => report.matched));

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.equal(readyNames.length, 11);
  assert.deepEqual(readyNames, [
    "[IF] Darnath Lysander",
    "[IF] Tor Garadon",
    "Doyen Gardelame",
    "Escouade de Vétérans Gardelames",
    "Escouade Scout",
    "Escouade Scout",
    "Impulsor",
    "Impulsor",
    "Repulsor Executionner",
    "Repulsor Executionner",
    "Techmarine"
  ].sort());

  const terminator = reportFor(resolution.reports, "Escouade d'Assaut Terminator");
  assert.equal(terminator.ready, false);
  assert.ok(terminator.issues.some(issue => issue.code === "unresolved_models"));
  const terminatorSource = parsed.units.find(unit =>
    unit.name === "Escouade d'Assaut Terminator"
  );
  const terminatorModel = require("../catalogue-resolver").findCatalogueEntry(
    allCatalogues,
    "8b75-1ba1-a92f-f7fc"
  );
  const terminatorCatalogueProfile = terminatorModel.profiles.find(profile =>
    profile.typeName === "Unit"
  ).characteristics;
  assert.equal(terminatorSource.stats.W, "4");
  assert.equal(terminatorCatalogueProfile.W, "3");

  const judiciar = reportFor(resolution.reports, "Judicateur");
  assert.equal(judiciar.ready, false);
  assert.ok(judiciar.issues.some(issue => issue.code === "unresolved_models"));
  const judiciarSource = parsed.units.find(unit => unit.name === "Judicateur");
  const judiciarCatalogue = require("../catalogue-resolver").findCatalogueEntry(
    allCatalogues,
    "8dcb-987c-1ab4-b976"
  );
  const judiciarCatalogueProfile = judiciarCatalogue.profiles.find(profile =>
    profile.typeName === "Unit"
  ).characteristics;
  assert.equal(judiciarSource.stats.LD, "5+");
  assert.equal(judiciarSource.stats.InvSv, "4++");
  assert.equal(judiciarCatalogueProfile.LD, "6+");
  assert.notEqual(judiciarCatalogueProfile.InSv, "4+");

  const eradicatorReports = resolution.reports.filter(report =>
    report.unit === "Escouade Eradicator avec fusils fuseurs"
  );
  assert.equal(eradicatorReports.length, 2);
  assert.ok(eradicatorReports.every(report => !report.ready));
  assert.ok(eradicatorReports.every(report =>
    report.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details?.some(detail => detail.name === "Multi-fuseur")
    )
  ));
  const eradicatorSource = parsed.units.find(unit =>
    unit.name === "Escouade Eradicator avec fusils fuseurs"
  );
  const alnMultiMelta = eradicatorSource.weapons.find(weapon =>
    weapon.name === "Multi-fuseur"
  );
  const catalogueMultiMelta = require("../catalogue-resolver").findCatalogueEntry(
    allCatalogues,
    "ea5b-0909-587e-1f48"
  ).profiles.find(profile => profile.typeName === "Ranged Weapons").characteristics;
  assert.deepEqual(
    [alnMultiMelta.A, alnMultiMelta.BSWS, alnMultiMelta.S],
    ["2", "4+", "9"]
  );
  assert.deepEqual(
    [catalogueMultiMelta.A, catalogueMultiMelta.BS, catalogueMultiMelta.S],
    ["2", "3+", "10"]
  );

  const impulsors = resolution.reports.filter(report => report.unit === "Impulsor");
  assert.ok(impulsors.every(report => report.ready));
  assert.ok(impulsors.every(report =>
    equipmentNames(report).includes("Shield Dome")
  ));

  const scouts = resolution.reports.filter(report => report.unit === "Escouade Scout");
  assert.equal(scouts.length, 2);
  assert.ok(scouts.every(report => report.ready));
  assert.ok(scouts.every(report =>
    report.models.reduce((sum, model) => sum + model.count, 0) === 5
  ));

  const repulsors = resolution.reports.filter(report =>
    report.unit === "Repulsor Executionner"
  );
  assert.ok(repulsors.every(report => report.ready));
  assert.ok(repulsors.every(report =>
    equipmentNames(report).includes("Macro plasma incinerator")
  ));
  assert.ok(repulsors.every(report =>
    report.issues.some(issue => issue.code === "unmatched_enhancement")
  ));
});

test("Imperial Fists ready cards serialize into a ROSZ archive while blocked cards stay excluded", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  // The actual automatic-convert endpoint is intentionally all-or-nothing.
  // This archive covers only the resolved subset so its XML hierarchy can be
  // inspected independently without pretending that the source roster is complete.
  assert.equal(parsed.units.length, 15);
  assert.equal(resolution.reports.length, 15);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 11);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 4);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title:parsed.title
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

  const $ = cheerio.load(xml, { xmlMode:true });
  const topLevelSelections = $("force > selections > selection");
  const exportedUnitNames = topLevelSelections
    .map((_,selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedUnitNames, [
    "Bladeguard Ancient",
    "Bladeguard Veteran Squad",
    "Darnath Lysander",
    "Impulsor",
    "Impulsor",
    "Repulsor Executioner",
    "Repulsor Executioner",
    "Scout Squad",
    "Scout Squad",
    "Techmarine",
    "Tor Garadon"
  ].sort());

  const modelSelectionCount = $('selection[type="model"]').length;
  assert.ok(modelSelectionCount >= 11, "expected the squad and vehicle models to remain nested in the roster");

  // Model and equipment children must remain under their owning root selection.
  const tor = topLevelSelections.filter((_,selection) =>
    $(selection).attr("name") === "Tor Garadon"
  );
  assert.equal(tor.length, 1);
  assert.ok(tor.find('selection[name="Hand of Defiance"]').length > 0);

  const impulsors = topLevelSelections.filter((_,selection) =>
    $(selection).attr("name") === "Impulsor"
  );
  assert.equal(impulsors.length, 2);
  assert.ok(impulsors.first().find('selection[name="Shield Dome"]').length > 0);

  const bladeguard = topLevelSelections.filter((_,selection) =>
    $(selection).attr("name") === "Bladeguard Veteran Squad"
  );
  assert.equal(bladeguard.length, 1);
  const bladeguardModels = bladeguard.children("selections").children('selection[type="model"]');
  assert.deepEqual(
    bladeguardModels.map((_,selection) => $(selection).attr("name")).get().sort(),
    ["Bladeguard Veteran", "Bladeguard Veteran Sergeant"].sort()
  );
  assert.ok(bladeguard.find('selection[name="Heavy Bolt Pistol"]').length > 0);

  const repulsors = topLevelSelections.filter((_,selection) =>
    $(selection).attr("name") === "Repulsor Executioner"
  );
  assert.equal(repulsors.length, 2);
  assert.ok(repulsors.first().find('selection[name="Macro plasma incinerator"]').length > 0);
  assert.ok(repulsors.first().find('selection[name="Heavy onslaught gatling cannon"]').length > 0);

  // The four source records with contradictory profiles must not leak into the
  // diagnostic subset archive as catalogue selections.
  for (const blockedName of [
    "Terminator Assault Squad",
    "Judiciar",
    "Eradicator Squad with melta rifles"
  ]) {
    assert.ok(!exportedUnitNames.includes(blockedName), "blocked unit was exported: " + blockedName);
  }
});
