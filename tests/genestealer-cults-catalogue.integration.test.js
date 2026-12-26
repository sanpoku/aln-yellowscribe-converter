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
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const GSC = path.join(FIXTURES, "genestealer-cults-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-genestealer-cults-bio-tibs.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(GSC, "Genestealer Cults.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(GSC, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(GSC, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Genestealer Cults ALN Bio roster preserves its 2,000-point, 102-model footer totals", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 102);
  assert.ok(parsed.units.length >= 16);
  assert.equal(resolveFactionCatalogue("Genestealer Cults", parsed.units).id, "genestealer-cults");
});

test("public Genestealer Cults ALN Bio roster resolves against the pinned faction catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Genestealer Cults");
  assert.equal(pack.rootCatalogue.id, "3bdf-a114-5035-c6ac");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name),
    ["Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, parsed.units.length);
  assert.equal(resolution.ready, false);

  const factionAliases = getDefaultFactionAliases(pack.rootCatalogue.name);
  assert.deepEqual(
    factionAliases.units.Benefictus.equipmentProfileAliases["Cascade psionique"],
    [
      "Cascade psionique - Feu sorcier",
      "Cascade psionique - Feu sorcier focalisé"
    ]
  );

  const benefictusReports = resolution.reports.filter(report => report.unit === "Benefictus");
  console.log("BENEFICTUS_DIAG="+JSON.stringify({
    parsed:parsed.units.filter(unit=>unit.name==="Benefictus").map(unit=>({
      sourceName:unit.sourceName,
      roleLabel:unit.roleLabel,
      equipmentItems:unit.equipmentItems,
      weapons:unit.weapons,
      modelBreakdown:unit.modelBreakdown,
      modelEquipment:unit.modelEquipment
    })),
    reports:benefictusReports
  }));
  assert.equal(benefictusReports.length, 3);
  assert.ok(
    benefictusReports.every(report => report.ready),
    "all three attached Benefictus models must match the two ALN psychic-cascade profiles"
  );
  assert.ok(resolution.resolvedUnits.length >= 6);
  assert.ok(resolution.resolvedUnits.length < parsed.units.length);
});

test("Genestealer Cults ROSZ export rejects the full roster but preserves every verified selection", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 102);
  assert.equal(resolution.ready, false);
  assert.ok(resolution.resolvedUnits.length >= 3);
  assert.ok(resolution.resolvedUnits.length < resolution.reports.length);

  const readyReports = resolution.reports.filter(report => report.ready);
  const expectedNames = readyReports
    .map(report => report.catalogueUnitName)
    .sort();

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
  assert.equal(forces.attr("catalogueId"), "3bdf-a114-5035-c6ac");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.equal(exportedNames.length, resolution.resolvedUnits.length);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Goliath Truck").length, 3);
});

