const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildCatalogueEntryIndex, resolveTopLevelEntry, resolveModelEntries, buildEquipmentProfilesByName, matchModelEquipmentOptions, resolveAlnModelLoadout } = require("../catalogue-resolver");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname,"fixtures");
const ORKS = path.join(FIXTURES,"orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES,"aln-orks-kaos-2073152-v11.html"),"utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml:fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8"),
    gameSystemXml:fs.readFileSync(path.join(ORKS,"Warhammer 40,000.gst"),"utf8")
  });
}

function extractEntry(xml,id) {
  const index=xml.indexOf('id="'+id+'"');
  assert.notEqual(index,-1);
  const start=xml.lastIndexOf("<selectionEntry ",index);
  const token=/<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex=start;
  let depth=0,match,end=-1;
  while((match=token.exec(xml))) {
    if(match[0].startsWith("</"))depth--;
    else if(!match[0].endsWith("/>"))depth++;
    if(depth===0){end=token.lastIndex;break;}
  }
  assert.ok(end>start);
  return xml.slice(start,end);
}

function catalogueProfiles(entryXml,typeName) {
  return [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .filter(match=>match[1].match(/\btypeName="([^"]+)"/)?.[1]===typeName)
    .map(match=>{
      const c={};
      for(const field of match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)) {
        c[field[1]]=field[2].replace(/<[^>]*>/g,"").trim();
      }
      return {name:match[1].match(/\bname="([^"]+)"/)?.[1],...c};
    });
}

function sourceWeapon(unit,name) {
  const weapon=(unit?.weapons||[]).find(item=>item.name===name);
  assert.ok(weapon,"Missing source weapon "+name);
  return weapon;
}

function normRange(value) {
  return String(value||"").replace(/["\s]/g,"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}

function normHit(value) {
  const v=String(value??"").trim().toLowerCase();
  return ["-","n/a","na","not applicable"].includes(v)?"not-applicable":v;
}

function assertProfileMatches(source,catalogue) {
  assert.equal(normRange(source.Range),normRange(catalogue.Range));
  assert.deepEqual(
    {A:source.A,Hit:normHit(source.BSWS),S:source.S,AP:source.AP,D:source.D},
    {A:catalogue.A,Hit:normHit(catalogue.BS??catalogue.WS),S:catalogue.S,AP:catalogue.AP,D:catalogue.D}
  );
}

test("Kaos Kommandos aliases are restricted to exact source and catalogue weapon profiles",()=>{
  const config=getDefaultFactionAliases("Xenos - Orks").units.Kommandos;
  assert.equal(config.equipmentAliases["Kalibr'"],"Slugga");
  assert.equal(config.equipmentAliases["Kikoup'"],"Choppas");
  assert.equal(config.equipmentAliases["Fling' kustom"],"Kustom Shoota");
  assert.equal(config.equipmentAliases["Krameur"],"Burna");
  assert.equal(config.equipmentAliases["Lance-rokettes"],"Rokkit Launcha");
  assert.equal(config.equipmentAliases["Bélié"],"Breacha Ram");
  assert.deepEqual(config.equipmentProfileAliases["Lance-rokettes"],[
    "Lance-rokettes - Kiklat’",
    "Lance-rokettes - Kikass"
  ]);
  assert.deepEqual(config.unitEquipmentAssignments,{
    "Kalibr'":"Kommando",
    "Kikoup'":"Kommando",
    "Fling' kustom":"Kommando",
    "Krameur":"Kommando",
    "Lance-rokettes":"Kommando",
    "Bélié":"Kommando"
  });
  assert.equal(config.reportEquipmentProfileMismatches,true);

  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Kommandos");
  assert.ok(unit);
  assert.equal(unit.models,10);
  assert.ok(unit.modelBreakdown.some(row=>row.name==="Kommandos"&&row.count===9));
  assert.ok(unit.modelBreakdown.some(row=>row.name==="Boss Nob"&&row.count===1));
  const boss=unit.modelEquipment.find(line=>line.modelName==="Boss Nob");
  assert.ok(boss);
  assert.ok(boss.items.some(item=>item.name==="Kalibr'"));
  assert.ok(boss.items.some(item=>item.name==="Pince énergetik'"));

  const xml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const targets=[
    ["Kalibr'","Slugga","752e-cd9b-4721-f0b0","Ranged Weapons",null],
    ["Kikoup'","Choppas","ff79-a7a5-9dd2-e89a","Melee Weapons",null],
    ["Fling' kustom","Kustom Shoota","8bba-d0bf-1102-2131","Ranged Weapons",null],
    ["Krameur","Burna","8f0e-a9ba-1cfd-3106","Ranged Weapons",null],
    ["Bélié","Breacha Ram","4c8b-44bb-8180-b0ed","Melee Weapons",null]
  ];
  for(const [sourceName,catalogueName,id,type] of targets) {
    const profile=catalogueProfiles(extractEntry(xml,id),type)[0];
    assertProfileMatches(sourceWeapon(unit,sourceName),profile);
  }
  const rokkit=catalogueProfiles(extractEntry(xml,"5423-e432-63a8-5083"),"Ranged Weapons");
  for(const [sourceName,catalogueName] of [
    ["Lance-rokettes - Kiklat’","➤ Rokkit Launcha - Blasta"],
    ["Lance-rokettes - Kikass","➤ Rokkit Launcha - Busta"]
  ]) {
    assertProfileMatches(
      sourceWeapon(unit,sourceName),
      rokkit.find(profile=>profile.name===catalogueName)
    );
  }
});

test("Kaos Kommandos resolver result after exact profile mappings is recorded for bearer and parent audit",()=>{
  const parsed=loadList();
  const pack = loadPack();
  const resolution=resolveAlnCatalogueUnits(parsed,pack);
  const sourceUnit=parsed.units.find(item=>item.name==="Kommandos");
  const aliases=getDefaultFactionAliases("Xenos - Orks").units.Kommandos;
  const catalogueContext=[pack.rootCatalogue,...(pack.catalogues||[]).filter(c=>c.id!==pack.rootCatalogue.id)];
  const entryIndex=buildCatalogueEntryIndex(catalogueContext);
  const resolvedEntry=resolveTopLevelEntry(
    pack.rootCatalogue,catalogueContext,"Kommandos",sourceUnit,pack.topLevelCatalogues,entryIndex
  );
  const models=resolveModelEntries(resolvedEntry.entryId,resolvedEntry.target,catalogueContext,entryIndex);
  const profiles=buildEquipmentProfilesByName(sourceUnit,aliases.equipmentProfileAliases);
  const lance=sourceUnit.equipmentItems.find(item=>item.name==="Lance-rokettes");
  const model= models.find(item=>item.name==="Kommando");
  const match=matchModelEquipmentOptions(
    model,[lance],aliases.equipmentAliases,profiles
  );
  const directLoadout=resolveAlnModelLoadout(models,{
    ...sourceUnit,
    equipmentItems:[lance],
    modelEquipment:sourceUnit.modelEquipment
  },{
    equipmentAliases:aliases.equipmentAliases,
    equipmentProfileAliases:aliases.equipmentProfileAliases,
    unitEquipmentAssignments:aliases.unitEquipmentAssignments,
    reportEquipmentProfileMismatches:true
  });
  const report=resolution.reports.find(item=>item.unit==="Kommandos");
  const directFullLoadout=resolveAlnModelLoadout(models,sourceUnit,{
    equipmentAliases:aliases.equipmentAliases,
    equipmentProfileAliases:aliases.equipmentProfileAliases,
    unitEquipmentAssignments:aliases.unitEquipmentAssignments,
    reportEquipmentProfileMismatches:true
  });
  console.log("KOMMANDO_LAUNCHER_MATCH="+JSON.stringify({
    resolvedEntry:{name:resolvedEntry.name,id:resolvedEntry.entryId,type:resolvedEntry.target.type},
    model:{name:model?.name,id:model?.entryId,groups:model?.selectionGroups?.map(g=>({name:g.name,options:g.options?.map(o=>({name:o.name,id:o.entryId,links:o.linkIds,profileCount:o.profiles?.length}))}))},
    profileKeys:Object.keys(profiles).filter(k=>k.includes("lance")),
    profiles:{lanceEntries:Object.entries(profiles).filter(([key])=>key.toLowerCase().includes("lance"))},
    match,
    directLoadout:{
      ready:directLoadout.ready,
      unmatchedEquipment:directLoadout.unmatchedEquipment,
      ambiguousEquipment:directLoadout.ambiguousEquipment,
      warnings:directLoadout.warnings,
      models:directLoadout.models.map(record=>({
        name:record.model.name,
        number:record.number,
        selected:record.selectedOptionIds
      }))
    },
    directFullLoadout:{
      models:directFullLoadout.models.map(record=>({
        name:record.model.name,
        number:record.number,
        equipment:record.equipment
      })),
      unmatchedEquipment:directFullLoadout.unmatchedEquipment,
      ambiguousEquipment:directFullLoadout.ambiguousEquipment,
      warnings:directFullLoadout.warnings
    },
    fullPipelineIssues:report.issues
  }));
  assert.ok(report);
  console.log("KAOS_KOMMANDOS_RESOLUTION="+JSON.stringify({
    ready:report.ready,
    models:report.models,
    issues:report.issues
  }));
  assert.equal(report.catalogueUnitName,"Kommandos");
  assert.equal(report.ready,false,
    "The source's nine Kikoup' plus one Bélié cannot fit the nine-model Wargear 2 group.");
  const unmatched = report.issues
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || []);
  assert.ok(!unmatched.some(item => item.name === "Lance-rokettes"),
    "The explicit Kommando model assignment must allow the exact Rokkit Launcha profiles to reach the model resolver.");
  const selectedRocket = report.models.some(model =>
    model.name === "Kommando" &&
    model.equipment.some(item => item.name === "Rokkit Launcha" && item.count === 1)
  );
  assert.ok(selectedRocket,
    "The one source Rokkit Launcha must be assigned to one Kommando model.");
  const constraintMessages = report.issues
    .filter(issue => issue.code === "catalogue_constraints_or_warnings")
    .flatMap(issue => issue.details || []);
  assert.ok(constraintMessages.some(message =>
    typeof message === "string" && /selections exceed the 9 models in Wargear 2/i.test(message)
  ), "The excess tenth Wargear 2 selection must continue to block the card.");
});
