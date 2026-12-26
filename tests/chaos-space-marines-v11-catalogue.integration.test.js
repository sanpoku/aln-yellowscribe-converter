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
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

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

  const readyReports = result.reports.filter(report => report.ready);
  const blockedReports = result.reports.filter(report => !report.ready);
  assert.equal(readyReports.length, 10);
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    [
      "Huron Blackheart",
      "Kravek Morne",
      "Légionnaires",
      "Légionnaires",
      "Rhino du Chaos",
      "Escouade Terminator du Chaos",
      "Havocs",
      "Obliterators",
      "Mutilators",
      "Pillards Red Corsairs"
    ].sort()
  );
  assert.equal(blockedReports.length, 3);

  const masters = result.reports.find(report => report.unit === "Maitres du Maelstrom");
  assert.ok(masters);
  assert.equal(masters.ready, false);
  assert.deepEqual(
    masters.models.map(model => [model.name, model.count]).sort(),
    [
      ["Captain Sargotta", 1],
      ["Garlon Souleater", 1],
      ["Garreon the Corpsemaster", 1],
      ["Katar Garrix", 1],
      ["The Enforcer", 1]
    ].sort()
  );
  assert.deepEqual(
    masters.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    [
      "Laspistol",
      "Power sabre",
      "Force stave",
      "Mind Wrench",
      "Absolvor bolt pistol",
      "Reductor array",
      "Bolt pistol",
      "Axe of Ending",
      "Londaxi maimer",
      "Bionic gauntlet"
    ].sort()
  );
  const mastersUnmatched = masters.issues
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || []);
  assert.deepEqual(mastersUnmatched.map(item => item.name), ["Pistolet bolter"]);

  const katar = parsed.units.find(unit => unit.name === "Maitres du Maelstrom")
    .weapons.find(weapon => weapon.name === "Pistolet bolter");
  assert.equal(katar.S, "4");
  assert.equal(katar.AP, "-1");

  const legionaries = result.reports.filter(report => report.unit === "Légionnaires");
  assert.equal(legionaries.length, 2);
  assert.ok(legionaries.every(report => report.ready));
  for (const report of legionaries) {
    const standardModels = report.models.find(model => model.name === "Legionary");
    assert.ok(standardModels);
    assert.deepEqual(
      standardModels.equipment
        .filter(item => item.name !== "None")
        .map(item => [item.name, item.count])
        .sort(),
      [
        ["Boltgun", standardModels.count],
        ["Bolt pistol", standardModels.count],
        ["Close combat weapon", standardModels.count]
      ].sort()
    );
  }

  const obliterators = result.reports.find(report => report.unit === "Obliterators");
  assert.equal(obliterators.ready, true);
  assert.deepEqual(
    obliterators.models[0].equipment.map(item => item.name).sort(),
    ["Crushing fists", "Fleshmetal guns"].sort()
  );

  const mutilators = result.reports.find(report => report.unit === "Mutilators");
  assert.equal(mutilators.ready, true);
  assert.equal(mutilators.models[0].equipment[0].name, "Fleshmetal weapons");

  const redCorsairs = result.reports.find(report => report.unit === "Pillards Red Corsairs");
  assert.equal(redCorsairs.ready, true);
  assert.deepEqual(
    redCorsairs.models.map(model => [model.name, model.count]).sort(),
    [["Red Corsairs Raider Champion", 1], ["Red Corsairs Raider", 4]].sort()
  );

  const discordant = result.reports.find(report =>
    report.unit === "Seigneur de la Discorde sur Métarôdeur"
  );
  assert.equal(discordant.ready, false);
  assert.ok(discordant.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail => detail.name === "Pistolet bolter")
  ));

  const defiler = result.reports.find(report => report.unit === "Profanateur");
  assert.equal(defiler.ready, false);
  assert.ok(defiler.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail => detail.name === "Pinces cisailleuses")
  ));
});


test("Wulfrik_pastis CSM V11 ROSZ export rejects the full roster but serializes ten verified selections", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-space-marines-v11-2000pt.html")
  );
  const imported = makeChaosSpaceMarinesPack();
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "chaos-space-marines"
  );

  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      assert.equal(name, "Chaos Space Marines");
      return imported;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 13);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 10);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 3);
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 10);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack: imported.pack,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );

  const group = resolution.groups[0];
  const archive = await buildResolvedRosterArchive({
    title: parsed.title,
    forces: [{
      pack: group.imported.pack,
      units: group.resolution.resolvedUnits,
      forceName: group.faction.name
    }]
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);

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
  assert.equal(forces.attr("catalogueId"), "c8da-e875-58f7-f6d6");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = group.resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 10);
  assert.deepEqual(exportedNames, expectedNames);
});
