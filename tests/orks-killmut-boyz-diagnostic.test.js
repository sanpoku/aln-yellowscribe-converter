const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

test("diagnostic Killmut Boyz 20", () => {
  const fixtures = path.join(__dirname, "fixtures");
  const parsed = extractAlnListJson(fs.readFileSync(path.join(fixtures, "aln-orks-killmut-2091670-v11.html"), "utf8"));
  const orks = path.join(fixtures, "orks-11e");
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(orks, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(orks, "Warhammer 40,000.gst"), "utf8")
  });
  const result = resolveAlnCatalogueUnits(parsed, pack);
  const report = result.reports.find(item => item.unit === "Boyz");
  console.log("KILLMUT_BOYZ_REPORT", JSON.stringify(report));
  assert.ok(report);
});
