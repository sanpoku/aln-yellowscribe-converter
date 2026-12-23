const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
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

test("Custodes ALN roster resolves automatically against the pinned 11th-edition catalogue", () => {
  const data = loadCustodesAlnList();
  const pack = loadCustodesPack();
  const resolution = resolveAlnCatalogueUnits(data, pack);

  assert.equal(resolution.reports.length, 10);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.resolvedUnits.length, 10);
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
  assert.equal(allarus.models[0].count, 3);
  assert.deepEqual(equipmentNames(allarus), [
    "Balistus grenade launcher",
    "Guardian spear",
    "Vexilla"
  ]);

  const trajann = resolution.reports.find(report => report.catalogueUnitName === "Trajann Valoris");
  assert.deepEqual(equipmentNames(trajann), ["Eagle's Scream", "Watcher's Axe"]);

  const prosecutors = resolution.reports.find(report => report.catalogueUnitName === "Prosecutor Squad");
  assert.deepEqual(equipmentNames(prosecutors), ["Boltgun", "Gun Stock"]);

  const witchseekers = resolution.reports.find(report => report.catalogueUnitName === "Witchseeker Squad");
  assert.deepEqual(equipmentNames(witchseekers), ["Flamer", "Gun Stock"]);

  const venatari = resolution.reports.find(report => report.catalogueUnitName === "Venatari with Verutum Lances");
  assert.deepEqual(equipmentNames(venatari), ["Verutum Lance"]);

  const caladius = resolution.reports.find(report => report.catalogueUnitName === "Caladius Annihilator Grav-Tank");
  assert.deepEqual(equipmentNames(caladius), [
    "Armoured hull",
    "Arachnus Blaze Carronade",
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
