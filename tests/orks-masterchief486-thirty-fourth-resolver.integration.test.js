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
const SOURCE = "aln-orks-masterchief486-2126212-meganobz-nobz.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("MasterChief486 Meganobz + nobz thirty-fourth Orks source audits all cards and keeps the diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : Meganobz + nobz [2000 points]");
  assert.equal(parsed.points, 1945);
  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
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
  console.log("[MasterChief486 thirty-fourth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 14);
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Ghazghkull Thraka",
    "Mozrog Skragbad",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Kamion",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Nazdreg",
    "Médiko",
    "Boit'kitu",
    "Boit'kitu"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), ["Nobz"]);
  assert.ok(resolution.reports.every(report => report.matched === true),
    "All fourteen source selections match a pinned Orks catalogue root.");

  const nobz = blockedReports[0];
  assert.ok(nobz.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail =>
      detail.name === "Paire de Krazeuzes" &&
      detail.reason === "no matching catalogue equipment option"
    )
  ));
  const enhancementWarnings = resolution.reports.flatMap(report =>
    (report.warnings || []).map(warning => ({
      unit:report.unit,
      code:warning.code,
      enhancement:warning.enhancement,
      candidateModels:warning.candidateModels
    }))
  );
  assert.equal(enhancementWarnings.length, 1);
  assert.deepEqual({
    unit:enhancementWarnings[0].unit,
    code:enhancementWarnings[0].code,
    enhancement:enhancementWarnings[0].enhancement
  },{
    unit:"Nobz",
    code:"ambiguous_enhancement",
    enhancement:"[Dérouilleurs] Korrigeurs Eud' Mauviet'"
  });
  assert.ok(
    enhancementWarnings[0].candidateModels?.some(model =>
      /Nob \(x10, physical owner not identified\)/.test(model)
    ),
    "The Nobz enhancement bearer stays unassigned across the ten-model group."
  );

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 13);
  assert.equal(approvedModelCount, 49);
  assert.equal(resolution.ready, false);

  console.log("[MasterChief486 thirty-fourth approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 59,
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
