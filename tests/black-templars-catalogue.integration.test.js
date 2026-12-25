const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveTopLevelEntry, buildCatalogueEntryIndex } = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const BLACK_TEMPLARS = path.join(FIXTURES, "black-templars-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-black-templars-dark-crusade-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(BLACK_TEMPLARS, "Imperium - Black Templars.cat"),
    supplementalCatalogueXmls: [
      readFixture(BLACK_TEMPLARS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(BLACK_TEMPLARS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Black Templars chapter-owned vehicle entries outrank same-named imported Space Marine entries", () => {
  const parsed = loadList();
  const pack = loadPack();
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);

  const impulsor = parsed.units.find(unit => unit.name === "[BT] Impulsor");
  const repulsor = parsed.units.find(unit => unit.name === "[BT] Repulsor Executionner");
  assert.ok(impulsor);
  assert.ok(repulsor);

  const resolvedImpulsor = resolveTopLevelEntry(
    pack.rootCatalogue, catalogueContext, "Impulsor", impulsor,
    pack.topLevelCatalogues, entryIndex
  );
  const resolvedRepulsor = resolveTopLevelEntry(
    pack.rootCatalogue, catalogueContext, "Repulsor Executioner", repulsor,
    pack.topLevelCatalogues, entryIndex
  );

  assert.equal(resolvedImpulsor?.target.id, "fa27-4bc1-72c9-894f");
  assert.equal(resolvedRepulsor?.target.id, "a344-192f-aae2-16e5");
});

test("Black Templars pinned chapter pack loads and exposes source roster diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const phobosUnit = parsed.units.find(unit => unit.name === "Capitaine en Armure Phobos");
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const sharedSpaceMarines = pack.catalogues.find(catalogue => catalogue.id === "e0af-67df-9d63-8fb7");
  const phobosRootEntry = resolveTopLevelEntry(
    pack.rootCatalogue, catalogueContext, "Captain in Phobos Armour", phobosUnit,
    pack.topLevelCatalogues, entryIndex
  );
  const phobosSharedRootEntry = sharedSpaceMarines && resolveTopLevelEntry(
    sharedSpaceMarines, catalogueContext, "Captain in Phobos Armour", phobosUnit,
    [sharedSpaceMarines], entryIndex
  );

  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Black Templars");
  assert.equal(pack.rootCatalogue.id, "36d3-36bc-68dd-40ac");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);

  console.log("BLACK_TEMPLARS_SOURCE_DIAGNOSTIC", JSON.stringify({
    points: parsed.points,
    cardCount: parsed.units.length,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    units: parsed.units.map(unit => ({
      name: unit.name,
      sourceName: unit.sourceName,
      models: unit.models,
      modelCounts: unit.modelCounts,
      points: unit.points,
      isLeader: unit.isLeader,
      isSupport: unit.isSupport,
      isWarlord: unit.isWarlord,
      factionKeywords: unit.factionKeywords,
      equipmentItems: unit.equipmentItems,
      modelEquipment: unit.modelEquipment,
      modelBreakdown: unit.modelBreakdown,
      modelComponents: unit.modelComponents,
      equipmentProfiles: (unit.profiles || []).map(profile => ({
        name: profile.name,
        type: profile.type,
        characteristics: profile.characteristics
      }))
    }))
  }));

  console.log("BLACK_TEMPLARS_PHOBOS_DEBUG", JSON.stringify({
    phobosUnit,
    sharedCatalogue: {
      ids: pack.catalogues.map(catalogue => ({id:catalogue.id,name:catalogue.name})),
      catalogueLinks:pack.rootCatalogue.catalogueLinks,
      selectionEntryMatches: (sharedSpaceMarines?.selectionEntries || [])
        .filter(entry => entry.name === "Captain in Phobos Armour")
        .map(entry => ({id:entry.id,name:entry.name,type:entry.type})),
      sharedSelectionEntryMatches: (sharedSpaceMarines?.sharedSelectionEntries || [])
        .filter(entry => entry.name === "Captain in Phobos Armour")
        .map(entry => ({id:entry.id,name:entry.name,type:entry.type})),
      entryLinkNames:sharedSpaceMarines?.entryLinks?.filter(link => /Phobos/i.test(link.name)),
      sharedDirectResult:phobosSharedRootEntry && {
        id:phobosSharedRootEntry.target.id,
        name:phobosSharedRootEntry.target.name,
        type:phobosSharedRootEntry.target.type
      }
    },
    resolved: phobosRootEntry && {
      id:phobosRootEntry.target.id,
      name:phobosRootEntry.target.name,
      entryId:phobosRootEntry.entryId
    }
  }));
  console.log("BLACK_TEMPLARS_RESOLUTION_DIAGNOSTIC", JSON.stringify({
    ready: resolution.ready,
    resolvedCount: resolution.resolvedUnits.length,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      models: report.models,
      unitEquipment: report.unitEquipment,
      issues: report.issues
    }))
  }));

  assert.equal(resolution.reports.length, 16);
});
