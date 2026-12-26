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
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const TYRANIDS = path.join(FIXTURES, "tyranids-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-tyranids-areath-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(TYRANIDS, "Tyranids.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(TYRANIDS, "Library - Tyranids.cat"), "utf8"),
      fs.readFileSync(path.join(TYRANIDS, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(TYRANIDS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Tyranids V11 roster preserves its 2,000-point source totals and card composition", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 66);

  const lictors = parsed.units.filter(unit => unit.name === "Lictor");
  assert.equal(lictors.length, 2, "The two separate Lictor cards must not be collapsed.");

  assert.ok(parsed.units.some(unit => unit.name === "Neurotyran"));
  assert.ok(parsed.units.some(unit => unit.name === "Emissaire Norne"));

  assert.equal(resolveFactionCatalogue("Tyranids", parsed.units).id, "tyranids");
});

test("public Tyranids V11 roster is inspected against its pinned catalogue pack", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Tyranids");
  assert.equal(pack.rootCatalogue.id, "b984-7317-81cc-20f");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    ["Library - Tyranids", "Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 19);
  assert.ok(
    resolution.reports.every(report => report.matched),
    "Every selected Tyranids card should route to its pinned catalogue entry."
  );
  const tyranidsCoverage = {
    ready: resolution.reports.filter(report => report.ready).length,
    total: resolution.reports.length,
    blocked: resolution.reports.filter(report => !report.ready).map(report => ({
      unit: report.unit,
      issues: (report.issues || []).map(issue => issue.code)
    }))
  };
  assert.equal(tyranidsCoverage.ready, 18);
  assert.deepEqual(
    tyranidsCoverage.blocked.map(report => report.unit),
    ["Genestealers"],
    "The source-profile mismatch must remain the only blocker in this roster."
  );
  const genestealers = resolution.reports.find(report => report.unit === "Genestealers");
  assert.ok(genestealers);
  assert.ok(
    genestealers.issues.some(issue => issue.code === "unmatched_equipment"),
    "The source S4 Genestealer weapon must not be forced onto the pinned S6 profile."
  );
  const deathleaper = resolution.reports.find(report => report.unit === "La Mort Subite");
  assert.equal(deathleaper.catalogueUnitName, "Deathleaper");
  const norn = resolution.reports.find(report => report.unit === "Emissaire Norne");
  assert.ok(norn);
  assert.ok(
    !norn.issues.some(issue => issue.code === "unmatched_equipment"),
    "All three psychic tendril profiles should resolve exactly."
  );
});

test("Tyranids ROSZ export rejects the full roster but serializes its eighteen verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 66);
  assert.equal(resolution.reports.length, 19);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 18);
  assert.equal(resolution.resolvedUnits.length, 18);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 1);

  const genestealers = resolution.reports.find(report => report.unit === "Genestealers");
  assert.ok(genestealers);
  assert.equal(genestealers.matched, true);
  assert.equal(genestealers.ready, false);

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
  assert.equal(forces.attr("catalogueId"), "b984-7317-81cc-20f");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const topLevelSelections = forces.children("selections").children("selection");
  const exportedNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();

  assert.equal(exportedNames.length, 18);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Hormagaunts").length, 2);
  assert.equal(exportedNames.filter(name => name === "Lictor").length, 2);
  assert.ok(!exportedNames.includes("Genestealers"));

  const norn = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Norn Emissary"
  );
  assert.equal(norn.length, 1);
  assert.ok(norn.find('selection[name="Psychic Tendril"]').length > 0);

  const deathleaper = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Deathleaper"
  );
  assert.equal(deathleaper.length, 1);
});

