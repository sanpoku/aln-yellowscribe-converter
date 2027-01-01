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
const SOURCE = "aln-orks-shagrath-2026204-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Shagrath twenty-second Orks source is audited against pinned catalogue revision 10602 with point-free diagnostic export", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 71);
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
  console.log("[Shagrath twenty-second Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 17,
    "Every physical ALN card must receive an independent resolver report.");
  const matchedReports = resolution.reports.filter(report => report.matched === true);
  const unmatchedReports = resolution.reports.filter(report => report.matched === false);
  assert.equal(matchedReports.length, 13);
  assert.equal(unmatchedReports.length, 4);
  assert.ok(matchedReports.every(report => typeof report.ready === "boolean"));
  assert.ok(unmatchedReports.every(report =>
    (report.issues || []).some(issue => issue.code === "unit_not_found")
  ));
  assert.deepEqual(unmatchedReports.map(report => report.unit), [
    "Kariol' Kitu",
    "Kariol' Kitu",
    "Kariol' Kitu",
    "Chariot d'guerre"
  ]);
  assert.ok(resolution.reports.every(report => report.ready !== true));
  assert.equal(resolution.resolvedUnits.length, 0,
    "No selection may be exported until the legacy profile and catalogue gaps are resolved.");

  const approvedModelCount = resolution.reports
    .filter(report => report.ready === true)
    .reduce((sum, report) =>
      sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  console.log("[Shagrath approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 71,
    completeRosterReady: resolution.ready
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
    assert.doesNotMatch(xml, /<cost(?:\\s|>)/i);
    assert.doesNotMatch(xml, /name="pts"/i);
    assert.doesNotMatch(xml, /\\b(?:pointsTotal|totalPoints|rosterPoints)\\s*=/i);
    const $ = cheerio.load(xml, { xmlMode: true });
    const forces = $("roster > forces > force");
    assert.equal(forces.length, 1);
    assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
    assert.equal(forces.attr("catalogueRevision"), "10602");
    assert.equal(forces.children("selections").children("selection").length,
      resolution.resolvedUnits.length);
  }
});
