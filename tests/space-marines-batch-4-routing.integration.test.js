const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_MARINES = path.join(FIXTURES, "space-marines-batch-4-11e");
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

test("fourth Space Marines ALN batch preserves the duplicate Impulsor and routes the Deathwatch Terminators separately", async t => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-space-marines-plopbaku-batch-4-v11.html")
  );

  assert.equal(parsed.title, "Space Marines : 2000 par Plopbaku");
  assert.equal(parsed.points, 265);
  assert.equal(parsed.units.length, 2);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.points, 0), 265);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 6);
  assert.deepEqual(parsed.units.map(unit => unit.points), [70, 195]);
  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Impulsor",
    "[DW] Escouade Terminator de la Deathwatch"
  ]);
  assert.deepEqual(parsed.units[0].factionKeywords, ["Adeptus Astartes"]);
  assert.deepEqual(parsed.units[1].factionKeywords, ["Adeptus Astartes", "Deathwatch"]);
  assert.notEqual(parsed.units[0], parsed.units[1]);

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

  assert.deepEqual(loadedFactions, ["space-marines", "deathwatch"]);
  assert.equal(result.groups.length, 2);
  t.diagnostic(JSON.stringify(result.reports.map(report => ({
    unit: report.unit,
    factionId: report.factionId,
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
  })), null, 2));
  assert.deepEqual(result.reports.map(report => report.factionId), [
    "space-marines",
    "deathwatch"
  ]);
  assert.deepEqual(result.reports.map(report => report.routingMethod), [
    "unit_keyword",
    "chapter_keyword"
  ]);
  assert.equal(result.reports[0].matched, true);
  assert.equal(result.reports[0].catalogueUnitName, "Impulsor");
  assert.equal(result.reports[0].ready, false);
  assert.ok(parsed.units[0].equipmentItems.some(item =>
    item.name === "Bordée Grêle d'Acier Céleste"
  ));
  assert.ok(parsed.units[0].equipmentItems.some(item =>
    item.name === "Dôme-bouclier"
  ));
  const impulsorConstraintIssue = result.reports[0].issues.find(issue =>
    issue.code === "catalogue_constraints_or_warnings"
  );
  assert.ok(impulsorConstraintIssue);
  assert.ok(impulsorConstraintIssue.details.some(detail =>
    String(detail).includes("Wargear 1") && String(detail).includes("2 selections")
  ));
  assert.equal(result.reports[1].matched, true);
  assert.equal(result.reports[1].catalogueUnitName, "Deathwatch Terminator Squad");
  assert.equal(result.reports[1].ready, false);
  assert.equal(result.reports[1].models.length, 0);
  const deathwatchModelIssue = result.reports[1].issues.find(issue =>
    issue.code === "unresolved_models"
  );
  assert.ok(deathwatchModelIssue);
  assert.ok(deathwatchModelIssue.details.some(detail =>
    detail.count === 5 && detail.reason === "no unique catalogue model match"
  ));
  assert.ok(result.reports[1].issues.some(issue =>
    issue.code === "unmatched_equipment"
  ));
  assert.equal(parsed.units[1].stats.W, "4");
  const deathwatchAlnUnit = parsed.units[1];
  t.diagnostic(JSON.stringify({
    deathwatchSourceStats: deathwatchAlnUnit.stats,
    deathwatchModelBreakdown: deathwatchAlnUnit.modelBreakdown,
    deathwatchEquipment: deathwatchAlnUnit.equipmentItems
  }, null, 2));
  assert.equal(result.ready, false);
});
