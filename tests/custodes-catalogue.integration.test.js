const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveTopLevelEntry, resolveModelEntries, buildCatalogueEntryIndex } = require("../catalogue-resolver");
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

const unitAliases = {
  "Custodiens Allarus": "Allarus Custodians",
  "Escouade de Prosecutors": "Prosecutor Squad",
  "Escouade de Répurgatrices": "Witchseeker Squad",
  "Venatari avec lances verutum": "Venatari with Verutum Lances",
  "Char antigrav Caladius Annihilator": "Caladius Annihilator Grav-Tank",
  "Dreadnought Contemptor-Galatus": "Contemptor-Galatus Dreadnought",
  "Dreadnought Lourd Telemon": "Telemon Heavy Dreadnought"
};

const modelAliases = {
  "Custodiens Allarus": "Allarus Custodians",
  "Escouade de Prosecutors": "Prosecutors",
  "Escouade de Répurgatrices": "Witchseekers",
  "Venatari avec lances verutum": "Venatari",
  "Dreadnought Contemptor-Galatus": "Contemptor-Galatus Dreadnought",
  "Dreadnought Lourd Telemon": "Telemon Heavy Dreadnought"
};

const equipmentAliases = {
  "Lance-grenades Balistus": "Balistus grenade launcher",
  "Lance de gardien": "Guardian spear",
  "Cri d'Aigle": "Eagle's Scream",
  "Hache du Guetteur": "Watcher's Axe",
  "Bolter": "Boltgun",
  "Crosse": "Gun Stock",
  "Lance-flammes": "Flamer",
  "Lance Verutum": "Verutum Lance",
  "Lame guerrière": "Warblade",
  "Projecteur à Cascade de Neutronium Jumelé": "Twin Neutronium Cascade Projectors",
  "Lanceur de Bolts Spiculus": "Spiculus bolt launcher",
  "Paire de Cestes": "Dual Caestus Fists"
};

const equipmentProfileAliases = {
  "Lance de gardien": ["Lance de gardien - Tir", "Lance de gardien - Mêlée"],
  "Lance Verutum": ["Lance Verutum - Tir", "Lance Verutum - Mêlée"],
  "Lame guerrière": ["Lame guerrière - Mêlée", "Lame guerrière - Tir"]
};

test("Custodes ALN roster resolves its nine battlefield units against the pinned 11th-edition catalogue", () => {
  const data = loadCustodesAlnList();
  const pack = loadCustodesPack();
  const resolution = resolveAlnCatalogueUnits(data, pack, {
    unitAliases,
    modelAliases,
    equipmentAliases,
    equipmentProfileAliases
  });
  const allarusEntry = resolveTopLevelEntry(pack.rootCatalogue, [pack.rootCatalogue], unitAliases["Custodiens Allarus"], data.units[0]);
  const allarusModel = resolveModelEntries(allarusEntry.entryId, allarusEntry.target, [pack.rootCatalogue])[0];
  console.log("ALLARUS_GROUPS", JSON.stringify(allarusModel.selectionGroups));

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

  const galatusReports = resolution.reports.filter(report =>
    report.catalogueUnitName === "Contemptor-Galatus Dreadnought"
  );
  assert.equal(galatusReports.length, 2);
  assert.ok(galatusReports[0].enhancements.preservedAsNotes.includes(
    "[Puissance des Moritoi] Memento Moritoi (Amélioration)"
  ));
  assert.ok(resolution.reports.every(report =>
    report.models.reduce((sum, model) => sum + model.count, 0) > 0
  ));
});
