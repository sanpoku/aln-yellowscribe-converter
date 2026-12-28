const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_MARINES = path.join(FIXTURES, "space-marines-batch-1-11e");
const DEATHWATCH = path.join(FIXTURES, "deathwatch-11e");
const GAME_SYSTEM = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeFactionPack(name, id, pack) {
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return {
    faction: { id, name },
    pack,
    summary: {
      catalogue: {
        id: pack.rootCatalogue.id,
        name: pack.rootCatalogue.name,
        revision: pack.rootCatalogue.revision
      }
    },
    source: { name: "pinned fixture" }
  };
}

test("first Plopbaku ALN batch resolves its character entries and routes Deathwatch separately", async t => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-space-marines-plopbaku-five-card-v11.html")
  );

  assert.equal(parsed.title, "Space Marines : 2000 par Plopbaku");
  assert.equal(parsed.points, 460);
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 9);
  assert.deepEqual(parsed.units.map(unit => unit.points), [45, 75, 70, 195, 75]);
  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Apothicaire",
    "Capitaine en Armure Phobos",
    "Impulsor",
    "[DW] Escouade Terminator de la Deathwatch",
    "Doyen en armure Terminator"
  ]);

  const gameSystemXml = readFixture(GAME_SYSTEM, "Warhammer 40,000.gst");
  const spaceMarinesPack = parseCataloguePack({
    rootXml: readFixture(SPACE_MARINES, "Imperium - Space Marines subset.cat"),
    gameSystemXml
  });
  const deathwatchPack = parseCataloguePack({
    rootXml: readFixture(DEATHWATCH, "Imperium - Deathwatch.cat"),
    supplementalCatalogueXmls: [
      readFixture(DEATHWATCH, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml
  });

  const packs = {
    "Space Marines": makeFactionPack("Space Marines", "space-marines", spaceMarinesPack),
    "Deathwatch": makeFactionPack("Deathwatch", "deathwatch", deathwatchPack)
  };
  const loadedFactions = [];

  const result = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      assert.ok(loaded, "Unexpected faction catalogue request: " + name);
      loadedFactions.push(loaded.faction.id);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  t.diagnostic(JSON.stringify({
    parsed: parsed.units.map(unit => ({
      unit: unit.name,
      points: unit.points,
      models: unit.models,
      stats: unit.stats,
      modelBreakdown: unit.modelBreakdown,
      equipment: unit.equipmentItems
    })),
    reports: result.reports.map(report => ({
      unit: report.unit,
      factionId: report.factionId,
      routingMethod: report.routingMethod,
      matched: report.matched,
      ready: report.ready,
      catalogueUnitName: report.catalogueUnitName,
      models: (report.models || []).map(model => ({
        name: model.name,
        count: model.count,
        equipment: (model.equipment || []).map(item => item.name)
      })),
      issues: (report.issues || []).map(issue => ({
        code: issue.code,
        details: issue.details
      }))
    }))
  }, null, 2));

  assert.deepEqual(loadedFactions, ["space-marines", "deathwatch"]);
  assert.equal(result.groups.length, 2);
  assert.deepEqual(result.reports.map(report => report.factionId), [
    "space-marines",
    "space-marines",
    "space-marines",
    "deathwatch",
    "space-marines"
  ]);
  assert.deepEqual(result.reports.map(report => report.routingMethod), [
    "unit_keyword",
    "unit_keyword",
    "unit_keyword",
    "chapter_keyword",
    "unit_keyword"
  ]);
  assert.deepEqual(result.reports.map(report => report.catalogueUnitName), [
    "Apothecary",
    "Captain in Phobos Armour",
    "Impulsor",
    "Deathwatch Terminator Squad",
    "Ancient in Terminator Armour"
  ]);
  assert.ok(result.reports.every(report => report.matched));
  assert.equal(result.reports[0].ready, true);
  assert.equal(result.reports[1].ready, true);
  assert.equal(result.reports[2].ready, false);
  assert.equal(result.reports[3].ready, false);
  assert.equal(result.reports[4].ready, true);
  assert.equal(result.ready, false);
});
