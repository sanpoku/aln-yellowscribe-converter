const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const { extractAlnListJson } = require("../converter");

function loadCustodesPack() {
  const directory = path.join(__dirname, "fixtures", "adeptus-custodes-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Imperium - Adeptus Custodes.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function loadCustodesAlnList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-list.html"),
    "utf8"
  ));
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}

test("Custodes ALN roster resolves compatible units and blocks stale Trajann weapon profiles", () => {
  const data = loadCustodesAlnList();
  const pack = loadCustodesPack();
  const resolution = resolveAlnCatalogueUnits(data, pack);

  assert.equal(resolution.reports.length, 10);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 9);
  const trajann = resolution.reports.find(report => report.catalogueUnitName === "Trajann Valoris");
  assert.equal(trajann.ready, false);
  assert.deepEqual(unmatchedEquipmentNames(trajann).sort(), ["Cri d'Aigle", "Hache du Guetteur"].sort());
  assert.deepEqual(
    [...new Set(resolution.reports.map(report => report.catalogueUnitName))].sort(),
    [
      "Allarus Custodians",
      "Caladius Annihilator Grav-Tank",
      "Contemptor-Galatus Dreadnought",
      "Prosecutor Squad",
      "Telemon Heavy Dreadnought",
      "Trajann Valoris",
      "Venatari with Verutum Lances",
      "Witchseeker Squad"
    ].sort()
  );

  const allarus = resolution.reports.find(report => report.catalogueUnitName === "Allarus Custodians");
  assert.deepEqual(allarus.models.map(model => model.count).sort((a,b) => a-b), [1,2]);
  const vexillaBearer = allarus.models.find(model =>
    model.equipment.some(item => item.name === "Vexilla")
  );
  assert.ok(vexillaBearer);
  assert.equal(vexillaBearer.count, 1);
  assert.deepEqual(
    vexillaBearer.equipment.map(item => item.name).sort(),
    ["Balistus grenade launcher", "Guardian spear", "Vexilla"].sort()
  );
  const standardAllarus = allarus.models.find(model =>
    !model.equipment.some(item => item.name === "Vexilla")
  );
  assert.ok(standardAllarus);
  assert.equal(standardAllarus.count, 2);
  assert.deepEqual(
    standardAllarus.equipment.map(item => item.name).sort(),
    ["Balistus grenade launcher", "Guardian spear"].sort()
  );

  const prosecutors = resolution.reports.find(report => report.catalogueUnitName === "Prosecutor Squad");
  assert.deepEqual(equipmentNames(prosecutors), ["Boltgun", "Gun Stock"]);

  const witchseekers = resolution.reports.find(report => report.catalogueUnitName === "Witchseeker Squad");
  assert.deepEqual(equipmentNames(witchseekers), ["Flamer", "Gun Stock"]);

  const venatari = resolution.reports.find(report => report.catalogueUnitName === "Venatari with Verutum Lances");
  assert.deepEqual(equipmentNames(venatari), ["Verutum Lance"]);

  const caladius = resolution.reports.find(report => report.catalogueUnitName === "Caladius Annihilator Grav-Tank");
  assert.deepEqual(equipmentNames(caladius), [
    "Arachnus Blaze Carronade",
    "Armoured hull",
    "Twin lastrum bolt cannon"
  ]);

  const galatusReports = resolution.reports.filter(report =>
    report.catalogueUnitName === "Contemptor-Galatus Dreadnought"
  );
  assert.equal(galatusReports.length, 2);
  assert.ok(galatusReports.every(report => equipmentNames(report).includes("Warblade")));
  assert.ok(galatusReports[0].enhancements.preservedAsNotes.includes(
    "[Puissance des Moritoi] Memento Moritoi (Amélioration)"
  ));

  const telemon = resolution.reports.find(report => report.catalogueUnitName === "Telemon Heavy Dreadnought");
  assert.deepEqual(equipmentNames(telemon), [
    "Dual Caestus Fists",
    "Spiculus bolt launcher",
    "Twin Neutronium Cascade Projectors"
  ]);
  assert.ok(telemon.enhancements.preservedAsNotes.includes(
    "[Puissance des Moritoi] Augure en liaison montante (Amélioration)"
  ));

  assert.ok(resolution.reports.every(report =>
    report.models.reduce((sum, model) => sum + model.count, 0) > 0
  ));
});

test("Custodes ROSZ export rejects the full roster but serializes its nine verified selections", async () => {
  const data = loadCustodesAlnList();
  const pack = loadCustodesPack();
  const resolution = resolveAlnCatalogueUnits(data, pack);

  assert.equal(data.units.length, 10);
  assert.equal(resolution.reports.length, 10);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 9);
  assert.equal(resolution.resolvedUnits.length, 9);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 1);

  const trajann = resolution.reports.find(report =>
    report.catalogueUnitName === "Trajann Valoris"
  );
  assert.ok(trajann);
  assert.equal(trajann.matched, true);
  assert.equal(trajann.ready, false);
  assert.deepEqual(
    unmatchedEquipmentNames(trajann).sort(),
    ["Cri d'Aigle", "Hache du Guetteur"].sort()
  );

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: data.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: data.title,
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
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "1f19-6509-d906-ca10");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const topLevelSelections = forces.children("selections").children("selection");
  const exportedNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();

  assert.equal(exportedNames.length, 9);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Witchseeker Squad").length, 2);
  assert.equal(exportedNames.filter(name => name === "Contemptor-Galatus Dreadnought").length, 2);
  assert.ok(!exportedNames.includes("Trajann Valoris"));

  const allarus = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Allarus Custodians"
  );
  assert.equal(allarus.length, 1);
  assert.ok(allarus.find('selection[type="model"]').length > 0);
  assert.ok(allarus.find('selection[name="Vexilla"]').length > 0);

  const telemon = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Telemon Heavy Dreadnought"
  );
  assert.equal(telemon.length, 1);
});

