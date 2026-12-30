const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("diagnostic ALN Killmut Beast Snagga Boys", () => {
  const parsed = extractAlnListJson(fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8"));
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const unit = parsed.units.find(item => item.name === "Boyz Alpagueurs");
  assert.ok(unit);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const report = resolution.reports.find(item => item.unit === "Boyz Alpagueurs");
  console.log("BEAST_SNAGGA_SOURCE", JSON.stringify({
    models:unit.models,
    stats:unit.stats,
    modelBreakdown:unit.modelBreakdown,
    equipmentItems:unit.equipmentItems,
    modelEquipment:unit.modelEquipment,
    weapons:unit.weapons
  }));
  console.log("BEAST_SNAGGA_REPORT", JSON.stringify(report));
  assert.ok(report);
});
