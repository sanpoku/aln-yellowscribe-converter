const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("Dracos121 fifteenth mixed-faction Orks/Chaos Knights source parser and resolver diagnostic", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-orks-dracos121-1879969-meks-mixed-faction.html"), "utf8"
  );
  const parsed = extractAlnListJson(html);
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  console.log("DRACOS121_PARSER=" + JSON.stringify({
    title: parsed.title,
    points: parsed.points,
    faction: parsed.faction,
    count: parsed.units.length,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    units: parsed.units.map(unit => ({
      name: unit.name,
      sourceName: unit.sourceName,
      copies: unit.copies,
      models: unit.models,
      role: unit.roleLabel || null,
      breakdown: unit.modelBreakdown.map(model => ({
        name: model.name, count: model.count, stats: model.stats
      })),
      factionKeywords: unit.factionKeywords,
      equipment: unit.equipmentItems,
      modelEquipment: unit.modelEquipment,
      weapons: unit.weapons
    }))
  }));
  console.log("DRACOS121_RESOLUTION=" + JSON.stringify({
    matched: resolution.reports.filter(report => report.matched === true).length,
    ready: resolution.reports.filter(report => report.ready === true).length,
    total: resolution.reports.length,
    resolvedUnits: resolution.resolvedUnits.length,
    reports: resolution.reports
  }));
});
