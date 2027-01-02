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
const SOURCE = "aln-orks-tristan1231805-2119187-ork.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Tristan1231805 Ork twenty-ninth source audits every card and keeps diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.points, 1500);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 89);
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
  console.log("[Tristan1231805 twenty-ninth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 15,
    "Every source card, including both copies of repeated unit names and attached characters, must be independently audited.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Ghazghkull Thraka",
    "Médiko",
    "Médiko",
    "Gretchins",
    "Fouettard",
    "Gretchins",
    "Fouettard",
    "Chokboyz",
    "Méganobz",
    "Boss de Guerre en Méga-armure"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), [
    "Boyz",
    "Boss de Guerre",
    "Boyz",
    "Boss de Guerre",
    "Kopters d'la Mort"
  ]);
  assert.ok(resolution.reports.every(report => report.matched === true),
    "All fifteen cards must have an Orks catalogue candidate, regardless of loadout readiness.");

  const boyzReports = blockedReports.filter(report => report.unit === "Boyz");
  assert.equal(boyzReports.length, 2);
  assert.ok(boyzReports.every(report => report.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /max 18 failed for Boy/.test(detail))
  )), "Both 20-model Boyz cards exceed the pinned catalogue's 18 ordinary-Boy maximum.");

  const warbossReports = blockedReports.filter(report => report.unit === "Boss de Guerre");
  assert.equal(warbossReports.length, 2);
  assert.ok(warbossReports.every(report => report.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /max 1 failed for Wargear 1/.test(detail))
  )), "Both Boss de Guerre cards retain their conflicting mutually exclusive Wargear 1 choices.");

  const kopterReport = blockedReports.find(report => report.unit === "Kopters d'la Mort");
  assert.ok(kopterReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Lance-rokettes")
  ));
  assert.ok(kopterReport.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail => detail.sourceName === "Kalibr'")
  ));

  const gretchinReports = readyReports.filter(report => report.unit === "Gretchins");
  assert.equal(gretchinReports.length, 2);
  assert.ok(gretchinReports.every(report => report.issues.some(issue =>
    issue.code === "ambiguous_enhancement" &&
    issue.enhancement === "[Nuée de Minus] Démineurs attitrés"
  )), "Both Gretchins cards must retain the unresolved physical owner of the Démineurs attitrés enhancement.");

  const megaBossReport = readyReports.find(report => report.unit === "Boss de Guerre en Méga-armure");
  assert.ok(megaBossReport.issues.some(issue =>
    issue.code === "unmatched_enhancement" &&
    issue.enhancement === "[Dérouilleurs] Boss à Telatépula"
  ), "The Mega-armoured Warboss must retain its unmatched Boss à Telatépula enhancement warning.");

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 10);
  assert.equal(approvedModelCount, 44);
  assert.equal(resolution.ready, false);

  console.log("[Tristan1231805 twenty-ninth approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 89,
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
    assert.equal(forces.children("selections").children("selection").length, 10);
    assert.equal(forces.children("selections").children("selection").length,
      resolution.resolvedUnits.length);
  } else {
    assert.equal(resolution.resolvedUnits.length, 0);
  }
});
