const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const CATALOGUE = path.join(FIXTURES, "black-templars-11e");

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(CATALOGUE, "Imperium - Black Templars.cat"), "utf8"),
    supplementalCatalogueXmls: [
      fs.readFileSync(path.join(CATALOGUE, "Imperium - Space Marines shared subset.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(CATALOGUE, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Arnagol five-model Black Templars Sword Brethren source is measured and inspected", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-black-templars-arnagol-frere-epee.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  const swords = parsed.units.filter(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );

  assert.equal(parsed.points, 1985);
  // ALN's footer counts 11 army units; the parser keeps the five attached
  // character cards and repeated selections as separate card records.
  assert.equal(parsed.units.length, 16);
  assert.equal(swords.length, 2);
  assert.ok(swords.every(unit => unit.models === 5));
  assert.ok(swords.every(unit =>
    unit.equipmentItems.some(item => item.name === "Pistolet bolter Lourd" && item.count === 2)
  ));

  const focused = {
    ...parsed,
    title: "Arnagol five-model Sword Brethren diagnostic",
    units: swords
  };
  const resolution = resolveAlnCatalogueUnits(focused, loadPack());
  assert.equal(resolution.reports.length, 2);
  console.log("ARNAGOL_SWORD_BRETHREN_DIAGNOSTIC", JSON.stringify({
    ready: resolution.ready,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      matched: report.matched,
      catalogueUnitName: report.catalogueUnitName,
      ready: report.ready,
      models: report.models,
      issues: report.issues
    }))
  }));
});
