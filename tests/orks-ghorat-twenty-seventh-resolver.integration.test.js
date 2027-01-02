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
const SOURCE = "aln-orks-ghorat-2109583-equipe-2026-post-tournoi.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Ghorat twenty-seventh Orks source audits all expanded selections and keeps diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.points, 2005);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 87);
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
  console.log("[Ghorat twenty-seventh Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 16,
    "Every expanded ALN selection must receive its own resolver report.");
  assert.ok(resolution.reports.every(report => report.matched === true),
    "Every card must be audited, whether it becomes ready or remains blocked.");
  assert.equal(resolution.ready, resolution.reports.every(report => report.ready === true));
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Ghazghkull Thraka",
    "Mozrog Skragbad",
    "Nazdreg",
    "Boss de Guerre en Méga-armure",
    "Boss Dresseur sur Squigosaure",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Chokboyz",
    "Chokboyz",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Méganobz"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), ["Kariol' Kichass'"]);

  const mozrogReport = readyReports.find(report => report.unit === "Mozrog Skragbad");
  assert.ok(mozrogReport.models.some(model =>
    model.equipment.some(item => item.name === "Gutrippa" && item.count === 1)
  ), "Mozrog's two source Etripeur modes must resolve to one Gutrippa catalogue choice.");
  const kariolReport = blockedReports[0];
  assert.ok(kariolReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Kanon kipik'")
  ));

  const approvedModelCount = readyReports
    .reduce((sum, report) =>
      sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 15);
  assert.equal(approvedModelCount, 86);
  assert.equal(resolution.ready, false);
  console.log("[Ghorat twenty-seventh approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 87,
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
