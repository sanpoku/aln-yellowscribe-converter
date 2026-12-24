const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { getSupportedFactions } = require("../catalogue-source");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const CSM = path.join(FIXTURES, "chaos-space-marines-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeChaosSpaceMarinesPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(CSM, "Chaos - Chaos Space Marines.cat"),
    libraryXmls: [
      readFixture(CSM, "Chaos - Chaos Space Marines Library.cat")
    ],
    gameSystemXml: readFixture(
      path.join(FIXTURES, "chaos-daemons-11e"),
      "Warhammer 40,000.gst"
    )
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return {
    pack,
    summary: { catalogue: { name: "Chaos - Chaos Space Marines" } }
  };
}

function summarize(report) {
  return {
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName,
    matched: report.matched,
    ready: report.ready,
    models: (report.models || []).map(model => ({
      name: model.name,
      count: model.count,
      equipment: (model.equipment || []).map(item => [item.name, item.count])
    })),
    issues: (report.issues || []).map(issue => ({
      code: issue.code,
      details: issue.details || []
    }))
  };
}

test("public Wulfrik_pastis CSM V11 roster preserves its thirteen cards, 45 models and 1,990 points", () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-space-marines-v11-2000pt.html")
  );

  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 13);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 45);
  assert.ok(parsed.units.every(unit =>
    unit.factionKeywords.includes("Hereticus Astartes")
  ));

  const maelstrom = parsed.units.find(unit => unit.name === "Maitres du Maelstrom");
  assert.ok(maelstrom);
  assert.equal(maelstrom.modelCompositionKnown, true);
  assert.deepEqual(
    maelstrom.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Capitaine Sargotta", 1],
      ["Garlon Souleater", 1],
      ["Garreon le Maître des Cadavres", 1],
      ["Katar Garrix", 1],
      ["L'Exécutrice", 1]
    ]
  );

  const legionaries = parsed.units.filter(unit => unit.name === "Légionnaires");
  assert.equal(legionaries.length, 2);
  assert.deepEqual(legionaries.map(unit => unit.models).sort((a,b) => a-b), [5,10]);
  assert.equal(parsed.units.find(unit => unit.name === "Havocs")?.models, 5);
  assert.equal(parsed.units.find(unit => unit.name === "Obliterators")?.models, 2);
  assert.equal(parsed.units.find(unit => unit.name === "Mutilators")?.models, 3);
  assert.equal(parsed.units.find(unit => unit.name === "Escouade Terminator du Chaos")?.models, 5);
  assert.equal(parsed.units.find(unit => unit.name === "Profanateur")?.models, 1);
});

test("Wulfrik_pastis CSM V11 roster routes to the pinned CSM root and records per-card outcomes", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-space-marines-v11-2000pt.html")
  );
  const imported = makeChaosSpaceMarinesPack();
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "chaos-space-marines"
  );

  const result = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      assert.equal(name, "Chaos Space Marines");
      return imported;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(result.groups.length, 1);
  assert.equal(result.groups[0].faction.id, "chaos-space-marines");
  assert.equal(result.groups[0].resolution.reports.length, 13);
  assert.equal(result.reports.length, 13);
  assert.ok(result.reports.every(report =>
    report.factionId === "chaos-space-marines"
  ));

  console.log("CSM_V11_PARSED=" + JSON.stringify(parsed.units.map(unit => ({
    name: unit.name,
    models: unit.models,
    compositionKnown: unit.modelCompositionKnown,
    breakdown: (unit.modelBreakdown || []).map(model => ({
      name: model.name,
      count: model.count,
      stats: model.stats
    })),
    equipment: unit.equipmentItems
  })), null, 2));
  console.log("CSM_V11_RESOLUTION=" + JSON.stringify(
    result.reports.map(summarize), null, 2
  ));
});
