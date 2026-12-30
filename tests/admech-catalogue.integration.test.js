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
const ADMECH = path.join(FIXTURES, "admech-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-admech-ebarse-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ADMECH, "Imperium - Adeptus Mechanicus.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(ADMECH, "Imperium - Adeptus Mechanicus Library.cat"), "utf8"),
      fs.readFileSync(path.join(ADMECH, "Library - Titans.cat"), "utf8"),
      fs.readFileSync(path.join(ADMECH, "Imperium - Agents of the Imperium Library.cat"), "utf8"),
      fs.readFileSync(path.join(ADMECH, "Imperium - Imperial Knights - Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(ADMECH, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Adeptus Mechanicus V11 roster preserves its 2,000-point source totals and card composition", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 60);

  const rangers = parsed.units.filter(unit => unit.name === "Rangers Skitarii");
  assert.equal(rangers.length, 2, "The two Ranger cards must remain separate.");

  const attachedLeaders = parsed.units.filter(unit => unit.isLeader);
  assert.equal(attachedLeaders.length, 2);
  assert.ok(attachedLeaders.every(unit => unit.roleLabel === "Meneur"));

  const supportUnits = parsed.units.filter(unit => unit.isSupport);
  assert.equal(supportUnits.length, 2);
  assert.ok(supportUnits.every(unit => unit.roleLabel === "Appui"));

  assert.equal(parsed.units[0].name, "Thulia Ghuld");

  const kataphronDestroyers = parsed.units.find(unit => unit.name === "Destructeurs Kataphron");
  assert.ok(kataphronDestroyers, "The six-model Kataphron Destroyers card must be preserved.");
  assert.equal(kataphronDestroyers.models, 6);
  assert.deepEqual(
    kataphronDestroyers.equipmentItems
      .filter(item => ["Eclateur à phosphore", "Lance-flammes Cognis"].includes(item.name))
      .map(item => ({ name: item.name, count: item.count }))
      .sort((left, right) => left.name.localeCompare(right.name)),
    [
      { name: "Eclateur à phosphore", count: 6 },
      { name: "Lance-flammes Cognis", count: 6 }
    ],
    "The source's two six-weapon rows must not be collapsed or silently reallocated."
  );

  assert.equal(resolveFactionCatalogue("Adeptus Mechanicus", parsed.units).id, "adeptus-mechanicus");
});

test("public Adeptus Mechanicus V11 roster is inspected against its pinned catalogue pack", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Mechanicus");
  assert.equal(pack.rootCatalogue.id, "77b9-2f66-3f9b-5cf3");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    [
      "Imperium - Adeptus Mechanicus Library",
      "Imperium - Agents of the Imperium Library",
      "Imperium - Imperial Knights - Library",
      "Library - Titans"
    ].sort()
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 15);
  assert.ok(
    resolution.reports.every(report => report.matched),
    "Every selected AdMech card must route to the pinned catalogue."
  );
  const readyReports = resolution.reports.filter(report => report.ready);
  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.equal(readyReports.length, 14);
  assert.deepEqual(blockedReports.map(report => report.unit), ["Destructeurs Kataphron"]);
  assert.ok(
    blockedReports[0].issues.some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      (issue.details || []).some(detail => /max 1.*Wargear 2/i.test(detail))
    ),
    "The source's conflicting Wargear 2 selections must remain blocked."
  );
});


test("Adeptus Mechanicus ROSZ export rejects the full roster but serializes the 14 verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 15);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 14);
  assert.equal(resolution.resolvedUnits.length, 14);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 1);

  const blocked = resolution.reports.find(report =>
    report.unit === "Destructeurs Kataphron"
  );
  assert.ok(blocked);
  assert.equal(blocked.ready, false);
  assert.ok(blocked.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("Wargear 2"))
  ));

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
  assert.equal(forces.attr("catalogueId"), "77b9-2f66-3f9b-5cf3");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 14);
  assert.deepEqual(exportedNames, expectedNames);
});
