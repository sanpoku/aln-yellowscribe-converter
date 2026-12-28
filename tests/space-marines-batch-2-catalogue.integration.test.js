const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getFactionCatalogueConfig } = require("../catalogue-multi-faction");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_MARINES = path.join(FIXTURES, "space-marines-batch-2-11e");
const GAME_SYSTEM = path.join(FIXTURES, "imperial-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-space-marines-plopbaku-batch-2-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SPACE_MARINES, "Imperium - Space Marines subset.cat"),
    gameSystemXml: readFixture(GAME_SYSTEM, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function modelSummary(report) {
  return (report.models || []).map(model => ({
    name: model.name,
    count: model.count,
    equipment: (model.equipment || []).map(item => item.name).sort()
  }));
}

function hasIssue(report, code, name) {
  return (report.issues || []).some(issue =>
    issue.code === code &&
    (issue.details || []).some(detail =>
      typeof detail === "string" ? detail === name : detail.name === name
    )
  );
}

test("second five-card Space Marines batch resolves safe Eliminators and blocks legacy Eradicator weapon profiles", async t => {
  const parsed = loadList();
  const pack = loadPack();
  const config = getFactionCatalogueConfig({}, { id: "space-marines" });
  const resolution = resolveAlnCatalogueUnits(parsed, pack, config);

  t.diagnostic(JSON.stringify({
    ready: resolution.ready,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      models: modelSummary(report),
      issues: (report.issues || []).map(issue => ({
        code: issue.code,
        message: issue.message,
        details: (issue.details || []).map(detail => detail.name || detail)
      }))
    }))
  }, null, 2));

  assert.equal(parsed.points, 455);
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 15);
  assert.equal(resolution.reports.length, 5);
  assert.ok(resolution.reports.every(report => report.matched));

  const eliminators = resolution.reports.filter(report =>
    report.unit === "Escouade Eliminator"
  );
  assert.equal(eliminators.length, 3);
  assert.ok(eliminators.every(report => report.ready));
  assert.ok(eliminators.every(report =>
    report.catalogueUnitName === "Eliminator Squad"
  ));
  assert.ok(eliminators.every(report => {
    const models = modelSummary(report);
    const ordinary = models.filter(model => model.name === "Eliminator");
    return models.some(model => model.name === "Eliminator Sergeant" && model.count === 1) &&
      ordinary.reduce((sum, model) => sum + model.count, 0) === 2 &&
      ordinary.some(model => model.equipment.includes("Bolt Sniper Rifle")) &&
      ordinary.some(model => model.equipment.includes("Las Fusil"));
  }));

  const eradicators = resolution.reports.filter(report =>
    report.unit === "Escouade Eradicator avec fusils fuseurs"
  );
  assert.equal(eradicators.length, 2);
  assert.ok(eradicators.every(report =>
    report.catalogueUnitName === "Eradicator Squad with melta rifles"
  ));
  assert.ok(eradicators.every(report => !report.ready));
  assert.ok(eradicators.every(report => {
    const models = modelSummary(report);
    return models.some(model => model.name === "Eradicator Sergeant" && model.count === 1) &&
      models.some(model => model.name === "Eradicator" && model.count === 2) &&
      hasIssue(report, "unmatched_equipment", "Multi-fuseur");
  }));

  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 3);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  const topLevel = $("roster > forces > force > selections > selection");
  const names = topLevel.map((_, node) => $(node).attr("name")).get().sort();
  assert.deepEqual(names, [
    "Eliminator Squad",
    "Eliminator Squad",
    "Eliminator Squad"
  ]);
  assert.equal(topLevel.length, 3);
  const exportedPoints = topLevel
    .map((_, node) => Number($(node).find('cost[name="pts"]').attr("value")))
    .get();
  assert.deepEqual(exportedPoints, [85, 85, 85]);
  assert.equal(exportedPoints.reduce((sum, points) => sum + points, 0), 255);
});
