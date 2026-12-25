const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const AM = path.join(FIXTURES, "astra-militarum-11e");

function readFixture(folder,name) {
  return fs.readFileSync(path.join(folder,name),"utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES,"aln-astra-militarum-bobione-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(AM,"Imperium - Astra Militarum.cat"),
    libraryXmls: [
      readFixture(AM,"Library - Titans.cat"),
      readFixture(AM,"Imperium - Agents of the Imperium Library.cat"),
      readFixture(AM,"Imperium - Imperial Knights - Library.cat"),
      readFixture(AM,"Imperium - Astra Militarum - Library.cat"),
      readFixture(AM,"Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(AM,"Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("public Astra Militarum V11 roster parses its measured footer and pinned catalogue dependencies",()=>{
  const parsed=loadList();
  const pack=loadPack();
  const gauntGhosts=parsed.units.find(unit=>unit.name==="Fantômes de Gaunt");
  assert.ok(gauntGhosts);
  assert.equal(gauntGhosts.models,6);
  assert.equal(gauntGhosts.modelEquipment.length,6);
  assert.equal(gauntGhosts.modelCompositionKnown,true);
  assert.deepEqual(
    gauntGhosts.modelBreakdown.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
    [
      ["Colonel Colm Corbec",1],
      ["Colonel-Commisaire Ibram Gaunt",1],
      ["Maitre sniper Hlaine Larkin",1],
      ["Major Elim Rawne",1],
      ["Sergent scout Dan Mkoll",1],
      ["Soldat Bragg \\"Essaye encore\\"",1]
    ].sort((a,b)=>a[0].localeCompare(b[0]))
  );
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),51);
  assert.equal(pack.rootCatalogue.name,"Imperium - Astra Militarum");
  assert.equal(pack.rootCatalogue.id,"b0ae-12a5-c84-ea45");
  assert.equal(pack.rootCatalogue.revision,"10602");
  assert.equal(resolveFactionCatalogue("Astra Militarum",parsed.units).id,"astra-militarum");

  const resolution=resolveAlnCatalogueUnits(parsed,pack);
  const diagnostic={
    points:parsed.points,
    cardRecords:parsed.units.length,
    models:parsed.units.reduce((sum,unit)=>sum+unit.models,0),
    units:parsed.units.map(unit=>({
      name:unit.name,
      models:unit.models,
      isLeader:unit.isLeader,
      roleLabel:unit.roleLabel,
      factionKeywords:unit.factionKeywords,
      modelCompositionKnown:unit.modelCompositionKnown,
      modelBreakdown:unit.modelBreakdown.map(model=>({
        name:model.name,count:model.count,
        stats:Object.fromEntries(Object.entries(model.stats||{}).filter(([key])=>key!=="M"))
      })),
      modelEquipment:unit.modelEquipment,
      equipment:unit.equipment,
      weapons:unit.weapons.map(weapon=>({
        name:weapon.name,A:weapon.A,BSWS:weapon.BSWS,S:weapon.S,AP:weapon.AP,D:weapon.D,Keywords:weapon.Keywords
      })),
      enhancements:unit.enhancements
    })),
    reports:resolution.reports.map(report=>({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      matched:report.matched,
      ready:report.ready,
      models:report.models?.map(model=>({
        name:model.name,count:model.count,
        equipment:model.equipment?.map(item=>item.name)
      })),
      issues:report.issues
    }))
  };
  const sanitize=value=>{
    if(typeof value==="string") return value.replace(/\s+/g," ").replace(/"/g,"\\'").trim();
    if(Array.isArray(value)) return value.map(sanitize);
    if(value&&typeof value==="object") return Object.fromEntries(
      Object.entries(value).map(([key,item])=>[key,sanitize(item)])
    );
    return value;
  };
  console.log("ASTRA_MILITARUM_DIAGNOSTIC",JSON.stringify(sanitize(diagnostic),null,2));
  assert.equal(resolution.reports.length,parsed.units.length);
});
