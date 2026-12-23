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

test("Custodes ALN roster headings resolve to the pinned 11th-edition catalogue", () => {
  const data = loadCustodesAlnList();
  const pack = loadCustodesPack();
  const catalogues = [pack.rootCatalogue, ...pack.catalogues];
  const entryIndex = buildCatalogueEntryIndex(catalogues);
  const discovered = data.units.map(unit => {
    const catalogueName = unitAliases[unit.name] || unit.name;
    const entry = resolveTopLevelEntry(pack.rootCatalogue, catalogues, catalogueName, unit, null, entryIndex);
    const models = entry ? resolveModelEntries(entry.entryId, entry.target, catalogues, entryIndex) : [];
    function collectOptions(model) {
      const result = [...(model.directOptions || []).map(option => option.name)];
      function visit(groups) {
        for (const group of groups || []) {
          result.push(...(group.options || []).map(option => option.name));
          visit(group.selectionGroups || []);
        }
      }
      visit(model.selectionGroups);
      return result;
    }
    return { unit: unit.name, catalogueName, models: models.map(model => ({
      name: model.name,
      options: collectOptions(model)
    })) };
  });
  console.log("CUSTODES_OPTION_DISCOVERY", JSON.stringify(discovered));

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
