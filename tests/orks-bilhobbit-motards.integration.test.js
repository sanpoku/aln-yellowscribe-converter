const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-bilhobbit-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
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

function normalizeRange(value) {
  return String(value || "")
    .replace(/["\s]/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function assertWeaponProfileMatches(source, catalogue) {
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

test("Bilhobbit Motards allocate aggregate Double Dakkafling' only to the two Warbikers", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  const config = aliases.units["Motards de guerre"];
  assert.equal(config.equipmentAliases["Double Dakkafling’"], "Dual Dakkagun");
  assert.equal(config.unitEquipmentAssignments["Double Dakkafling’"], "Warbiker");
  assert.equal(config.equipmentAliases["Double Kombi-rokette"], "Dual Kombi-rokkit");
  assert.deepEqual(config.equipmentProfileAliases["Double Kombi-rokette"], [
    "Double Kombi-rokette – Dakkafling’",
    "Double Kombi-rokette – Rokette Kikass"
  ]);
  assert.equal(config.reportEquipmentProfileMismatches, true);

  const parsed = loadList();
  const bikes = parsed.units.filter(unit => unit.name === "Motards de guerre");
  assert.equal(bikes.length, 3);

  for (const unit of bikes) {
    assert.equal(unit.models, 3);
    const standardModels = unit.modelBreakdown.find(model => model.name === "Motards de guerre");
    const bossNob = unit.modelBreakdown.find(model => model.name.trim() === "Boss Nob");
    assert.equal(standardModels?.count, 2);
    assert.equal(bossNob?.count, 1);
    assert.equal(standardModels?.stats?.W, "3");
    assert.equal(bossNob?.stats?.W, "4");

    const aggregateDakka = unit.equipmentItems.find(item => item.name === "Double Dakkafling’");
    const aggregateChoppas = unit.equipmentItems.find(item => item.name === "Kikoup'");
    assert.equal(aggregateDakka?.count, 2);
    assert.equal(aggregateChoppas?.count, 2);

    const namedBossLoadout = unit.modelEquipment.find(line =>
      line.modelName.trim() === "Boss Nob"
    );
    assert.ok(namedBossLoadout, "The named Boss Nob loadout must remain separate from unit-level equipment.");
    assert.deepEqual(
      namedBossLoadout.items.map(item => item.name).sort(),
      ["Double Kombi-rokette", "Kikoup' kustom"].sort()
    );
  }

  const sourceUnit = bikes[0];
  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");
  const dualDakkagun = selectionEntryById(catalogueXml, "0e1e-7c3e-0632-55a4");
  const sourceDakkafling = sourceWeapon(sourceUnit, "Double Dakkafling’");
  const catalogueDakkagun = catalogueProfile(dualDakkagun, "Dual Dakkagun", "Ranged Weapons");
  assertWeaponProfileMatches(sourceDakkafling, catalogueDakkagun);
  assertKeywordPairs(sourceDakkafling, catalogueDakkagun, [
    [/Assaut/i, /Assault/i],
    [/Touches Fatales.*Non-Monstre\/Véhicule/i, /Lethal Hits:\s*non-Monster\/Vehicle/i]
  ]);

  const sourceNobDakka = sourceWeapon(sourceUnit, "Double Kombi-rokette – Dakkafling’");
  const sourceNobRokkit = sourceWeapon(sourceUnit, "Double Kombi-rokette – Rokette Kikass");
  const dualKombiRokkit = selectionEntryById(catalogueXml, "aef5-4dbd-45b7-811a");
  assertWeaponProfileMatches(
    sourceNobDakka,
    catalogueProfile(dualKombiRokkit, "➤ Dual Kombi-rokkit - Dakkagun", "Ranged Weapons")
  );
  assertKeywordPairs(
    sourceNobDakka,
    catalogueProfile(dualKombiRokkit, "➤ Dual Kombi-rokkit - Dakkagun", "Ranged Weapons"),
    [
      [/Assaut/i, /Assault/i],
      [/Touches Fatales.*Non-Monstre\/Véhicule/i, /Lethal Hits:\s*non-Monster\/Vehicle/i]
    ]
  );
  assertWeaponProfileMatches(
    sourceNobRokkit,
    catalogueProfile(dualKombiRokkit, "➤ Dual Kombi-rokkit - Busta Rokkit", "Ranged Weapons")
  );
  assert.match(sourceNobRokkit.Keywords, /Assaut/i);

  const sourceNobChoppa = sourceWeapon(sourceUnit, "Kikoup' kustom");
  const catalogueBikerNob = selectionEntryById(catalogueXml, "e6b4-8393-e364-5b9f");
  const catalogueNobChoppa = catalogueProfile(
    selectionEntryById(catalogueXml, "af23-4824-b111-6db4"),
    "Kustom Choppa",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourceNobChoppa, catalogueNobChoppa);
  assert.match(catalogueBikerNob, /Dual Kombi-rokkit, Kustom Choppa/);
  assert.match(catalogueBikerNob, /entryLink name="Dual Kombi-rokkit"/);
  assert.match(catalogueBikerNob, /entryLink name="Kustom Choppa"/);

  const catalogueWarbiker = selectionEntryById(catalogueXml, "3240-0d9e-33fa-69dc");
  const sourceWarbikerChoppa = sourceWeapon(sourceUnit, "Kikoup'");
  const catalogueWarbikerChoppas = catalogueProfile(
    selectionEntryById(catalogueXml, "bf1f-71c0-2887-14d5"),
    "Choppa",
    "Melee Weapons"
  );
  assertWeaponProfileMatches(sourceWarbikerChoppa, catalogueWarbikerChoppas);

  const warbikerGroupStart = catalogueWarbiker.indexOf('<selectionEntryGroup name="Wargear 2"');
  assert.notEqual(warbikerGroupStart, -1, "Warbiker Wargear 2 group must be present.");
  const warbikerGroupEnd = catalogueWarbiker.indexOf("</selectionEntryGroup>", warbikerGroupStart);
  assert.ok(warbikerGroupEnd > warbikerGroupStart);
  const warbikerWargear = catalogueWarbiker.slice(warbikerGroupStart, warbikerGroupEnd);
  assert.match(warbikerWargear, /type="min" value="1"/);
  assert.match(warbikerWargear[1], /type="max" value="1"/);
  assert.match(warbikerWargear[1], /Choppas, Dual Dakkagun/);
  assert.match(warbikerWargear[1], /entryLink name="Choppas"/);
  assert.match(warbikerWargear[1], /entryLink name="Dual Dakkagun"/);
});

test("Bilhobbit Motards resolve all three repeated cards without changing other roster blockers", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  const bikeReports = resolution.reports.filter(report => report.unit === "Motards de guerre");

  assert.equal(bikeReports.length, 3);
  assert.ok(bikeReports.every(report => report.ready));
  assert.ok(bikeReports.every(report => report.catalogueUnitName === "Warbikers"));
  assert.ok(bikeReports.every(report => report.issues.length === 0));

  assert.equal(resolution.reports.filter(report => report.ready).length, 10);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 5);
  assert.deepEqual(
    resolution.reports.filter(report => !report.ready).map(report => report.unit).sort(),
    ["Boyz", "Boyz", "Boyz", "Boyz", "Kopters d'la Mort"].sort()
  );
});
