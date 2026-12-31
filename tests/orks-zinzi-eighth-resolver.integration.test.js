const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname,"fixtures");
const ORKS = path.join(FIXTURES,"orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES,"aln-orks-zinzi-2095216-v11.html"),"utf8")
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
  assert.notEqual(index,-1,"Missing pinned catalogue entry "+id);
  const start=xml.lastIndexOf("<selectionEntry ",index);
  assert.ok(start>=0);
  const token=/<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex=start;
  let depth=0,match,end=-1;
  while((match=token.exec(xml))) {
    if(match[0].startsWith("</"))depth--;
    else if(!match[0].endsWith("/>"))depth++;
    if(depth===0){end=token.lastIndex;break;}
  }
  assert.ok(end>start,"Catalogue entry XML is incomplete for "+id);
  return xml.slice(start,end);
}

function catalogueProfiles(entryXml,typeName) {
  return [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .filter(match=>match[1].match(/\btypeName="([^"]+)"/)?.[1]===typeName)
    .map(match=>{
      const characteristics={};
      for(const field of match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)) {
        characteristics[field[1]]=field[2].replace(/<[^>]*>/g,"").trim();
      }
      return {
        name:match[1].match(/\bname="([^"]+)"/)?.[1],
        ...characteristics
      };
    });
}

function sourceWeapon(unit,name) {
  const weapon=(unit?.weapons||[]).find(item=>item.name===name);
  assert.ok(weapon,"Missing ALN weapon profile "+name);
  return weapon;
}

function reportFor(resolution,name) {
  const report=resolution.reports.find(item=>item.unit===name);
  assert.ok(report,"Missing resolver report "+name);
  return report;
}

function issueDetails(report,code) {
  return (report?.issues||[])
    .filter(issue=>issue.code===code)
    .flatMap(issue=>issue.details||[]);
}

function normalizeRange(value) {
  return String(value||"").replace(/["\s]/g,"")
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
}

function normalizeHit(value) {
  const normalized=String(value??"").trim().toLowerCase();
  if(["-","n/a","na","not applicable"].includes(normalized))return "not-applicable";
  return normalized;
}

function assertProfileMatches(source,catalogue,{melee=false}={}) {
  assert.equal(normalizeRange(source.Range),normalizeRange(catalogue.Range));
  assert.deepEqual(
    {A:source.A,Hit:normalizeHit(source.BSWS),S:source.S,AP:source.AP,D:source.D},
    {A:catalogue.A,Hit:normalizeHit(melee?catalogue.WS:(catalogue.BS??catalogue.WS)),S:catalogue.S,AP:catalogue.AP,D:catalogue.D}
  );
}

function assertKeywordPairs(source,catalogue,pairs) {
  for(const [sourcePattern,cataloguePattern] of pairs) {
    assert.match(source.Keywords||"",sourcePattern);
    assert.match(catalogue.Keywords||"",cataloguePattern);
  }
}

test("Zinzi eighth Orks roster resolves thirteen exact cards and retains four precise blockers",()=>{
  const parsed=loadList();
  const resolution=resolveAlnCatalogueUnits(parsed,loadPack());

  assert.equal(parsed.title,"Orks : Les Orks en V11 [2000 points]");
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.length,17);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),54);
  assert.equal(resolution.reports.length,17);
  assert.equal(resolution.reports.filter(report=>report.ready).length,13);
  assert.equal(resolution.reports.filter(report=>!report.ready).length,4);
  assert.equal(resolution.resolvedUnits.length,13);

  assert.deepEqual(
    resolution.reports.filter(report=>report.ready).map(report=>report.unit),
    [
      "Ghazghkull Thraka",
      "Boss Dresseur sur Squigosaure",
      "Mekadakka de gros mek",
      "Boyz Alpagueurs",
      "Chokboyz",
      "Méganobz",
      "Boss de Guerre",
      "Groboss",
      "Motards de guerre",
      "Trike Morkitu",
      "Kopters d'la Mort",
      "Motoch'nill'",
      "Kanonnière"
    ]
  );
  assert.deepEqual(
    resolution.reports.filter(report=>!report.ready).map(report=>report.unit),
    ["Mek","Kommandos","Nobz","Dred eud' la Mort"]
  );

  const mek=reportFor(resolution,"Mek");
  assert.ok(issueDetails(mek,"unmatched_equipment").some(detail=>
    detail.name==="Outils de Gros Mek" &&
    detail.reason==="ALN weapon profile conflicts with the named catalogue option"
  ));

  const kommandos=reportFor(resolution,"Kommandos");
  assert.ok(issueDetails(kommandos,"unmatched_equipment").some(detail=>
    detail.name==="Lance-rokettes" &&
    detail.reason==="no matching catalogue equipment option"
  ));

  const nobz=reportFor(resolution,"Nobz");
  assert.ok(issueDetails(nobz,"unmatched_equipment").some(detail=>detail.name==="Kombi-rokette"));
  assert.ok(issueDetails(nobz,"ambiguous_equipment").some(detail=>
    detail.sourceName==="Krazeuze Kustom" && detail.candidateEntryIds?.length===3
  ));

  const dread=reportFor(resolution,"Dred eud' la Mort");
  assert.equal(dread.ready,false);
  assert.ok(
    (dread.issues||[]).some(issue=>
      issue.code==="catalogue_constraints_or_warnings" &&
      (issue.details||[]).some(message=>
        typeof message==="string" &&
        /max 1 failed for Wargear 3: 2 selections/.test(message)
      )
    )
  );
});

test("Zinzi Beastboss on Squigosaur Beastchoppa profiles match both selectable catalogue modes",()=>{
  const aliases=getDefaultFactionAliases("Xenos - Orks");
  const config=aliases.units["Boss Dresseur sur Squigosaure"];
  assert.equal(config.equipmentAliases["Kikoup’ à Bestiass"],"Beastchoppa");
  assert.deepEqual(config.equipmentProfileAliases["Kikoup’ à Bestiass"],[
    "Kikoup’ à Bestiass - Standard",
    "Kikoup’ à Bestiass - Chasseur"
  ]);

  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Boss Dresseur sur Squigosaure");
  assert.ok(unit);
  assert.equal(unit.models,1);
  const xml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const beastboss=catalogueProfiles(extractEntry(xml,"a8b7-351-d911-a4d6"),"Unit")[0];
  const sourceModel=unit.modelBreakdown[0].stats;
  assert.deepEqual(
    {M:sourceModel.M.replace(/"/g,""),T:sourceModel.T,Sv:sourceModel.SV.split("/")[0],W:sourceModel.W,LD:sourceModel.LD,OC:sourceModel.OC,InvSv:sourceModel.InvSv.replace(/\+\+$/,"+")},
    {M:beastboss.M.replace(/"/g,""),T:beastboss.T,Sv:beastboss.Sv,W:beastboss.W,LD:beastboss.LD,OC:beastboss.OC,InvSv:beastboss.InSv}
  );

  const beastchoppa=catalogueProfiles(extractEntry(xml,"6084-9fb5-76d2-8487"),"Melee Weapons");
  const standard=beastchoppa.find(profile=>profile.name==="➤ Beastchoppa - Standard");
  const hunter=beastchoppa.find(profile=>profile.name==="➤ Beastchoppa - Hunter");
  assertProfileMatches(sourceWeapon(unit,"Kikoup’ à Bestiass - Standard"),standard,{melee:true});
  assertProfileMatches(sourceWeapon(unit,"Kikoup’ à Bestiass - Chasseur"),hunter,{melee:true});
  assertKeywordPairs(sourceWeapon(unit,"Kikoup’ à Bestiass - Standard"),standard,[
    [/Abattage 1/i,/Cleave 1/i]
  ]);
  assertKeywordPairs(sourceWeapon(unit,"Kikoup’ à Bestiass - Chasseur"),hunter,[
    [/uniquement contre Monstre\/Véhicule/i,/Hunter: Monster/i],
    [/uniquement contre Monstre\/Véhicule/i,/Hunter: Vehicle/i]
  ]);

  const jaws=catalogueProfiles(extractEntry(xml,"4dcd-5d7f-65c2-245b"),"Melee Weapons")[0];
  assertProfileMatches(sourceWeapon(unit,"Mâchoires de Squigosaure"),jaws,{melee:true});
  assertKeywordPairs(sourceWeapon(unit,"Mâchoires de Squigosaure"),jaws,[
    [/Attaques Bonus/i,/Extra Attacks/i],
    [/Anti-Monstre\/Véhicule 3\+/i,/Anti-Monster 3\+/i],
    [/Anti-Monstre\/Véhicule 3\+/i,/Anti-Vehicle 3\+/i]
  ]);

  const report=reportFor(resolveAlnCatalogueUnits(parsed,loadPack()),"Boss Dresseur sur Squigosaure");
  assert.equal(report.ready,true);
  assert.equal(report.catalogueUnitName,"Beastboss on Squigosaur");
  assert.ok(report.models.some(model=>model.name==="Beastboss on Squigosaur" &&
    model.equipment.some(item=>item.name==="Beastchoppa"&&item.count===1) &&
    model.equipment.some(item=>item.name==="Slugga"&&item.count===1) &&
    model.equipment.some(item=>item.name==="Squigosaur's Jaws"&&item.count===1)
  ));
});

test("Zinzi Warboss Kombi-karbo modes exactly match the two selectable Kombi-skorcha profiles",()=>{
  const aliases=getDefaultFactionAliases("Xenos - Orks");
  const config=aliases.units["Boss de Guerre"];
  assert.equal(config.equipmentAliases["Kombi-karbo"],"Kombi-skorcha");
  assert.deepEqual(config.equipmentProfileAliases["Kombi-karbo"],[
    "Kombi-karbo - Fling'",
    "Kombi-karbo - Karbonizeur"
  ]);

  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Boss de Guerre");
  assert.ok(unit);
  const xml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const kombi=catalogueProfiles(extractEntry(xml,"140b-0eb7-c2fc-e745"),"Ranged Weapons");
  const shoota=kombi.find(profile=>profile.name==="➤ Kombi-skorcha - Shoota");
  const skorcha=kombi.find(profile=>profile.name==="➤ Kombi-skorcha - Skorcha");
  const sourceShoota=sourceWeapon(unit,"Kombi-karbo - Fling'");
  const sourceSkorcha=sourceWeapon(unit,"Kombi-karbo - Karbonizeur");
  assertProfileMatches(sourceShoota,shoota);
  assertProfileMatches(sourceSkorcha,skorcha);
  assertKeywordPairs(sourceShoota,shoota,[
    [/Tir Rapide 1/i,/Rapid Fire 1/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i,/Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  assertKeywordPairs(sourceSkorcha,skorcha,[
    [/Déflagration 1/i,/Blast 1/i],
    [/Torrent/i,/Torrent/i]
  ]);

  const warbossPowerKlaw=catalogueProfiles(extractEntry(xml,"5cbc-0392-b9bd-4551"),"Melee Weapons")[0];
  assertProfileMatches(sourceWeapon(unit,"Pince énergetik'"),warbossPowerKlaw,{melee:true});
  const report=reportFor(resolveAlnCatalogueUnits(parsed,loadPack()),"Boss de Guerre");
  assert.equal(report.ready,true);
  assert.equal(report.catalogueUnitName,"Warboss");
  assert.ok(report.models.some(model=>model.name==="Warboss" &&
    model.equipment.some(item=>item.name==="Kombi-skorcha"&&item.count===1) &&
    model.equipment.some(item=>item.name==="Power klaw"&&item.count===1)
  ));
});

test("Zinzi Meganobz Kustom Shoota modes and Power Klaw match one legal catalogue parent",()=>{
  const aliases=getDefaultFactionAliases("Xenos - Orks");
  const config=aliases.units["Méganobz"];
  assert.equal(config.equipmentAliases["Fling' kustom"],"Kustom Shoota");
  assert.equal(config.equipmentAliases["Pince énergetik'"],"Power Klaw");
  assert.deepEqual(config.equipmentProfileAliases["Fling' kustom"],[
    "Fling' kustom - Ajusté",
    "Fling' kustom - Bout portant"
  ]);

  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Méganobz");
  assert.ok(unit);
  assert.equal(unit.models,3);
  assert.equal(unit.equipmentItems.find(item=>item.name==="Fling' kustom")?.count,3);
  assert.equal(unit.equipmentItems.find(item=>item.name==="Pince énergetik'")?.count,3);

  const xml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const kustom=catalogueProfiles(extractEntry(xml,"8f8c-a683-33c4-7099"),"Ranged Weapons");
  const aimed=kustom.find(profile=>profile.name==="➤ Kustom Shoota - Aimed");
  const pointBlank=kustom.find(profile=>profile.name==="➤ Kustom Shoota - Point Blank");
  assertProfileMatches(sourceWeapon(unit,"Fling' kustom - Ajusté"),aimed);
  assertProfileMatches(sourceWeapon(unit,"Fling' kustom - Bout portant"),pointBlank);
  assertKeywordPairs(sourceWeapon(unit,"Fling' kustom - Ajusté"),aimed,[
    [/Tir Rapide 2/i,/Rapid Fire 2/i],
    [/Touches Fatales Non-Monstre\/Véhicule/i,/Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  assertKeywordPairs(sourceWeapon(unit,"Fling' kustom - Bout portant"),pointBlank,[
    [/Combat Rapproché/i,/Close-quarters/i],
    [/Torrent/i,/Torrent/i]
  ]);

  const meganobPowerKlaw=catalogueProfiles(extractEntry(xml,"72e2-818b-46fa-9ef3"),"Melee Weapons")[0];
  assertProfileMatches(sourceWeapon(unit,"Pince énergetik'"),meganobPowerKlaw,{melee:true});
  const parent=extractEntry(xml,"b154-0ece-2df8-81cf");
  assert.match(parent,/<entryLink name="Kustom Shoota"[^>]*targetId="8f8c-a683-33c4-7099"/);
  assert.match(parent,/<entryLink name="Power Klaw"[^>]*targetId="72e2-818b-46fa-9ef3"/);

  const report=reportFor(resolveAlnCatalogueUnits(parsed,loadPack()),"Méganobz");
  assert.equal(report.ready,true);
  assert.equal(report.catalogueUnitName,"Meganobz");
  assert.equal(report.models.length,1);
  assert.equal(report.models[0].count,3);
  assert.deepEqual(
    report.models[0].equipment.map(item=>({name:item.name,count:item.count})).sort((a,b)=>a.name.localeCompare(b.name)),
    [{name:"Kustom Shoota",count:3},{name:"Power Klaw",count:3}]
  );
});

test("Zinzi Dread Klaws profile matches, while two source Pinces still exceed the one-option catalogue limit",()=>{
  const aliases=getDefaultFactionAliases("Xenos - Orks");
  const config=aliases.units["Dred eud' la Mort"];
  assert.equal(config.equipmentAliases["Pinces de dread"],"Dread Klaws");

  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Dred eud' la Mort");
  assert.ok(unit);
  assert.equal(unit.models,1);
  assert.equal(unit.equipmentItems.find(item=>item.name==="Pinces de dread")?.count,2);

  const xml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const catalogueDreadKlaws=catalogueProfiles(
    extractEntry(xml,"7cfa-bba3-f906-b473"),
    "Melee Weapons"
  )[0];
  assertProfileMatches(sourceWeapon(unit,"Pince de dread"),catalogueDreadKlaws,{melee:true});
  assertKeywordPairs(sourceWeapon(unit,"Pince de dread"),catalogueDreadKlaws,[
    [/Abattage 1/i,/Cleave 1/i]
  ]);

  const report=reportFor(resolveAlnCatalogueUnits(parsed,loadPack()),"Dred eud' la Mort");
  assert.equal(report.ready,false);
  assert.ok(report.models.some(model=>
    model.name==="Deff Dread" &&
    model.equipment.some(item=>item.name==="Dread Klaws"&&item.count===2)
  ));
  assert.ok(
    (report.issues||[]).some(issue=>
      issue.code==="catalogue_constraints_or_warnings" &&
      (issue.details||[]).some(message=>
        typeof message==="string" &&
        /max 1 failed for Wargear 3: 2 selections/.test(message)
      )
    )
  );
  assert.equal(issueDetails(report,"unmatched_equipment").length,0);
});


test("Zinzi rejects the complete roster and serializes only thirteen verified selections without points",async()=>{
  const parsed=loadList();
  const pack=loadPack();
  const resolution=resolveAlnCatalogueUnits(parsed,pack);

  assert.equal(parsed.points,2000);
  assert.equal(resolution.reports.length,17);
  assert.equal(resolution.resolvedUnits.length,13);
  assert.equal(resolution.reports.filter(report=>report.ready).length,13);

  await assert.rejects(
    ()=>buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title:parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive=await buildResolvedRosterArchive({
    pack,
    title:parsed.title,
    units:resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename,/\.rosz$/);

  const opened=await JSZip.loadAsync(archive.buffer);
  const files=Object.values(opened.files).filter(file=>!file.dir);
  assert.equal(files.length,1);
  assert.equal(files[0].name,archive.filename.replace(/\.rosz$/i,".ros"));

  const xml=await files[0].async("string");
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '));
  assert.match(xml,/battleScribeVersion="2\.03"/);
  assert.match(xml,/gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.doesNotMatch(xml,/<cost(?:\s|>)/i,"No ALN unit or roster costs may be serialized.");
  assert.doesNotMatch(xml,/name="pts"/i);
  assert.doesNotMatch(xml,/\b(?:pointsTotal|totalPoints|rosterPoints)\s*=/i);

  const $=cheerio.load(xml,{xmlMode:true});
  const force=$("roster > forces > force");
  assert.equal(force.length,1);
  assert.equal(force.attr("catalogueId"),"a55f-b7b3-6c65-a05f");
  assert.equal(force.attr("catalogueRevision"),"10602");

  const exported=force.children("selections").children("selection")
    .map((_,selection)=>$(selection).attr("name"))
    .get();
  assert.equal(exported.length,13);
  assert.deepEqual(
    [...exported].sort(),
    resolution.reports.filter(report=>report.ready)
      .map(report=>report.catalogueUnitName).sort()
  );
});
