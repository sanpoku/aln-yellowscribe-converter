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
const SOURCE = "aln-orks-curlli58-2123939-second-semestre-2026.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Curlli58 second-semester Orks thirty-first source audits every expanded card and keeps diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.ok(parsed.title.includes("2nd semestre 2026"));
  assert.equal(parsed.points, 1585);
  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 47);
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
  console.log("[Curlli58 thirty-first Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 16,
    "Every expanded ALN selection, including both repeated Mekadakka cards, receives an individual resolver report.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Boss de Guerre",
    "Groboss",
    "Médiko",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Nob Portétendar",
    "Boyz",
    "Boyz Alpagueurs",
    "Kamion",
    "Chokboyz",
    "Méganobz",
    "Boyz sur Squigliers",
    "Kariol' Kitu"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), [
    "Gros Mek en Méga-armure",
    "Kasseurs",
    "Kanonnière"
  ]);
  assert.ok(resolution.reports.every(report => report.matched === true),
    "All sixteen selections must route to an Orks catalogue candidate, even when equipment or composition blocks readiness.");

  const megaMek = blockedReports.find(report => report.unit === "Gros Mek en Méga-armure");
  assert.ok(megaMek.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Fling' kustom")
  ));
  const tankbustas = blockedReports.find(report => report.unit === "Kasseurs");
  assert.ok(tankbustas.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Marteau kikraz")
  ));
  const squighog = readyReports.find(report => report.unit === "Boyz sur Squigliers");
  assert.deepEqual(squighog.models.map(model => ({
    name:model.name,
    count:model.count,
    equipment:model.equipment.map(item => ({name:item.name,count:item.count}))
  })),[
    {
      name:"Squighog Boy",
      count:3,
      equipment:[
        {name:"Saddlegit's Shiv",count:3},
        {name:"Squig's Jaws",count:3},
        {name:"Stikka",count:3}
      ]
    },
    {
      name:"Nob on Smasha Squig",
      count:1,
      equipment:[
        {name:"Slugga",count:1},
        {name:"Big Choppa",count:1},
        {name:"Squig's Jaws",count:1}
      ]
    }
  ],"The three aggregate weapon groups belong to the three Squighog Boy models, while the named Nob's Kalibr'/Gros kikoup'/Gueule loadout remains separate.");
  const gunwagon = blockedReports.find(report => report.unit === "Kanonnière");
  assert.ok(gunwagon.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /max 1 failed for Wargear 5/.test(detail))
  ));

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 13);
  assert.equal(approvedModelCount, 39);
  assert.equal(resolution.ready, false);

  console.log("[Curlli58 thirty-first approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 47,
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
