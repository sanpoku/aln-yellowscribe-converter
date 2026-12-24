const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { getSupportedFactions } = require("../catalogue-source");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries,
  unitProfileMatches
} = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const CSM = path.join(FIXTURES, "chaos-space-marines-11e");
const KNIGHTS = path.join(FIXTURES, "chaos-knights-11e");
const DAEMONS = path.join(FIXTURES, "chaos-daemons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeMixedPacks() {
  const csmRoot = readFixture(CSM, "Chaos - Chaos Space Marines.cat");
  const csmLibrary = readFixture(CSM, "Chaos - Chaos Space Marines Library.cat");
  const knightsRoot = readFixture(KNIGHTS, "Chaos - Chaos Knights.cat");
  const knightsLibrary = readFixture(KNIGHTS, "Chaos - Chaos Knights Library.cat");
  const gameSystem = readFixture(DAEMONS, "Warhammer 40,000.gst");

  const makePack = (rootXml, supplementalCatalogueXmls) => {
    const pack = parseCataloguePack({
      rootXml,
      libraryXmls: [csmLibrary, knightsLibrary],
      supplementalCatalogueXmls,
      gameSystemXml: gameSystem
    });
    pack.topLevelCatalogues = [pack.rootCatalogue];
    return pack;
  };

  return {
    "Chaos Space Marines": {
      pack: makePack(csmRoot, [knightsRoot]),
      summary: { catalogue: { name: "Chaos - Chaos Space Marines" } }
    },
    "Chaos Knights": {
      pack: makePack(knightsRoot, [csmRoot]),
      summary: { catalogue: { name: "Chaos - Chaos Knights" } }
    }
  };
}

function summarize(report) {
  return {
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName,
    factionId: report.factionId,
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

function parseRoster() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-space-marines-2000pt.html")
  );
}

test("Fandolita 2000-point CSM roster preserves 15 cards, 59 models and the separate Brigand ally", () => {
  const parsed = parseRoster();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);

  const csm = parsed.units.filter(unit =>
    unit.factionKeywords.includes("Hereticus Astartes")
  );
  const knights = parsed.units.filter(unit =>
    unit.factionKeywords.includes("Chevaliers du Chaos")
  );
  assert.equal(csm.length, 14);
  assert.equal(csm.reduce((sum, unit) => sum + unit.points, 0), 1860);
  assert.equal(knights.length, 1);
  assert.equal(knights[0].name, "Dogue Brigand");
  assert.equal(knights[0].points, 140);
  assert.equal(knights[0].models, 1);

  const cultists = parsed.units.filter(unit => unit.name === "Bande de Cultistes");
  assert.equal(cultists.length, 2);
  assert.ok(cultists.every(unit => unit.models === 10));
  assert.ok(cultists.every(unit => unit.modelCompositionKnown));
  assert.ok(cultists.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Champion Cultiste" && model.count === 1) &&
    unit.modelBreakdown.some(model => model.count === 9)
  ));
  assert.ok(cultists.every(unit =>
    unit.modelEquipment.some(block =>
      block.modelName === "Champion Cultiste" &&
      block.items.some(item => item.name === "Pistolet-mitrailleur") &&
      block.items.some(item => item.name === "Arme d'assaut brutale")
    )
  ));
  const legionaries = parsed.units.find(unit => unit.name === "Légionnaires");
  assert.equal(legionaries.models, 10);
  assert.ok(legionaries.modelCompositionKnown);
  assert.ok(legionaries.modelBreakdown.some(model =>
    model.name === "Aspirant Champion" && model.count === 1
  ));
  const raptors = parsed.units.find(unit => unit.name === "Rapaces");
  assert.equal(raptors.models, 5);
  assert.ok(raptors.modelCompositionKnown);
  assert.ok(raptors.modelBreakdown.some(model =>
    model.name === "Champion Rapace" && model.count === 1
  ));
});

test("Fandolita mixed CSM roster routes each card to its own pinned catalogue root", async () => {
  const parsed = parseRoster();
  const packs = makeMixedPacks();
  const supported = getSupportedFactions().filter(faction =>
    ["chaos-space-marines", "chaos-knights"].includes(faction.id)
  );

  const result = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(result.groups.length, 2);
  assert.deepEqual(
    result.selectedFactions.map(faction => faction.id).sort(),
    ["chaos-knights", "chaos-space-marines"]
  );
  assert.deepEqual(
    result.groups.map(group => [group.faction.id, group.resolution.reports.length]).sort(),
    [["chaos-knights", 1], ["chaos-space-marines", 14]]
  );
  assert.equal(result.reports.length, 15);
  assert.ok(
    result.reports.every(report => report.matched),
    JSON.stringify(result.reports.filter(report => !report.matched).map(summarize), null, 2)
  );

  const readyReports = result.reports.filter(report => report.ready);
  assert.equal(readyReports.length, 6);
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    [
      "Bande de Cultistes", "Bande de Cultistes", "Dogue Brigand", "Possédés",
      "Seigneur de la Discorde sur Métarôdeur", "Seigneur du Chaos"
    ].sort()
  );
  assert.equal(result.reports.filter(report => !report.ready).length, 9);
  assert.equal(result.ready, false);
  assert.deepEqual(result.forces, []);

  const cultistReports = result.reports.filter(report => report.unit === "Bande de Cultistes");
  assert.equal(cultistReports.length, 2);
  assert.ok(cultistReports.every(report => report.ready));
  for (const report of cultistReports) {
    const champion = report.models.find(model => model.name === "Cultist Champion");
    const regular = report.models.find(model => model.name === "Chaos Cultist");
    assert.equal(champion.count, 1);
    assert.equal(regular.count, 9);
    assert.ok(champion.equipment.some(item => item.name === "Autopistol"));
    assert.ok(champion.equipment.some(item => item.name === "Brutal assault weapon"));
    assert.ok(regular.equipment.some(item => item.name === "Autopistol" && item.count === 9));
    assert.ok(regular.equipment.some(item =>
      item.name === "Brutal assault weapon" && item.count === 9
    ));
  }

  assert.equal(
    result.reports.find(report => report.unit === "Seigneur de la Discorde sur Métarôdeur").ready,
    true
  );
  assert.equal(
    result.reports.find(report => report.unit === "Seigneur du Chaos").ready,
    true
  );

  const brigand = result.reports.find(report => report.unit === "Dogue Brigand");
  assert.equal(brigand.factionId, "chaos-knights");
  assert.equal(brigand.ready, true);
  assert.deepEqual(
    brigand.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    [
      "Armoured feet",
      "Avenger chaincannon",
      "Daemonbreath spear",
      "Diabolus heavy stubber"
    ].sort()
  );

  // The archived ALN profile predates the pinned 11th-edition catalogue:
  // Abaddon is T5 on the source card but T6 in the catalogue. Exact aliases
  // must not override this direct characteristic contradiction.
  const csmPack = packs["Chaos Space Marines"].pack;
  const catalogueContext = [
    csmPack.rootCatalogue,
    ...(csmPack.catalogues || []).filter(catalogue =>
      catalogue.id !== csmPack.rootCatalogue.id
    )
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const abaddonSource = parsed.units.find(unit => unit.name === "Abaddon le Fléau");
  const abaddonEntry = resolveTopLevelEntry(
    csmPack.rootCatalogue,
    catalogueContext,
    "Abaddon the Despoiler",
    abaddonSource,
    csmPack.topLevelCatalogues,
    entryIndex
  );
  assert.ok(abaddonEntry);
  const abaddonModels = resolveModelEntries(
    abaddonEntry.entryId,
    abaddonEntry.target,
    catalogueContext,
    entryIndex
  );
  assert.equal(abaddonModels.length, 1);
  const abaddonProfiles = abaddonModels[0].matchingProfiles || abaddonModels[0].profiles;
  const abaddonUnitProfile = abaddonProfiles.find(profile =>
    profile.typeName === "Unit"
  );
  assert.equal(abaddonSource.modelBreakdown[0].stats.T, "5");
  assert.equal(abaddonUnitProfile.characteristics.T, "6");
  assert.equal(
    unitProfileMatches(
      abaddonSource.modelBreakdown[0].stats,
      abaddonProfiles
    ),
    false
  );
  const abaddonReport = result.reports.find(report => report.unit === "Abaddon le Fléau");
  assert.ok(abaddonReport.issues.some(issue => issue.code === "unresolved_models"));
});
