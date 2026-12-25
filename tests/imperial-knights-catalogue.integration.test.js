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
  resolveModelEntries,
  buildEquipmentProfilesByName,
  matchModelEquipmentOptions,
  resolveUnitSelectionOptions,
  resolveAlnModelLoadout
} = require("../catalogue-resolver");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const IK = path.join(FIXTURES, "imperial-knights-11e");

function readFixture(folder,name) {
  return fs.readFileSync(path.join(folder,name),"utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES,"aln-imperial-knights-xiomenak-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(IK,"Imperium - Imperial Knights.cat"),
    libraryXmls: [
      readFixture(IK,"Imperium - Imperial Knights - Library.cat"),
      readFixture(IK,"Imperium - Adeptus Mechanicus Library.cat"),
      readFixture(IK,"Library - Titans.cat"),
      readFixture(IK,"Imperium - Agents of the Imperium Library.cat"),
      readFixture(IK,"Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(IK,"Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("public Imperial Knights V11 roster parses its measured footer and pinned catalogue dependencies",()=>{
  const parsed = loadList();
  const pack = loadPack();
  const catalogueContext=[pack.rootCatalogue,...(pack.catalogues||[])];
  const entryIndex=buildCatalogueEntryIndex(catalogueContext);
  const resolution = resolveAlnCatalogueUnits(parsed,pack);
  const defaultAliases=getDefaultFactionAliases(pack.rootCatalogue.name);
  const castellansource=parsed.units.find(unit=>unit.name==="Chevalier Castellan");
  const sourceProfileMap=buildEquipmentProfilesByName(
    castellansource,defaultAliases.equipmentProfileAliases
  );
  const castellancatalogueEntry=resolveTopLevelEntry(
    pack.rootCatalogue,catalogueContext,"Knight Castellan",castellansource,
    pack.topLevelCatalogues,entryIndex
  );
  const castellanModels=resolveModelEntries(
    castellancatalogueEntry.entryId,castellancatalogueEntry.target,
    catalogueContext,entryIndex
  );
  const castellanModel=castellanModels.find(model=>model.name==="Knight Castellan");
  const decimatorItems=castellansource.equipmentItems.filter(item=>item.name==="Décimateur Plasma");
  const decimatorMatch=matchModelEquipmentOptions(
    castellanModel,decimatorItems,defaultAliases.equipmentAliases,sourceProfileMap
  );
  const castellanUnitSelection=resolveUnitSelectionOptions(
    castellancatalogueEntry.entryId,castellancatalogueEntry.target,
    catalogueContext,entryIndex
  );
  const decimatorUnitMatch=matchModelEquipmentOptions(
    castellanUnitSelection,decimatorItems,defaultAliases.equipmentAliases,sourceProfileMap
  );
  const profileMapDiagnostic=Object.fromEntries(
    Object.entries(sourceProfileMap).map(([key,value])=>[
      key,
      Array.isArray(value)?value.map(profile=>({
        name:profile.name,Range:profile.Range,S:profile.S,AP:profile.AP,D:profile.D
      })):value
    ])
  );
  const pipelineCastellan=resolution.resolvedUnits.find(item=>item.alnUnit===castellansource);
  const directCastellanLoadout=resolveAlnModelLoadout(
    castellanModels,castellansource, {
      equipmentAliases:defaultAliases.equipmentAliases,
      equipmentProfileAliases:defaultAliases.equipmentProfileAliases,
      modelAliases:defaultAliases.modelAliases
    }
  );
  console.log("IMPERIAL_KNIGHTS_PROFILE_DIAGNOSTIC",JSON.stringify({
    profileAliases:defaultAliases.equipmentProfileAliases,
    resolvedTargetType:castellancatalogueEntry.target?.type,
    pipelineLoadout:pipelineCastellan?{
      ready:pipelineCastellan.loadout.ready,
      unmatchedEquipment:pipelineCastellan.loadout.unmatchedEquipment,
      ambiguousEquipment:pipelineCastellan.loadout.ambiguousEquipment,
      warnings:pipelineCastellan.loadout.warnings,
      unitSelectionLoadout:pipelineCastellan.unitSelectionLoadout?{
        ready:pipelineCastellan.unitSelectionLoadout.ready,
        unmatchedEquipment:pipelineCastellan.unitSelectionLoadout.unmatchedEquipment,
        ambiguousEquipment:pipelineCastellan.unitSelectionLoadout.ambiguousEquipment
      }:null
    }:null,
    directLoadout:{
      ready:directCastellanLoadout.ready,
      unmatchedEquipment:directCastellanLoadout.unmatchedEquipment,
      ambiguousEquipment:directCastellanLoadout.ambiguousEquipment,
      warnings:directCastellanLoadout.warnings
    },
    profileMapDiagnostic,
    modelMatch:{matches:decimatorMatch.matches.map(match=>match.option.name),unmatched:decimatorMatch.unmatched,ambiguous:decimatorMatch.ambiguous},
    unitMatch:{matches:decimatorUnitMatch.matches.map(match=>match.option.name),unmatched:decimatorUnitMatch.unmatched,ambiguous:decimatorUnitMatch.ambiguous},
    equipmentItems:castellansource.equipmentItems,
    decimatorMatch: {
      matches:decimatorMatch.matches.map(match=>({
        name:match.option.name,
        profiles:match.option.profiles?.map(profile=>({
          name:profile.name,characteristics:profile.characteristics
        }))
      })),
      unmatched:decimatorMatch.unmatched,
      ambiguous:decimatorMatch.ambiguous
    }
  },null,2));
  const catalogueModelStructure=parsed.units.filter((unit,index,all)=>all.findIndex(item=>item.name===unit.name)===index).map(unit=>{
    const entry=resolveTopLevelEntry(
      pack.rootCatalogue,catalogueContext,unit.name,unit,
      pack.topLevelCatalogues,entryIndex
    );
    if(!entry) return {unit:unit.name,entry:null};
    const models=resolveModelEntries(entry.entryId,entry.target,catalogueContext,entryIndex);
    return {
      unit:unit.name,target:entry.target?.name,
      models:models.map(model=>({
        name:model.name,
        groups:model.selectionGroups?.map(group=>({
          name:String(group.name||"").replace(/\s+/g," ").trim(),
          constraints:group.constraints,
          options:group.options?.map(option=>({
            name:String(option.name||"").replace(/\s+/g," ").trim(),
            parentOptionName:String(option.parentOptionName||"").replace(/\s+/g," ").trim(),
            profiles:option.profiles?.map(profile=>String(profile.name||"").replace(/\s+/g," ").trim())
          }))
        }))
      }))
    };
  });

  assert.equal(parsed.points,1990);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),9);
  assert.equal(pack.rootCatalogue.name,"Imperium - Imperial Knights");
  assert.equal(pack.rootCatalogue.id,"25dd-7aa0-6bf4-f2d5");
  assert.equal(pack.rootCatalogue.revision,"10602");
  assert.equal(resolveFactionCatalogue("Imperial Knights",parsed.units).id,"imperial-knights");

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
      unitStats:unit.stats,
      unitProfiles:unit.profiles,
      modelCompositionKnown:unit.modelCompositionKnown,
      modelBreakdown:unit.modelBreakdown.map(model=>({
        name:model.name,count:model.count,
        stats:Object.fromEntries(Object.entries(model.stats||{}).filter(([key])=>key!=="M"))
      })),
      modelEquipment:unit.modelEquipment,
      equipment:unit.equipment,
      weapons:unit.weapons.map(weapon=>({
        name:weapon.name,Range:weapon.Range,A:weapon.A,BSWS:weapon.BSWS,S:weapon.S,AP:weapon.AP,D:weapon.D,Keywords:weapon.Keywords
      })),
      enhancements:unit.enhancements
    })),
    catalogueModelStructure,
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
    if(typeof value==="string") return value.replace(/\s+/g," ").trim();
    if(Array.isArray(value)) return value.map(sanitize);
    if(value&&typeof value==="object") return Object.fromEntries(
      Object.entries(value).map(([key,item])=>[key,sanitize(item)])
    );
    return value;
  };
  console.log("IMPERIAL_KNIGHTS_DIAGNOSTIC",JSON.stringify(sanitize(diagnostic),null,2));
  assert.equal(resolution.reports.length,parsed.units.length);
});
