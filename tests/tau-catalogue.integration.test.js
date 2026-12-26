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
const TAU = path.join(FIXTURES, "tau-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-tau-cadre-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(TAU, "T'au Empire.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(TAU, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public T'au V11 ALN roster preserves the expanded list structure and model-level records", () => {
  const parsed = loadList();

  assert.match(parsed.title, /T'au Empire\s*:\s*Cadre v11/i);
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 21, "Three [2X] rows expand the 18 source rows into 21 distinct selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 81);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("T'au Empire")));

  const breachers = parsed.units.filter(unit => unit.name === "Équipe de Brècheurs");
  assert.equal(breachers.length, 2, "The [2X] marker must expand into two separate units.");
  const pathfinders = parsed.units.find(unit => unit.name === "Équipe de Cibleurs");
  assert.ok(pathfinders);
  assert.ok(pathfinders.modelBreakdown.some(model => model.name === "Shas'ui Cibleur" && model.count === 1));
  assert.ok(pathfinders.modelEquipment.some(item => item.modelName === "Shas'ui Cibleur"));

  const broadsides = parsed.units.find(unit => unit.name === "Exo-armures Broadside");
  assert.ok(broadsides);
  assert.equal(broadsides.models, 3);
  assert.equal(broadsides.modelBreakdown.length, 3);
  assert.ok(broadsides.modelEquipment.some(item => /Shas’ui Broadside/.test(item.modelName)));
  assert.ok(broadsides.modelEquipment.some(item => /Shas’vre Broadside/.test(item.modelName)));

  const sunforge = parsed.units.find(unit => unit.name === "Exo-armures Crisis Sunforge");
  assert.ok(sunforge);
  assert.equal(sunforge.models, 3);
  assert.ok(sunforge.modelEquipment.some(item => item.modelName === "Crisis Shas'vre"));

  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "tau-empire");
});

test("source-backed T'au V11 roster resolves against the pinned 11th-edition catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Xenos - T'au Empire");
  assert.equal(pack.rootCatalogue.id, "d81a-61dd-6d27-a3ce");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 21);
  assert.ok(resolution.reports.every(report => report.unit));

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.equal(readyReports.length, 15);
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    [
      "Commandant Farsight",
      "Devilfish",
      "Devilfish",
      "Exo-armure Ghostkeel",
      "Exo-armure Ghostkeel",
      "Exo-armures Crisis Fireknife",
      "Exo-armures Crisis Fireknife",
      "Exo-armures Crisis Sunforge",
      "Exo-armures Stealth",
      "Exo-armures Stealth",
      "Frelons Vespides",
      "Frelons Vespides",
      "Piranha",
      "Piranha",
      "Sabre de Feu"
    ].sort()
  );

  const fireblade = readyReports.find(report => report.unit === "Sabre de Feu");
  assert.ok(fireblade);
  assert.deepEqual(
    fireblade.models[0].equipment.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Close combat weapon",1],
      ["Fireblade pulse rifle",1],
      ["None",1],
      ["Shield Drone",1]
    ]
  );
  const stealthReports = readyReports.filter(report => report.unit === "Exo-armures Stealth");
  assert.equal(stealthReports.length,2);
  for (const stealth of stealthReports) {
    const shasVre = stealth.models.find(model => model.name === "Stealth Shas'vre");
    const shasUi = stealth.models.find(model => model.name === "Stealth Shas'ui");
    assert.equal(shasVre?.count,1);
    assert.deepEqual(
      shasVre.equipment.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
      [
        ["Battlesuit fists",1],
        ["Fusion blaster",1],
        ["Marker Drone",1],
        ["None",1],
        ["Pulse pistol",1]
      ]
    );
    assert.equal(shasUi?.count,4);
    assert.deepEqual(
      shasUi.equipment.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
      [
        ["Battlesuit fists",4],
        ["Burst cannon",4],
        ["None",4]
      ]
    );
  }

  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.deepEqual(
    blockedReports.map(report => report.unit).sort(),
    [
      "Équipe d'attaque",
      "Équipe de Brècheurs",
      "Équipe de Brècheurs",
      "Équipe de Cibleurs",
      "Commandant en Exo-armure Enforcer",
      "Exo-armures Broadside"
    ].sort()
  );


});


test("T'au ROSZ export rejects the full 21-selection roster but serializes the 15 verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 21);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 15);
  assert.equal(resolution.resolvedUnits.length, 15);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 6);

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
  assert.equal(forces.attr("catalogueId"), "d81a-61dd-6d27-a3ce");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 15);
  assert.deepEqual(exportedNames, expectedNames);
});
