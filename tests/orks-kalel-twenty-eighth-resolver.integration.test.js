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
const SOURCE = "aln-orks-kalel-2114945-speed.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Kalel 76110 Speed twenty-eighth Orks source audits every expanded selection and keeps diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.points, 1940);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 92);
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
  console.log("[Kalel twenty-eighth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 18,
    "Every expanded ALN selection must receive its own resolver report.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Mozrog Skragbad",
    "Wazdakka Gutsmek",
    "Boss de Guerre",
    "Fouettard",
    "Fouettard",
    "Mekadakka de gros mek",
    "Gretchins",
    "Gretchins",
    "Boyz sur Squigliers",
    "Motards de guerre",
    "Trike Morkitu",
    "Motards de guerre",
    "Motoch'nill'",
    "Motoch'nill'",
    "Chariot d'guerre"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), [
    "Boyz",
    "Kopters d'la Mort",
    "Kopters d'la Mort"
  ]);

  const squighogReport = readyReports.find(report => report.unit === "Boyz sur Squigliers");
  assert.deepEqual(squighogReport.models.map(model => ({
    name: model.name,
    count: model.count,
    equipment: model.equipment.map(item => ({name:item.name,count:item.count}))
  })), [
    {
      name: "Squighog Boy",
      count: 3,
      equipment: [
        {name:"Saddlegit's Shiv",count:3},
        {name:"Squig's Jaws",count:3},
        {name:"Stikka",count:3}
      ]
    },
    {
      name: "Nob on Smasha Squig",
      count: 1,
      equipment: [
        {name:"Slugga",count:1},
        {name:"Big Choppa",count:1},
        {name:"Squig's Jaws",count:1}
      ]
    }
  ], "Three aggregate Squighog Boy jaw/stikka items and the named Nob's separate loadout must remain assigned to the correct models.");

  const boyzReport = blockedReports.find(report => report.unit === "Boyz");
  assert.ok(boyzReport.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /max 18 failed for Boy.*19 models/.test(detail))
  ), "The catalogue's 18-Boy cap must not be bypassed for the 19 source Boy models.");
  for (const kopterReport of blockedReports.filter(report => report.unit === "Kopters d'la Mort")) {
    assert.ok(kopterReport.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Lance-rokettes")
    ), "The source's two Lance-rokettes modes remain blocked until both profiles are represented.");
  }

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 15);
  assert.equal(approvedModelCount, 66);
  assert.equal(resolution.ready, false);
  console.log("[Kalel twenty-eighth approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 92,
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
