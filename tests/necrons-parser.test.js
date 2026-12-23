const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson, parseAlnHtml } = require("../converter");
const { normalizeLegacyAlnList, mergeAlnParserResults } = require("../aln-list-merge");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

function loadNecronList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-2026-v11.html"),
    "utf8"
  );
  return extractAlnListJson(html);
}

function loadValidTetrarchList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-valid-tetrarchs.html"),
    "utf8"
  );
  return extractAlnListJson(html);
}

function loadNecronPack() {
  const directory = path.join(__dirname, "fixtures", "necrons-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Necrons.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name));
}

function equipmentCounts(report) {
  return report.models.flatMap(model => model.equipment.map(item => [item.name, item.count]));
}

function modelCounts(report) {
  return report.models.map(model => [model.name, model.count]).sort((a,b) => a[0].localeCompare(b[0]));
}

test("Necron ALN roster parses attached Meneur and Appui roles", () => {
  const parsed = loadNecronList();
  assert.equal(parsed.faction, "Necrons");
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 54);
  assert.equal(parsed.units.filter(unit => unit.isLeader).length, 4);
  assert.equal(parsed.units.filter(unit => unit.isSupport).length, 1);
  assert.ok(parsed.units.some(unit => unit.name === "Plasmancien" && unit.roleLabel === "Appui"));
});

test("legacy Necron ALN cards preserve Warlord, model counts and enhancement metadata", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-500pt-legacy.html"),
    "utf8"
  );
  const structural = extractAlnListJson(html);
  const legacy = normalizeLegacyAlnList(parseAlnHtml(html));
  const parsed = mergeAlnParserResults(structural, legacy);

  console.log("NECRON_LEGACY_DISCOVERY", JSON.stringify({
    faction:parsed.faction,
    title:parsed.title,
    points:parsed.points,
    units:parsed.units.map(unit => ({
      name:unit.name,
      sourceName:unit.sourceName,
      points:unit.points,
      models:unit.models,
      isWarlord:unit.isWarlord,
      warlordLabel:unit.warlordLabel,
      roleLabel:unit.roleLabel,
      enhancements:unit.enhancements,
      equipmentItems:unit.equipmentItems,
      weapons:unit.weapons.map(weapon => weapon.name),
      modelBreakdown:unit.modelBreakdown
    }))
  }));

  assert.equal(parsed.faction, "Necrons");
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.points, 500);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 18);
  const shroudWarlord = parsed.units.find(unit => unit.name === "Tétrarque avec linceul de translocalisation");
  assert.equal(shroudWarlord.isWarlord, true);
  assert.equal(shroudWarlord.warlordLabel, "Seigneur de Guerre");
  assert.deepEqual(shroudWarlord.enhancements, ["[Phalange d'obéissance] Conquérant éternel"]);
});

test("Necron ALN roster resolves against the pinned 11th-edition catalogue, including Plasmacytes", () => {
  const parsed = loadNecronList();
  const pack = loadNecronPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 17);
  assert.equal(resolution.resolvedUnits.length, 17);

  // The source ALN Tetrarch card combines Tachyon arrow, Voidscythe and
  // Resurrection Orb even though the pinned catalogue exposes mutually
  // exclusive Wargear 1 bundles. Keep it blocked; never alias Voidscythe to
  // Overlord's blade merely to force a match.
  const tetrarch = resolution.reports.find(report => report.catalogueUnitName === "Overlord");
  assert.equal(tetrarch.ready, false);
  assert.ok(JSON.stringify(tetrarch.issues).includes("Faux du Néant"));
  assert.ok(tetrarch.issues.some(issue =>
    issue.code === "ambiguous_equipment" || issue.code === "unmatched_equipment"
  ));
  assert.ok(JSON.stringify(tetrarch.warnings).includes("Ankh de Destroyer"));
  assert.equal(equipmentNames(tetrarch).includes("Overlord's blade"), false);

  const ophydians = resolution.reports.find(report => report.catalogueUnitName === "Ophydian Destroyers");
  assert.deepEqual(modelCounts(ophydians), [["Ophydian Destroyer", 3]]);
  assert.ok(equipmentNames(ophydians).includes("Ophydian hyperphase weapons"));
  assert.ok(equipmentCounts(ophydians).some(([name,count]) => name === "Plasmacyte" && count === 1));

  const skorpekhReports = resolution.reports.filter(report => report.catalogueUnitName === "Skorpekh Destroyers");
  assert.equal(skorpekhReports.length, 2);
  assert.deepEqual(
    skorpekhReports.map(report => modelCounts(report)).sort((a,b) => a[0][1] - b[0][1]),
    [
      [["Skorpekh Destroyer", 3]],
      [["Skorpekh Destroyer", 6]]
    ]
  );
  assert.ok(skorpekhReports.every(report => equipmentNames(report).includes("Skorpekh hyperphase weapons")));
  assert.deepEqual(
    skorpekhReports.map(report => equipmentCounts(report).find(([name]) => name === "Plasmacyte")[1]).sort(),
    [1,2]
  );

  const imotekh = resolution.reports.find(report => report.catalogueUnitName === "Imotekh the Stormlord");
  assert.ok(equipmentNames(imotekh).includes("Gauntlet of Fire"));
  assert.ok(equipmentNames(imotekh).includes("Staff of the Destroyer"));

  const nekrosor = resolution.reports.find(report => report.catalogueUnitName === "Nekrosor Ammentar");
  assert.deepEqual(equipmentNames(nekrosor).sort(), [
    "Blade tail and whip coils",
    "Enmitic disintegrators",
    "Nullstone Field Generator (Aura)",
    "Unmaker Gauntlet"
  ].sort());

  const lychguard = resolution.reports.find(report => report.catalogueUnitName === "Lychguard");
  assert.ok(equipmentNames(lychguard).includes("Hyperphase sword"));
  assert.ok(equipmentNames(lychguard).includes("Dispersion Shield"));

  const reanimator = resolution.reports.find(report => report.catalogueUnitName === "Canoptek Reanimator");
  assert.ok(equipmentNames(reanimator).includes("Atomiser beam"));
  assert.ok(equipmentNames(reanimator).includes("Reanimator's claws"));

  const totalResolvedModels = resolution.reports.reduce(
    (sum, report) => sum + report.models.reduce((unitSum, model) => unitSum + model.count, 0),
    0
  );
  assert.equal(totalResolvedModels, 54);
});

function makeTetrarchUnit(name, equipmentItems, weapons = []) {
  const stats = { M: "5", T: "5", SV: "2+/4++", W: "6", LD: "6+", OC: "1" };
  return {
    name,
    sourceName: name,
    points: 100,
    models: 1,
    modelCompositionKnown: true,
    modelBreakdown: [{ name, count: 1, stats }],
    equipmentItems,
    weapons,
    modelEquipment: [],
    enhancements: [],
    abilities: [],
    keywords: ["Infanterie", "Noble", "Personnage"],
    factionKeywords: ["Nécrons"],
    isLeader: false,
    isSupport: false,
    isWarlord: false
  };
}

test("valid Necron ALN Tetrarch variants resolve to their matching catalogue models and wargear", () => {
  const units = [
    makeTetrarchUnit("Tétrarque", [
      { name: "Arbalète à tachyons", count: 1 },
      { name: "Lame de Tétrarque", count: 1 }
    ]),
    makeTetrarchUnit("Tétrarque avec linceul de translocalisation", [
      { name: "Lame de Tétrarque", count: 1 },
      { name: "Orbe de résurrection", count: 1 }
    ])
  ];
  const resolution = resolveAlnCatalogueUnits({ faction: "Necrons", points: 200, units }, loadNecronPack());

  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.resolvedUnits.length, 2);

  const regular = resolution.reports.find(report => report.unit === "Tétrarque");
  assert.equal(regular.catalogueUnitName, "Overlord");
  assert.equal(regular.ready, true);
  assert.ok(equipmentNames(regular).includes("Tachyon arrow"));
  assert.ok(equipmentNames(regular).includes("Overlord's blade"));

  const shroud = resolution.reports.find(report =>
    report.unit === "Tétrarque avec linceul de translocalisation"
  );
  assert.equal(shroud.catalogueUnitName, "Overlord with Translocation Shroud");
  assert.equal(shroud.ready, true);
  assert.ok(equipmentNames(shroud).includes("Overlord's blade"));
  assert.ok(equipmentNames(shroud).includes("Resurrection Orb"));
});
