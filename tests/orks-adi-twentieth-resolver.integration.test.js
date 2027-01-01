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
const SOURCE = "aln-orks-adi-2116839-11-12-2026-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Adi twentieth Orks source is audited against pinned catalogue revision 10602 and only ready cards enter a point-free diagnostic ROSZ", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : 11/12/2026 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 76);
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
  console.log("[Adi twentieth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 16,
    "The resolver must keep every repeated ALN card as its own selection.");
  assert.ok(resolution.reports.every(report =>
    typeof report.ready === "boolean"
  ), "Every physical ALN card must receive an explicit readiness verdict.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);
  assert.equal(resolution.ready,
    resolution.reports.every(report => report.ready === true));

  const gretchins = resolution.reports.filter(report => report.unit === "Gretchins");
  assert.equal(gretchins.length, 3,
    "The three identical Gretchin selections must not be collapsed.");
  const tanks = resolution.reports.filter(report => report.unit === "Kass'Tanks");
  assert.equal(tanks.length, 2,
    "Both separate Kass'Tanks selections must remain independently auditable.");
  const meks = resolution.reports.filter(report => report.unit === "Mek");
  assert.equal(meks.length, 2,
    "Both attached Appui Mek cards must remain distinct.");
  const nobz = resolution.reports.filter(report => report.unit === "Nobz");
  assert.equal(nobz.length, 2,
    "The two independent Nobz selections must remain distinct.");

  assert.ok(resolution.resolvedUnits.length > 0,
    "Verified cards remain available for point-free diagnostic export.");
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
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);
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
});
