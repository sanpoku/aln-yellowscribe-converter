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

test("Gabou51 sixth Orks resolver integration preserves all 19 source-backed blockers",()=>{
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
    "Chariot d'guerre",
    "Médiko",
    "Médiko"
  ].sort());

  const gretchins = reportFor(resolution,"Gretchins");
  assert.equal(gretchins.catalogueUnitName,"Gretchin");
  assert.equal(gretchins.matched,true,
    "The explicit unit route identifies the selectable Gretchin root rather than leaving a false unit-not-found result.");
  assert.equal(gretchins.ready,false);
  assert.ok(issueDetails(gretchins,"unresolved_models").some(detail =>
    detail.sourceStats?.SV==="7+" && detail.catalogueStats?.Sv==="6+" &&
    detail.sourceStats?.OC==="2" && detail.catalogueStats?.OC==="1"
  ),"The exact Gretchin route must preserve the ALN T2 / Sv7+ / OC2 versus catalogue T2 / Sv6+ / OC1 model conflict.");

  const megaArmour = reportFor(resolution,"Boss de Guerre en Méga-armure");
  assert.equal(megaArmour.catalogueUnitName,"Warboss in Mega Armour");
  assert.equal(megaArmour.ready,false);
  assert.ok(issueDetails(megaArmour,"unresolved_models").some(detail =>
    detail.sourceStats?.T === "6" && detail.catalogueStats?.T === "7"
  ),"The explicit route identifies the exact Warboss candidate but preserves the ALN T6 versus catalogue T7 model conflict.");

  const alpagueurs = reportFor(resolution, "Boyz Alpagueurs");
  assert.equal(alpagueurs.catalogueUnitName, "Beast Snagga Boyz");
  assert.equal(alpagueurs.ready, false,
    "The root alias only allows an exact model/loadout audit; it must not make the card ready by name.");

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
  assert.ok(issueDetails(report,"unmatched_equipment").some(detail=>
    detail.name==="Fling' kustom" &&
    detail.reason==="no matching catalogue equipment option"
  ), "Gabou51's Fling' kustom remains blocked because its source profile lacks the catalogue Kustom Shoota's Lethal Hits and Point Blank profile.");
  assert.ok(issueDetails(report,"unmatched_equipment").some(detail=>
    detail.name==="Diskeuz'" &&
    detail.reason==="ALN weapon profile conflicts with the named catalogue option" &&
    detail.candidateOptionNames?.includes("Killsaw")
  ), "Gabou51's Killsaw candidate remains blocked by its different attack, strength, AP and damage profile.");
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
  const bustaProfiles=catalogueProfiles(
    extractEntry(catalogueXml,"7819-56c3-cf02-6cdb"),
    "Ranged Weapons"
  );
  const rokkitPistol=catalogueProfiles(
    extractEntry(catalogueXml,"8b60-a95d-b0cb-7349"),
    "Ranged Weapons"
  )[0];
  const smashHammer=catalogueProfiles(
    extractEntry(catalogueXml,"5987-fa47-5ae9-93d2"),
    "Melee Weapons"
  );
  const choppa=catalogueProfiles(
    extractEntry(catalogueXml,"e65a-4e1e-a178-daa2"),
    "Melee Weapons"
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

  const sourceRokkit=sourceWeapon(unit,"Lance-rokettes");
  assert.deepEqual(
    {Range:sourceRokkit.Range,A:sourceRokkit.A,Hit:sourceRokkit.BSWS,S:sourceRokkit.S,AP:sourceRokkit.AP,D:sourceRokkit.D},
    {Range:"24",A:"D3",Hit:"5+",S:"9",AP:"-2",D:"3"}
  );
  assert.ok(bustaProfiles.every(profile=>
    !(
      profile.A===sourceRokkit.A &&
      profile.BS===sourceRokkit.BSWS &&
      profile.S===sourceRokkit.S &&
      profile.AP===sourceRokkit.AP &&
      profile.D===sourceRokkit.D
    )
  ),"Neither pinned Busta profile matches ALN's D3 / BS5+ / S9 Lance-rokettes.");

  const sourceMelee=sourceWeapon(unit,"Arme de corps à corps");
  assert.deepEqual(
    {A:sourceMelee.A,Hit:sourceMelee.BSWS,S:sourceMelee.S,AP:sourceMelee.AP,D:sourceMelee.D},
    {A:"3",Hit:"3+",S:"5",AP:"0",D:"1"}
  );
  assert.notDeepEqual(
    {A:choppa.A,Hit:choppa.WS,S:choppa.S,AP:choppa.AP,D:choppa.D},
    {A:sourceMelee.A,Hit:sourceMelee.BSWS,S:sourceMelee.S,AP:sourceMelee.AP,D:sourceMelee.D}
  );

  const sourcePistol=sourceWeapon(unit,"Pistolet à rokettes");
  assert.deepEqual(
    {A:sourcePistol.A,Hit:sourcePistol.BSWS,S:sourcePistol.S,AP:sourcePistol.AP,D:sourcePistol.D},
    {A:"1",Hit:"5+",S:"9",AP:"-2",D:"3"}
  );
  assert.notDeepEqual(
    {A:rokkitPistol.A,Hit:rokkitPistol.BS,S:rokkitPistol.AP,D:rokkitPistol.D},
    {A:sourcePistol.A,Hit:sourcePistol.BSWS,AP:sourcePistol.AP,D:sourcePistol.D}
  );

  const sourceHammer=sourceWeapon(unit,"Smash Hammer");
  assert.deepEqual(
    {A:sourceHammer.A,Hit:sourceHammer.BSWS,S:sourceHammer.S,AP:sourceHammer.AP,D:sourceHammer.D},
    {A:"2",Hit:"3+",S:"6",AP:"-2",D:"3"}
  );
  assert.ok(smashHammer.every(profile=>
    !(profile.A===sourceHammer.A && profile.WS===sourceHammer.BSWS &&
      profile.S===sourceHammer.S && profile.AP===sourceHammer.AP && profile.D===sourceHammer.D)
  ),"Neither Smash Hammer catalogue mode matches the ALN profile.");
  const bossEquipment=unit.modelEquipment.find(line=>line.modelName==="Boss Nob");
  assert.deepEqual(
    bossEquipment.items.map(item=>item.name).sort(),
    ["Pistolet à rokettes","Smash Hammer"].sort()
  );
  assert.match(tankbustas,/<selectionEntry name="Rokkit Pistol, Smash Hammer"/,
    "The composite parent exists, but its source weapon profiles do not match.");

  const report=reportFor(resolveAlnCatalogueUnits(parsed,loadPack()),"Kass'Tanks");
  assert.equal(report.ready,false);
  assert.ok(report.models.some(model=>model.name==="Tankbusta"&&model.count===5));
  assert.ok(issueDetails(report,"unresolved_models").some(detail=>
    detail.sourceName==="Boss Nob"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ));
  const unmatched=issueDetails(report,"unmatched_equipment");
  assert.ok(unmatched.some(detail=>detail.name==="Lance-rokettes"));
  assert.ok(unmatched.some(detail=>detail.name==="Rokette Pulsa"));
  assert.ok(issueDetails(report,"ambiguous_equipment").some(detail=>
    detail.sourceName==="Arme de corps à corps" && detail.candidateEntryIds?.length===3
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
