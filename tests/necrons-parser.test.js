const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildCatalogueEntryIndex, resolveTopLevelEntry, resolveModelEntries, resolveAlnModelLoadout } = require("../catalogue-resolver");

function loadNecronList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-2026-v11.html"),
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

test("Necron ALN roster resolves against the pinned 11th-edition catalogue, including Plasmacytes", () => {
  const parsed = loadNecronList();
  const pack = loadNecronPack();
  const context = [pack.rootCatalogue, ...(pack.catalogues || []).filter(cat => cat.id !== pack.rootCatalogue.id)];
  const index = buildCatalogueEntryIndex(context);
  const unitAliases = {
    "Imotekh le Seigneur des Tempêtes":"Imotekh the Stormlord",
    "Seigneur Skorpekh":"Skorpekh Lord",
    "Dépeceurs":"Flayed Ones",
    "Destroyers Ophydiens":"Ophydian Destroyers",
    "Destroyers Skorpekhs":"Skorpekh Destroyers",
    "Factionnaires":"Lychguard",
    "Tétrarque":"Overlord with Translocation Shroud",
    "Nuées de Scarabées Canoptek":"Canoptek Scarab Swarms",
    "Destroyers Lokhusts":"Lokhust Destroyers",
    "Seigneur Lokhust":"Lokhust Lord",
    "Destroyers Lourds Lokhusts":"Lokhust Heavy Destroyers",
    "Plasmancien":"Plasmancer",
    "Réanimateur Canoptek":"Canoptek Reanimator"
  };
  const discovery = parsed.units.map(unit => {
    const targetName = unitAliases[unit.name] || unit.name;
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue, context, targetName, unit, pack.topLevelCatalogues, index
    );
    const models = entry ? resolveModelEntries(entry.entryId, entry.target, context, index) : [];
    return {
      source:unit.name,
      target:targetName,
      modelNames:models.map(model => model.name),
      profiles:models.map(model => model.profiles.map(profile => profile.name)),
      options:models.map(model => ({
        model:model.name,
        direct:model.directOptions.map(option => option.name),
        groups:model.selectionGroups.map(group => ({
          name:group.name,
          options:group.options.map(option => option.name)
        }))
      }))
    };
  });
  const imotekhUnit = parsed.units.find(unit => unit.name === "Imotekh le Seigneur des Tempêtes");
  const imotekhEntry = resolveTopLevelEntry(
    pack.rootCatalogue, context, "Imotekh the Stormlord", imotekhUnit, pack.topLevelCatalogues, index
  );
  const imotekhModels = resolveModelEntries(imotekhEntry.entryId, imotekhEntry.target, context, index);
  const imotekhDirect = resolveAlnModelLoadout(imotekhModels, imotekhUnit, {
    modelAliases:{"Imotekh le Seigneur des Tempêtes":"Imotekh the Stormlord"},
    equipmentAliases:{"Gantelet de Feu":"Gauntlet of Fire","Bâton du Destroyer":"Staff of the Destroyer"},
    equipmentProfileAliases:{"Bâton du Destroyer":["Bâton du Destroyer - tir","Bâton du Destroyer - mêlée"]}
  });
  const nekrosorEntry = resolveTopLevelEntry(
    pack.rootCatalogue, context, "Nekrosor Ammentar",
    parsed.units.find(unit => unit.name === "Nekrosor Ammentar"),
    pack.topLevelCatalogues, index
  );
  const nekrosorModels = resolveModelEntries(nekrosorEntry.entryId, nekrosorEntry.target, context, index);
  console.log("NECRON_CATALOGUE_MODEL_DISCOVERY", JSON.stringify(discovery));
  console.log("IMOTEKH_DIRECT_RESOLUTION", JSON.stringify({
    modelBreakdown:imotekhUnit.modelBreakdown,
    modelNames:imotekhModels.map(model => model.name),
    direct:imotekhDirect,
    nekrosorGroups:nekrosorModels.map(model => model.selectionGroups.map(group => ({
      name:group.name,
      min:group.minSelections,
      max:group.maxSelections,
      options:group.options.map(option => option.name)
    })))
  }));
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.resolvedUnits.length, 18);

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
