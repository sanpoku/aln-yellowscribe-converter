const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchive } = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");
const SOURCE = "aln-orks-jaquylaships-2124198-2000.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Jaquylaships Orks 2000 thirty-second source audits all expanded cards and keeps the diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : 2000 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 83);
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const audit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    models: report.models || [],
    issues: report.issues || [],
    warnings: report.warnings || []
  }));
  console.log("[Jaquylaships thirty-second Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 19,
    "Every expanded ALN selection, including both repeated Kamion and Gretchins cards, receives an individual resolver report.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Ghazghkull Thraka",
    "Boyz",
    "Boss de Guerre",
    "Nob Portétendar",
    "Boyz",
    "Boyz",
    "Boyz Alpagueurs",
    "Boss Dresseur",
    "Kamion",
    "Kamion",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Nazdreg",
    "Méganobz",
    "Motards de guerre",
    "Kanonnière"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), [
    "Gros Mek en Méga-armure",
    "Kopters d'la Mort"
  ]);
  assert.ok(resolution.reports.every(report => report.matched === true),
    "All nineteen source selections match an Orks catalogue candidate; only two fail full readiness.");

  const megaMek = blockedReports.find(report => report.unit === "Gros Mek en Méga-armure");
  assert.ok(megaMek.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Fling' kustom")
  ));
  const kopters = blockedReports.find(report => report.unit === "Kopters d'la Mort");
  assert.ok(kopters.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Lance-rokettes")
  ));
  assert.ok(kopters.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    ["Kalibr'","Kikoup'","Lames kitourn'"].every(name =>
      issue.details.some(detail => detail.sourceName === name)
    )
  ));

  const enhancementWarnings = resolution.reports.flatMap(report =>
    (report.warnings || []).map(warning => ({
      unit:report.unit,
      code:warning.code,
      enhancement:warning.enhancement
    }))
  );
  assert.deepEqual(enhancementWarnings, [
    {
      unit:"Boss de Guerre",
      code:"unmatched_enhancement",
      enhancement:"[Boss brutes] Brutal mais Ruzé"
    },
    {
      unit:"Boss Dresseur",
      code:"unmatched_enhancement",
      enhancement:"[Boss brutes] Tromblon Ratich'"
    },
    {
      unit:"Gros Mek en Méga-armure",
      code:"unmatched_enhancement",
      enhancement:"[Dérouilleurs] Boss à Telatépula"
    }
  ],"Unmatched enhancements stay visible as warnings and are not described as losslessly serialized.");

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 17);
  assert.equal(approvedModelCount, 79);
  assert.equal(resolution.ready, false);

  console.log("[Jaquylaships thirty-second approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 83,
    completeRosterReady: resolution.ready,
    sourcePoints: parsed.points,
    title: parsed.title
  }));

  if (resolution.resolvedUnits.length > 0) {
    const archive = await buildResolvedRosterArchive({
      pack,
      title: parsed.title,
      units: resolution.resolvedUnits
    });
    assert.ok(Buffer.isBuffer(archive.buffer));
    assert.ok(archive.filename.endsWith(".rosz"));
    const opened = await JSZip.loadAsync(archive.buffer);
    const files = Object.values(opened.files).filter(file => !file.dir);
    assert.equal(files.length, 1);
    const xml = await files[0].async("string");
    assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'));
    assert.doesNotMatch(xml, /<cost/i);
    assert.doesNotMatch(xml, /name="pts"/i);
    assert.doesNotMatch(xml, /(pointsTotal|totalPoints|rosterPoints)[ ]*=/i);
    const $ = cheerio.load(xml, { xmlMode: true });
    const forces = $("roster > forces > force");
    assert.equal(forces.length, 1);
    assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
    assert.equal(forces.attr("catalogueRevision"), "10602");
    assert.equal(forces.children("selections").children("selection").length,
      resolution.resolvedUnits.length);
  } else {
    assert.equal(resolution.resolvedUnits.length, 0);
  }
});
