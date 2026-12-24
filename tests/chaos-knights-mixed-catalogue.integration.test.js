const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const {
  getSupportedFactions
} = require("../catalogue-source");
const {
  resolveAlnMultiFactionCatalogueUnits
} = require("../catalogue-multi-faction");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const KNIGHTS = path.join(FIXTURES, "chaos-knights-11e");
const DAEMONS = path.join(FIXTURES, "chaos-daemons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeMixedPacks() {
  const knightsRoot = readFixture(KNIGHTS, "Chaos - Chaos Knights.cat");
  const knightsLibrary = readFixture(KNIGHTS, "Chaos - Chaos Knights Library.cat");
  const daemonsRoot = readFixture(DAEMONS, "Chaos - Chaos Daemons.cat");
  const daemonsLibrary = readFixture(DAEMONS, "Chaos - Chaos Daemons Library.cat");
  const gameSystem = readFixture(DAEMONS, "Warhammer 40,000.gst");

  const makePack = (rootXml, supplementalCatalogueXmls) => {
    const pack = parseCataloguePack({
      rootXml,
      libraryXmls: [knightsLibrary, daemonsLibrary],
      supplementalCatalogueXmls,
      gameSystemXml: gameSystem
    });
    pack.topLevelCatalogues = [pack.rootCatalogue];
    return pack;
  };

  return {
    "Chaos Knights": {
      pack: makePack(knightsRoot, [daemonsRoot]),
      summary: { catalogue: { name: "Chaos - Chaos Knights" } }
    },
    "Chaos Daemons": {
      pack: makePack(daemonsRoot, [knightsRoot]),
      summary: { catalogue: { name: "Chaos - Chaos Daemons" } }
    }
  };
}

test("public Chaos Knights CK 5.0 roster preserves its actual points and faction-tagged units", () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-knights-ck5-0.html")
  );

  assert.match(parsed.title, /CK 5\.0/i);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 11);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 13);

  const knights = parsed.units.filter(unit =>
    unit.factionKeywords.includes("Chevaliers du Chaos")
  );
  const daemons = parsed.units.filter(unit =>
    unit.factionKeywords.includes("Legiones Daemonica")
  );
  assert.equal(knights.length, 10);
  assert.equal(daemons.length, 1);
  assert.equal(daemons[0].name, "Nurglings");
  assert.equal(daemons[0].models, 3);

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Dogue Chasseur"), 2);
  assert.equal(count("Dogue Karnivore"), 3);
  assert.equal(count("Dogue Rabatteur"), 3);
  assert.equal(count("Chevalier Cerastus Castigateur du Chaos"), 1);
  assert.equal(count("Chevalier Pillard"), 1);
});

test("CK 5.0 routes Chaos Knights and allied Nurglings to separate real catalogue roots", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-knights-ck5-0.html")
  );
  const packs = makeMixedPacks();
  const supported = getSupportedFactions().filter(faction =>
    ["chaos-knights", "chaos-daemons"].includes(faction.id)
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
    ["chaos-daemons", "chaos-knights"]
  );
  assert.deepEqual(
    result.groups.map(group => [group.faction.id, group.resolution.reports.length]).sort(),
    [["chaos-daemons", 1], ["chaos-knights", 10]]
  );
  assert.equal(result.reports.length, 11);
  assert.ok(result.reports.every(report => report.matched));

  const daemonReport = result.reports.find(report => report.unit === "Nurglings");
  assert.equal(daemonReport.factionId, "chaos-daemons");
  assert.equal(daemonReport.ready, true);

  const knightReports = result.reports.filter(report =>
    report.factionId === "chaos-knights"
  );
  assert.equal(knightReports.length, 10);
  const readyKnights = knightReports.filter(report => report.ready);
  const blockedKnights = knightReports.filter(report => !report.ready);
  assert.equal(readyKnights.length, 9);
  assert.deepEqual(
    blockedKnights.map(report => report.unit),
    ["Chevalier Cerastus Castigateur du Chaos"]
  );

  const despoiler = knightReports.find(report => report.unit === "Chevalier Pillard");
  assert.equal(despoiler.ready, true);
  assert.ok(despoiler.models.some(model =>
    model.equipment.some(item => item.name === "Despoiler gatling cannon")
  ));
  const hounds = knightReports.filter(report => report.unit === "Dogue Chasseur");
  assert.equal(hounds.length, 2);
  assert.ok(hounds.every(report => report.ready));
  const karnivores = knightReports.filter(report => report.unit === "Dogue Karnivore");
  assert.equal(karnivores.length, 3);
  assert.ok(karnivores.every(report => report.ready));
  const stalkers = knightReports.filter(report => report.unit === "Dogue Rabatteur");
  assert.equal(stalkers.length, 3);
  assert.ok(stalkers.every(report => report.ready));

  // The Castigator's ALN profile has older Strike/Sweep characteristics
  // (4/12 attacks) than the pinned 11th-edition catalogue (5/15 attacks).
  // Keep the mismatch visible; never translate it into a ready selection.
  assert.equal(
    blockedKnights[0].issues.some(issue => issue.code === "unresolved_models"),
    true
  );
  assert.deepEqual(result.forces, []);
  assert.equal(result.ready, false);
});
