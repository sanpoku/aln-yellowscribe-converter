const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname,"fixtures");
const ORKS = path.join(FIXTURES,"orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES,"aln-orks-gabou51-2043253-v11.html"),"utf8")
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

function reportFor(resolution,name,index=0) {
  const matches=resolution.reports.filter(report=>report.unit===name);
  assert.ok(matches.length>index,"Missing resolver report "+name+" #"+index);
  return matches[index];
}

function issueDetails(report,code) {
  return (report?.issues||[])
    .filter(issue=>issue.code===code)
    .flatMap(issue=>issue.details||[]);
}

function normalizeRange(value) {
  return String(value||"").replace(/["\s]/g,"").toLowerCase();
}

function assertNumericProfile(source,catalogue,{melee=false}={}) {
  assert.equal(normalizeRange(source.Range),normalizeRange(catalogue.Range));
  assert.deepEqual(
    {
      A:source.A,
      Hit:source.BSWS,
      S:source.S,
      AP:source.AP,
      D:source.D
    },
    {
      A:catalogue.A,
      Hit:melee?catalogue.WS:catalogue.BS,
      S:catalogue.S,
      AP:catalogue.AP,
      D:catalogue.D
    }
  );
}

test("Gabou51 sixth Orks roster keeps all 19 selections blocked against exact pinned-catalogue evidence",()=>{
  const parsed=loadList();
  const resolution=resolveAlnCatalogueUnits(parsed,loadPack());

  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.length,19);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),118);
  assert.equal(resolution.reports.length,19);
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.filter(report=>report.ready).length,0);
  assert.equal(resolution.reports.filter(report=>!report.ready).length,19);

  const notFound=resolution.reports
    .filter(report=>report.issues.some(issue=>issue.code==="unit_not_found"))
    .map(report=>report.unit)
    .sort();
  assert.deepEqual(notFound,[
    "Bizarboy",
    "Boss de Guerre en Méga-armure",
    "Chariot d'guerre",
    "Gretchins",
    "Boyz Alpagueurs",
    "Médiko",
    "Médiko"
  ].sort());

  for(const name of ["Boss de Guerre","Boss Dresseur","Nob Portétendar","Kamion","Kass'Tanks","Méganobz","Boyz sur Squigliers","Kopters d'la Mort"]) {
    assert.ok(resolution.reports.some(report=>report.unit===name),
      "Expected an explicit catalogue audit for "+name);
    assert.ok(resolution.reports.filter(report=>report.unit===name).every(report=>!report.ready),
      name+" must remain blocked unless every source model and item is proven.");
  }

  const boyz=resolution.reports.filter(report=>report.unit==="Boyz");
  assert.equal(boyz.length,3);
  for(const report of boyz) {
    assert.ok(issueDetails(report,"unresolved_models").some(detail=>
      detail.sourceName==="Boss Nob" && detail.sourceStats?.W==="2" && detail.catalogueStats?.W==="3"
    ));
    assert.ok(
      (report.issues||[]).some(issue=>
        issue.code==="catalogue_constraints_or_warnings" &&
        (issue.details||[]).some(message=>
          typeof message==="string" && /max 18 failed for Boy/.test(message)
        )
      ),
      "Nineteen ordinary Boy models exceed the pinned catalogue's limit of eighteen."
    );
  }

  const squighogs=reportFor(resolution,"Boyz sur Squigliers");
  const squigConflicts=issueDetails(squighogs,"unresolved_models");
  assert.ok(squigConflicts.some(detail=>
    detail.sourceName==="Boyz sur Squigliers" &&
    detail.sourceStats?.T==="7" &&
    detail.catalogueStats?.T==="6"
  ));
  assert.ok(squigConflicts.some(detail=>
    detail.sourceName==="Nob sur Squig Krazeur" &&
    detail.sourceStats?.T==="7" &&
    detail.catalogueStats?.T==="6"
  ));
});

test("Gabou51 Meganobz weapon profiles do not equal the pinned Killsaw and Kustom Shoota options",()=>{
  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Méganobz");
  assert.ok(unit);
  assert.equal(unit.models,5);
  assert.equal(unit.equipmentItems.find(item=>item.name==="Fling' kustom")?.count,5);
  assert.equal(unit.equipmentItems.find(item=>item.name==="Diskeuz'")?.count,5);

  const catalogueXml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const kustomProfiles=catalogueProfiles(
    extractEntry(catalogueXml,"8f8c-a683-33c4-7099"),
    "Ranged Weapons"
  );
  const killsaw=catalogueProfiles(
    extractEntry(catalogueXml,"10e0-c8a7-f03b-d414"),
    "Melee Weapons"
  )[0];

  const sourceShoota=sourceWeapon(unit,"Fling' kustom");
  const aimed=kustomProfiles.find(profile=>profile.name==="➤ Kustom Shoota - Aimed");
  const pointBlank=kustomProfiles.find(profile=>profile.name==="➤ Kustom Shoota - Point Blank");
  assert.ok(aimed&&pointBlank);
  assertNumericProfile(sourceShoota,aimed);
  assert.match(sourceShoota.Keywords,/Tir Rapide 2/i);
  assert.match(aimed.Keywords,/Rapid Fire 2/i);
  assert.doesNotMatch(sourceShoota.Keywords,/Touches Fatales|Lethal Hits/i);
  assert.match(aimed.Keywords,/Lethal Hits/i,
    "The catalogue's Aimed mode adds Lethal Hits absent from the source.");
  assert.equal(pointBlank.Range,"6\"",
    "The pinned Kustom Shoota also exposes a Point Blank profile not present in the ALN card.");

  const sourceKillsaw=sourceWeapon(unit,"Diskeuz'");
  assert.equal(sourceKillsaw.Range,"Mêlée");
  assert.deepEqual(
    {A:sourceKillsaw.A,Hit:sourceKillsaw.BSWS,S:sourceKillsaw.S,AP:sourceKillsaw.AP,D:sourceKillsaw.D},
    {A:"2",Hit:"4+",S:"12",AP:"-3",D:"2"}
  );
  assert.deepEqual(
    {A:killsaw.A,Hit:killsaw.WS,S:killsaw.S,AP:killsaw.AP,D:killsaw.D},
    {A:"3",Hit:"4+",S:"10",AP:"-2",D:"3"}
  );

  const report=resolveAlnCatalogueUnits(parsed,loadPack()).reports.find(item=>item.unit==="Méganobz");
  assert.equal(report.ready,false);
  assert.ok(issueDetails(report,"unmatched_equipment").some(detail=>detail.name==="Diskeuz'"));
  assert.ok(issueDetails(report,"ambiguous_equipment").some(detail=>
    detail.sourceName==="Fling' kustom" && detail.candidateEntryIds?.length===2
  ));
});

test("Gabou51 Kass'Tanks exact five-model catalogue maximum and Nob profile conflict remain visible",()=>{
  const parsed=loadList();
  const unit=parsed.units.find(item=>item.name==="Kass'Tanks");
  assert.ok(unit);
  assert.equal(unit.models,6);
  assert.deepEqual(
    unit.modelBreakdown.map(model=>({name:model.name,count:model.count})),
    [{name:"Kass'Tanks",count:5},{name:"Boss Nob",count:1}]
  );

  const catalogueXml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const tankbustas=extractEntry(catalogueXml,"dadc-d370-ef10-853c");
  assert.match(tankbustas,/<constraint[^>]*field="selections"[^>]*type="min" value="6"/);
  assert.match(tankbustas,/<constraint[^>]*field="selections"[^>]*type="max" value="6"/);
  assert.match(tankbustas,/<selectionEntry name="Tankbusta" id="d22d-4524-df32-c9a3"/);
  assert.match(tankbustas,/<selectionEntry name="Nob" id="b627-e0f3-4274-25ca"/);

  const tankbustaProfile=catalogueProfiles(
    extractEntry(catalogueXml,"d22d-4524-df32-c9a3"),
    "Unit"
  )[0];
  const catalogueNobProfile=catalogueProfiles(
    extractEntry(catalogueXml,"b627-e0f3-4274-25ca"),
    "Unit"
  )[0];
  const sourceTankbusta=unit.modelBreakdown.find(model=>model.name==="Kass'Tanks").stats;
  const sourceNob=unit.modelBreakdown.find(model=>model.name==="Boss Nob").stats;

  assert.deepEqual(
    {M:sourceTankbusta.M,T:sourceTankbusta.T,Sv:sourceTankbusta.SV,W:sourceTankbusta.W,LD:sourceTankbusta.LD,OC:sourceTankbusta.OC},
    {M:"6",T:"5",Sv:"4+",W:"2",LD:"7+",OC:"1"}
  );
  assert.deepEqual(
    {M:tankbustaProfile.M,T:tankbustaProfile.T,Sv:tankbustaProfile.Sv,W:tankbustaProfile.W,LD:tankbustaProfile.LD,OC:tankbustaProfile.OC},
    {M:"6\"",T:"5",Sv:"4+",W:"2",LD:"7+",OC:"1"}
  );
  assert.deepEqual(
    {M:sourceNob.M,T:sourceNob.T,Sv:sourceNob.SV,W:sourceNob.W,LD:sourceNob.LD,OC:sourceNob.OC},
    {M:"6",T:"5",Sv:"4+",W:"2",LD:"7+",OC:"1"}
  );
  assert.equal(catalogueNobProfile.W,"3",
    "The pinned Tankbustas Nob profile has three wounds, but ALN's named Boss Nob has two.");

  const report=reportFor(resolveAlnCatalogueUnits(parsed,loadPack()),"Kass'Tanks");
  assert.equal(report.ready,false);
  assert.ok(report.models.some(model=>model.name==="Tankbusta"&&model.count===5));
  assert.ok(issueDetails(report,"unresolved_models").some(detail=>
    detail.sourceName==="Boss Nob"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ));
  assert.ok(
    (report.issues||[]).some(issue=>
      issue.code==="catalogue_constraints_or_warnings" &&
      (issue.details||[]).some(message=>
        typeof message==="string" && /composition constraint min 6 failed/.test(message)
      )
    )
  );
});
