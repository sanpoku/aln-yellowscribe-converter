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
const DARK_ANGELS = path.join(FIXTURES, "dark-angels-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-dark-angels-amalia-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(DARK_ANGELS, "Imperium - Dark Angels.cat"),
    supplementalCatalogueXmls: [
      readFixture(DARK_ANGELS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(DARK_ANGELS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Dark Angels ALN roster preserves source totals, chapter routing and diagnostic catalogue matches", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);

  assert.equal(parsed.title, "Dark Angels : Dark ange par Amalia");
  assert.equal(parsed.points, 1965);
  assert.equal(parsed.units.length, 13);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    39
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Dark Angels");
  assert.equal(pack.rootCatalogue.id, "470a-6daa-9014-12df");
  assert.equal(chapter.id, "dark-angels");
  assert.equal(chapter.name, "Dark Angels");

  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const modelSelectionDiagnostics = parsed.units
    .filter(unit => /Intercessor Squad|Bladeguard Veteran Squad|Hellblaster Squad/.test(unit.name))
    .map(unit => {
      const resolved = resolveTopLevelEntry(
        pack.rootCatalogue,catalogueContext,unit.name,unit,
        pack.topLevelCatalogues,entryIndex
      );
      if (!resolved) return {unit:unit.name,missing:true};
      const models = resolveModelEntries(
        resolved.entryId,resolved.target,catalogueContext,entryIndex
      );
      function summarizeGroups(groups) {
        return (groups || []).map(group => {
          const parents = new Map();
          for (const option of group.options || []) {
            const id = option.parentOptionId || option.entryId;
            const parent = parents.get(id) || {
              id,
              name:option.parentOptionName || option.name,
              children:[]
            };
            parent.children.push({
              name:option.name,
              entryId:option.entryId
            });
            parents.set(id,parent);
          }
          return {
            name:group.name,
            entryGroupId:group.entryGroupId,
            constraints:(group.constraints || []).map(c=>({type:c.type,scope:c.scope,value:c.value})),
            parents:[...parents.values()],
            selectionGroups:summarizeGroups(group.selectionGroups)
          };
        });
      }
      return {
        unit:unit.name,
        root:resolved.target.name,
        models:models.map(model=>({
          name:model.name,
          entryId:model.entryId,
          groups:summarizeGroups(model.selectionGroups)
        }))
      };
    });
  console.log("DARK_ANGELS_MODEL_SELECTION_DIAGNOSTIC",JSON.stringify(modelSelectionDiagnostics));

  console.log("DARK_ANGELS_SOURCE_DIAGNOSTIC", JSON.stringify({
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
      factionKeywords:unit.factionKeywords,
      equipmentItems:unit.equipmentItems,
      modelBreakdown:unit.modelBreakdown,
      modelEquipment:unit.modelEquipment,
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

  console.log("DARK_ANGELS_RESOLUTION_DIAGNOSTIC", JSON.stringify({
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

  assert.equal(resolution.reports.length, 13);
});
