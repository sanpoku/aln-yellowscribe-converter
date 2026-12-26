const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const GREY_KNIGHTS = path.join(FIXTURES, "grey-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-grey-knights-v11-alexandre63.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
    libraryXmls: [
      readFixture(GREY_KNIGHTS, "Imperium - Agents of the Imperium library subset.cat")
    ],
    gameSystemXml: readFixture(GREY_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Alexandre63 Grey Knights V11.2 roster preserves current totals and catalogue diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Grey Knights : V11.2 par Alexandre63");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 12);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    45
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Grey Knights");
  assert.equal(pack.rootCatalogue.id, "50c4-3e83-fe54-97c4");
  assert.equal(chapter.id, "grey-knights");
  assert.equal(chapter.name, "Grey Knights");

  // Only cards with a unique, profile-consistent loadout are accepted.
  // Catalogue conflicts and aggregate model allocations remain visible blocks.
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.length,12);
  assert.equal(readyReports.length,4);
  assert.equal(resolution.resolvedUnits.length,4);
  assert.equal(resolution.reports.filter(report => !report.ready).length,8);
  const readyReports = resolution.reports.filter(report => report.ready);
  assert.deepEqual(
    readyReports.map(report=>report.unit).sort(),
    [
      "Castellan Crowe",
      "Cuirassier Nemesis",
      "Grand Maître en Cuirasse Nemesis",
      "Grand Maître Voldus"
    ].sort()
  );

  const strikes = resolution.reports.filter(report =>
    report.unit === "Escouade d'Incursion"
  );
  assert.equal(strikes.length,3);
  assert.ok(strikes.every(report =>
    !report.ready && report.issues.some(issue => issue.code === "catalogue_constraints_or_warnings")
  ));

  const paladins = resolution.reports.filter(report =>
    report.unit === "Escouade Paladin"
  );
  assert.equal(paladins.length,2);
  assert.ok(paladins.every(report =>
    !report.ready && report.issues.some(issue => issue.code === "unresolved_models")
  ));

  const purifiers = resolution.reports.filter(report =>
    report.unit === "Escouade Purificator"
  );
  assert.equal(purifiers.length,2);
  assert.ok(purifiers.every(report =>
    !report.ready && report.issues.some(issue => issue.code === "ambiguous_equipment")
  ));

  const librarian = resolution.reports.find(report =>
    report.unit === "Archiviste de Confrérie"
  );
  assert.ok(librarian?.matched);
  assert.equal(librarian.ready,false);
  const librarianUnmatched = librarian.issues
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(item => item.name)
    .sort();
  assert.deepEqual(
    librarianUnmatched,
    ["Arme de Force Nemesis","Bolter Storm"].sort()
  );

  const regularDreadknight = resolution.reports.find(report =>
    report.unit === "Cuirassier Nemesis"
  );
  assert.ok(regularDreadknight?.ready);
  assert.deepEqual(
    regularDreadknight.models.flatMap(model=>model.equipment.map(item=>item.name)).sort(),
    ["Gatling psilencer","Heavy incinerator","Nemesis daemon greathammer"].sort()
  );



  assert.equal(resolution.reports.length,12);
});


test("Alexandre63 Grey Knights ROSZ export rejects the full roster but serializes four verified cards", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 12);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 4);
  assert.equal(resolution.resolvedUnits.length, 4);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 8);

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
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "50c4-3e83-fe54-97c4");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 4);
  assert.deepEqual(exportedNames, expectedNames);
});
