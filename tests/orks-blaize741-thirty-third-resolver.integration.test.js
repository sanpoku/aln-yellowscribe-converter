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
const SOURCE = "aln-orks-blaize741-2126318-2000-pts-fun.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Blaize741 Orks 2000 Pts Fun thirty-third source audits all cards and keeps the diagnostic ROSZ point-free", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : 2000 Pts Fun [2000 points]");
  assert.equal(parsed.points, 1970);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 70);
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
  console.log("[Blaize741 thirty-third Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 15,
    "Every separate ALN card receives an individual resolver report.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);

  assert.deepEqual(readyReports.map(report => report.unit), [
    "Ghazghkull Thraka",
    "Mekadakka de gros mek",
    "Trike Morkitu",
    "Médiko",
    "Boss de Guerre",
    "Bizarboy",
    "Kamion",
    "Gretchins",
    "Mozrog Skragbad",
    "Dred eud' la Mort"
  ]);
  assert.deepEqual(blockedReports.map(report => report.unit), [
    "Boyz",
    "Boyz",
    "Boyz",
    "Boyz sur Squigliers",
    "Klat'jet Wazboum"
  ]);
  assert.ok(resolution.reports.every(report => report.matched === true),
    "Every one of the fifteen source selections routes to an Orks catalogue candidate.");

  const shortBoyz = blockedReports[0];
  assert.ok(shortBoyz.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail => detail.name === "Fling'")
  ));
  assert.ok(shortBoyz.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /model selection constraint min 9 failed/.test(detail))
  ));

  for (const largeBoyz of blockedReports.slice(1,3)) {
    assert.ok(largeBoyz.issues.some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      issue.details.some(detail => /model selection constraint max 18 failed/.test(detail))
    ));
    assert.ok(largeBoyz.issues.some(issue =>
      issue.code === "ambiguous_equipment" &&
      issue.details.some(detail => detail.sourceName === "Fling' kustom") &&
      issue.details.some(detail => detail.sourceName === "Kikoup' kustom")
    ));
  }

  const squighog = blockedReports.find(report => report.unit === "Boyz sur Squigliers");
  assert.ok(squighog.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Kipik'")
  ));
  assert.ok(squighog.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail => detail.name === "Gueule de Squig")
  ));

  const wazbom = blockedReports.find(report => report.unit === "Klat'jet Wazboum");
  assert.ok(wazbom.issues.some(issue =>
    issue.code === "unresolved_models" &&
    issue.details.some(detail => detail.sourceName === "Klat'jet Wazboum")
  ));
  assert.ok(wazbom.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    ["Kanon krazeur","Méga-kanon wazboum","Double Super fling'","Impact blindé","Champs de force de klat'jet"].every(name =>
      issue.details.some(detail => detail.name === name)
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
      unit:"Boyz",
      code:"ambiguous_enhancement",
      enhancement:"[Marée Verte] Durboyz"
    },
    {
      unit:"Boss de Guerre",
      code:"unmatched_enhancement",
      enhancement:"[Marée Verte] M’as-tu-vu Féroce"
    },
    {
      unit:"Klat'jet Wazboum",
      code:"unmatched_enhancement",
      enhancement:"[Zaviateurs] Repérage impulsif"
    }
  ],"All three source enhancements remain visible; none may be silently dropped or described as losslessly exported.");

  const approvedModelCount = readyReports.reduce((sum, report) =>
    sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0);
  assert.equal(resolution.resolvedUnits.length, 10);
  assert.equal(approvedModelCount, 19);
  assert.equal(resolution.ready, false);

  console.log("[Blaize741 thirty-third approved resolver totals]", JSON.stringify({
    readySelections: resolution.resolvedUnits.length,
    blockedSelections: blockedReports.length,
    totalSelections: resolution.reports.length,
    approvedModels: approvedModelCount,
    sourceModels: 70,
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
