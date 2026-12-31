const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { getSupportedFactions } = require("../catalogue-source");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");
const { getDefaultFactionAliases } = require("../faction-aliases");
const {
  buildCatalogueEntryIndex,
  buildEquipmentProfilesByName,
  matchModelEquipmentOptions,
  normalizeCatalogueName,
  resolveTopLevelEntry,
  resolveModelEntries,
  unitProfileMatches
} = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");
const CHAOS_KNIGHTS = path.join(FIXTURES, "chaos-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-orks-dracos121-1879969-meks-mixed-faction.html")
  );
}

function makePack(rootXml, gameSystemXml, libraryXmls = []) {
  const pack = parseCataloguePack({
    rootXml,
    libraryXmls,
    gameSystemXml
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function loadMixedPacks() {
  const gameSystem = readFixture(ORKS, "Warhammer 40,000.gst");
  const orks = makePack(
    readFixture(ORKS, "Orks.cat"),
    gameSystem
  );
  const chaosKnights = makePack(
    readFixture(CHAOS_KNIGHTS, "Chaos - Chaos Knights.cat"),
    gameSystem,
    [readFixture(CHAOS_KNIGHTS, "Chaos - Chaos Knights Library.cat")]
  );

  return {
    Orks: {
      pack: orks,
      summary: { catalogue: { name: orks.rootCatalogue.name } }
    },
    "Chaos Knights": {
      pack: chaosKnights,
      summary: { catalogue: { name: chaosKnights.rootCatalogue.name } }
    }
  };
}

async function resolveMixedList(parsed) {
  const packs = loadMixedPacks();
  const supported = getSupportedFactions().filter(faction =>
    ["orks", "chaos-knights"].includes(faction.id)
  );

  return resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
}

function reportFor(reports, name, index = 0) {
  const matches = reports.filter(report => report.unit === name);
  assert.ok(matches.length > index, "Missing resolver report " + name + " #" + index);
  return matches[index];
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

test("Dracos121 mixed roster routes Orks and Chaos Knights to their own catalogue roots and preserves exact blockers", async () => {
  const parsed = loadList();
  const resolution = await resolveMixedList(parsed);

  assert.equal(parsed.points, 3035);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.equal(resolution.reports.length, 19);
  assert.deepEqual(
    resolution.selectedFactions.map(faction => faction.id).sort(),
    ["chaos-knights", "orks"]
  );
  assert.deepEqual(
    resolution.groups.map(group => [
      group.faction.id,
      group.resolution.reports.length
    ]).sort((a, b) => a[0].localeCompare(b[0])),
    [["chaos-knights", 1], ["orks", 18]]
  );

  const orksReports = resolution.reports.filter(report => report.factionId === "orks");
  const knightReports = resolution.reports.filter(report => report.factionId === "chaos-knights");
  assert.equal(orksReports.length, 18);
  assert.equal(knightReports.length, 1);
  assert.ok(orksReports.every(report => report.routingMethod === "unit_keyword"));
  assert.deepEqual(
    resolution.reports.map(report => report.sourceIndex),
    Array.from({ length: 19 }, (_, index) => index)
  );

  const knight = reportFor(resolution.reports, "Chevalier Tyran");
  assert.equal(knight.factionId, "chaos-knights");
  assert.equal(knight.routingMethod, "unit_keyword");
  assert.equal(knight.matched, true,
    "The explicit Chaos Knights alias must identify Knight Tyrant without routing the card to Orks.");
  assert.equal(knight.catalogueUnitName, "Knight Tyrant");
  assert.equal(knight.ready, false);
  assert.ok(knight.issues.some(issue => issue.code === "unresolved_models"),
    "The catalogue's missing invulnerable save must keep the source card blocked.");

  const orksNotFound = orksReports
    .filter(report => report.matched !== true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(orksNotFound, ["Gorkanaute"]);
  assert.equal(orksReports.filter(report => report.matched === true).length, 17);

  const kariolReport = reportFor(orksReports, "Kariol' Kichass'");
  assert.equal(kariolReport.matched, true,
    "The explicit Kill Rig alias should expose its real catalogue candidate.");
  assert.equal(kariolReport.catalogueUnitName, "Kill Rig");
  assert.equal(kariolReport.ready, false,
    "The three unresolved Kill Rig wargear items must keep the card blocked.");
  const kariolProfileIssues = issueDetails(kariolReport, "unmatched_equipment");
  for (const [sourceName, catalogueName] of [
    ["Lobeur Lourd", "Eavy Lobba"],
    ["Lames de scie", "Saw Blades"]
  ]) {
    assert.ok(kariolProfileIssues.some(detail =>
      detail.name === sourceName &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes(catalogueName)
    ), sourceName + " must remain a named, explicit catalogue profile conflict.");
  }
  assert.ok(kariolProfileIssues.some(detail =>
    detail.name === "Kanon kipik'" &&
    detail.reason === "ALN conditional anti-MONSTER/VEHICLE charge and Overwatch effect is absent from the pinned Stikka Kannon profile" &&
    detail.candidateOptionNames?.includes("Stikka Kannon")
  ), "The numeric-only Stikka Kannon match must be blocked because its conditional source effect is missing.");

  const orksResolution = { reports: orksReports };
  const ghaz = reportFor(orksResolution.reports, "Ghazghkull Thraka");
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Ghazghkull Thraka" &&
    detail.sourceStats?.T === "6" && detail.sourceStats?.W === "10" &&
    detail.catalogueStats?.T === "10" && detail.catalogueStats?.W === "16"
  ));
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Makari" &&
    detail.reason === "no unique catalogue model match"
  ));

  const bossDresseur = reportFor(orksResolution.reports, "Boss Dresseur");
  assert.ok(issueDetails(bossDresseur, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Dresseur" &&
    detail.sourceStats?.T === "5" && detail.catalogueStats?.T === "6"
  ));

  const meks = orksReports.filter(report => report.unit === "Mek");
  assert.equal(meks.length, 3);
  for (const mek of meks) {
    assert.equal(mek.catalogueUnitName, "Mek");
    assert.ok(issueDetails(mek, "unmatched_equipment").some(detail =>
      detail.name === "Méga kalibr' kustom" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Kustom Mega-Slugga")
    ));
    assert.ok(issueDetails(mek, "unmatched_equipment").some(detail =>
      detail.name === "Klé à molett’" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Mek's Toolz")
    ));
  }

  const boyz = reportFor(orksReports, "Boyz");
  assert.ok(issueDetails(boyz, "unresolved_models").some(detail =>
    detail.sourceName === "Boss Nob" &&
    detail.sourceStats?.W === "2" && detail.catalogueStats?.W === "3"
  ));

  const gretchins = reportFor(orksReports, "Gretchins");
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Gretchins" &&
    detail.sourceStats?.SV === "7+" && detail.sourceStats?.OC === "2" &&
    detail.catalogueStats?.Sv === "6+" && detail.catalogueStats?.OC === "1"
  ));
  assert.ok(issueDetails(gretchins, "unresolved_models").some(detail =>
    detail.sourceName === "Fouettard" &&
    detail.reason === "no unique catalogue model match"
  ));

  const squighogs = reportFor(orksReports, "Boyz sur Squigliers");
  assert.ok(issueDetails(squighogs, "unresolved_models").some(detail =>
    detail.sourceName === "Boyz sur Squigliers" &&
    detail.sourceStats?.T === "7" && detail.catalogueStats?.T === "6"
  ));

  const kans = reportFor(orksReports, "Boit'kitu");
  assert.ok(issueDetails(kans, "unresolved_models").some(detail =>
    detail.sourceName === "Boit'kitu" &&
    detail.sourceStats?.M === "6" && detail.sourceStats?.T === "6" &&
    detail.catalogueStats?.M === "8\"" && detail.catalogueStats?.T === "7"
  ));

  const dreads = orksReports.filter(report => report.unit === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  assert.ok(issueDetails(dreads[0], "unmatched_equipment").some(detail =>
    detail.name === "Méga-klateur kustom" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));
  assert.ok(issueDetails(dreads[1], "unmatched_equipment").some(detail =>
    detail.name === "Pince de dread" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));

  const morkanaut = reportFor(orksReports, "Morkanaute");
  assert.equal(morkanaut.catalogueUnitName, "Morkanaut");
  assert.ok(issueDetails(morkanaut, "unresolved_models").some(detail =>
    detail.sourceName === "Morkanaute" &&
    detail.sourceStats?.M === "8" && detail.sourceStats?.SV === "3+/5++" &&
    detail.catalogueStats?.M === "9\"" && detail.catalogueStats?.Sv === "2+"
  ));

  assert.ok(resolution.reports.every(report => report.ready !== true));
  assert.equal(resolution.ready, false);
  assert.equal(resolution.forces.length, 0);

  const orksGroup = resolution.groups.find(group => group.faction.id === "orks");
  const knightsGroup = resolution.groups.find(group => group.faction.id === "chaos-knights");
  assert.equal(orksGroup.imported.pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(orksGroup.imported.pack.rootCatalogue.revision, "10602");
  assert.equal(knightsGroup.imported.pack.rootCatalogue.id, "46d8-abc8-ef3a-9f85");
  assert.equal(knightsGroup.imported.pack.rootCatalogue.revision, "10602");
});

test("Dracos121 Chevalier Tyran candidate is blocked by its source-only conditional invulnerable save", () => {
  const parsed = loadList();
  const sourceUnit = parsed.units.find(unit => unit.name === "Chevalier Tyran");
  assert.ok(sourceUnit);
  assert.equal(sourceUnit.stats.InvSv, "5++ (tir)");

  const pack = loadMixedPacks()["Chaos Knights"].pack;
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue =>
      catalogue.id !== pack.rootCatalogue.id
    )
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const candidate = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Knight Tyrant",
    sourceUnit,
    [pack.rootCatalogue],
    entryIndex
  );
  assert.ok(candidate, "The pinned Chaos Knights library must expose Knight Tyrant.");
  const unitProfile = candidate.target.profiles.find(profile =>
    String(profile.typeName).toLowerCase() === "unit"
  );
  assert.ok(unitProfile);
  assert.equal(unitProfile.characteristics.M, '8"');
  assert.equal(unitProfile.characteristics.T, "12");
  assert.equal(unitProfile.characteristics.Sv, "3+");
  assert.equal(unitProfile.characteristics.W, "28");
  assert.equal(unitProfile.characteristics.InSv, "");
  assert.equal(
    unitProfileMatches(sourceUnit.stats,candidate.target.profiles),
    true,
    "The default comparator must retain its established cross-faction behaviour."
  );
  assert.equal(
    unitProfileMatches(sourceUnit.stats,candidate.target.profiles,{
      requireInvulnerableSaveParity:true
    }),
    false,
    "ALN's conditional 5++ against shooting cannot match a catalogue profile with no invulnerable save."
  );

  const catalogueModels = resolveModelEntries(
    candidate.entryId,
    candidate.target,
    catalogueContext,
    entryIndex
  );
  assert.equal(catalogueModels.length,1);
  const model = catalogueModels[0];
  const factionAliases = getDefaultFactionAliases(pack.rootCatalogue.name);
  const equipmentProfiles = buildEquipmentProfilesByName(
    sourceUnit,
    factionAliases.equipmentProfileAliases
  );
  const exactWeaponAliases = [
    ["Fuseur Souffle du Démon jumelé","Twin daemonbreath meltagun"],
    ["Lance-missile Foudregheist","Gheiststrike missile launcher"],
    ["Canon Profanateur jumelé","Twin Desecrator cannon"],
    ["Lance Volcano-sulfure","Brimstone volcano lance"],
    ["Pieds titanesques","Titanic feet"]
  ];
  for (const [sourceName,catalogueName] of exactWeaponAliases) {
    const item = sourceUnit.equipmentItems.find(option => option.name === sourceName);
    assert.ok(item, "Expected ALN equipment item " + sourceName);
    const match = matchModelEquipmentOptions(
      model,
      [item],
      factionAliases.equipmentAliases,
      equipmentProfiles
    );
    const explicitMatches = match.matches.filter(result =>
      result.sourceName === sourceName && result.inferredFromCompositeParent !== true
    );
    assert.ok(explicitMatches.length > 0,sourceName + " should match an exact catalogue profile.");
    assert.ok(explicitMatches.every(result =>
      normalizeCatalogueName(result.option.name) === normalizeCatalogueName(catalogueName)
    ),sourceName + " matched unexpected catalogue options: " +
      JSON.stringify(explicitMatches.map(result => result.option.name)));
    assert.equal(
      explicitMatches.reduce((sum,result) => sum + result.count,0),
      Number(item.count === undefined ? 1 : item.count),
      sourceName + " must preserve the ALN equipment quantity across its catalogue slots."
    );
    assert.equal(match.unmatched.length,0);
    assert.equal(match.ambiguous.length,0);
    assert.equal(match.profileMismatches.length,0);
  }

  const ectoplasma = sourceUnit.equipmentItems.find(option =>
    option.name === "Décimateur Ectoplasma"
  );
  assert.ok(ectoplasma, "Expected one ALN Ectoplasma inventory item.");
  const ectoplasmaStandard = sourceUnit.weapons.find(weapon =>
    weapon.name === "Décimateur Ectoplasma - Standard"
  );
  const ectoplasmaSupercharge = sourceUnit.weapons.find(weapon =>
    weapon.name === "Décimateur Ectoplasma - Surcharge"
  );
  assert.ok(ectoplasmaStandard);
  assert.ok(ectoplasmaSupercharge);
  assert.equal(ectoplasmaStandard.S, "8");
  assert.equal(ectoplasmaSupercharge.S, "9");
  const ectoplasmaMatch = matchModelEquipmentOptions(
    model,
    [ectoplasma],
    factionAliases.equipmentAliases,
    equipmentProfiles
  );
  assert.equal(ectoplasmaMatch.matches.length,0,
    "The single Ectoplasma inventory item must remain blocked when either ALN firing profile conflicts.");
  assert.deepEqual(ectoplasmaMatch.unmatched,["Décimateur Ectoplasma"]);
  assert.ok(ectoplasmaMatch.profileMismatches.some(issue =>
    issue.sourceName === "Décimateur Ectoplasma" &&
    issue.candidateOptionNames.includes("Ectoplasma decimator") &&
    issue.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));
});

test("Dracos121 Gorkanaut and Kill Rig lookalikes remain blocked by exact source-versus-catalogue profile conflicts", async () => {
  const parsed = loadList();
  const pack = loadMixedPacks().Orks.pack;
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue =>
      catalogue.id !== pack.rootCatalogue.id
    )
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);

  function candidateFor(sourceName, catalogueName) {
    const sourceUnit = parsed.units.find(unit => unit.name === sourceName);
    assert.ok(sourceUnit, "Missing source card " + sourceName);
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      catalogueName,
      sourceUnit,
      [pack.rootCatalogue],
      entryIndex
    );
    assert.ok(entry, "Expected pinned catalogue candidate " + catalogueName);
    const unitProfile = entry.target.profiles.find(profile =>
      String(profile.typeName).toLowerCase() === "unit"
    );
    assert.ok(unitProfile, "Expected Unit profile on " + catalogueName);
    return { sourceUnit, entry, unitProfile: unitProfile.characteristics };
  }

  function optionProfile(candidate, optionName, typeName) {
    const matches = [];
    const visited = new Set();
    function visit(entry) {
      if (!entry || typeof entry !== "object" || visited.has(entry)) return;
      visited.add(entry);
      for (const link of entry.entryLinks || []) {
        if (link.name !== optionName) continue;
        const target = entryIndex.get(link.targetId);
        if (target) matches.push(target);
      }
      for (const child of entry.selectionEntries || []) visit(child);
      for (const group of entry.selectionEntryGroups || []) visit(group);
    }
    visit(candidate.entry.target);
    assert.equal(
      matches.length,
      1,
      "Expected one linked " + optionName + " profile in " + candidate.entry.name
    );
    const profile = (matches[0].profiles || []).find(item =>
      String(item.typeName).toLowerCase() === String(typeName).toLowerCase()
    );
    assert.ok(profile, "Expected " + typeName + " profile for " + optionName);
    return profile.characteristics;
  }

  function optionProfiles(candidate, optionName, typeName) {
    const matches = [];
    const visited = new Set();
    function visit(entry) {
      if (!entry || typeof entry !== "object" || visited.has(entry)) return;
      visited.add(entry);
      for (const link of entry.entryLinks || []) {
        if (link.name !== optionName) continue;
        const target = entryIndex.get(link.targetId);
        if (target) matches.push(target);
      }
      for (const child of entry.selectionEntries || []) visit(child);
      for (const group of entry.selectionEntryGroups || []) visit(group);
    }
    visit(candidate.entry.target);
    assert.equal(
      matches.length,
      1,
      "Expected one linked " + optionName + " entry in " + candidate.entry.name
    );
    const profiles = (matches[0].profiles || []).filter(item =>
      String(item.typeName).toLowerCase() === String(typeName).toLowerCase()
    );
    assert.ok(profiles.length, "Expected " + typeName + " profiles for " + optionName);
    return profiles;
  }

  const gork = candidateFor("Gorkanaute", "Gorkanaut");
  assert.deepEqual(
    {
      M: gork.sourceUnit.stats.M,
      T: gork.sourceUnit.stats.T,
      SV: gork.sourceUnit.stats.SV,
      W: gork.sourceUnit.stats.W
    },
    { M: "8", T: "12", SV: "3+/6++", W: "20" }
  );
  assert.deepEqual(
    {
      M: gork.unitProfile.M,
      T: gork.unitProfile.T,
      Sv: gork.unitProfile.Sv,
      W: gork.unitProfile.W
    },
    { M: '9"', T: "12", Sv: "2+", W: "20" }
  );
  assert.notEqual(gork.sourceUnit.stats.M, gork.unitProfile.M,
    "The source Gorkanaute movement must not be silently mapped to Gorkanaut M9.");
  assert.notEqual(gork.sourceUnit.stats.SV.split("/")[0], gork.unitProfile.Sv,
    "The source 3+ armour save must not be treated as the catalogue 2+ save.");

  const gorkAliases = getDefaultFactionAliases(pack.rootCatalogue.name);
  assert.equal(gorkAliases.unitAliases?.["Gorkanaute"], undefined,
    "Do not add a unit alias while movement and armour-save characteristics conflict.");
  const sourceWeapon = name => {
    const weapon = gork.sourceUnit.weapons.find(item => item.name === name);
    assert.ok(weapon, "Expected ALN Gorkanaut weapon profile " + name);
    return weapon;
  };

  const megaShoota = sourceWeapon("Méga-fling' d'la morkitu");
  const catalogueMegaShoota = optionProfiles(
    gork, "Deffstorm mega-shoota", "Ranged Weapons"
  );
  assert.equal(catalogueMegaShoota.length, 2,
    "The catalogue has separate Aimed and Point Blank Deffstorm mega-shoota profiles.");
  const aimedMegaShoota = catalogueMegaShoota.find(profile =>
    /Aimed$/i.test(profile.name)
  );
  assert.ok(aimedMegaShoota, "Expected the Aimed Deffstorm mega-shoota profile.");
  assert.deepEqual(
    [megaShoota.A, megaShoota.BSWS, megaShoota.S, megaShoota.AP, megaShoota.D],
    ["20", "5+", "6", "-1", "1"]
  );
  assert.deepEqual(
    [aimedMegaShoota.characteristics.A, aimedMegaShoota.characteristics.BS,
      aimedMegaShoota.characteristics.S, aimedMegaShoota.characteristics.AP,
      aimedMegaShoota.characteristics.D],
    ["20", "5+", "6", "-1", "1"],
    "The Aimed profile is a numeric near-match, not proof of full weapon equivalence."
  );
  assert.match(megaShoota.Keywords, /Tir Rapide 10/i);
  assert.match(aimedMegaShoota.characteristics.Keywords, /Lethal Hits: non-Monster\/Vehicle/i);
  assert.doesNotMatch(aimedMegaShoota.characteristics.Keywords, /Rapid Fire 10/i,
    "The catalogue's Lethal Hits rider does not reproduce the ALN Rapid Fire 10 keyword.");

  const twinBigShoota = sourceWeapon("Gros fling' jumelé");
  const catalogueDualBigShoota = optionProfile(gork, "Dual Big Shoota", "Ranged Weapons");
  assert.equal(twinBigShoota.A, "3");
  assert.equal(catalogueDualBigShoota.A, "6",
    "The source twin big shoota profile does not match the candidate's doubled attack count.");

  const rokkit = sourceWeapon("Lance-rokettes");
  const catalogueRokkitProfiles = optionProfiles(gork, "Rokkit launcha", "Ranged Weapons");
  const catalogueBusta = catalogueRokkitProfiles.find(profile => /Busta$/i.test(profile.name));
  assert.ok(catalogueBusta, "Expected the Busta Rokkit launcha profile.");
  assert.equal(rokkit.A, "D3");
  assert.equal(catalogueBusta.characteristics.A, "2");
  assert.equal(rokkit.S, "9");
  assert.equal(catalogueBusta.characteristics.S, "10");
  assert.equal(rokkit.AP, catalogueBusta.characteristics.AP);
  assert.equal(rokkit.D, catalogueBusta.characteristics.D);

  const skorcha = sourceWeapon("Karbonizeur");
  const catalogueSkorcha = optionProfile(gork, "Skorcha", "Ranged Weapons");
  assert.equal(skorcha.A, "D6");
  assert.equal(catalogueSkorcha.A, "3");
  assert.equal(skorcha.S, catalogueSkorcha.S);
  assert.equal(skorcha.AP, "-1");
  assert.equal(catalogueSkorcha.AP, "0");

  const klawStrike = sourceWeapon("Pince de Gork - Frappe");
  const klawSweep = sourceWeapon("Pince de Gork - Balayage");
  const catalogueKlaw = optionProfile(gork, "Klaw of Gork", "Melee Weapons");
  assert.deepEqual(
    [klawStrike.A, klawStrike.S, klawStrike.AP, klawStrike.D],
    ["5", "18", "-3", "6"]
  );
  assert.deepEqual(
    [klawSweep.A, klawSweep.S, klawSweep.AP, klawSweep.D],
    ["15", "8", "-1", "2"]
  );
  assert.deepEqual(
    [catalogueKlaw.A, catalogueKlaw.S, catalogueKlaw.AP, catalogueKlaw.D],
    ["6", "18", "-3", "6"]
  );
  assert.notEqual(klawStrike.A, catalogueKlaw.A);
  assert.notEqual(klawSweep.S, catalogueKlaw.S,
    "The ALN Sweep profile has no equivalent second catalogue Klaw of Gork mode.");

  const mork = candidateFor("Morkanaute", "Morkanaut");
  assert.deepEqual(
    {
      M: mork.sourceUnit.stats.M,
      T: mork.sourceUnit.stats.T,
      SV: mork.sourceUnit.stats.SV,
      W: mork.sourceUnit.stats.W
    },
    { M: "8", T: "12", SV: "3+/5++", W: "20" }
  );
  assert.deepEqual(
    {
      M: mork.unitProfile.M,
      T: mork.unitProfile.T,
      Sv: mork.unitProfile.Sv,
      W: mork.unitProfile.W,
      InSv: mork.unitProfile.InSv
    },
    { M: '9"', T: "12", Sv: "2+", W: "20", InSv: "5+" }
  );
  assert.notEqual(mork.sourceUnit.stats.M, mork.unitProfile.M,
    "The source Morkanaut movement must not be silently mapped to catalogue M9.");
  assert.notEqual(mork.sourceUnit.stats.SV.split("/")[0], mork.unitProfile.Sv,
    "The source 3+ armour save must not be treated as catalogue 2+.");

  const morkWeapon = name => {
    const weapon = mork.sourceUnit.weapons.find(item => item.name === name);
    assert.ok(weapon, "Expected ALN Morkanaut weapon profile " + name);
    return weapon;
  };

  const morkTwinShoota = morkWeapon("Gros fling' jumelé");
  const catalogueMorkDualShoota = optionProfile(
    mork, "Dual Big Shoota", "Ranged Weapons"
  );
  assert.equal(morkTwinShoota.A, "3");
  assert.equal(catalogueMorkDualShoota.A, "6");
  assert.equal(morkTwinShoota.BSWS, "5+");
  assert.equal(catalogueMorkDualShoota.BS, "4+");

  const morkRokkits = morkWeapon("Lance-rokettes");
  const catalogueMorkRokkitProfiles = optionProfiles(
    mork, "Rokkit launcha", "Ranged Weapons"
  );
  const catalogueMorkBusta = catalogueMorkRokkitProfiles.find(profile =>
    /Busta$/i.test(profile.name)
  );
  assert.ok(catalogueMorkBusta, "Expected the Morkanaut Busta Rokkit launcha profile.");
  assert.deepEqual(
    [morkRokkits.A, morkRokkits.BSWS, morkRokkits.S, morkRokkits.AP, morkRokkits.D],
    ["D3", "5+", "9", "-2", "3"]
  );
  assert.deepEqual(
    [catalogueMorkBusta.characteristics.A, catalogueMorkBusta.characteristics.BS,
      catalogueMorkBusta.characteristics.S, catalogueMorkBusta.characteristics.AP,
      catalogueMorkBusta.characteristics.D],
    ["2", "4+", "10", "-2", "3"]
  );

  const megaBlasta = morkWeapon("Méga-klateur kustom");
  const catalogueMorkMegaBlasta = optionProfile(
    mork, "Kustom mega-blasta", "Ranged Weapons"
  );
  assert.deepEqual(
    [megaBlasta.A, megaBlasta.BSWS, megaBlasta.S, megaBlasta.AP, megaBlasta.D],
    ["3", "5+", "9", "-2", "D6"]
  );
  assert.deepEqual(
    [catalogueMorkMegaBlasta.A, catalogueMorkMegaBlasta.BS,
      catalogueMorkMegaBlasta.S, catalogueMorkMegaBlasta.AP,
      catalogueMorkMegaBlasta.D],
    ["3", "4+", "9", "-2", "3"]
  );

  const megaZappa = morkWeapon("Mega-zapeur kustom");
  const catalogueMorkMegaZappa = optionProfile(
    mork, "Kustom mega-zappa", "Ranged Weapons"
  );
  assert.deepEqual(
    [megaZappa.A, megaZappa.BSWS, megaZappa.S, megaZappa.AP, megaZappa.D],
    ["D6+3", "5+", "10", "-2", "D6"]
  );
  assert.deepEqual(
    [catalogueMorkMegaZappa.A, catalogueMorkMegaZappa.BS,
      catalogueMorkMegaZappa.S, catalogueMorkMegaZappa.AP,
      catalogueMorkMegaZappa.D],
    ["3", "4+", "12", "-2", "4"]
  );

  const morkKlawStrike = morkWeapon("Pince de Gork - Frappe");
  const morkKlawSweep = morkWeapon("Pince de Gork - Balayage");
  const catalogueMorkKlaw = optionProfile(mork, "Klaw of Mork", "Melee Weapons");
  assert.equal(morkKlawStrike.A, "4");
  assert.equal(catalogueMorkKlaw.A, "5");
  assert.deepEqual(
    [morkKlawSweep.A, morkKlawSweep.S, morkKlawSweep.AP, morkKlawSweep.D],
    ["12", "8", "-1", "2"]
  );
  assert.deepEqual(
    [catalogueMorkKlaw.A, catalogueMorkKlaw.S,
      catalogueMorkKlaw.AP, catalogueMorkKlaw.D],
    ["5", "18", "-3", "6"]
  );
  assert.notEqual(morkKlawSweep.S, catalogueMorkKlaw.S,
    "The Morkanaut Sweep profile has no separate catalogue Klaw of Mork mode.");

  const kariol = candidateFor("Kariol' Kichass'", "Kill Rig");
  assert.deepEqual(
    {
      M: kariol.sourceUnit.stats.M.replace(/"/g, ""),
      T: kariol.sourceUnit.stats.T,
      SV: kariol.sourceUnit.stats.SV,
      W: kariol.sourceUnit.stats.W,
      LD: kariol.sourceUnit.stats.LD,
      OC: kariol.sourceUnit.stats.OC
    },
    {
      M: kariol.unitProfile.M.replace(/"/g, ""),
      T: kariol.unitProfile.T,
      SV: kariol.unitProfile.Sv,
      W: kariol.unitProfile.W,
      LD: kariol.unitProfile.LD,
      OC: kariol.unitProfile.OC
    },
    "The Kill Rig base Unit profile is a plausible candidate, so the weapon-profile checks below must decide whether its loadout is safe."
  );

  const boyzBouchers = kariol.sourceUnit.weapons.find(weapon =>
    weapon.name === "Boyz bouchers"
  );
  const catalogueButchaBoyz = optionProfile(kariol, "Butcha Boyz", "Melee Weapons");
  assert.ok(boyzBouchers, "Expected ALN Boyz bouchers weapon profile.");
  assert.deepEqual(
    [boyzBouchers.A, boyzBouchers.BSWS, boyzBouchers.S, boyzBouchers.AP, boyzBouchers.D],
    ["4", "3+", "5", "-1", "1"]
  );
  assert.deepEqual(
    [catalogueButchaBoyz.A, catalogueButchaBoyz.WS, catalogueButchaBoyz.S,
      catalogueButchaBoyz.AP, catalogueButchaBoyz.D],
    ["4", "3+", "5", "-1", "1"]
  );
  assert.match(boyzBouchers.Keywords, /Anti-Monstre 4\+/i);
  assert.match(boyzBouchers.Keywords, /Anti-Véhicule 4\+/i);
  assert.match(boyzBouchers.Keywords, /Attaques Bonus/i);
  assert.match(catalogueButchaBoyz.Keywords, /Anti-Monster 4\+/i);
  assert.match(catalogueButchaBoyz.Keywords, /Anti-Vehicle 4\+/i);
  assert.match(catalogueButchaBoyz.Keywords, /Extra Attacks/i,
    "The catalogue's translated Extra Attacks keyword matches ALN Attaques Bonus.");

  const savageHorns = kariol.sourceUnit.weapons.find(weapon =>
    weapon.name === "Cornes et sabots sauvages"
  );
  const catalogueSavageHorns = optionProfile(
    kariol, "Savage Horns and Hooves", "Melee Weapons"
  );
  assert.ok(savageHorns, "Expected ALN Cornes et sabots sauvages weapon profile.");
  assert.deepEqual(
    [savageHorns.A, savageHorns.BSWS, savageHorns.S, savageHorns.AP, savageHorns.D],
    ["4", "4+", "8", "-1", "3"]
  );
  assert.deepEqual(
    [catalogueSavageHorns.A, catalogueSavageHorns.WS, catalogueSavageHorns.S,
      catalogueSavageHorns.AP, catalogueSavageHorns.D],
    ["4", "4+", "8", "-1", "3"]
  );
  assert.match(savageHorns.Keywords, /Attaques Bonus/i);
  assert.match(savageHorns.Keywords, /Lance/i);
  assert.match(catalogueSavageHorns.Keywords, /Extra Attacks/i);
  assert.match(catalogueSavageHorns.Keywords, /Lance/i,
    "Both translated melee keywords are preserved on Savage Horns and Hooves.");

  const lobeur = kariol.sourceUnit.weapons.find(weapon => weapon.name === "Lobeur Lourd");
  const catalogueLobba = optionProfile(kariol, "Eavy Lobba", "Ranged Weapons");
  assert.ok(lobeur, "Expected ALN Lobeur Lourd weapon profile.");
  assert.equal(lobeur.A, "D6");
  assert.equal(catalogueLobba.A, "3");
  assert.equal(lobeur.S, catalogueLobba.S);
  assert.equal(lobeur.AP, catalogueLobba.AP);
  assert.equal(lobeur.D, catalogueLobba.D);
  assert.notEqual(lobeur.A, catalogueLobba.A,
    "D6 attacks must not be silently treated as the catalogue's fixed A3.");

  const sawBlades = kariol.sourceUnit.weapons.find(weapon => weapon.name === "Lames de scie");
  const catalogueSawBlades = optionProfile(kariol, "Saw Blades", "Melee Weapons");
  assert.ok(sawBlades, "Expected ALN Lames de scie weapon profile.");
  assert.equal(sawBlades.A, "6");
  assert.equal(catalogueSawBlades.A, "6");
  assert.equal(sawBlades.BSWS, "3+");
  assert.equal(catalogueSawBlades.WS, "3+");
  assert.equal(sawBlades.S, "10");
  assert.equal(catalogueSawBlades.S, "10");
  assert.equal(sawBlades.AP, "-1");
  assert.equal(catalogueSawBlades.AP, "-2");
  assert.notEqual(sawBlades.AP, catalogueSawBlades.AP,
    "The ALN AP-1 Saw Blades source profile must remain distinct from catalogue AP-2.");

  const stikka = kariol.sourceUnit.weapons.find(weapon => weapon.name === "Kanon kipik'");
  const catalogueStikka = optionProfile(kariol, "Stikka Kannon", "Ranged Weapons");
  assert.ok(stikka, "Expected ALN Kanon kipik' weapon profile.");
  assert.equal(stikka.A, "1");
  assert.equal(catalogueStikka.A, "1");
  assert.equal(stikka.BSWS, "5+");
  assert.equal(catalogueStikka.BS, "5+");
  assert.equal(stikka.S, "12");
  assert.equal(catalogueStikka.S, "12");
  assert.equal(stikka.AP, "-2");
  assert.equal(catalogueStikka.AP, "-2");
  assert.equal(stikka.D, "3");
  assert.equal(catalogueStikka.D, "3");
  assert.match(stikka.Keywords, /Si cause une touche contre Monstre ou Véhicule/i);
  assert.doesNotMatch(catalogueStikka.Keywords, /Si cause une touche/i,
    "The ALN conditional anti-monster/vehicle rider is not present in the pinned weapon profile.");

  const killRigModels = resolveModelEntries(
    kariol.entry.entryId,
    kariol.entry.target,
    catalogueContext,
    entryIndex
  );
  const killRigModel = killRigModels.find(model =>
    normalizeCatalogueName(model.name) === normalizeCatalogueName("Kill Rig")
  );
  assert.ok(killRigModel, "Expected the Kill Rig catalogue model entry.");
  const killRigAliases = getDefaultFactionAliases(pack.rootCatalogue.name).units["Kariol' Kichass'"];
  assert.ok(killRigAliases, "Expected the scoped Kill Rig diagnostic aliases.");
  const killRigEquipmentNames = [
    "Boyz bouchers",
    "Cornes et sabots sauvages",
    "Lobeur Lourd",
    "Lames de scie",
    "Kanon kipik'"
  ];
  const killRigEquipmentItems = killRigEquipmentNames.map(name => {
    const item = kariol.sourceUnit.equipmentItems.find(candidate => candidate.name === name);
    assert.ok(item, "Expected ALN Kill Rig equipment item " + name);
    return item;
  });
  const killRigEquipmentMatch = matchModelEquipmentOptions(
    killRigModel,
    killRigEquipmentItems,
    killRigAliases.equipmentAliases,
    buildEquipmentProfilesByName(kariol.sourceUnit)
  );
  const explicitKillRigMatches = killRigEquipmentMatch.matches.filter(result =>
    result.inferredFromCompositeParent !== true
  );
  assert.deepEqual(
    [...new Set(explicitKillRigMatches.map(result => result.sourceName))].sort(),
    ["Boyz bouchers", "Cornes et sabots sauvages", "Kanon kipik'"].sort(),
    "The raw numeric matcher sees three candidates, including the unsafe conditional Stikka Kannon lookalike."
  );
  const rawStikkaMatch = explicitKillRigMatches.find(result =>
    result.sourceName === "Kanon kipik'"
  );
  assert.equal(rawStikkaMatch?.option?.name, "Stikka Kannon",
    "The profile-only match must be explicitly blocked by the scoped pipeline guard.");
  assert.deepEqual(
    killRigEquipmentMatch.unmatched.sort(),
    ["Lames de scie", "Lobeur Lourd"].sort(),
    "The raw matcher must flag the two numeric profile conflicts while demonstrating that it incorrectly accepts the keyword-incompatible Stikka Kannon candidate."
  );

  assert.deepEqual(
    killRigEquipmentMatch.profileMismatches.map(issue => issue.sourceName).sort(),
    ["Lames de scie", "Lobeur Lourd"].sort(),
    "The Saw Blades AP and Eavy Lobba attack-count conflicts must remain explicit."
  );

  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => getSupportedFactions().filter(faction =>
      ["orks", "chaos-knights"].includes(faction.id)
    ),
    loadFactionCataloguePack: async name => {
      const loaded = loadMixedPacks()[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
  const gorkReport = reportFor(resolution.reports, "Gorkanaute");
  const kariolReport = reportFor(resolution.reports, "Kariol' Kichass'");
  assert.notEqual(gorkReport.matched, true,
    "An unresolved candidate must never be treated as a successful catalogue match.");
  assert.notEqual(gorkReport.ready, true,
    "An unresolved catalogue candidate must never become export-ready.");
  assert.ok(gorkReport.issues.some(issue => issue.code === "unit_not_found"));
  assert.equal(kariolReport.matched, true,
    "The explicit Kill Rig alias should resolve the real candidate entry.");
  assert.equal(kariolReport.catalogueUnitName, "Kill Rig");
  assert.notEqual(kariolReport.ready, true,
    "The matched Kill Rig candidate must remain blocked by its weapon profile conflicts.");
  assert.ok(kariolReport.issues.some(issue => issue.code === "unmatched_equipment"),
    "Kill Rig should report its Lobeur Lourd, Lames de scie and blocked Kanon kipik' profiles rather than being misreported as an unknown unit.");
});

test("Dracos121 complete mixed-faction roster is rejected by the multi-catalogue export gate", async () => {
  const parsed = loadList();
  const resolution = await resolveMixedList(parsed);

  assert.equal(parsed.points, 3035);
  assert.equal(parsed.units.length, 19);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.forces.length, 0);
  assert.equal(resolution.reports.length, 19);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );
});
