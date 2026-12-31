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

test("Kaos Kommandos weapon profiles match exact pinned catalogue options",()=>{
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

test("Kaos Kommandos resolves exact weapon candidates but preserves illegal group totals",()=>{
  const parsed=loadList();
  const pack=loadPack();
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
  const model=models.find(item=>item.name==="Kommando");
  const match=matchModelEquipmentOptions(
    model,[lance],aliases.equipmentAliases,profiles
  );
  assert.equal(match.matches.length,1);
  assert.equal(match.matches[0].option.name,"Rokkit Launcha");
  assert.equal(match.unmatched.length,0);
  assert.equal(match.ambiguous.length,0);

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
  assert.equal(directLoadout.ready,true);
  assert.equal(directLoadout.unmatchedEquipment.length,0);
  assert.ok(directLoadout.models.some(record=>
    record.model.name==="Kommando" &&
    record.selectedOptionIds.includes(match.matches[0].option.entryId)
  ));

  const report=resolution.reports.find(item=>item.unit==="Kommandos");
  assert.ok(report);
  assert.equal(report.catalogueUnitName,"Kommandos");
  assert.equal(report.ready,false,
    "The source equipment totals cannot be represented within the two nine-model catalogue wargear groups.");
  assert.ok(!report.issues.some(issue=>issue.code==="ambiguous_unit_equipment_assignment"),
    "Explicit unitEquipmentAssignments must route these six source entries to Kommando models rather than leave them in the unit-level matcher.");

  const constraintMessages=report.issues
    .filter(issue=>issue.code==="catalogue_constraints_or_warnings")
    .flatMap(issue=>issue.details||[]);
  assert.ok(constraintMessages.some(message=>
    typeof message==="string" && /selections exceed the 9 models in Wargear 2/i.test(message)
  ),"Ten source Wargear 2 choices must not be fitted onto nine Kommando models.");
  assert.ok(constraintMessages.some(message=>
    typeof message==="string" && /Cannot safely split Kommando/.test(message) &&
    /cross-group bearer allocation is not stated by the source/.test(message)
  ),"Mixed choices across Wargear 1 and Wargear 2 must remain unallocated.");
  assert.ok(constraintMessages.some(message=>
    typeof message==="string" && /max 1 failed for Wargear 1/.test(message)
  ),"The Wargear 1 excess must remain visible.");
  assert.ok(constraintMessages.some(message=>
    typeof message==="string" && /max 1 failed for Wargear 2/.test(message)
  ),"The Wargear 2 excess must remain visible.");
});
