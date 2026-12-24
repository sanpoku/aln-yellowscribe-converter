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
    path.join(__dirname, "fixtures", "aln-custodes-3000pt.html"),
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

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}

test("3000-point Custodes ALN roster resolves Shield-Captain, Blade Champion, Guard, Aquilon and Achillus", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "adeptus-custodes");
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.points, 3000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 21);

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, 12);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 11);
  const unresolved = resolution.reports.filter(report => !report.ready);
  assert.deepEqual(unresolved.map(report => report.catalogueUnitName), ["Trajann Valoris"]);
  const trajann = unresolved[0];
  assert.ok(unmatchedEquipmentNames(trajann).includes("Cri d'Aigle"));

  const shieldCaptain = resolution.reports.find(report =>
    report.catalogueUnitName === "Shield-Captain on Dawneagle Jetbike"
  );
  assert.deepEqual(equipmentNames(shieldCaptain), ["Interceptor lance", "Salvo launcher"]);

  const bladeChampion = resolution.reports.find(report => report.catalogueUnitName === "Blade Champion");
  assert.deepEqual(equipmentNames(bladeChampion), ["Vaultswords"]);
  assert.ok(bladeChampion.enhancements.preservedAsNotes.includes(
    "[Champions Auriques] Création supérieure"
  ));

  const guard = resolution.reports.find(report => report.catalogueUnitName === "Custodian Guard Sodality");
  // Preserve the catalogue default "None" selection for the optional Vexilla group.
  assert.deepEqual(equipmentNames(guard), ["Guardian spear", "None"]);

  const vertus = resolution.reports.find(report => report.catalogueUnitName === "Vertus Praetors");
  assert.deepEqual(equipmentNames(vertus), ["Interceptor lance", "Salvo launcher"]);

  const aquilon = resolution.reports.find(report =>
    report.catalogueUnitName === "Aquilon Terminators with Solarite Power Gauntlets"
  );
  assert.deepEqual(equipmentNames(aquilon), [
    "Adrathic Combi-destructor",
    "Solarite Power Gauntlet"
  ]);

  const achillus = resolution.reports.find(report =>
    report.catalogueUnitName === "Contemptor-Achillus Dreadnought"
  );
  assert.deepEqual(equipmentNames(achillus), [
    "Dreadspear",
    "Twin Infernus Incinerator"
  ]);
});
