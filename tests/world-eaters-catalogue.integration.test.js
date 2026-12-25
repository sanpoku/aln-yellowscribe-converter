const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries
} = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const WE = path.join(FIXTURES, "world-eaters-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-world-eaters-hull-v11.html")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: readFixture(WE, "Chaos - World Eaters.cat"),
    libraryXmls: [
      readFixture(WE, "Chaos - World Eaters Library.cat"),
      readFixture(WE, "Chaos - Chaos Knights Library.cat"),
      readFixture(WE, "Library - Titans.cat"),
      readFixture(WE, "Library - Astartes Heresy Legends.cat"),
      readFixture(WE, "Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(WE, "Warhammer 40,000.gst")
  });
}

test("public World Eaters V11 roster parses its measured footer and catalogue dependencies", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(parsed.points, 1800);
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 55);
  assert.equal(pack.rootCatalogue.name, "Chaos - World Eaters");
  assert.equal(pack.rootCatalogue.id, "df9a-59b2-f464-59ad");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(resolveFactionCatalogue("World Eaters", parsed.units).id, "world-eaters");

  pack.topLevelCatalogues = [pack.rootCatalogue];
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const catalogueModelStructure = parsed.units.map(unit => {
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      unit.name,
      unit,
      pack.topLevelCatalogues,
      entryIndex
    );
    if (!entry) return {unit:unit.name, entry:null};
    const models = resolveModelEntries(
      entry.entryId,
      entry.target,
      catalogueContext,
      entryIndex
    );
    return {
      unit:unit.name,
      target:entry.target?.name,
      models:models.map(model => ({
        name:model.name,
        profiles:model.profiles?.filter(profile=>profile.typeName==="Unit").map(profile=>
          Object.fromEntries(Object.entries(profile.characteristics || {}).filter(([key])=>key!=="M"))
        ),
        groups:model.selectionGroups?.map(group=>({
          name:group.name,
          constraints:group.constraints,
          options:group.options?.map(option=>({
            name:option.name,
            parentOptionName:option.parentOptionName,
            profiles:option.profiles?.map(profile=>({
              name:profile.name,
              typeName:profile.typeName,
              characteristics:Object.fromEntries(Object.entries(profile.characteristics || {}).filter(([key])=>key!=="Range" && key!=="M"))
            }))
          }))
        }))
      }))
    };
  });
  console.log("WORLD_EATERS_DIAGNOSTIC", JSON.stringify({
    points: parsed.points,
    cardRecords: parsed.units.length,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    units: parsed.units.map(unit => ({
      name: unit.name,
      models: unit.models,
      isLeader: unit.isLeader,
      roleLabel: unit.roleLabel,
      factionKeywords: unit.factionKeywords,
      modelCompositionKnown: unit.modelCompositionKnown,
      modelBreakdown: unit.modelBreakdown.map(model=>({
        name:model.name,count:model.count,
        stats:Object.fromEntries(Object.entries(model.stats || {}).filter(([key])=>key!=="M"))
      })),
      modelEquipment: unit.modelEquipment,
      equipment: unit.equipment,
      weapons: unit.weapons.map(weapon=>({
        name:weapon.name,A:weapon.A,BSWS:weapon.BSWS,S:weapon.S,AP:weapon.AP,D:weapon.D,Keywords:weapon.Keywords
      })),
      enhancements: unit.enhancements
    })),
    catalogueModelStructure,
    reports: resolution.reports.map(report => ({
      unit: report.unit,
      catalogueUnitName: report.catalogueUnitName,
      matched: report.matched,
      ready: report.ready,
      models: report.models?.map(model => ({
        name: model.name,
        count: model.count,
        equipment: model.equipment
      })),
      issues: report.issues
    }))
  }, null, 2));
  assert.equal(resolution.reports.length, parsed.units.length);
});
