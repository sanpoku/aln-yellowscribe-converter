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
const {
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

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
  assert.ok(result.reports.every(report => report.matched));
  assert.ok(result.reports.every(report => report.ready));
  assert.equal(result.ready, true);
  assert.equal(result.forces.length, 2);

  const despoiler = knightReports.find(report => report.unit === "Chevalier Pillard");
  assert.ok(despoiler);
  assert.equal(despoiler.ready, true);
  const despoilerEquipment = despoiler.models.flatMap(model => model.equipment || []);
  for (const name of ["Despoiler gatling cannon", "Heavy darkflamer"]) {
    assert.equal(
      despoilerEquipment
        .filter(item => item.name === name)
        .reduce((sum,item) => sum + item.count,0),
      2
    );
  }

  const castigator = knightReports.find(report =>
    report.unit === "Chevalier Cerastus Castigateur du Chaos"
  );
  assert.equal(castigator.ready, true);
  assert.ok(castigator.issues.some(issue => issue.code === "unmatched_enhancement"));

  const huntsmen = knightReports.filter(report => report.unit === "Dogue Chasseur");
  const karnivores = knightReports.filter(report => report.unit === "Dogue Karnivore");
  const stalkers = knightReports.filter(report => report.unit === "Dogue Rabatteur");
  assert.equal(huntsmen.length, 2);
  assert.equal(karnivores.length, 3);
  assert.equal(stalkers.length, 3);
  assert.ok([...huntsmen,...karnivores,...stalkers].every(report => report.ready));
});


test("mixed Chaos Knights and Daemons ROSZ export keeps two independent catalogue roots", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-knights-ck5-0.html")
  );
  const packs = makeMixedPacks();
  const supported = getSupportedFactions().filter(faction =>
    ["chaos-knights", "chaos-daemons"].includes(faction.id)
  );

  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(parsed.points, 1990);
  assert.equal(resolution.ready, true);
  assert.equal(resolution.forces.length, 2);
  assert.equal(resolution.reports.length, 11);
  assert.ok(resolution.reports.every(report => report.ready));

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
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
  assert.equal(forces.length, 2);

  const forceMetadata = forces.map((_, force) => ({
    name: $(force).attr("catalogueName"),
    id: $(force).attr("catalogueId"),
    revision: $(force).attr("catalogueRevision"),
    selections: $(force).children("selections").children("selection")
      .map((__, selection) => $(selection).attr("name"))
      .get()
      .sort()
  })).get().sort((a,b) => a.id.localeCompare(b.id));

  assert.deepEqual(forceMetadata, [
    {
      name: "Chaos - Chaos Daemons",
      id: "d265-877b-e03d-30ca",
      revision: "10602",
      selections: ["Nurglings"]
    },
    {
      name: "Chaos - Chaos Knights",
      id: "46d8-abc8-ef3a-9f85",
      revision: "10602",
      selections: resolution.reports
        .filter(report => report.factionId === "chaos-knights")
        .map(report => report.catalogueUnitName)
        .sort()
    }
  ]);
});
