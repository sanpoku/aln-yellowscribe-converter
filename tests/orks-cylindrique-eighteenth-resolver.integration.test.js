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
    path.join(FIXTURES, "aln-orks-cylindrique-2079581-ork-v11.html"),
    "utf8"
  ));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Cylindrique eighteenth Orks source is routed through the pinned catalogue without forced completeness", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : Ork v11 [2000 points]");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const audit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    issues: report.issues || [],
    warnings: report.warnings || []
  }));
  console.log("[Cylindrique eighteenth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 18);
  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);
  assert.equal(readyReports.length, 10, JSON.stringify(audit, null, 2));
  assert.equal(blockedReports.length, 8, JSON.stringify(audit, null, 2));
  assert.equal(resolution.resolvedUnits.length, 10);
  assert.equal(resolution.ready, false,
    "The resolver must not mark the source complete without exact profile and loadout proof.");

  const expectedReady = [
    ["Nazdreg", "Nazdreg"],
    ["Bizarboy", "Weirdboy"],
    ["Groboss", "Bigboss"],
    ["Médiko", "Painboy"],
    ["Frimeurs", "Flash Gitz"],
    ["Gretchins", "Gretchin"],
    ["Méganobz", "Meganobz"],
    ["Motards de guerre", "Warbikers"],
    ["Motoch'nill'", "Wartrakks"],
    ["Kanonnière", "Gunwagon"]
  ];
  for (const [sourceName,catalogueName] of expectedReady) {
    const matches = resolution.reports.filter(report => report.unit === sourceName);
    assert.ok(matches.length > 0, "Missing source selection " + sourceName);
    assert.ok(matches.every(report =>
      report.matched === true &&
      report.ready === true &&
      report.catalogueUnitName === catalogueName
    ), sourceName + " must keep its exact ready catalogue route.");
  }

  const groboss = resolution.reports.find(report => report.unit === "Groboss");
  assert.ok(groboss);
  assert.ok(
    groboss.warnings.some(issue => issue.code === "unmatched_enhancement"),
    "Groboss' unmatched M'as-tu-vu Féroce enhancement must remain a visible non-blocking warning."
  );
  assert.equal(groboss.ready, true,
    "The unresolved enhancement note must not be confused with a blocker to the exact unit loadout.");

  const bigMek = resolution.reports.find(report => report.unit === "Gros Mek");
  assert.ok(bigMek);
  assert.equal(bigMek.ready, false);
  assert.ok(bigMek.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Tracto-klateur")
  ));

  const boyz = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyz.length, 3,
    "All three ten-model Boyz rows remain independent reports.");
  assert.ok(boyz.every(report => report.ready === false));
  assert.ok(boyz.every(report =>
    report.issues.some(issue => issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Kombi-rokette")) &&
    report.issues.some(issue => issue.code === "ambiguous_equipment" &&
      issue.details.some(detail => detail.sourceName === "Kikoup' kustom")) &&
    report.issues.some(issue => issue.code === "ambiguous_equipment" &&
      issue.details.some(detail => detail.name === "Fling'" && detail.count === 8))
  ), "Each Boyz card preserves the named Nob's unresolved Kombi-rokette/Kustom Choppa and aggregate Fling' bearer ambiguity.");

  const kamions = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(kamions.length, 2);
  assert.ok(kamions.every(report =>
    report.catalogueUnitName === "Trukk" &&
    report.ready === false &&
    report.issues.some(issue => issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Lance-rokettes"))
  ));

  const tankbustas = resolution.reports.find(report => report.unit === "Kass'Tanks");
  assert.ok(tankbustas);
  assert.equal(tankbustas.catalogueUnitName, "Tankbustas");
  assert.equal(tankbustas.ready, false);
  assert.ok(tankbustas.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /Wargear 2|Cannot safely split Nob|max 1 failed/i.test(String(detail)))
  ));

  const nobz = resolution.reports.find(report => report.unit === "Nobz");
  assert.ok(nobz);
  assert.equal(nobz.ready, false);
  assert.ok(nobz.issues.some(issue => issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Kombi-rokette")));
  assert.ok(nobz.issues.some(issue => issue.code === "ambiguous_equipment" &&
    issue.details.some(detail => detail.sourceName === "Krazeuze Kustom")));
  assert.ok(nobz.issues.some(issue => issue.code === "catalogue_constraints_or_warnings"));

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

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
  assert.ok(xml.includes('standalone="yes"') && xml.includes("<roster "));
  assert.ok(xml.includes('battleScribeVersion="2.03"'));
  assert.ok(xml.includes('gameSystemId="sys-352e-adc2-7639-d610"'));
  assert.ok(!xml.toLowerCase().includes("<cost"));
  assert.ok(!xml.includes('name="pts"'));
  assert.ok(!["pointsTotal", "totalPoints", "rosterPoints"].some(field => xml.includes(field)));
  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");
  assert.equal(forces.children("selections").children("selection").length, 10,
    "The point-free diagnostic ROSZ may contain only the ten ready selections.");
});
