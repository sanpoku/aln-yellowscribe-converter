const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const { FACTION_CATALOGUES } = require("../catalogue-source");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");
const { auditAlnRosterPoints } = require("../points-audit");
const POINTS_DATA = require("../data/official-points/11e-2026-12-27.json");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const TITANICUS = path.join(FIXTURES, "adeptus-titanicus-11e");
const CHAOS_ROOT = path.join(FIXTURES, "chaos-titanicus-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-titanicus-blacklegion25-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(CHAOS_ROOT, "Chaos - Titanicus Traitoris.cat"),
    libraryXmls: [
      readFixture(TITANICUS, "Library - Titans.cat")
    ],
    gameSystemXml: readFixture(TITANICUS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("a Titanicus Traitoris Warhound in a mixed CSM list routes to the Chaos root and exports", async () => {
  const parsed = loadList();
  const titanUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).includes("Titanicus Traitoris")
  );

  assert.equal(parsed.title, "Chaos Space Marines : Apo Besak 2026 [7500 points]");
  assert.equal(parsed.points, 7500);
  assert.equal(titanUnits.length, 1);
  const titan = titanUnits[0];
  assert.equal(titan.name, "[FW] Warhound Titan");
  assert.equal(titan.points, 1100);
  assert.equal(titan.models, 1);

  const pointsAudit = auditAlnRosterPoints(
    [titan],
    POINTS_DATA.references.find(reference => reference.factionId === "chaos-titan-legions")
  );
  assert.equal(pointsAudit.results[0].status, "verified_match");
  assert.equal(pointsAudit.results[0].expectedPoints, 1100);
  assert.equal(pointsAudit.summary.actualPointsTotal, 1100);
  assert.ok(titan.equipmentItems.some(item => item.name === "Warhound plasma blastgun"));
  assert.ok(titan.equipmentItems.some(item => item.name === "Warhound turbo-laser destructor"));
  assert.ok(titan.equipmentItems.some(item => item.name === "Warhound feet"));

  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Chaos - Titanicus Traitoris");
  assert.equal(pack.rootCatalogue.id, "880c-c7e-4a43-a0c1");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const faction = FACTION_CATALOGUES.find(item => item.id === "chaos-titanicus");
  assert.ok(faction);
  const imported = {
    faction,
    pack,
    summary: {
      catalogue: { id: pack.rootCatalogue.id, name: pack.rootCatalogue.name },
      gameSystem: { id: pack.gameSystem.id }
    },
    source: { name: "pinned Titanicus fixture" }
  };

  const resolution = await resolveAlnMultiFactionCatalogueUnits(
    { ...parsed, units: [titan] },
    {},
    {
      loadFactionCataloguePack: async name => {
        assert.equal(name, "Chaos Titanicus Traitoris");
        return imported;
      }
    }
  );

  assert.equal(resolution.ready, true, JSON.stringify({
    reports: resolution.reports,
    issues: resolution.issues
  }, null, 2));
  assert.deepEqual(resolution.selectedFactions.map(item => item.id), ["chaos-titanicus"]);
  assert.equal(resolution.reports.length, 1);
  assert.equal(resolution.reports[0].factionId, "chaos-titanicus");
  assert.equal(resolution.reports[0].routingMethod, "unit_keyword");
  assert.equal(resolution.reports[0].catalogueUnitName, "Chaos Warhound Titan");
  assert.equal(resolution.forces.length, 1);
  assert.equal(resolution.forces[0].pack.rootCatalogue.id, "880c-c7e-4a43-a0c1");
  assert.equal(resolution.forces[0].units.length, 1);

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: "Apo Besak 2026 - Chaos Warhound Titan"
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  const roster = $("roster");
  assert.equal(roster.attr("gameSystemId"), "sys-352e-adc2-7639-d610");
  assert.equal($("roster > costs > cost").attr("value"), "1100");

  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "880c-c7e-4a43-a0c1");
  assert.equal(force.attr("catalogueRevision"), "10602");
  const selection = force.children("selections").children("selection");
  assert.equal(selection.length, 1);
  assert.equal(selection.attr("name"), "Chaos Warhound Titan");
  assert.equal(selection.children("costs").children("cost").attr("value"), "1100");
});
