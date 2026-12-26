const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const DEATHWATCH = path.join(FIXTURES, "deathwatch-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-deathwatch-elshaddais-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(DEATHWATCH, "Imperium - Deathwatch.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        DEATHWATCH,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function reportFor(reports, unitName, index = 0) {
  const matches = reports.filter(item => item.unit === unitName);
  const report = matches[index];
  assert.ok(report, "Missing Deathwatch report for " + unitName + " (#" + index + ")");
  return report;
}

function issueFor(report, code) {
  return (report.issues || []).find(issue => issue.code === code);
}

function issueDetails(report, code) {
  return (report.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || [])
    .map(detail => typeof detail === "string" ? detail : detail?.name || JSON.stringify(detail));
}

test("Deathwatch V11 Phobos roster resolves six of eighteen records and preserves twelve blockers", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1995);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.points, 0),
    1960
  );
  assert.equal(parsed.units.length, 18);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    66
  );
  assert.ok(parsed.warnings.some(warning =>
    warning.includes("1995 points") && warning.includes("1960 points")
  ));
  assert.ok(parsed.warnings.some(warning =>
    warning.includes("2000 points") && warning.includes("1995 points")
  ));

  assert.equal(pack.rootCatalogue.id, "f89b-84e0-6e3b-f1e2");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.reports.filter(report => report.matched).length, 18);
  assert.equal(resolution.reports.filter(report => report.ready).length, 6);
  assert.equal(resolution.resolvedUnits.length, 6);
  assert.equal(resolution.ready, false);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(readyNames, [
    "Capitaine en Armure Phobos",
    "Escouade Incursor",
    "Escouade Incursor",
    "Escouade Reiver",
    "Escouade Scout",
    "Lieutenant avec arme combinée"
  ].sort());

  const phobosLieutenants = resolution.reports.filter(report =>
    report.unit === "Lieutenant en Armure Phobos"
  );
  assert.equal(phobosLieutenants.length, 3);
  assert.ok(phobosLieutenants.every(report =>
    !report.ready && issueFor(report, "unmatched_equipment") &&
    issueDetails(report, "unmatched_equipment").includes("Pistolet bolter")
  ));

  const phobosLibrarians = resolution.reports.filter(report =>
    report.unit === "Archiviste en Armure Phobos"
  );
  assert.equal(phobosLibrarians.length, 3);
  assert.ok(phobosLibrarians.every(report =>
    !report.ready && issueFor(report, "unmatched_equipment") &&
    issueDetails(report, "unmatched_equipment").includes("Châtiment")
  ));

  const spectrus = resolution.reports.filter(report =>
    report.unit === "[DW] Kill Team Spectrus"
  );
  assert.equal(spectrus.length, 3);
  assert.ok(spectrus.every(report =>
    report.matched && !report.ready && issueFor(report, "unresolved_models")
  ));

  const reiver = reportFor(resolution.reports, "Escouade Reiver");
  assert.equal(reiver.ready, true);
  assert.equal(
    reiver.models.reduce((sum, model) => sum + model.count, 0),
    10
  );

  const incursors = resolution.reports.filter(report =>
    report.unit === "Escouade Incursor"
  );
  assert.equal(incursors.length, 2);
  assert.ok(incursors.every(report => report.ready));

  const scout = reportFor(resolution.reports, "Escouade Scout");
  assert.equal(scout.ready, true);
  assert.equal(
    scout.models.reduce((sum, model) => sum + model.count, 0),
    5
  );

  const invictors = resolution.reports.filter(report =>
    report.unit === "Exo-harnais tactique Invictor"
  );
  assert.equal(invictors.length, 3);
  assert.ok(invictors.every(report =>
    report.matched && !report.ready && issueFor(report, "unmatched_equipment")
  ));

  const captain = reportFor(resolution.reports, "Capitaine en Armure Phobos");
  assert.equal(captain.ready, true);
  // This enhancement is preserved as a note rather than silently selected as
  // a catalogue option. It is not counted as a resolved enhancement choice.
  assert.ok(issueFor(captain, "unmatched_enhancement"));
});

test("Deathwatch ROSZ export rejects the full roster but serializes six verified records", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 6);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 12);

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
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  assert.equal(files[0].name, archive.filename.replace(/\.rosz$/i, ".ros"));

  const xml = await files[0].async("string");
  assert.ok(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
    "the ROS document must begin with a valid XML declaration and whitespace"
  );
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);

  const $ = cheerio.load(xml, { xmlMode: true });
  const topLevelSelections = $("force > selections > selection");
  const exportedUnitNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedUnitNames, [
    "Captain in Phobos Armour",
    "Incursor Squad",
    "Incursor Squad",
    "Lieutenant with Combi-weapon",
    "Reiver Squad",
    "Scout Squad"
  ].sort());
});
