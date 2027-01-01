const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(FIXTURES, "aln-orks-cetac-2112171-orks-2000-v11.html"),
    "utf8"
  ));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function reportFor(resolution, name, index = 0) {
  const reports = resolution.reports.filter(report => report.unit === name);
  assert.ok(reports.length > index, "Missing resolver report " + name + " #" + index);
  return reports[index];
}

test("Cetac sixteenth Orks source resolves repeated selections against the pinned catalogue without forced matches", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.points, 1925);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 77);
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const cetacAudit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    blockers: (report.issues || []).map(issue => ({
      code: issue.code,
      details: issue.details || []
    }))
  }));
  console.log("[Cetac sixteenth Orks resolver audit]", JSON.stringify(cetacAudit));
  assert.equal(resolution.reports.length, 15);
  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);
  assert.equal(readyReports.length, 10, JSON.stringify(cetacAudit, null, 2));
  assert.equal(blockedReports.length, 5, JSON.stringify(cetacAudit, null, 2));
  assert.equal(resolution.resolvedUnits.length, 10,
    "The diagnostic partial ROSZ may contain only the ten independently ready selections.");

  for (const name of ["Boss de Guerre", "Trike Morkitu", "Frimeurs", "Kass'Tanks", "Motards de guerre"]) {
    assert.equal(reportFor(resolution, name).ready, true, name + " should be a verified selection.");
  }

  const boyzReports = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyzReports.length, 2);
  assert.deepEqual(boyzReports.map(report => report.ready), [false, true],
    "The 20-model Boyz selection remains blocked; the 10-model selection is independently ready.");

  const kamionReports = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(kamionReports.length, 2);
  assert.ok(kamionReports.every(report =>
    report.ready === true &&
    report.catalogueUnitName === "Trukk" &&
    report.issues.length === 0
  ),"Both independent Kamion selections now pass the exact Trukk Rokkit launcha profile comparison.");

  const bigMek = reportFor(resolution, "Gros Mek");
  assert.equal(bigMek.ready, false);
  assert.ok(bigMek.issues.some(issue => issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Méga-klateur kustom")));

  const nobz = reportFor(resolution, "Nobz");
  assert.equal(nobz.ready, false);
  assert.ok(nobz.issues.some(issue => issue.code === "catalogue_constraints_or_warnings"));

  const kopters = reportFor(resolution, "Kopters d'la Mort");
  assert.equal(kopters.ready, false);
  assert.ok(kopters.issues.some(issue => issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Lance-rokettes")));

  assert.equal(resolution.ready, false,
    "The source contains equipment/profile conflicts and must not become a complete export by name matching alone.");

  const kamions = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(kamions.length, 2,
    "Both expanded Kamion selections must retain independent resolver reports.");
  assert.ok(kamions.every(report => report.matched && report.catalogueUnitName === "Trukk"));

  const kans = resolution.reports.filter(report => report.unit === "Boit'kitu");
  assert.equal(kans.length, 2,
    "Both expanded Boit'kitu selections must retain independent resolver reports.");
  for (const report of kans) {
    assert.equal(report.matched, true);
    assert.equal(report.catalogueUnitName, "Killa Kans");
    assert.equal(report.ready, true,
      "The Cetac Boit'kitu loadout must remain ready only after its exact model and both weapon selections resolve.");
    assert.deepEqual(report.models.map(model => ({ name: model.name, count: model.count })), [
      { name: "Killa Kan", count: 3 }
    ]);
    assert.deepEqual(
      report.models[0].equipment.map(item => ({ name: item.name, count: item.count })).sort((a,b) => a.name.localeCompare(b.name)),
      [{ name: "Kan Blasta", count: 3 }, { name: "Kan klaw", count: 3 }]
    );
  }

  const flashGitz = reportFor(resolution, "Frimeurs");
  assert.equal(flashGitz.matched, true);
  assert.equal(flashGitz.catalogueUnitName, "Flash Gitz");
  assert.equal(flashGitz.ready, true,
    "The three source Fling' de luxe modes match the pinned Snazzgun modes.");

  const dread = reportFor(resolution, "Dred eud' la Mort");
  assert.equal(dread.matched, true);
  assert.equal(dread.catalogueUnitName, "Deff Dread");
  assert.equal(dread.ready, false,
    "The Dred eud' la Mort weapon profile conflicts must remain blocking.");

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  assert.ok(resolution.resolvedUnits.length > 0,
    "At least the independently verified selections should remain available for a diagnostic partial archive.");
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
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '));
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.doesNotMatch(xml, /<cost(?:\s|>)/i);
  assert.doesNotMatch(xml, /name="pts"/i);
  assert.doesNotMatch(xml, /\b(?:pointsTotal|totalPoints|rosterPoints)\s*=/i);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  const exportedSelections = forces.children("selections").children("selection");
  assert.equal(exportedSelections.length, 10,
    "The partial diagnostic ROSZ must contain exactly the ten ready ALN selections.");
  const exportedNames = exportedSelections.map((_,selection) => $(selection).attr("name")).get();
  assert.equal(exportedNames.filter(name => name === "Killa Kans").length, 2,
    "The two independent Boit'kitu rows must both survive ROSZ serialization.");
  assert.equal(forces.attr("catalogueRevision"), "10602");
});
