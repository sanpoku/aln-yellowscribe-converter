const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

test("Zinzi eighth Orks diagnostic resolver snapshot", () => {
  const parsed = extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-zinzi-2095216-v11.html"), "utf8")
  );
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const gabou = extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-gabou51-2043253-v11.html"), "utf8")
  );
  const gabouResolution = resolveAlnCatalogueUnits(gabou, pack);
  console.log("GABOU_MEGANOBZ=" + JSON.stringify(gabouResolution.reports.filter(report => report.unit === "Méganobz")));
  const kaos = extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-kaos-2073152-v11.html"), "utf8")
  );
  const kaosResolution = resolveAlnCatalogueUnits(kaos, pack);
  console.log("KAOS_WARBOSS=" + JSON.stringify(kaosResolution.reports.filter(report => report.unit === "Boss de Guerre")));
  console.log("ZINZI_RESOLUTION=" + JSON.stringify({
    title: parsed.title,
    points: parsed.points,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    parsedCards: parsed.units.map(unit => ({
      unit: unit.name,
      models: unit.models,
      role: unit.roleLabel || null,
      breakdown: unit.modelBreakdown.map(model => ({name:model.name,count:model.count,stats:model.stats})),
      equipment: unit.equipmentItems,
      weapons: unit.weapons,
      modelEquipment: unit.modelEquipment
    })),
    ready: resolution.reports.filter(report => report.ready === true).length,
    total: resolution.reports.length,
    resolvedUnits: resolution.resolvedUnits.length,
    reports: resolution.reports
  }));
});
