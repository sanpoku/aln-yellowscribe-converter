const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const { getDefaultFactionAliases } = require("../faction-aliases");
const { buildCatalogueEntryIndex, resolveTopLevelEntry, resolveModelEntries } = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-cocotier62-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("second public Orks V11 roster preserves list totals, copies and model counts", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orks\s*:\s*2000 v11/i);
  assert.equal(parsed.points, 1960);
  assert.equal(parsed.units.length, 21, "ALN reports 21 army units after expanding repeated and model-composition rows.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 94);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const warbosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");
  assert.equal(warbosses.length, 3);

  const kopters = parsed.units.filter(unit => unit.name === "Kopters d'la Mort");
  assert.equal(kopters.length, 2);
  assert.ok(kopters.every(unit => unit.models === 3));

  const grotRows = parsed.units.filter(unit => unit.name.startsWith("Gretchins avec Fouettard"));
  assert.equal(grotRows.length, 2);
  assert.deepEqual(grotRows.map(unit => unit.models).sort((a,b) => a-b), [11,22]);

  const standardGrot = grotRows.find(unit => unit.models === 11);
  const grotProfile = standardGrot.modelBreakdown.find(model => model.name === "Gretchins");
  const runtherdProfile = standardGrot.modelBreakdown.find(model => model.name === "Fouettard");
  assert.ok(grotProfile);
  assert.ok(runtherdProfile);
  assert.equal(grotProfile.stats.SV, "7+");
  assert.equal(grotProfile.stats.OC, "2");

  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "orks");
});

test("Orks Gretchin and Runtherd profiles preserve the current catalogue composition blocker", () => {
  const parsed = loadList();
  const pack = loadPack();
  const sourceUnit = parsed.units.find(unit =>
    unit.name === "Gretchins avec Fouettard" && unit.models === 11
  );
  assert.ok(sourceUnit);

  const sourceGretchin = sourceUnit.modelBreakdown.find(model => model.name === "Gretchins");
  const sourceRuntherd = sourceUnit.modelBreakdown.find(model => model.name === "Fouettard");
  assert.ok(sourceGretchin);
  assert.ok(sourceRuntherd);
  assert.deepEqual(
    { M: sourceGretchin.stats.M, T: sourceGretchin.stats.T, SV: sourceGretchin.stats.SV, W: sourceGretchin.stats.W, LD: sourceGretchin.stats.LD, OC: sourceGretchin.stats.OC },
    { M: "6", T: "2", SV: "7+", W: "1", LD: "8+", OC: "2" }
  );
  assert.deepEqual(
    { M: sourceRuntherd.stats.M, T: sourceRuntherd.stats.T, SV: sourceRuntherd.stats.SV, W: sourceRuntherd.stats.W, LD: sourceRuntherd.stats.LD, OC: sourceRuntherd.stats.OC },
    { M: "6", T: "5", SV: "5+", W: "2", LD: "7+", OC: "1" }
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const entry = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Gretchin",
    sourceUnit,
    [pack.rootCatalogue],
    entryIndex
  );
  assert.ok(entry);
  assert.equal(entry.target.id, "de8f-24f9-c543-92b7");

  const catalogueModels = resolveModelEntries(entry.entryId, entry.target, catalogueContext, entryIndex);
  assert.deepEqual(
    catalogueModels.map(model => model.name),
    ["Gretchin"],
    "The Gretchin unit's selectable Models group contains Gretchin, not a separate Runtherd model."
  );
  const gretchinModel = catalogueModels.find(model => model.name === "Gretchin");
  const gretchinProfile = gretchinModel?.profiles.find(profile =>
    profile.name === "Gretchin" && profile.typeName === "Unit"
  );
  assert.ok(gretchinProfile);
  assert.deepEqual(
    Object.fromEntries(["M", "T", "Sv", "W", "LD", "OC"].map(key => [key, gretchinProfile.characteristics[key]])),
    { M: "6\"", T: "2", Sv: "6+", W: "1", LD: "8+", OC: "1" }
  );
  const standaloneRuntherd = entryIndex.get("f401-c74a-cca8-5de3");
  assert.equal(standaloneRuntherd?.name, "Runtherd");
  const standaloneRuntherdProfile = standaloneRuntherd.profiles.find(profile =>
    profile.name === "Runtherd" && profile.typeName === "Unit"
  );
  assert.ok(standaloneRuntherdProfile);
  assert.equal(standaloneRuntherdProfile.characteristics.W, "3");
  assert.notEqual(sourceGretchin.stats.SV, gretchinProfile.characteristics.Sv);
  assert.notEqual(sourceGretchin.stats.OC, gretchinProfile.characteristics.OC);
  assert.notEqual(sourceRuntherd.stats.W, standaloneRuntherdProfile.characteristics.W);
});

test("second Orks roster's exact-profile weapon names have faction-scoped aliases", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  assert.equal(aliases.equipmentAliases["Armes de grot de selle"], "Saddlegit's Shiv");
  assert.equal(aliases.equipmentAliases["Mâchoires de Squiglier"], "Squig's Jaws");
  assert.equal(aliases.units["Boit'kitu"].equipmentAliases["Pince de Boit'"], "Kan klaw");

  const parsed = loadList();
  const kans = parsed.units.find(unit => unit.name === "Boit'kitu");
  assert.ok(kans);
  const pincer = kans.weapons.find(weapon => weapon.name === "Pince de Boit'");
  assert.ok(pincer);
  assert.deepEqual(
    { A: pincer.A, BSWS: pincer.BSWS, S: pincer.S, AP: pincer.AP, D: pincer.D },
    { A: "3", BSWS: "4+", S: "8", AP: "-2", D: "3" }
  );
});

test("Orks Trukk weapon candidates remain blocked when ALN and catalogue profiles differ", () => {
  const parsed = loadList();
  const pack = loadPack();
  const trukk = parsed.units.find(unit => unit.name === "Kamion");
  assert.ok(trukk);

  const sourceBigShoota = trukk.weapons.find(weapon => weapon.name === "Gros fling'");
  const sourceSpikedRam = trukk.weapons.find(weapon => weapon.name === "Roues kloutées");
  assert.ok(sourceBigShoota);
  assert.ok(sourceSpikedRam);
  assert.deepEqual(
    { A: sourceBigShoota.A, BSWS: sourceBigShoota.BSWS, S: sourceBigShoota.S, AP: sourceBigShoota.AP, D: sourceBigShoota.D },
    { A: "3", BSWS: "5+", S: "5", AP: "0", D: "1" }
  );
  assert.deepEqual(
    { A: sourceSpikedRam.A, BSWS: sourceSpikedRam.BSWS, S: sourceSpikedRam.S, AP: sourceSpikedRam.AP, D: sourceSpikedRam.D },
    { A: "3", BSWS: "4+", S: "6", AP: "0", D: "1" }
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const dualBigShoota = entryIndex.get("612a-fc1d-ef71-3d5b");
  const spikedRam = entryIndex.get("fc82-5e42-1496-1b05");
  assert.equal(dualBigShoota?.name, "Dual Big Shoota");
  assert.equal(spikedRam?.name, "Spiked Ram");
  const rangedProfile = dualBigShoota.profiles.find(profile => profile.typeName === "Ranged Weapons");
  const meleeProfile = spikedRam.profiles.find(profile => profile.typeName === "Melee Weapons");
  assert.ok(rangedProfile);
  assert.ok(meleeProfile);
  assert.deepEqual(
    Object.fromEntries(["A", "BS", "S", "AP", "D"].map(key => [key, rangedProfile.characteristics[key]])),
    { A: "6", BS: "5+", S: "5", AP: "0", D: "1" }
  );
  assert.deepEqual(
    Object.fromEntries(["A", "WS", "S", "AP", "D"].map(key => [key, meleeProfile.characteristics[key]])),
    { A: "3", WS: "3+", S: "6", AP: "0", D: "1" }
  );

  // The ranged catalogue option aggregates two Big Shootas; the ALN row is per-gun.
  // The melee option differs in WS. Neither row is an exact profile match.
  assert.notEqual(sourceBigShoota.A, rangedProfile.characteristics.A);
  assert.notEqual(sourceSpikedRam.BSWS, meleeProfile.characteristics.WS);

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const kamionReports = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(kamionReports.length, 3);
  assert.ok(kamionReports.every(report => !report.ready));
  assert.ok(kamionReports.every(report => report.issues.some(issue => issue.code === "unmatched_equipment")));
  for (const [sourceName,catalogueName] of [
    ["Gros fling'","Dual Big Shoota"],
    ["Roues kloutées","Spiked Ram"]
  ]) {
    for (const report of kamionReports) {
      const issue = report.issues.find(candidate =>
        candidate.code === "unmatched_equipment" &&
        candidate.details.some(detail => detail.name === sourceName)
      );
      assert.ok(issue, `Expected ${sourceName} to remain blocked on ${report.unit}`);
      const detail = issue.details.find(candidate => candidate.name === sourceName);
      assert.equal(
        detail.reason,
        "ALN weapon profile conflicts with the named catalogue option"
      );
      assert.deepEqual(detail.candidateOptionNames,[catalogueName]);
    }
  }
});

test("second public Orks V11 roster is inspected against the pinned catalogue without forced mappings", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 21);
  assert.ok(resolution.reports.every(report => report.unit));
  assert.equal(resolution.reports.filter(report => report.ready).length, 1);
  assert.deepEqual(
    resolution.reports.filter(report => report.ready).map(report => report.unit),
    ["Zodgrod Wortsnagga"]
  );
  assert.equal(
    resolution.reports.filter(report => report.issues.some(issue => issue.code === "unit_not_found")).length,
    0,
    "All 21 ALN units should route to a catalogue unit even where model/equipment details remain blocked."
  );

  const gretchinReports = resolution.reports.filter(report => report.unit === "Gretchins avec Fouettard");
  assert.equal(gretchinReports.length, 2);
  assert.ok(gretchinReports.every(report => report.issues.some(issue => issue.code === "unresolved_models")));
  const squighogReports = resolution.reports.filter(report => report.unit === "Boyz sur Squigliers");
  assert.equal(squighogReports.length, 3);
  assert.ok(squighogReports.every(report => report.issues.some(issue => issue.code === "unresolved_models")));
  const warbossReports = resolution.reports.filter(report => report.unit === "Boss de Guerre");
  assert.equal(warbossReports.length, 3);
  assert.ok(warbossReports.every(report => report.issues.some(issue => issue.code === "unresolved_models")));
  const zodgrod = resolution.reports.find(report => report.unit === "Zodgrod Wortsnagga");
  assert.deepEqual(zodgrod.issues, []);


});

test("Cocotier62 Orks roster records exact ALN-versus-catalogue profile conflicts", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  for (const sourceName of [
    "Fling' kustom",
    "Kikoup' kustom",
    "Fling'",
    "Kikoup'",
    "Kalibr'",
    "Fuzi kikogn'",
    "Etripeur",
    "Mâchoires de Gros Krok'"
  ]) {
    assert.equal(
      aliases.equipmentAliases[sourceName],
      undefined,
      "Do not add an Orks equipment alias unless the full relevant source/catalogue evidence supports it."
    );
  }

  const parsed = loadList();
  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");

  function selectionEntryById(id) {
    const index = catalogueXml.indexOf('id="' + id + '"');
    assert.notEqual(index, -1, "Missing pinned catalogue entry " + id);
    const start = catalogueXml.lastIndexOf("<selectionEntry ", index);
    assert.ok(start >= 0);
    const token = /<\/?selectionEntry\b[^>]*>/g;
    token.lastIndex = start;
    let depth = 0;
    let match;
    let end = -1;
    while ((match = token.exec(catalogueXml))) {
      if (match[0].startsWith("</")) depth--;
      else if (!match[0].endsWith("/>")) depth++;
      if (depth === 0) {
        end = token.lastIndex;
        break;
      }
    }
    assert.ok(end > start);
    return catalogueXml.slice(start, end);
  }

  function profileByName(entry, name, typeName = "Unit") {
    const profiles = [...entry.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)];
    const profile = profiles.find(match => {
      const actualName = match[1].match(/\bname="([^"]+)"/)?.[1];
      const actualType = match[1].match(/\btypeName="([^"]+)"/)?.[1];
      return actualName === name && actualType === typeName;
    });
    assert.ok(profile, "Missing " + typeName + " profile " + name);
    return Object.fromEntries([
      ...profile[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
    ].map(match => [match[1], match[2].replace(/<[^>]*>/g, "").trim()]));
  }

  const mozrog = parsed.units.find(unit => unit.name === "Mozrog Skragbad");
  assert.ok(mozrog);
  const mozrogSource = mozrog.modelBreakdown[0].stats;
  const mozrogCatalogue = profileByName(
    selectionEntryById("b42b-ea0-38f1-6300"),
    "Mozrog Skragbad"
  );
  assert.equal(mozrogSource.T, "8");
  assert.equal(mozrogSource.W, "8");
  assert.equal(mozrogCatalogue.T, "9");
  assert.equal(mozrogCatalogue.W, "10");

  // Mozrog's translated weapon names are deliberately not normalized when
  // their profiles or rule keywords differ from the pinned composite loadout.
  const sourceMozrogThumpGun = mozrog.weapons.find(weapon => weapon.name === "Fuzi kikogn'");
  const sourceMozrogGutrippa = mozrog.weapons.find(weapon => weapon.name === "Etripeur");
  const sourceMozrogJaws = mozrog.weapons.find(weapon => weapon.name === "Mâchoires de Gros Krok'");
  assert.ok(sourceMozrogThumpGun && sourceMozrogGutrippa && sourceMozrogJaws);
  const catalogueThumpGun = profileByName(
    selectionEntryById("109a-db29-c4a5-f826"),
    "Thump Gun",
    "Ranged Weapons"
  );
  const catalogueGutrippaStandard = profileByName(
    selectionEntryById("2fec-7b95-a5df-f688"),
    "➤ Gutrippa - Standard",
    "Melee Weapons"
  );
  const catalogueGutrippaHunter = profileByName(
    selectionEntryById("2fec-7b95-a5df-f688"),
    "➤ Gutrippa - Hunter",
    "Melee Weapons"
  );
  const catalogueMozrogJaws = profileByName(
    selectionEntryById("2ace-f88f-3405-d191"),
    "Big Chompa's Jaws",
    "Melee Weapons"
  );
  assert.equal(sourceMozrogThumpGun.A, "D3");
  assert.equal(catalogueThumpGun.A, "3");
  assert.equal(sourceMozrogGutrippa.S, "7");
  assert.equal(catalogueGutrippaStandard.S, "9");
  assert.equal(catalogueGutrippaHunter.S, "12");
  assert.deepEqual(
    { A: sourceMozrogJaws.A, WS: sourceMozrogJaws.BSWS, S: sourceMozrogJaws.S, AP: sourceMozrogJaws.AP, D: sourceMozrogJaws.D },
    { A: catalogueMozrogJaws.A, WS: catalogueMozrogJaws.WS, S: catalogueMozrogJaws.S, AP: catalogueMozrogJaws.AP, D: catalogueMozrogJaws.D }
  );
  assert.match(sourceMozrogJaws.Keywords, /Blessures Dévastatrices/);
  assert.match(catalogueMozrogJaws.Keywords, /Anti-Monster 3\+/);
  assert.doesNotMatch(catalogueMozrogJaws.Keywords, /Devastating Wounds/i);

  const warbosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");
  assert.equal(warbosses.length, 3);
  assert.ok(warbosses.every(unit => unit.modelBreakdown[0].stats.T === "5"));
  const warbossCatalogue = profileByName(
    selectionEntryById("2efc-c4b3-2ecc-5a37"),
    "Warboss"
  );
  assert.equal(warbossCatalogue.T, "6");

  const sourceWarbossShoota = warbosses[0].weapons.find(weapon => weapon.name === "Fling' kustom");
  const sourceWarbossChoppa = warbosses[0].weapons.find(weapon => weapon.name === "Kikoup' kustom");
  assert.ok(sourceWarbossShoota && sourceWarbossChoppa);
  const catalogueWarbossShoota = profileByName(
    selectionEntryById("6596-aabb-4f12-7630"),
    "Kustom Shoota",
    "Ranged Weapons"
  );
  const catalogueWarbossChoppa = profileByName(
    selectionEntryById("45cf-8491-85ad-fa7e"),
    "Kustom Choppa",
    "Melee Weapons"
  );
  assert.deepEqual(
    { A: sourceWarbossShoota.A, BS: sourceWarbossShoota.BSWS, S: sourceWarbossShoota.S, AP: sourceWarbossShoota.AP, D: sourceWarbossShoota.D },
    { A: catalogueWarbossShoota.A, BS: catalogueWarbossShoota.BS, S: catalogueWarbossShoota.S, AP: catalogueWarbossShoota.AP, D: catalogueWarbossShoota.D }
  );
  assert.match(sourceWarbossShoota.Keywords, /Tir Rapide 2/);
  assert.match(catalogueWarbossShoota.Keywords, /Lethal Hits/);
  assert.doesNotMatch(sourceWarbossShoota.Keywords, /Lethal Hits/i);
  assert.equal(sourceWarbossChoppa.S, "8");
  assert.equal(catalogueWarbossChoppa.S, "7");

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz);
  const sourceBossNob = boyz.modelBreakdown.find(model => model.name === "Boss Nob");
  assert.ok(sourceBossNob);
  assert.equal(sourceBossNob.stats.W, "2");
  const catalogueBoyz = selectionEntryById("e3b1-1240-2476-cd86");
  assert.equal(profileByName(catalogueBoyz, "Nob").W, "3");
  assert.equal(profileByName(catalogueBoyz, "Boy").W, "1");

  // The Boy's numerical weapon values alone are insufficient: the catalogue
  // Shoota adds Lethal Hits, the Choppa differs in Strength, and the ALN
  // Kalibr' is labelled Pistol while the catalogue Slugga has other keywords.
  const sourceBoyShoota = boyz.weapons.find(weapon => weapon.name === "Fling'");
  const sourceBoyKalibr = boyz.weapons.find(weapon => weapon.name === "Kalibr'");
  const sourceBoyChoppa = boyz.weapons.find(weapon => weapon.name === "Kikoup'");
  assert.ok(sourceBoyShoota && sourceBoyKalibr && sourceBoyChoppa);
  const catalogueBoyShoota = profileByName(
    selectionEntryById("b2ed-fcb0-cba1-63c4"),
    "Shoota",
    "Ranged Weapons"
  );
  const catalogueBoyChoppa = profileByName(
    selectionEntryById("6456-7965-825f-a646"),
    "Choppa",
    "Melee Weapons"
  );
  const catalogueBoySlugga = profileByName(
    selectionEntryById("752e-cd9b-4721-f0b0"),
    "Slugga",
    "Ranged Weapons"
  );
  assert.deepEqual(
    { A: sourceBoyShoota.A, BS: sourceBoyShoota.BSWS, S: sourceBoyShoota.S, AP: sourceBoyShoota.AP, D: sourceBoyShoota.D },
    { A: catalogueBoyShoota.A, BS: catalogueBoyShoota.BS, S: catalogueBoyShoota.S, AP: catalogueBoyShoota.AP, D: catalogueBoyShoota.D }
  );
  assert.match(catalogueBoyShoota.Keywords, /Lethal Hits/);
  assert.doesNotMatch(sourceBoyShoota.Keywords, /Lethal Hits/i);
  assert.equal(sourceBoyChoppa.S, "4");
  assert.equal(catalogueBoyChoppa.S, "5");
  assert.equal(sourceBoyKalibr.Keywords, "Pistolet");
  assert.match(catalogueBoySlugga.Keywords, /Close-quarters/);
  assert.match(catalogueBoySlugga.Keywords, /Lethal Hits/);

  const gretchinUnit = parsed.units.find(unit =>
    unit.name === "Gretchins avec Fouettard" && unit.models === 11
  );
  assert.ok(gretchinUnit);
  const sourceGretchin = gretchinUnit.modelBreakdown.find(model => model.name === "Gretchins");
  assert.ok(sourceGretchin);
  assert.equal(sourceGretchin.stats.SV, "7+");
  assert.equal(sourceGretchin.stats.OC, "2");
  const catalogueGretchin = selectionEntryById("de8f-24f9-c543-92b7");
  assert.equal(profileByName(catalogueGretchin, "Gretchin").Sv, "6+");
  assert.equal(profileByName(catalogueGretchin, "Gretchin").OC, "1");

  const squighog = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighog);
  assert.ok(squighog.modelBreakdown.every(model => model.stats.T === "7"));
  const sourceSquighogBoy = squighog.modelBreakdown.find(model => model.name === "Boyz sur Squigliers");
  const sourceSquighogNob = squighog.modelBreakdown.find(model => model.name === "Nob sur Squig Krazeur");
  assert.ok(sourceSquighogBoy);
  assert.ok(sourceSquighogNob);
  assert.deepEqual(
    { T: sourceSquighogBoy.stats.T, W: sourceSquighogBoy.stats.W },
    { T: "7", W: "3" }
  );
  assert.deepEqual(
    { T: sourceSquighogNob.stats.T, W: sourceSquighogNob.stats.W },
    { T: "7", W: "4" }
  );
  const catalogueSquighog = selectionEntryById("6a83-8e1f-63ef-50c3");
  const catalogueSquighogBoy = profileByName(catalogueSquighog, "Squighog Boy");
  const catalogueSquighogNob = profileByName(catalogueSquighog, "Nob on Smasha Squig");
  assert.equal(catalogueSquighogBoy.T, "6");
  assert.equal(catalogueSquighogBoy.W, "3");
  assert.equal(catalogueSquighogNob.T, "6");
  assert.equal(catalogueSquighogNob.W, "4");

  const sourceSaddlegit = squighog.weapons.find(weapon => weapon.name === "Armes de grot de selle");
  const sourceSquigJaws = squighog.weapons.find(weapon => weapon.name === "Mâchoires de Squiglier");
  const sourceStikkaRanged = squighog.weapons.find(weapon => weapon.name === "Kipik' - Tir");
  const sourceStikkaMelee = squighog.weapons.find(weapon => weapon.name === "Kipik' - Mêlée");
  const sourceKalibr = squighog.weapons.find(weapon => weapon.name === "Kalibr'");
  const sourceBigChoppa = squighog.weapons.find(weapon => weapon.name === "Gros kikoup'");
  assert.ok(sourceSaddlegit && sourceSquigJaws && sourceStikkaRanged && sourceStikkaMelee && sourceKalibr && sourceBigChoppa);

  const catalogueSaddlegit = profileByName(
    selectionEntryById("8a8f-5ceb-8a0a-6c6c"),
    "Saddlegit's Shiv",
    "Ranged Weapons"
  );
  const catalogueSquigJaws = profileByName(
    selectionEntryById("8602-cd6c-8d9d-99ec"),
    "Squig's Jaws",
    "Melee Weapons"
  );
  assert.deepEqual(
    { A: sourceSaddlegit.A, BS: sourceSaddlegit.BSWS, S: sourceSaddlegit.S, AP: sourceSaddlegit.AP, D: sourceSaddlegit.D },
    { A: catalogueSaddlegit.A, BS: catalogueSaddlegit.BS, S: catalogueSaddlegit.S, AP: catalogueSaddlegit.AP, D: catalogueSaddlegit.D }
  );
  assert.deepEqual(
    { A: sourceSquigJaws.A, WS: sourceSquigJaws.BSWS, S: sourceSquigJaws.S, AP: sourceSquigJaws.AP, D: sourceSquigJaws.D },
    { A: catalogueSquigJaws.A, WS: catalogueSquigJaws.WS, S: catalogueSquigJaws.S, AP: catalogueSquigJaws.AP, D: catalogueSquigJaws.D }
  );

  const catalogueStikka = selectionEntryById("5efb-f61f-fdb6-a7d7");
  const catalogueStikkaRanged = profileByName(catalogueStikka, "➤ Stikka", "Ranged Weapons");
  const catalogueStikkaMelee = profileByName(catalogueStikka, "➤ Stikka", "Melee Weapons");
  assert.deepEqual(
    { A: sourceStikkaRanged.A, BS: sourceStikkaRanged.BSWS, S: sourceStikkaRanged.S, AP: sourceStikkaRanged.AP, D: sourceStikkaRanged.D },
    { A: catalogueStikkaRanged.A, BS: catalogueStikkaRanged.BS, S: catalogueStikkaRanged.S, AP: catalogueStikkaRanged.AP, D: catalogueStikkaRanged.D }
  );
  assert.deepEqual(
    { A: sourceStikkaMelee.A, WS: sourceStikkaMelee.BSWS, S: sourceStikkaMelee.S, AP: sourceStikkaMelee.AP, D: sourceStikkaMelee.D },
    { A: catalogueStikkaMelee.A, WS: catalogueStikkaMelee.WS, S: catalogueStikkaMelee.S, AP: catalogueStikkaMelee.AP, D: catalogueStikkaMelee.D }
  );
  assert.match(sourceStikkaMelee.Keywords, /Lance/);
  assert.doesNotMatch(catalogueStikkaMelee.Keywords, /Lance/,
    "The ALN melee Kipik' has Lance, which the catalogue Stikka does not.");

  const catalogueSlugga = profileByName(
    selectionEntryById("752e-cd9b-4721-f0b0"),
    "Slugga",
    "Ranged Weapons"
  );
  assert.deepEqual(
    { A: sourceKalibr.A, BS: sourceKalibr.BSWS, S: sourceKalibr.S, AP: sourceKalibr.AP, D: sourceKalibr.D },
    { A: catalogueSlugga.A, BS: catalogueSlugga.BS, S: catalogueSlugga.S, AP: catalogueSlugga.AP, D: catalogueSlugga.D }
  );
  assert.equal(sourceKalibr.Keywords, "Pistolet");
  assert.match(catalogueSlugga.Keywords, /Lethal Hits/);

  const catalogueBigChoppa = profileByName(
    selectionEntryById("bbfe-7ee7-d129-784b"),
    "Big Choppa",
    "Melee Weapons"
  );
  assert.equal(sourceBigChoppa.S, "6");
  assert.equal(catalogueBigChoppa.S, "7");

  const kanz = parsed.units.find(unit => unit.name === "Boit'kitu");
  assert.ok(kanz);
  assert.equal(kanz.modelBreakdown[0].stats.T, "6");
  assert.equal(
    profileByName(selectionEntryById("8c36-c946-2e0f-f648"), "Killa Kan").T,
    "7"
  );

  const bigMek = parsed.units.find(unit => unit.name === "Gros Mek avec Kanon Shokk");
  assert.ok(bigMek);
  const sourceShokkGun = bigMek.weapons.find(weapon => weapon.name === "Kanon Shokk");
  assert.ok(sourceShokkGun);
  assert.deepEqual(
    { A: sourceShokkGun.A, S: sourceShokkGun.S, AP: sourceShokkGun.AP, D: sourceShokkGun.D },
    { A: "D6+1", S: "9", AP: "-4", D: "D6" }
  );
  const catalogueShokkGun = profileByName(
    selectionEntryById("5a62-fc16-4f10-8f80"),
    "Shokk Attack Gun",
    "Ranged Weapons"
  );
  assert.deepEqual(
    { A: catalogueShokkGun.A, S: catalogueShokkGun.S, AP: catalogueShokkGun.AP, D: catalogueShokkGun.D },
    { A: "D3+3", S: "12", AP: "-4", D: "D6+1" }
  );

  const kopterUnits = parsed.units.filter(unit => unit.name === "Kopters d'la Mort");
  assert.equal(kopterUnits.length, 2);
  const kopter = kopterUnits[0];
  const kalibr = kopter.weapons.find(weapon => weapon.name === "Kalibr'");
  const kopterRokkits = kopter.weapons.find(weapon => weapon.name === "Rokettes de kopter");
  const kopterMega = kopter.weapons.find(weapon => weapon.name === "Méga-klateur kustom");
  const spinningBlades = kopter.weapons.find(weapon => weapon.name === "Lames kitourn'");
  assert.ok(kalibr && kopterRokkits && kopterMega && spinningBlades);
  const sluggaProfile = profileByName(
    selectionEntryById("752e-cd9b-4721-f0b0"),
    "Slugga",
    "Ranged Weapons"
  );
  assert.deepEqual(
    { A: kalibr.A, BS: kalibr.BSWS, S: kalibr.S, AP: kalibr.AP, D: kalibr.D },
    { A: sluggaProfile.A, BS: sluggaProfile.BS, S: sluggaProfile.S, AP: sluggaProfile.AP, D: sluggaProfile.D }
  );
  const kopterBundleMega = selectionEntryById("7eea-591c-e7b5-d63e");
  const kopterBundleRokkit = selectionEntryById("b717-9405-8461-ff03");
  assert.match(kopterBundleMega, /targetId="752e-cd9b-4721-f0b0"/);
  assert.match(kopterBundleRokkit, /targetId="752e-cd9b-4721-f0b0"/);
  const catalogueKopterRokkit = profileByName(
    selectionEntryById("80bc-5c89-4125-2253"),
    "➤ Rokkit launcha - Busta",
    "Ranged Weapons"
  );
  assert.equal(kopterRokkits.A, "D3");
  assert.equal(catalogueKopterRokkit.A, "2");
  assert.equal(kopterRokkits.S, "9");
  assert.equal(catalogueKopterRokkit.S, "10");
  const catalogueKopterMega = profileByName(
    selectionEntryById("7242-bca9-a3c7-ba6a"),
    "Kustom Mega-blasta",
    "Ranged Weapons"
  );
  assert.equal(kopterMega.D, "D6");
  assert.equal(catalogueKopterMega.D, "3");
  const catalogueSpinningBlades = profileByName(
    selectionEntryById("2575-9440-a8cf-1c50"),
    "Spinnin' Blades",
    "Melee Weapons"
  );
  assert.deepEqual(
    { A: spinningBlades.A, WS: spinningBlades.BSWS, S: spinningBlades.S, AP: spinningBlades.AP, D: spinningBlades.D },
    { A: "6", WS: "3+", S: "5", AP: "0", D: "1" }
  );
  assert.deepEqual(
    { A: catalogueSpinningBlades.A, WS: catalogueSpinningBlades.WS, S: catalogueSpinningBlades.S, AP: catalogueSpinningBlades.AP, D: catalogueSpinningBlades.D },
    { A: "4", WS: "3+", S: "5", AP: "-1", D: "1" }
  );

  const deffDread = parsed.units.find(unit => unit.name === "Dred eud' la Mort");
  assert.ok(deffDread);
  assert.equal(deffDread.stats.T, "9");
  assert.equal(deffDread.stats.W, "8");
  const catalogueDeffDread = selectionEntryById("1594-b986-e77e-d89d");
  const catalogueDeffDreadProfile = profileByName(catalogueDeffDread, "Deff Dread");
  assert.equal(catalogueDeffDreadProfile.T, "9");
  assert.equal(catalogueDeffDreadProfile.W, "8");
  const dreadBigShoota = deffDread.weapons.find(weapon => weapon.name === "Gros fling'");
  assert.ok(dreadBigShoota);
  const catalogueBigShoota = profileByName(
    selectionEntryById("c52f-6f89-0a9c-ba93"),
    "Big shoota",
    "Ranged Weapons"
  );
  assert.deepEqual(
    { A: dreadBigShoota.A, BS: dreadBigShoota.BSWS, S: dreadBigShoota.S, AP: dreadBigShoota.AP, D: dreadBigShoota.D },
    { A: catalogueBigShoota.A, BS: catalogueBigShoota.BS, S: catalogueBigShoota.S, AP: catalogueBigShoota.AP, D: catalogueBigShoota.D }
  );
  const dreadRokkits = deffDread.weapons.find(weapon => weapon.name === "Lance-rokettes");
  assert.ok(dreadRokkits);
  const catalogueDreadRokkit = profileByName(
    selectionEntryById("1b1e-49f1-439e-4023"),
    "➤ Rokkit launcha - Busta",
    "Ranged Weapons"
  );
  assert.equal(dreadRokkits.A, "D3");
  assert.equal(catalogueDreadRokkit.A, "2");
  assert.equal(dreadRokkits.S, "9");
  assert.equal(catalogueDreadRokkit.S, "10");
  const dreadMega = deffDread.weapons.find(weapon => weapon.name === "Méga-klateur kustom");
  assert.ok(dreadMega);
  const catalogueDreadMega = profileByName(
    selectionEntryById("8d77-426d-1953-21ef"),
    "Kustom Mega-blasta",
    "Ranged Weapons"
  );
  assert.equal(dreadMega.D, "D6");
  assert.equal(catalogueDreadMega.D, "3");
  const dreadPincer = deffDread.weapons.find(weapon => weapon.name === "Pince de dread");
  const dreadFeet = deffDread.weapons.find(weapon => weapon.name === "Pieds kikraz’");
  assert.ok(dreadPincer && dreadFeet);
  assert.equal(dreadPincer.A, "4");
  assert.equal(profileByName(selectionEntryById("7cfa-bba3-f906-b473"), "Dread Klaws", "Melee Weapons").A, "5");
  assert.equal(profileByName(selectionEntryById("af8e-8f8c-d088-e4a6"), "Extra Klaw", "Melee Weapons").A, "1");
  assert.deepEqual(
    { A: dreadFeet.A, WS: dreadFeet.BSWS, S: dreadFeet.S, AP: dreadFeet.AP, D: dreadFeet.D },
    { A: "4", WS: "3+", S: "5", AP: "0", D: "1" }
  );

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  const mozrogReport = resolution.reports.find(report => report.unit === "Mozrog Skragbad");
  assert.ok(mozrogReport);
  assert.equal(mozrogReport.ready, false);
  const mozrogModelIssue = mozrogReport.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(mozrogModelIssue);
  const mozrogConflict = mozrogModelIssue.details.find(detail => detail.sourceName === "Mozrog Skragbad");
  assert.ok(mozrogConflict);
  assert.equal(mozrogConflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
  assert.equal(mozrogConflict.catalogueModel, "Mozrog Skragbad");
  assert.equal(mozrogConflict.sourceStats.T, "8");
  assert.equal(mozrogConflict.sourceStats.W, "8");
  assert.equal(mozrogConflict.catalogueStats.T, "9");
  assert.equal(mozrogConflict.catalogueStats.W, "10");

  const squighogReports = resolution.reports.filter(report =>
    report.unit === "Boyz sur Squigliers"
  );
  assert.equal(squighogReports.length, 3);
  for (const report of squighogReports) {
    assert.equal(report.ready, false);
    const modelIssue = report.issues.find(issue => issue.code === "unresolved_models");
    assert.ok(modelIssue);
    const boyConflict = modelIssue.details.find(detail => detail.sourceName === "Boyz sur Squigliers");
    const nobConflict = modelIssue.details.find(detail => detail.sourceName === "Nob sur Squig Krazeur");
    assert.ok(boyConflict);
    assert.ok(nobConflict);
    assert.equal(boyConflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
    assert.equal(boyConflict.catalogueModel, "Squighog Boy");
    assert.equal(boyConflict.sourceStats.T, "7");
    assert.equal(boyConflict.catalogueStats.T, "6");
    assert.equal(nobConflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
    assert.equal(nobConflict.catalogueModel, "Nob on Smasha Squig");
    assert.equal(nobConflict.sourceStats.T, "7");
    assert.equal(nobConflict.catalogueStats.T, "6");
  }

  const killaKanReport = resolution.reports.find(report => report.unit === "Boit'kitu");
  assert.ok(killaKanReport);
  assert.equal(killaKanReport.ready, false);
  const killaKanModelIssue = killaKanReport.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(killaKanModelIssue);
  const killaKanConflict = killaKanModelIssue.details.find(detail => detail.sourceName === "Boit'kitu");
  assert.ok(killaKanConflict);
  assert.equal(
    killaKanConflict.reason,
    "ALN model profile conflicts with the exact catalogue model profile"
  );
  assert.equal(killaKanConflict.catalogueModel, "Killa Kan");
  assert.equal(killaKanConflict.sourceStats.T, "6");
  assert.equal(killaKanConflict.catalogueStats.T, "7");

  const warbossReports = resolution.reports.filter(report => report.unit === "Boss de Guerre");
  assert.equal(warbossReports.length, 3);
  for (const report of warbossReports) {
    assert.equal(report.ready, false);
    const modelIssue = report.issues.find(issue => issue.code === "unresolved_models");
    assert.ok(modelIssue);
    const conflict = modelIssue.details.find(detail => detail.sourceName === "Boss de Guerre");
    assert.ok(conflict);
    assert.equal(conflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
    assert.equal(conflict.catalogueModel, "Warboss");
    assert.equal(conflict.sourceStats.T, "5");
    assert.equal(conflict.catalogueStats.T, "6");
  }

  const boyzReports = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyzReports.length, 3);
  for (const report of boyzReports) {
    assert.equal(report.ready, false);
    const modelIssue = report.issues.find(issue => issue.code === "unresolved_models");
    assert.ok(modelIssue);
    const conflict = modelIssue.details.find(detail => detail.sourceName === "Boss Nob");
    assert.ok(conflict);
    assert.equal(conflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
    assert.equal(conflict.catalogueModel, "Nob");
    assert.equal(conflict.sourceStats.W, "2");
    assert.equal(conflict.catalogueStats.W, "3");
    assert.ok(
      report.models.some(model => model.name === "Boy" && model.count === 9),
      "The ordinary Boy models should resolve while the Boss Nob remains blocked."
    );
  }

  const gretchinReports = resolution.reports.filter(report => report.unit === "Gretchins avec Fouettard");
  assert.equal(gretchinReports.length, 2);
  for (const report of gretchinReports) {
    assert.equal(report.ready, false);
    const modelIssue = report.issues.find(issue => issue.code === "unresolved_models");
    assert.ok(modelIssue);
    const gretchinConflict = modelIssue.details.find(detail => detail.sourceName === "Gretchins");
    const runtherdIssue = modelIssue.details.find(detail => detail.sourceName === "Fouettard");
    assert.ok(gretchinConflict);
    assert.ok(runtherdIssue);
    assert.equal(gretchinConflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
    assert.equal(gretchinConflict.catalogueModel, "Gretchin");
    assert.equal(gretchinConflict.sourceStats.SV, "7+");
    assert.equal(gretchinConflict.catalogueStats.Sv, "6+");
    assert.equal(gretchinConflict.sourceStats.OC, "2");
    assert.equal(gretchinConflict.catalogueStats.OC, "1");
    assert.equal(runtherdIssue.reason, "no unique catalogue model match");
  }

  const bigMekReport = resolution.reports.find(report =>
    report.unit === "Gros Mek avec Kanon Shokk"
  );
  assert.ok(bigMekReport);
  assert.equal(bigMekReport.ready,false);
  const shokkIssue = bigMekReport.issues.find(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Kanon Shokk")
  );
  assert.ok(shokkIssue, "The old ALN Shokk Attack Gun profile must remain explicitly blocked.");
  const shokkDetail = shokkIssue.details.find(detail => detail.name === "Kanon Shokk");
  assert.equal(
    shokkDetail.reason,
    "ALN weapon profile conflicts with the named catalogue option"
  );
  assert.deepEqual(shokkDetail.candidateOptionNames,["Shokk Attack Gun"]);

  const dreadReport = resolution.reports.find(report =>
    report.unit === "Dred eud' la Mort"
  );
  assert.ok(dreadReport);
  assert.equal(dreadReport.ready,false);
  const dreadIssue = dreadReport.issues.find(issue =>
    issue.code === "unmatched_equipment"
  );
  assert.ok(dreadIssue);
  const dreadBigShootas = dreadReport.models.flatMap(model =>
    model.equipment.filter(item => item.name === "Big shoota")
  );
  assert.equal(dreadBigShootas.length,2);
  assert.deepEqual(dreadBigShootas.map(item => item.count),[1,1]);
  assert.ok(
    !dreadIssue.details.some(detail => detail.name === "Gros fling'"),
    "Both profile-verified ALN Big Shootas must resolve into their separate catalogue groups."
  );
  for (const [sourceName,catalogueName] of [
    ["Lance-rokettes","Rokkit launcha"],
    ["Méga-klateur kustom","Kustom mega-blasta"]
  ]) {
    const detail = dreadIssue.details.find(candidate => candidate.name === sourceName);
    assert.ok(detail, `Expected ${sourceName} to remain blocked`);
    assert.equal(
      detail.reason,
      "ALN weapon profile conflicts with the named catalogue option"
    );
    assert.deepEqual(detail.candidateOptionNames,[catalogueName]);
  }
  const dreadPincerIssue = dreadIssue.details.find(detail => detail.name === "Pince de dread");
  assert.ok(dreadPincerIssue);
  assert.equal(dreadPincerIssue.reason,"ALN weapon profile conflicts with the named catalogue option");
  assert.deepEqual(dreadPincerIssue.candidateOptionNames,["Dread Klaws"]);
  const dreadFeetIssue = dreadIssue.details.find(detail => detail.name === "Pieds kikraz’");
  assert.ok(dreadFeetIssue);
  assert.equal(dreadFeetIssue.reason,"no matching catalogue equipment option",
    "Stompy Feet exists in the catalogue but is not exposed as a selectable Deff Dread wargear option.");

  const deffkoptaReports = resolution.reports.filter(report =>
    report.unit === "Kopters d'la Mort"
  );
  assert.equal(deffkoptaReports.length,2);
  assert.ok(deffkoptaReports.every(report => !report.ready));
  for (const report of deffkoptaReports) {
    const unmatched = report.issues.find(issue => issue.code === "unmatched_equipment");
    assert.ok(unmatched);
    for (const [sourceName,catalogueName] of [
      ["Rokettes de kopter","Rokkit launcha"],
      ["Méga-klateur kustom","Kustom mega-blasta"],
      ["Lames kitourn'","Spinnin' blades"]
    ]) {
      const detail = unmatched.details.find(candidate => candidate.name === sourceName);
      assert.ok(detail, `Expected ${sourceName} to remain blocked on ${report.unit}`);
      assert.equal(
        detail.reason,
        "ALN weapon profile conflicts with the named catalogue option"
      );
      assert.ok(detail.candidateOptionNames.includes(catalogueName));
    }
    const ambiguous = report.issues.find(issue => issue.code === "ambiguous_equipment");
    assert.ok(
      ambiguous?.details.some(detail => detail.sourceName === "Kalibr'"),
      "Kalibr' matches the shared Slugga child but cannot identify which composite parent was chosen."
    );
  }

  for (const name of [
    "Mozrog Skragbad",
    "Boss de Guerre",
    "Gros Mek avec Kanon Shokk",
    "Boyz",
    "Gretchins avec Fouettard",
    "Boyz sur Squigliers",
    "Boit'kitu",
    "Kopters d'la Mort",
    "Dred eud' la Mort"
  ]) {
    const report = resolution.reports.find(item => item.unit === name);
    assert.ok(report, "Missing resolver report for " + name);
    assert.equal(report.ready, false);
  }
});


test("Cocotier62 Orks ROSZ export rejects the full roster but serializes its sole verified selection", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1960);
  assert.equal(parsed.units.length, 21);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 1);
  assert.equal(resolution.resolvedUnits.length, 1);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 20);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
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
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get();
  assert.deepEqual(exportedNames, ["Zodgrod Wortsnagga"]);
});
