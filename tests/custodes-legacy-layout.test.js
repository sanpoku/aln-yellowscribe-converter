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

test("legacy-shaped Custodes ALN page parses and routes units but blocks unknown multi-model compositions", () => {
  const parsed = loadLegacyCustodesList();
  assert.equal(parsed.faction, "Adeptus Custodes");
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.points, 970);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 15);

  const resolution = resolveAlnCatalogueUnits(parsed, loadCustodesPack());
  assert.equal(resolution.reports.length, 5);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 0);
  assert.deepEqual(
    resolution.reports.map(report => report.catalogueUnitName).sort(),
    [
      "Allarus Custodians",
      "Custodian Wardens",
      "Sentinel Guard Sodality",
      "Vertus Praetors",
      "Witchseeker Squad"
    ].sort()
  );
  assert.ok(resolution.reports.every(report => !report.ready));
  assert.ok(resolution.reports.every(report => report.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("reliable per-model breakdown"))
  )));

  const sentinel = parsed.units.find(unit => unit.name === "Sodalité de Gardes Sentinelles");
  assert.ok(sentinel.equipmentItems.some(item => item.name === "Lame de sentinelle" && item.count === 3));
  assert.ok(sentinel.equipmentItems.some(item => item.name === "Bouclier Praesidium" && item.count === 3));
  const allarus = parsed.units.find(unit => unit.name === "Custodiens Allarus");
  assert.ok(allarus.equipmentItems.some(item => item.name === "Lance-grenades Balistus" && item.count === 3));
  assert.ok(allarus.equipmentItems.some(item => item.name === "Hache de Castellan" && item.count === 3));
  const witchseekers = parsed.units.find(unit => unit.name === "Escouade de Répurgatrices");
  assert.ok(witchseekers.equipmentItems.some(item => item.name === "Lance-flammes" && item.count === 5));
  const wardens = parsed.units.find(unit => unit.name === "Veilleurs Custodiens");
  assert.ok(wardens.equipmentItems.some(item => item.name === "Hache de Castellan" && item.count === 2));
  const praetors = parsed.units.find(unit => unit.name === "Praetors Vertus");
  assert.ok(praetors.equipmentItems.some(item => item.name === "Multibolter Ouragan" && item.count === 2));
});
