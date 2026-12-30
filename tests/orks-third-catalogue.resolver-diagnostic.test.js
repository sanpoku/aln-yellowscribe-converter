const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchive, buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function selectionEntryById(xml, id) {
  const index = xml.indexOf('id="' + id + '"');
  assert.notEqual(index, -1, "Missing pinned catalogue entry " + id);
  const start = xml.lastIndexOf("<selectionEntry ", index);
  assert.ok(start >= 0);
  const token = /<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let match;
  let end = -1;
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("</")) depth--;
    else if (!match[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

function selectionEntryGroupByName(xml, name) {
  const opening = new RegExp('<selectionEntryGroup name="' + name + '"[^>]*>');
  const match = opening.exec(xml);
  assert.ok(match, "Missing selection group " + name);
  const start = match.index;
  const token = /<\/?selectionEntryGroup\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let item;
  let end = -1;
  while ((item = token.exec(xml))) {
    if (item[0].startsWith("</")) depth--;
    else if (!item[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

function catalogueProfile(entryXml, name, typeName) {
  const profile = [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .find(match =>
      match[1].match(/\bname="([^"]+)"/)?.[1] === name &&
      match[1].match(/\btypeName="([^"]+)"/)?.[1] === typeName
    );
  assert.ok(profile, "Missing " + typeName + " profile " + name);
  return Object.fromEntries([
    ...profile[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
  ].map(match => [match[1], match[2].replace(/<[^>]*>/g, "").trim()]));
}

function sourceWeapon(unit, name) {
  const weapon = (unit?.weapons || []).find(item => item.name === name);
  assert.ok(weapon, "Missing ALN weapon profile " + name);
  return weapon;
}

function assertWeaponProfileMatches(source, catalogue) {
  const normalizeRange = value => String(value || "")
    .replace(/["\s]/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  assert.equal(normalizeRange(source.Range), normalizeRange(catalogue.Range));
  assert.deepEqual(
    {
      A: source.A,
      Hit: source.BSWS,
      S: source.S,
      AP: source.AP,
      D: source.D
    },
    {
      A: catalogue.A,
      Hit: catalogue.BS ?? catalogue.WS,
      S: catalogue.S,
      AP: catalogue.AP,
      D: catalogue.D
    }
  );
}

function assertKeywordPairs(source, catalogue, pairs) {
  for (const [sourcePattern, cataloguePattern] of pairs) {
    assert.match(source.Keywords, sourcePattern);
    assert.match(catalogue.Keywords, cataloguePattern);
  }
}
function selectionEntryById(xml, id) {
  const index = xml.indexOf('id="' + id + '"');
  assert.notEqual(index, -1, "Missing pinned catalogue entry " + id);
  const start = xml.lastIndexOf("<selectionEntry ", index);
  assert.ok(start >= 0);
  const token = /<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let match;
  let end = -1;
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("</")) depth--;
    else if (!match[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

function selectionEntryGroupByName(xml, name) {
  const opening = new RegExp('<selectionEntryGroup name="' + name + '"[^>]*>');
  const match = opening.exec(xml);
  assert.ok(match, "Missing selection group " + name);
  const start = match.index;
  const token = /<\/?selectionEntryGroup\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let item;
  let end = -1;
  while ((item = token.exec(xml))) {
    if (item[0].startsWith("</")) depth--;
    else if (!item[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

test("Killmut third Orks roster resolves exact translated weapon profiles without bypassing exclusive choices", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");

  const wazdakkaUnit = parsed.units.find(unit => unit.name === "Wazdakka Gutsmek");
  assert.ok(wazdakkaUnit);
  const grabbaDragga = selectionEntryById(catalogueXml, "c26c-fe9c-e557-e706");
  const sourceGrabbaRanged = sourceWeapon(wazdakkaUnit, "Chop’-traîne - Tir");
  const catalogueGrabbaRanged = catalogueProfile(grabbaDragga, "➤ Grabba Dragga", "Ranged Weapons");
  assertWeaponProfileMatches(sourceGrabbaRanged, catalogueGrabbaRanged);
  assertKeywordPairs(sourceGrabbaRanged, catalogueGrabbaRanged, [
    [/Assaut/i, /Assault/i],
    [/Précision/i, /Precision/i]
  ]);
  const sourceGrabbaMelee = sourceWeapon(wazdakkaUnit, "Chop’-traîne - Mêlée");
  const catalogueGrabbaMelee = catalogueProfile(grabbaDragga, "➤ Grabba Dragga", "Melee Weapons");
  assertWeaponProfileMatches(sourceGrabbaMelee, catalogueGrabbaMelee);
  assertKeywordPairs(sourceGrabbaMelee, catalogueGrabbaMelee, [
    [/Lance/i, /Lance/i],
    [/Abattage 2/i, /Cleave 2/i]
  ]);

  const bikeUnit = parsed.units.find(unit => unit.name === "Motards de guerre");
  assert.ok(bikeUnit);
  const dualKombiRokkit = selectionEntryById(catalogueXml, "aef5-4dbd-45b7-811a");
  const sourceKombiDakka = sourceWeapon(bikeUnit, "Double Kombi-rokette – Dakkafling’");
  const catalogueKombiDakka = catalogueProfile(dualKombiRokkit, "➤ Dual Kombi-rokkit - Dakkagun", "Ranged Weapons");
  assertWeaponProfileMatches(sourceKombiDakka, catalogueKombiDakka);
  assertKeywordPairs(sourceKombiDakka, catalogueKombiDakka, [
    [/Assaut/i, /Assault/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceKombiRokkit = sourceWeapon(bikeUnit, "Double Kombi-rokette – Rokette Kikass");
  const catalogueKombiRokkit = catalogueProfile(dualKombiRokkit, "➤ Dual Kombi-rokkit - Busta Rokkit", "Ranged Weapons");
  assertWeaponProfileMatches(sourceKombiRokkit, catalogueKombiRokkit);
  assertKeywordPairs(sourceKombiRokkit, catalogueKombiRokkit, [
    [/Assaut/i, /Assault/i]
  ]);

  const dakkarigUnit = parsed.units.find(unit => unit.name === "Mekadakka de gros mek");
  assert.ok(dakkarigUnit);
  const sourceBlitzkannon = sourceWeapon(dakkarigUnit, "Canon Blitz");
  const catalogueBlitzkannon = catalogueProfile(
    selectionEntryById(catalogueXml, "f51b-ebb2-a713-b492"),
    "Blitzkannon",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceBlitzkannon, catalogueBlitzkannon);
  assertKeywordPairs(sourceBlitzkannon, catalogueBlitzkannon, [
    [/Ignore Couvert/i, /Ignores Cover/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceDakkarigLauncha = sourceWeapon(dakkarigUnit, "Lanceur Multi-klateur");
  const catalogueDakkarigLauncha = catalogueProfile(
    selectionEntryById(catalogueXml, "e282-19e7-b8d5-e340"),
    "Multi-busta Launcha",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceDakkarigLauncha, catalogueDakkarigLauncha);
  assertKeywordPairs(sourceDakkarigLauncha, catalogueDakkarigLauncha, [
    [/Ignore Couvert/i, /Ignores Cover/i],
    [/Touches Fatales/i, /Lethal Hits/i]
  ]);
  const sourceDakkarigFeet = sourceWeapon(dakkarigUnit, "Pieds kikraz’");
  const catalogueDakkarigFeet = catalogueProfile(
    selectionEntryById(catalogueXml, "6feb-277f-7f31-504a"),
    "Stompy Feet",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourceDakkarigFeet, catalogueDakkarigFeet);

  const bannerNobUnit = parsed.units.find(unit => unit.name === "Nob Portétendar");
  assert.ok(bannerNobUnit);
  const sourceBannerShoota = sourceWeapon(bannerNobUnit, "Fling'");
  const catalogueBannerShoota = catalogueProfile(
    selectionEntryById(catalogueXml, "2215-56f7-a1d3-3e7a"),
    "Shoota",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceBannerShoota, catalogueBannerShoota);
  assertKeywordPairs(sourceBannerShoota, catalogueBannerShoota, [
    [/Tir Rapide 1/i, /Rapid Fire 1/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceBannerChoppa = sourceWeapon(bannerNobUnit, "Kikoup' kustom");
  const catalogueBannerChoppa = catalogueProfile(
    selectionEntryById(catalogueXml, "e418-f9fb-29c7-5f59"),
    "Kustom Choppa",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourceBannerChoppa, catalogueBannerChoppa);

  const painbossUnit = parsed.units.find(unit => unit.name === "Médiboss");
  assert.ok(painbossUnit);
  const sourcePainbossKlaw = sourceWeapon(painbossUnit, "Pince d'Alpagueur");
  const cataloguePainbossKlaw = catalogueProfile(
    selectionEntryById(catalogueXml, "e9e3-3cff-1ff2-f9cc"),
    "Beast Snagga Klaw",
    "Melee Weapons"
  );
  assert.equal(sourcePainbossKlaw.A, cataloguePainbossKlaw.A);
  assert.equal(sourcePainbossKlaw.BSWS, "4+");
  assert.equal(cataloguePainbossKlaw.WS, "3+");
  assert.equal(sourcePainbossKlaw.S, "9");
  assert.equal(cataloguePainbossKlaw.S, "10");
  assert.equal(sourcePainbossKlaw.AP, cataloguePainbossKlaw.AP);
  assert.equal(sourcePainbossKlaw.D, cataloguePainbossKlaw.D);
  assert.match(sourcePainbossKlaw.Keywords, /Anti-Monstre 4\+, Anti-Véhicule 4\+/i);
  assert.match(cataloguePainbossKlaw.Keywords, /Anti-Monster 4\+, Anti-Vehicle 4\+/i);

  const beastbossUnit = parsed.units.find(unit => unit.name === "Boss Dresseur");
  assert.ok(beastbossUnit);
  const sourceBeastbossShoota = sourceWeapon(beastbossUnit, "Fling'");
  const catalogueBeastbossShoota = catalogueProfile(
    selectionEntryById(catalogueXml, "64a0-056d-400e-ca35"),
    "Shoota",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceBeastbossShoota, catalogueBeastbossShoota);
  assertKeywordPairs(sourceBeastbossShoota, catalogueBeastbossShoota, [
    [/Tir Rapide 1/i, /Rapid Fire 1/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceBeastbossKlaw = sourceWeapon(beastbossUnit, "Pince d’Alpagueur et Kikoup’ à Bestiass");
  const catalogueBeastbossKlaw = catalogueProfile(
    selectionEntryById(catalogueXml, "8e20-4ae8-9125-42a6"),
    "Beast Snagga Klaw and Beastchoppa",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourceBeastbossKlaw, catalogueBeastbossKlaw);
  assertKeywordPairs(sourceBeastbossKlaw, catalogueBeastbossKlaw, [
    [/Touches Soutenues 2: Monstre\/Véhicule/i, /Sustained Hits 2: Monster\/Vehicle/i]
  ]);

  const motoUnit = parsed.units.find(unit => unit.name === "Motoch'nill'");
  assert.ok(motoUnit);
  const sourceMotoShoota = sourceWeapon(motoUnit, "Fling' kustom");
  const catalogueMotoShoota = catalogueProfile(
    selectionEntryById(catalogueXml, "be26-789a-c0f6-bd21"),
    "Kustom Shoota",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceMotoShoota, catalogueMotoShoota);
  assertKeywordPairs(sourceMotoShoota, catalogueMotoShoota, [
    [/Tir Rapide 2/i, /Rapid Fire 2/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceMotoLauncha = sourceWeapon(motoUnit, "Lanceur Multi-klateur");
  const catalogueMotoLauncha = catalogueProfile(
    selectionEntryById(catalogueXml, "6753-00b2-9ea5-85d0"),
    "Multi-busta Launcha",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceMotoLauncha, catalogueMotoLauncha);
  const sourceMotoChoppa = sourceWeapon(motoUnit, "Kikoup' kustom");
  const catalogueMotoChoppa = catalogueProfile(
    selectionEntryById(catalogueXml, "03da-78a6-353b-97a4"),
    "Kustom Choppa",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourceMotoChoppa, catalogueMotoChoppa);

  const trikeUnit = parsed.units.find(unit => unit.name === "Trike Morkitu");
  assert.ok(trikeUnit);
  const sourceBoomstikks = sourceWeapon(trikeUnit, "Fuzis kiboum");
  const catalogueBoomstikks = catalogueProfile(
    selectionEntryById(catalogueXml, "58d0-327e-c85e-b27d"),
    "Boomstikks",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceBoomstikks, catalogueBoomstikks);
  assertKeywordPairs(sourceBoomstikks, catalogueBoomstikks, [
    [/Assaut/i, /Assault/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceKillaJetBurn = sourceWeapon(trikeUnit, "Jet kitu - kram'");
  const sourceKillaJetCut = sourceWeapon(trikeUnit, "Jet kitu - koup'");
  const catalogueKillaJet = selectionEntryById(catalogueXml, "a413-c17b-1083-8a01");
  const catalogueKillaJetBurn = catalogueProfile(catalogueKillaJet, "➤ Killa Jet - Burna", "Melee Weapons");
  const catalogueKillaJetCut = catalogueProfile(catalogueKillaJet, "➤ Killa Jet - Cutta", "Melee Weapons");
  assertWeaponProfileMatches(sourceKillaJetBurn, catalogueKillaJetBurn);
  assertKeywordPairs(sourceKillaJetBurn, catalogueKillaJetBurn, [
    [/Abattage 1/i, /Cleave 1/i],
    [/Attaque Bonus/i, /Extra Attacks/i]
  ]);
  assertWeaponProfileMatches(sourceKillaJetCut, catalogueKillaJetCut);
  assertKeywordPairs(sourceKillaJetCut, catalogueKillaJetCut, [
    [/Attaques bonus/i, /Extra Attacks/i]
  ]);
  const sourceSnaggaKlawMelee = sourceWeapon(trikeUnit, "Pince Kichop' - Mêlée");
  const sourceSnaggaKlawRanged = sourceWeapon(trikeUnit, "Pince Kichop' - Tir");
  const catalogueSnaggaKlaw = selectionEntryById(catalogueXml, "16de-5cec-d130-a916");
  const catalogueSnaggaKlawMelee = catalogueProfile(catalogueSnaggaKlaw, "➤ Snagga Klaw", "Melee Weapons");
  const catalogueSnaggaKlawRanged = catalogueProfile(catalogueSnaggaKlaw, "➤ Snagga Klaw", "Ranged Weapons");
  assertWeaponProfileMatches(sourceSnaggaKlawMelee, catalogueSnaggaKlawMelee);
  assertKeywordPairs(sourceSnaggaKlawMelee, catalogueSnaggaKlawMelee, [
    [/Abattage 2/i, /Cleave 2/i]
  ]);
  assertWeaponProfileMatches(sourceSnaggaKlawRanged, catalogueSnaggaKlawRanged);
  assertKeywordPairs(sourceSnaggaKlawRanged, catalogueSnaggaKlawRanged, [
    [/Assaut/i, /Assault/i],
    [/Précision/i, /Precision/i]
  ]);

  const beastSnaggaUnit = parsed.units.find(unit => unit.name === "Boyz Alpagueurs");
  assert.ok(beastSnaggaUnit);
  const beastSnaggaBoyModel = selectionEntryById(catalogueXml, "b743-6387-ff81-6929");
  const sourceBeastSnaggaKalibr = sourceWeapon(beastSnaggaUnit, "Kalibr'");
  const catalogueBeastSnaggaSlugga = catalogueProfile(
    selectionEntryById(catalogueXml, "752e-cd9b-4721-f0b0"),
    "Slugga",
    "Ranged Weapons"
  );
  assertWeaponProfileMatches(sourceBeastSnaggaKalibr, catalogueBeastSnaggaSlugga);
  assertKeywordPairs(sourceBeastSnaggaKalibr, catalogueBeastSnaggaSlugga, [
    [/Combat Rapproché/i, /Close-quarters/i],
    [/Touches Fatales non-Monstre\/Véhicule/i, /Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  const sourceBeastSnaggaKikoupStandard = sourceWeapon(beastSnaggaUnit, "Kikoup' - Standard");
  const sourceBeastSnaggaKikoupHunter = sourceWeapon(beastSnaggaUnit, "Kikoup' - Chasseur");
  const catalogueBeastSnaggaChoppa = selectionEntryById(catalogueXml, "f952-d8c1-eb91-9989");
  assertWeaponProfileMatches(
    sourceBeastSnaggaKikoupStandard,
    catalogueProfile(catalogueBeastSnaggaChoppa, "➤ Choppa - Standard", "Melee Weapons")
  );
  assertWeaponProfileMatches(
    sourceBeastSnaggaKikoupHunter,
    catalogueProfile(catalogueBeastSnaggaChoppa, "➤ Choppa - Hunter", "Melee Weapons")
  );
  assertKeywordPairs(sourceBeastSnaggaKikoupHunter, catalogueProfile(
    catalogueBeastSnaggaChoppa, "➤ Choppa - Hunter", "Melee Weapons"
  ), [
    [/Utilisable uniquement contre Monstre\/Véhicule/i, /Hunter: Monster, Hunter: Vehicle/i]
  ]);
  const sourcePowerSnappa = sourceWeapon(beastSnaggaUnit, "Sékateur énergétik'");
  const cataloguePowerSnappa = catalogueProfile(
    selectionEntryById(catalogueXml, "d76a-13f1-cdb0-c3bc"),
    "Power Snappa",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourcePowerSnappa, cataloguePowerSnappa);
  assertKeywordPairs(sourcePowerSnappa, cataloguePowerSnappa, [
    [/Anti-Monstre\/Véhicule 4\+/i, /Anti-Monster 4\+, Anti-Vehicle 4\+/i]
  ]);

  const gunwagonUnit = parsed.units.find(unit => unit.name === "Kanonnière");
  assert.ok(gunwagonUnit);
  const kannon = selectionEntryById(catalogueXml, "c9f8-57d0-a45e-87cc");
  const sourceKannonFrag = sourceWeapon(gunwagonUnit, "Kanon - Frag");
  const catalogueKannonFrag = catalogueProfile(kannon, "➤ Kannon - Frag", "Ranged Weapons");
  assertWeaponProfileMatches(sourceKannonFrag, catalogueKannonFrag);
  assertKeywordPairs(sourceKannonFrag, catalogueKannonFrag, [
    [/Déflagration 3/i, /Blast 3/i],
    [/Tir Rapide 4/i, /Rapid Fire 4/i]
  ]);
  const sourceKannonShell = sourceWeapon(gunwagonUnit, "Kanon - Obus");
  const catalogueKannonShell = catalogueProfile(kannon, "➤ Kannon - Shell", "Ranged Weapons");
  assertWeaponProfileMatches(sourceKannonShell, catalogueKannonShell);
  assertKeywordPairs(sourceKannonShell, catalogueKannonShell, [
    [/Tir Rapide 2/i, /Rapid Fire 2/i]
  ]);
  const zzapGun = selectionEntryById(catalogueXml, "d123-19a5-0863-875e");
  const sourceZzap = sourceWeapon(gunwagonUnit, "Kanon Zzap");
  const catalogueZzap = catalogueProfile(zzapGun, "Zzap Gun", "Ranged Weapons");
  assertWeaponProfileMatches(sourceZzap, catalogueZzap);
  assertKeywordPairs(sourceZzap, catalogueZzap, [
    [/Anti-Monstre\/Véhicule 4\+/i, /Anti-Monster 4\+/i],
    [/Blessures Dévastatrices Monstre\/Véhicule/i, /Devastating Wounds: Monster\/Vehicle/i],
    [/Tir Rapide 2/i, /Rapid Fire 2/i],
    [/Touches Soutenues 2/i, /Sustained Hits 2/i]
  ]);

  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.equal(readyReports.length, 13);
  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.deepEqual(
    blockedReports.map(report => report.unit).sort(),
    ["Boyz", "Boss de Guerre", "Kanonnière", "Médiboss", "Motards de guerre"].sort(),
    "Only the five source cards with documented model, allocation or catalogue-choice blockers should remain blocked."
  );
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    ["Boyz Alpagueurs", "Boss Dresseur", "Chariot d'guerre", "Ghazghkull Thraka", "Gretchins", "Mekadakka de gros mek", "Motards de guerre", "Motoch'nill'", "Motoch'nill'", "Nob Portétendar", "Trike Morkitu", "Trike Morkitu", "Wazdakka Gutsmek"].sort()
  );
  for (const [sourceName, catalogueName, equipmentNames] of [
    ["Mekadakka de gros mek", "Big Mek Dakkarig", ["Blitzkannon", "Multi-busta Launcha", "Stompy Feet"]],
    ["Nob Portétendar", "Bannernob", ["Shoota", "Kustom Choppa"]],
    ["Boss Dresseur", "Beastboss", ["Shoota", "Beast Snagga Klaw and Beastchoppa"]]
  ]) {
    const report = resolution.reports.find(item => item.unit === sourceName);
    assert.ok(report, "Missing " + sourceName + " report");
    assert.equal(report.ready, true, sourceName + " should match its complete pinned composite loadout.");
    assert.equal(report.catalogueUnitName, catalogueName);
    assert.deepEqual(report.issues, []);
    assert.deepEqual(report.models.map(model => model.name), [catalogueName]);
    for (const equipmentName of equipmentNames) {
      assert.ok(
        report.models[0].equipment.some(item => item.name === equipmentName),
        sourceName + " should export " + equipmentName
      );
    }
  }

  const painbossReport = resolution.reports.find(report => report.unit === "Médiboss");
  assert.ok(painbossReport);
  assert.equal(painbossReport.catalogueUnitName, "Painboss");
  assert.equal(painbossReport.matched, true);
  assert.equal(painbossReport.ready, false);
  const painbossMismatch = issueDetails(painbossReport, "unmatched_equipment")
    .find(detail => detail.name === "Pince d'Alpagueur");
  assert.ok(painbossMismatch);
  assert.match(painbossMismatch.reason, /weapon profile conflicts/i);
  assert.ok(painbossMismatch.candidateOptionNames.includes("Beast Snagga Klaw"));

  const motoReports = resolution.reports.filter(report => report.unit === "Motoch'nill'");
  assert.equal(motoReports.length, 2);
  assert.equal(motoReports.filter(report => report.ready).length, 2);
  for (const report of motoReports) {
    assert.equal(report.catalogueUnitName, "Wartrakks");
    assert.equal(report.models.length, 1);
    assert.deepEqual(
      report.models.map(model => ({ name: model.name, count: model.count })),
      [{ name: "Wartrakk", count: 1 }]
    );
    assert.equal(issueDetails(report, "unresolved_models").length, 0);
    assert.equal(issueDetails(report, "unmatched_equipment").length, 0);
    const assigned = report.models[0].equipment.map(item => item.name);
    assert.ok(assigned.includes("Kustom shoota"));
    assert.ok(assigned.includes("Multi-busta Launcha"));
    assert.ok(assigned.includes("Kustom Choppa"));
  }
  assert.equal(resolution.resolvedUnits.length, 13);

  const trikeReports = resolution.reports.filter(report => report.unit === "Trike Morkitu");
  assert.equal(trikeReports.length, 2);
  assert.ok(trikeReports.every(report => report.ready));
  for (const report of trikeReports) {
    assert.equal(report.models[0].name, "Deffkilla Wartrike");
    assert.ok(report.models[0].equipment.some(item => item.name === "Boomstikks"));
    assert.ok(report.models[0].equipment.some(item => item.name === "Killa Jet"));
    assert.ok(report.models[0].equipment.some(item => item.name === "Snagga Klaw"));
  }
  const enhancedTrike = trikeReports.find(report =>
    report.enhancements?.importedAsCatalogueSelections === 1
  );
  assert.ok(enhancedTrike, "The Speed Freeks Competitive Streak should resolve on one Wartrike card.");
  const beastSnaggaReport = resolution.reports.find(report => report.unit === "Boyz Alpagueurs");
  assert.ok(beastSnaggaReport);
  assert.equal(beastSnaggaReport.ready, true);
  assert.deepEqual(beastSnaggaReport.issues, []);
  const beastSnaggaBoyRecord = beastSnaggaReport.models.find(model => model.name === "Beast Snagga Boy");
  const beastSnaggaNobRecord = beastSnaggaReport.models.find(model => model.name === "Nob");
  assert.ok(beastSnaggaBoyRecord && beastSnaggaNobRecord);
  assert.equal(beastSnaggaBoyRecord.count, 9);
  assert.equal(beastSnaggaNobRecord.count, 1);
  assert.ok(beastSnaggaBoyRecord.equipment.some(item => item.name === "Choppa" && item.count === 9));
  assert.ok(beastSnaggaBoyRecord.equipment.some(item => item.name === "Slugga" && item.count === 9));
  assert.ok(beastSnaggaNobRecord.equipment.some(item => item.name === "Power Snappa" && item.count === 1));
  assert.ok(beastSnaggaNobRecord.equipment.some(item => item.name === "Slugga" && item.count === 1));
  assert.equal(resolution.resolvedUnits.length, 13);

  for (const unitName of ["Ghazghkull Thraka", "Gretchins", "Chariot d'guerre"]) {
    const report = resolution.reports.find(item => item.unit === unitName);
    assert.ok(report, "Missing " + unitName + " resolver report");
    assert.equal(report.ready, true, unitName + " should retain its fully verified loadout");
    assert.deepEqual(report.issues, []);
  }

  const wazdakka = resolution.reports.find(report => report.unit === "Wazdakka Gutsmek");
  assert.ok(wazdakka);
  assert.equal(wazdakka.ready, true);
  assert.deepEqual(wazdakka.issues, []);
  assert.ok(
    wazdakka.models.some(model =>
      model.equipment.some(item => item.name === "Grabba dragga")
    ),
    "The two exact Chop’-traîne profiles should select the required Grabba dragga catalogue option."
  );

  const bikeReports = resolution.reports.filter(report => report.unit === "Motards de guerre");
  assert.equal(bikeReports.length, 2);
  assert.equal(bikeReports.filter(report => report.ready).length, 1);
  for (const report of bikeReports) {
    assert.ok(
      !issueDetails(report, "unmatched_equipment").some(detail =>
        detail.name === "Double Kombi-rokette"
      ),
      "Both source firing modes of Double Kombi-rokette should resolve to Dual Kombi-rokkit."
    );
    assert.ok(
      report.models.some(model =>
        model.equipment.some(item => item.name === "Dual Kombi-rokkit")
      ),
      "The Biker Nob loadout should retain the profile-verified Dual Kombi-rokkit selection."
    );
  }

  const gunwagon = resolution.reports.find(report => report.unit === "Kanonnière");
  assert.ok(gunwagon);
  assert.equal(gunwagon.ready, false);
  assert.ok(
    gunwagon.models.some(model =>
      model.name === "Gunwagon" &&
      model.equipment.some(item => item.name === "Kannon") &&
      model.equipment.some(item => item.name === "Zzap gun")
    ),
    "The source Kannon and Zzap gun names should be exposed as exact catalogue candidates."
  );
  assert.ok(
    !issueDetails(gunwagon, "unmatched_equipment").some(detail => detail.name === "Kanon"),
    "Kanon is a profile-exact candidate for Kannon, not an unknown weapon."
  );
  const gunwagonModel = selectionEntryById(
    fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    "8bfa-c22a-ae4e-52e8"
  );
  const gunwagonWargear5 = selectionEntryGroupByName(gunwagonModel, "Wargear 5");
  assert.match(gunwagonWargear5, /<constraint[^>]*type="min" value="1"/);
  assert.match(gunwagonWargear5, /<constraint[^>]*type="max" value="1"/);
  assert.match(gunwagonWargear5, /<selectionEntry name="Kannon"/);
  assert.match(gunwagonWargear5, /<selectionEntry name="Zzap gun"/);
  assert.ok(
    gunwagon.issues.length > 0,
    "The resolver must refuse the two mutually exclusive Wargear 5 options in one loadout."
  );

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
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '));
  assert.doesNotMatch(xml, /<cost\b[^>]*name="pts"/i, "ALN point metadata must not become ROSZ unit costs.");
  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(
    exportedNames,
    readyReports.map(report => report.catalogueUnitName).sort()
  );
});
