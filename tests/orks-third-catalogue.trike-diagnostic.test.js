const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("diagnostic Killmut Deffkilla Wartrike resolution", () => {
  const parsed = extractAlnListJson(fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8"));
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const units = parsed.units.filter(item => item.name === "Trike Morkitu");
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  console.log("TRIKE_SOURCE", JSON.stringify(units.map(unit => ({
    name:unit.name,models:unit.models,enhancements:unit.enhancements,roleLabel:unit.roleLabel,
    equipmentItems:unit.equipmentItems,weapons:unit.weapons
  }))));
  console.log("TRIKE_REPORTS", JSON.stringify(resolution.reports.filter(report => report.unit === "Trike Morkitu")));
  assert.ok(units.length > 0);
});
