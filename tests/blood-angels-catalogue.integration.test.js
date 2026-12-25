const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveTopLevelEntry, buildCatalogueEntryIndex, resolveModelEntries } = require("../catalogue-resolver");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const BLOOD_ANGELS = path.join(FIXTURES, "blood-angels-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-blood-angels-v11-danae17.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(BLOOD_ANGELS, "Imperium - Blood Angels.cat"),
    supplementalCatalogueXmls: [
      readFixture(BLOOD_ANGELS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(BLOOD_ANGELS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Blood Angels V11 ALN roster preserves source totals and produces chapter catalogue diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Blood Angels : V11 BA par Danaé17");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 16);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    56
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Blood Angels");
  assert.equal(pack.rootCatalogue.id, "4ef9-15ce-e3e6-36de");
  assert.equal(chapter.id, "blood-angels");
  assert.equal(chapter.name, "Blood Angels");

  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const debugAliases = {
    "[BA] Commandeur Dante":"Commander Dante",
    "[BA] Garde Sanguinienne":"Sanguinary Guard",
    "[BA] Marines de la Compagnie de la Mort à réacteurs dorsaux":"Death Company Marines with Jump Packs",
    "Escouade d'assaut Intercessor":"Assault Intercessor Squad",
    "Escouade Scout":"Scout Squad",
    "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux":"Vanguard Veteran Squad with Jump Packs",
    "Capitaine à réacteur dorsal":"Captain with Jump Pack",
    "Escouade Infiltrator":"Infiltrator Squad",
    "[BA] Escouade Outrider":"Outrider Squad",
    "Dreadnought Redemptor":"Redemptor Dreadnought"
  };
  const selectionDiagnostics = parsed.units
    .filter(unit => Object.prototype.hasOwnProperty.call(debugAliases,unit.name) || unit.name === "Gladiator Lancer")
    .map(unit => {
      const resolved = resolveTopLevelEntry(
        pack.rootCatalogue,catalogueContext,debugAliases[unit.name],unit,
        pack.topLevelCatalogues,entryIndex
      );
      if (!resolved) return {unit:unit.name,missing:true};
      const models = resolveModelEntries(
        resolved.entryId,resolved.target,catalogueContext,entryIndex
      );
      return {
        unit:unit.name,
        root:resolved.target.name,
        models:models.map(model=>({
          name:model.name,
          directOptions:(model.directOptions||[]).map(option=>({
            name:option.name,
            parent:option.parentOptionName,
            profiles:(option.profiles||[]).map(profile=>({
              name:profile.name,typeName:profile.typeName,characteristics:profile.characteristics
            }))
          })),
          groups:(model.selectionGroups||[]).map(group=>({
            name:group.name,
            parents:[...new Map((group.options||[]).map(option=>[
              option.parentOptionId||option.entryId,
              {
                name:option.parentOptionName||option.name,
                children:(group.options||[]).filter(child=>
                  (child.parentOptionId||child.entryId)===(option.parentOptionId||option.entryId)
                ).map(child=>({
                  name:child.name,
                  profiles:(child.profiles||[]).map(profile=>({
                    name:profile.name,typeName:profile.typeName,characteristics:profile.characteristics
                  }))
                }))
              }
            ])).values()]
          }))
        }))
      };
    });
  for (const diagnostic of selectionDiagnostics) {
    console.log("BLOOD_ANGELS_SELECTION_DIAGNOSTIC",diagnostic.unit,JSON.stringify(diagnostic));
  }

  console.log("BLOOD_ANGELS_SOURCE_DIAGNOSTIC",JSON.stringify({
    points:parsed.points,
    cardCount:parsed.units.length,
    models:parsed.units.reduce((sum,unit)=>sum+unit.models,0),
    units:parsed.units.map(unit=>({
      name:unit.name,
      sourceName:unit.sourceName,
      models:unit.models,
      modelCounts:unit.modelCounts,
      points:unit.points,
      isLeader:unit.isLeader,
      isSupport:unit.isSupport,
      isWarlord:unit.isWarlord,
      factionKeywords:unit.factionKeywords,
      equipmentItems:unit.equipmentItems,
      modelBreakdown:unit.modelBreakdown,
      modelEquipment:unit.modelEquipment,
      enhancements:unit.enhancements,
      weapons:(unit.weapons||[]).map(weapon=>({
        name:weapon.name,
        Range:weapon.Range,
        A:weapon.A,
        BSWS:weapon.BSWS,
        S:weapon.S,
        AP:weapon.AP,
        D:weapon.D,
        Keywords:weapon.Keywords
      }))
    }))
  }));

  console.log("BLOOD_ANGELS_RESOLUTION_DIAGNOSTIC",JSON.stringify({
    ready:resolution.ready,
    resolvedCount:resolution.resolvedUnits.length,
    reports:resolution.reports.map(report=>({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      matched:report.matched,
      ready:report.ready,
      models:report.models,
      unitEquipment:report.unitEquipment,
      issues:report.issues?.map(issue=>({
        code:issue.code,
        message:issue.message,
        details:issue.details
      }))
    }))
  }));

  assert.equal(resolution.reports.length,16);
});
