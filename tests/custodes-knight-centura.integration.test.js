const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-knight-centura.html"),
    "utf8"
  ));
}

function loadPack() {
  const directory = path.join(__dirname, "fixtures", "adeptus-custodes-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Imperium - Adeptus Custodes.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

test("Custodes ALN roster resolves Knight-Centura, Vigilators and alternate Telemon wargear", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "adeptus-custodes");
  assert.equal(parsed.units.length, 6);
  assert.equal(parsed.points, 1000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 18);

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, 6);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.resolvedUnits.length, 6);

  const centura = resolution.reports.find(report => report.catalogueUnitName === "Knight-Centura");
  assert.deepEqual(equipmentNames(centura), ["Executioner greatblade"]);
  assert.ok(centura.enhancements.preservedAsNotes.includes(
    "[Dames du Néant] Oeil de la Chasseresse"
  ));

  const vigilators = resolution.reports.find(report => report.catalogueUnitName === "Vigilator Squad");
  assert.deepEqual(equipmentNames(vigilators), ["Executioner greatblade"]);

  const witchseekers = resolution.reports.find(report => report.catalogueUnitName === "Witchseeker Squad");
  assert.ok(equipmentNames(witchseekers).includes("Flamer"));

  const telemon = resolution.reports.find(report => report.catalogueUnitName === "Telemon Heavy Dreadnought");
  assert.deepEqual(equipmentNames(telemon), [
    "Adrathic Desolator",
    "Caestus Fist",
    "Spiculus bolt launcher",
    "Twin Neutronium Cascade Projectors"
  ]);
});

test("Knight-Centura complete ROSZ export preserves all six ready Custodes selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1000);
  assert.equal(parsed.units.length, 6);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 18);
  assert.equal(resolution.reports.length, 6);
  assert.equal(resolution.ready, true);
  assert.equal(resolution.resolvedUnits.length, 6);
  assert.ok(resolution.reports.every(report =>
    report.matched && report.ready && report.issues.length === 0
  ));

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title: parsed.title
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
  assert.equal(forces.attr("catalogueId"), "1f19-6509-d906-ca10");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 6);
  assert.deepEqual(exportedNames, expectedNames);
  assert.ok(exportedNames.includes("Knight-Centura"));
  assert.ok(exportedNames.includes("Vigilator Squad"));
  assert.ok(exportedNames.includes("Witchseeker Squad"));
  assert.ok(exportedNames.includes("Telemon Heavy Dreadnought"));
});

