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
const SOURCE = "aln-orks-ayric-2121256-partie-du-19-12-2026.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Ayric Orks thirtieth source audits every card and keeps diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.points, 1500);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 49);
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
  console.log("[Ayric thirtieth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 14,
    "Every source card, including both assigned transports and attached leaders, must have an independent report.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Boss Dresseur sur Squigosaure",
    "Kamion",
    "Kamion",
    "Méganobz",
    "Boss de Guerre en Méga-armure",
    "Médiko",
    "Nobz",
    "Kass'Tanks"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), [
    "Boyz",
    "Nobz",
    "Boss de Guerre",
    "Mek",
    "Kasseurs",
    "Kopters d'la Mort"
  ]);
  assert.ok(resolution.reports.every(report => report.matched === true));

  const hammerReport = blockedReports.find(report => report.unit === "Kasseurs");
  assert.ok(hammerReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail =>
      detail.name === "Marteau kikraz" &&
      detail.count === 5 &&
      detail.reason === "no matching catalogue model equipment option"
    )
  ), "The five ordinary Kasseurs have no Smash Hammer option in their catalogue model group.");
  assert.ok(hammerReport.models.some(model =>
    model.name === "Nob" &&
    model.equipment.some(item => item.name === "Smash Hammer" && item.count === 1)
  ), "The separately equipped Boss Nob retains its valid Smash Hammer choice.");
  assert.ok(hammerReport.models.some(model =>
    model.name === "Tankbusta" &&
    model.count === 5 &&
    model.equipment.every(item => item.name !== "Smash Hammer")
  ), "Do not grant the Nob-only Smash Hammer option to the five ordinary Kasseurs.");

  const mekReport = blockedReports.find(report => report.unit === "Mek");
  assert.ok(mekReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail =>
      detail.name === "Outils de Gros Mek" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option"
    )
  ), "The source Outils de Gros Mek strength differs from the pinned Mek's Toolz profile.");

  const squigosaurReport = readyReports.find(report => report.unit === "Boss Dresseur sur Squigosaure");
  assert.ok(squigosaurReport.issues.some(issue =>
    issue.code === "unmatched_enhancement" &&
    issue.enhancement === "[Boss brutes] Tromblon Ratich'"
  ));
  const megaBossReport = readyReports.find(report => report.unit === "Boss de Guerre en Méga-armure");
  assert.ok(megaBossReport.issues.some(issue =>
    issue.code === "unmatched_enhancement" &&
    issue.enhancement === "[Dérouilleurs] Boss à Telatépula"
  ));

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 8);
  assert.equal(approvedModelCount, 18);
  assert.equal(resolution.ready, false);

  console.log("[Ayric thirtieth approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 49,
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
