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
  assert.equal(readyReports.length, 4);
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    ["Bande de Cultistes", "Bande de Cultistes", "Dogue Brigand", "Possédés"].sort()
  );
  assert.equal(result.reports.filter(report => !report.ready).length, 11);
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

  const discordant = result.reports.find(report =>
    report.unit === "Seigneur de la Discorde sur Métarôdeur"
  );
  assert.equal(discordant.ready,false);
  assert.ok(discordant.issues.some(issue => issue.code === "unmatched_equipment"));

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

  const profileAudits = [
    ["Haarken Worldclaimer", "Haarken Worldclaimer", { T:"4" }, { T:"5" }],
    ["Huron Blackheart", "Huron Blackheart", { T:"4" }, { T:"6" }],
    ["Maître de la Possession", "Master of Possession", { T:"4" }, { T:"5" }],
    ["Techmancien", "Warpsmith", { T:"4" }, { T:"5" }],
    ["Légionnaires", "Legionaries", { T:"4" }, { T:"5" }],
    ["Escouade Terminator du Chaos", "Chaos Terminator Squad", { T:"5" }, { T:"6" }],
    ["Rapaces", "Raptors", { T:"4" }, { T:"5" }],
    ["Predator Annihilator du Chaos", "Chaos Predator Annihilator", { OC:"4" }, { OC:"3" }],
    ["Profanateur", "Defiler", { T:"10", W:"14" }, { T:"11", W:"18" }]
  ];

  for (const [unitName, catalogueName, sourceExpected, catalogueExpected] of profileAudits) {
    const sourceUnit = parsed.units.find(unit => unit.name === unitName);
    assert.ok(sourceUnit, `Missing ALN source card: ${unitName}`);
    const entry = resolveTopLevelEntry(
      csmPack.rootCatalogue,
      catalogueContext,
      catalogueName,
      sourceUnit,
      csmPack.topLevelCatalogues,
      entryIndex
    );
    assert.ok(entry, `Missing catalogue entry: ${catalogueName}`);
    const models = resolveModelEntries(
      entry.entryId,
      entry.target,
      catalogueContext,
      entryIndex
    );
    const profiles = models.flatMap(model =>
      model.matchingProfiles || model.profiles || []
    ).filter(profile => profile.typeName === "Unit");
    assert.ok(profiles.length > 0, `Missing Unit profiles for ${catalogueName}`);

    for (const [characteristic, value] of Object.entries(sourceExpected)) {
      assert.ok(sourceUnit.modelBreakdown.every(model =>
        model.stats?.[characteristic] === value
      ), `Unexpected ALN ${characteristic} for ${unitName}`);
    }
    for (const [characteristic, value] of Object.entries(catalogueExpected)) {
      assert.ok(profiles.every(profile =>
        profile.characteristics[characteristic] === value
      ), `Unexpected catalogue ${characteristic} for ${catalogueName}`);
    }
    assert.ok(sourceUnit.modelBreakdown.every(model =>
      !unitProfileMatches(model.stats, profiles)
    ), `The mismatched ${unitName} profile must remain rejected`);

    const report = result.reports.find(item => item.unit === unitName);
    assert.ok(report);
    assert.equal(report.ready, false);
    assert.ok(report.issues.some(issue => issue.code === "unresolved_models"));
  }

  // The Lord Discordant's translated Bolt Pistol is not a name-only alias:
  // ALN has S4/AP0 while the linked 11e catalogue option has S5/AP-1.
  const discordantSource = parsed.units.find(unit =>
    unit.name === "Seigneur de la Discorde sur Métarôdeur"
  );
  const sourceBoltPistol = discordantSource.weapons.find(weapon =>
    weapon.name === "Pistolet bolter"
  );
  assert.equal(sourceBoltPistol.S, "4");
  assert.equal(sourceBoltPistol.AP, "0");

  const csmLibrary = readFixture(CSM, "Chaos - Chaos Space Marines Library.cat");
  const boltPistolIdIndex = csmLibrary.indexOf('id="804a-d2f5-6e4c-7b74"');
  assert.notEqual(boltPistolIdIndex, -1);
  const boltPistolEntryStart = csmLibrary.lastIndexOf("<selectionEntry ", boltPistolIdIndex);
  const boltPistolEntryEnd = csmLibrary.indexOf("</selectionEntry>", boltPistolIdIndex);
  assert.ok(boltPistolEntryStart >= 0 && boltPistolEntryEnd > boltPistolEntryStart);
  const boltPistolEntry = csmLibrary.slice(
    boltPistolEntryStart,
    boltPistolEntryEnd + "</selectionEntry>".length
  );
  const boltPistolProfile = boltPistolEntry.match(
    /<profile name="Bolt Pistol"[^>]*>([\s\S]*?)<\/profile>/
  );
  assert.ok(boltPistolProfile);
  const boltPistolStats = Object.fromEntries([
    ...boltPistolProfile[1].matchAll(
      /<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g
    )
  ].map(match => [match[1], match[2].replace(/<[^>]*>/g, "").trim()]));
  assert.equal(boltPistolStats.S, "5");
  assert.equal(boltPistolStats.AP, "-1");
  assert.ok(discordant.issues.some(issue => issue.code === "unmatched_equipment"));

});


test("Fandolita mixed CSM and Chaos Knights ROSZ subset keeps two catalogue roots and rejects the full roster", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-space-marines-2000pt.html")
  );
  const packs = makeMixedPacks();
  const supported = getSupportedFactions().filter(faction =>
    ["chaos-space-marines", "chaos-knights"].includes(faction.id)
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

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 15);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.length, 15);
  assert.equal(resolution.reports.filter(report => report.ready).length, 4);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 11);
  assert.equal(resolution.groups.length, 2);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );

  const forces = resolution.groups
    .filter(group => group.resolution.resolvedUnits.length > 0)
    .map(group => ({
      pack: group.imported.pack,
      units: group.resolution.resolvedUnits,
      forceName: group.faction.name
    }));
  assert.equal(forces.length, 2);
  assert.deepEqual(
    forces.map(force => force.pack.rootCatalogue.id).sort(),
    ["46d8-abc8-ef3a-9f85", "c8da-e875-58f7-f6d6"].sort()
  );
  assert.equal(
    forces.reduce((sum, force) => sum + force.units.length, 0),
    4
  );

  const archive = await buildResolvedRosterArchive({
    title: parsed.title,
    forces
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
  const rosterForces = $("roster > forces > force");
  assert.equal(rosterForces.length, 2);

  const exportedForces = rosterForces.map((_, force) => ({
    name: $(force).attr("catalogueName"),
    id: $(force).attr("catalogueId"),
    revision: $(force).attr("catalogueRevision"),
    selections: $(force).children("selections").children("selection")
      .map((__, selection) => $(selection).attr("name"))
      .get()
      .sort()
  })).get().sort((a,b) => a.id.localeCompare(b.id));

  const expectedForces = resolution.groups
    .filter(group => group.resolution.resolvedUnits.length > 0)
    .map(group => ({
      name: group.imported.pack.rootCatalogue.name,
      id: group.imported.pack.rootCatalogue.id,
      revision: String(group.imported.pack.rootCatalogue.revision),
      selections: group.resolution.reports
        .filter(report => report.ready)
        .map(report => report.catalogueUnitName)
        .sort()
    }))
    .sort((a,b) => a.id.localeCompare(b.id));

  assert.deepEqual(exportedForces, expectedForces);
  assert.deepEqual(
    exportedForces.map(force => force.selections.length).sort((a,b) => a-b),
    [1,3]
  );
});
