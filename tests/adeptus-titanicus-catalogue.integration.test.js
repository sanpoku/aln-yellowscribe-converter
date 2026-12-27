const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");
const { auditAlnRosterPoints } = require("../points-audit");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const TITANICUS = path.join(FIXTURES, "adeptus-titanicus-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-adeptus-titanicus-jas-main-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(TITANICUS, "Imperium - Adeptus Titanicus.cat"),
    libraryXmls: [
      readFixture(TITANICUS, "Library - Titans.cat")
    ],
    gameSystemXml: readFixture(TITANICUS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Adeptus Titanicus ALN roster resolves and exports Warhound and Warlord Titans", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "[FW] Titan Legions : Test [10000 points]");
  assert.equal(parsed.points, 4600);
  assert.equal(parsed.units.length, 2);
  assert.deepEqual(
    parsed.units.map(unit => [unit.name,unit.points,unit.models]).sort(),
    [
      ["[FW] Warhound Titan",1100,1],
      ["[FW] Warlord Titan",3500,1]
    ].sort()
  );
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),2);

  const pointsAudit = auditAlnRosterPoints(
    parsed.units,
    POINTS_DATA.references.find(reference => reference.factionId === "titan-legions")
  );
  assert.deepEqual(pointsAudit.results.map(result => result.status), [
    "unverifiable_missing_reference",
    "unverifiable_missing_reference"
  ]);
  assert.equal(pointsAudit.summary.actualPointsTotal, 4600);
  assert.equal(pointsAudit.summary.verifiedReferencePointsTotal, 0);
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Titanicus");
  assert.equal(pack.rootCatalogue.id, "bdc0-c0d-72d7-87e2");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

  assert.equal(resolution.ready,true,JSON.stringify(resolution.reports.map(report => ({
    unit:report.unit,
    catalogueUnitName:report.catalogueUnitName,
    ready:report.ready,
    issues:report.issues
  })),null,2));
  assert.equal(resolution.reports.length,2);
  assert.equal(resolution.resolvedUnits.length,2);
  assert.deepEqual(
    resolution.reports.map(report=>report.catalogueUnitName).sort(),
    ["Warhound Titan","Warlord Titan"].sort()
  );
  assert.ok(resolution.reports.every(report=>report.ready && report.matched));

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title:parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename,/\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file=>!file.dir);
  assert.equal(files.length,1);
  assert.equal(files[0].name,archive.filename.replace(/\.rosz$/i,".ros"));

  const xml = await files[0].async("string");
  const $ = cheerio.load(xml,{xmlMode:true});
  const roster = $("roster");
  assert.equal(roster.attr("gameSystemId"),"sys-352e-adc2-7639-d610");
  const force = $("roster > forces > force");
  assert.equal(force.length,1);
  assert.equal(force.attr("catalogueId"),"bdc0-c0d-72d7-87e2");
  assert.equal(force.attr("catalogueRevision"),"10602");

  const selections = force.children("selections").children("selection");
  assert.deepEqual(
    selections.map((_,selection)=>$(selection).attr("name")).get().sort(),
    ["Warhound Titan","Warlord Titan"].sort()
  );
  const pointsByUnit = Object.fromEntries(selections.toArray().map(selection=>[
    $(selection).attr("name"),
    $(selection).children("costs").children("cost").attr("value")
  ]));
  assert.deepEqual(pointsByUnit,{"Warhound Titan":"1100","Warlord Titan":"3500"});
});
