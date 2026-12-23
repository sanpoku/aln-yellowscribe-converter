const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-knight-centura.html"),
    "utf8"
  ));
}

function loadPack() {
  const directory = path.join(__dirname, "fixtures", "adeptus-custodes-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Imperium - Adeptus Custodes.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

test("Custodes ALN roster resolves Knight-Centura, Vigilators and alternate Telemon wargear", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "adeptus-custodes");
  assert.equal(parsed.units.length, 6);
  assert.equal(parsed.points, 1000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 18);

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, 6);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.resolvedUnits.length, 6);

  const centura = resolution.reports.find(report => report.catalogueUnitName === "Knight-Centura");
  assert.deepEqual(equipmentNames(centura), ["Executioner greatblade"]);
  assert.ok(centura.enhancements.preservedAsNotes.includes(
    "[Dames du Néant] Oeil de la Chasseresse"
  ));

  const vigilators = resolution.reports.find(report => report.catalogueUnitName === "Vigilator Squad");
  assert.deepEqual(equipmentNames(vigilators), ["Executioner greatblade"]);

  const witchseekers = resolution.reports.find(report => report.catalogueUnitName === "Witchseeker Squad");
  assert.ok(equipmentNames(witchseekers).includes("Flamer"));

  const telemon = resolution.reports.find(report => report.catalogueUnitName === "Telemon Heavy Dreadnought");
  assert.deepEqual(equipmentNames(telemon), [
    "Adrathic Desolator",
    "Caestus Fist",
    "Spiculus bolt launcher",
    "Twin Neutronium Cascade Projectors"
  ]);
});
