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
const TS = path.join(FIXTURES, "thousand-sons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-thousand-sons-starbonnier-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(TS, "Chaos - Thousand Sons.cat"),
    libraryXmls: [
      readFixture(TS, "Chaos - Thousand Sons Library.cat"),
      readFixture(TS, "Chaos - Chaos Knights Library.cat"),
      readFixture(TS, "Library - Titans.cat"),
      readFixture(TS, "Library - Astartes Heresy Legends.cat"),
      readFixture(TS, "Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(TS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("public Thousand Sons V11 roster has its measured footer and a valid pinned catalogue pack", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 49);
  assert.equal(pack.rootCatalogue.name, "Chaos - Thousand Sons");
  assert.equal(pack.rootCatalogue.id, "1069-10ff-3ba9-873b");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(resolveFactionCatalogue("Thousand Sons", parsed.units).id, "thousand-sons");

  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const catalogueModelStructure = parsed.units.filter(unit => ["Terminators du Scarabée Occulte","Tzaangors","Mutalithe à Vortex","Magnus le Rouge"].includes(unit.name)).map(unit => {
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue, catalogueContext, unit.name, unit,
      pack.topLevelCatalogues, entryIndex
    );
    if (!entry) return {unit:unit.name,entry:null};
    const models = resolveModelEntries(entry.entryId,entry.target,catalogueContext,entryIndex);
    return {
      unit:unit.name,target:entry.target?.name,
      models:models.map(model=>({
        name:model.name,
        groups:model.selectionGroups?.map(group=>({
          name:String(group.name || "").replace(/\\s+/g," ").trim(),
          constraints:group.constraints,
          options:group.options?.map(option=>({
            name:String(option.name || "").replace(/\\s+/g," ").trim(),entryId:option.entryId,
            parentOptionName:String(option.parentOptionName || "").replace(/\\s+/g," ").trim(),
            parentOptionId:option.parentOptionId,
            entryGroupId:option.entryGroupId,
            profiles:option.profiles?.map(profile=>String(profile.name || "").replace(/\\s+/g," ").trim())
          }))
        }))
      }))
    };
  });
  const diagnostic = {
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
        equipment: model.equipment?.map(item=>item.name)
      })),
      issues: report.issues
    }))
  };
  const sanitizeDiagnostic = value => {
    if (typeof value === "string") return value.replace(/\\s+/g," ").trim();
    if (Array.isArray(value)) return value.map(sanitizeDiagnostic);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,sanitizeDiagnostic(item)]));
    }
    return value;
  };
  console.log("THOUSAND_SONS_DIAGNOSTIC", JSON.stringify(sanitizeDiagnostic(diagnostic), null, 2));
  assert.equal(resolution.reports.length, parsed.units.length);
});
