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

const unitAliases = {
  "Custodiens Allarus": "Allarus Custodians",
  "Escouade de Prosecutors": "Prosecutor Squad",
  "Escouade de Répurgatrices": "Witchseeker Squad",
  "Venatari avec lances verutum": "Venatari with Verutum Lances",
  "Char antigrav Caladius Annihilator": "Caladius Annihilator Grav-Tank",
  "Dreadnought Contemptor-Galatus": "Contemptor-Galatus Dreadnought",
  "Dreadnought Lourd Telemon": "Telemon Heavy Dreadnought"
};

test("Custodes ALN roster headings resolve to the pinned 11th-edition catalogue", () => {
  const data = loadCustodesAlnList();
  const pack = loadCustodesPack();
  const resolution = resolveAlnCatalogueUnits(data, pack, { unitAliases });

  assert.equal(resolution.reports.length, 10);
  assert.ok(
    resolution.reports.every(report => report.matched),
    JSON.stringify(resolution.reports, null, 2)
  );

  console.log("CUSTODES_MODEL_DISCOVERY", JSON.stringify(resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName,
    models: report.models?.map(model => ({
      name: model.name,
      count: model.count,
      equipment: model.equipment.map(item => item.name)
    })),
    issues: report.issues
  }))));
});
