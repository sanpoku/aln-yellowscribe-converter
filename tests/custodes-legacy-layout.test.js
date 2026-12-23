const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseAlnHtml } = require("../converter");
const { normalizeLegacyAlnList } = require("../aln-list-merge");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

function loadLegacyCustodesList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-v11-1.html"),
    "utf8"
  );
  return normalizeLegacyAlnList(parseAlnHtml(html));
}

function loadCustodesPack() {
  const directory = path.join(__dirname, "fixtures", "adeptus-custodes-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Imperium - Adeptus Custodes.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

test("legacy-shaped Custodes ALN page parses and resolves against the pinned 11th-edition catalogue", () => {
  const parsed = loadLegacyCustodesList();
  assert.equal(parsed.faction, "Adeptus Custodes");
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.points, 970);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 15);

  const resolution = resolveAlnCatalogueUnits(parsed, loadCustodesPack());
  assert.equal(resolution.reports.length, 5);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.resolvedUnits.length, 5);

  const sentinel = resolution.reports.find(report => report.catalogueUnitName === "Sentinel Guard Sodality");
  assert.deepEqual(equipmentNames(sentinel), [
    "Praesidium Shield",
    "Sentinel blade",
    "Vexilla"
  ]);

  const allarus = resolution.reports.find(report => report.catalogueUnitName === "Allarus Custodians");
  assert.deepEqual(equipmentNames(allarus), [
    "Balistus grenade launcher",
    "Castellan axe",
    "Vexilla"
  ]);

  const witchseekers = resolution.reports.find(report => report.catalogueUnitName === "Witchseeker Squad");
  assert.deepEqual(equipmentNames(witchseekers), ["Flamer", "Gun Stock"]);

  const wardens = resolution.reports.find(report => report.catalogueUnitName === "Custodian Wardens");
  assert.deepEqual(equipmentNames(wardens), ["Castellan axe", "Vexilla"]);

  const praetors = resolution.reports.find(report => report.catalogueUnitName === "Vertus Praetors");
  assert.deepEqual(equipmentNames(praetors), ["Hurricane bolter", "Interceptor lance"]);
});
