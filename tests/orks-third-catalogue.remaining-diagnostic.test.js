const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("diagnostic Killmut remaining leaders and vehicles", () => {
  const parsed = extractAlnListJson(fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8"));
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const names = ["Médiboss", "Boss Dresseur", "Nob Portétendar", "Motoch'nill'", "Mekadakka de gros mek"];
  console.log("KILLMUT_REMAINING_SOURCE", JSON.stringify(parsed.units.filter(unit => names.includes(unit.name))));
  console.log("KILLMUT_REMAINING_REPORTS", JSON.stringify(resolution.reports.filter(report => names.includes(report.unit))));
  assert.ok(true);
});
