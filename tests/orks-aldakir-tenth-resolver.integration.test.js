const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-aldakir-1881676-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function reportFor(resolution,name) {
  const report = resolution.reports.find(item => item.unit === name);
  assert.ok(report,"Missing resolver report " + name);
  return report;
}

function issueDetails(report,code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function extractEntry(xml,id) {
  const openTag=/<selectionEntry\b([^>]*)>/g;
  let opening,start=-1;
  while((opening=openTag.exec(xml))) {
    if(opening[1].match(/\bid="([^"]+)"/)?.[1]===id) {
      start=opening.index;
      break;
    }
  }
  assert.ok(start>=0,"Missing catalogue entry " + id);
  const token=/<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex=start;
  let depth=0,match,end=-1;
  while((match=token.exec(xml))) {
    if(match[0].startsWith("</"))depth--;
    else if(!match[0].endsWith("/>"))depth++;
    if(depth===0){end=token.lastIndex;break;}
  }
  assert.ok(end>start,"Catalogue entry XML incomplete for " + id);
  return xml.slice(start,end);
}

function catalogueProfiles(entryXml,typeName) {
  return [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .filter(match=>match[1].match(/\btypeName="([^"]+)"/)?.[1]===typeName)
    .map(match=>{
      const fields=Object.fromEntries([
        ...match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
      ].map(field=>[field[1],field[2].replace(/<[^>]*>/g,"").trim()]));
      return {
        name:match[1].match(/\bname="([^"]+)"/)?.[1],
        ...fields
      };
    });
}

function sourceWeapon(unit,name) {
  const weapon=(unit?.weapons || []).find(item=>item.name===name);
  assert.ok(weapon,"Missing ALN weapon profile " + name);
  return weapon;
}

test("Aldakir tenth Orks resolver keeps every unmatched card blocked and all missing units fail closed",() => {
  const parsed=loadList();
  const resolution=resolveAlnCatalogueUnits(parsed,loadPack());

  assert.equal(parsed.points,1840);
  assert.equal(parsed.units.length,18);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),103);
  assert.equal(resolution.reports.length,18);
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.filter(report=>report.ready===true).length,0);
  assert.equal(resolution.reports.filter(report=>report.ready!==true).length,18);
  assert.equal(resolution.resolvedUnits.length,0);

  const missing=[
    ["Boosta-Klasta Kustom","Kustom Boosta-blasta"],
    ["Brikojets Mégach'nillés","Megatrakk Scrapjet"],
    ["Dragsta Shokk","Shokkjump Dragsta"],
    ["Kram'Boyz","Burna Boyz"],
    ["Pillards","Lootas"]
  ];
  for(const [sourceName,catalogueName] of missing) {
    const report=reportFor(resolution,sourceName);
    assert.equal(report.catalogueUnitName,catalogueName);
    assert.equal(report.matched,false);
    assert.ok((report.issues||[]).some(issue=>issue.code==="unit_not_found"),
      sourceName+" must not fall back to a superficially similar unit.");
  }

  const megaWarboss=reportFor(resolution,"Boss de Guerre en Méga-armure");
  assert.equal(megaWarboss.catalogueUnitName,"Warboss in Mega Armour");
  assert.equal(megaWarboss.ready,false);
  assert.ok(issueDetails(megaWarboss,"unresolved_models").some(detail =>
    detail.sourceStats?.T==="6" && detail.catalogueStats?.T==="7"
  ));

  const beastboss=reportFor(resolution,"Boss Dresseur sur Squigosaure");
  assert.equal(beastboss.catalogueUnitName,"Beastboss on Squigosaur");
  assert.equal(beastboss.ready,false);
  assert.ok(issueDetails(beastboss,"unresolved_models").some(detail =>
    detail.sourceStats?.T==="8" && detail.sourceStats?.W==="8" &&
    detail.catalogueStats?.T==="9" && detail.catalogueStats?.W==="10"
  ));

  const warboss=reportFor(resolution,"Boss de Guerre");
  assert.equal(warboss.catalogueUnitName,"Warboss");
  assert.ok(issueDetails(warboss,"unresolved_models").some(detail =>
    detail.sourceStats?.T==="5" && detail.catalogueStats?.T==="6"
  ));

  const chokboyz=reportFor(resolution,"Chokboyz");
  assert.equal(chokboyz.catalogueUnitName,"Stormboyz");
  assert.equal(chokboyz.ready,false);
  assert.ok(issueDetails(chokboyz,"unresolved_models").some(detail =>
    detail.sourceStats?.W==="2" && detail.catalogueStats?.W==="3"
  ));
  assert.ok(issueDetails(chokboyz,"unmatched_equipment").some(detail =>
    detail.name==="Kikoup'" &&
    detail.candidateOptionNames?.includes("Choppas")
  ));

  const blitza=reportFor(resolution,"Blitza-Bomba");
  assert.equal(blitza.catalogueUnitName,"Blitza-bommer");
  assert.equal(blitza.matched,true);
  assert.equal(blitza.ready,false);
  assert.ok(issueDetails(blitza,"unmatched_equipment").some(detail =>
    detail.name==="Super fling' jumelé" &&
    detail.reason==="ALN weapon profile conflicts with the named catalogue option" &&
    detail.candidateOptionNames?.includes("Dual Supa-shoota")
  ));
  for(const name of ["Gros fling'","Coque blindée"]) {
    assert.ok(!issueDetails(blitza,"unmatched_equipment").some(detail=>detail.name===name),
      name+" has an exact selectable Blitza-bommer profile mapping.");
  }
});

test("Aldakir Blitza-bommer candidates retain exact and conflicting weapon profile evidence",() => {
  const parsed=loadList();
  const xml=fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const blitza=parsed.units.find(unit=>unit.name==="Blitza-Bomba");
  assert.ok(blitza);

  const armouredImpact=catalogueProfiles(extractEntry(xml,"958c-b8ab-d7af-24d9"),"Melee Weapons")[0];
  const bigShoota=catalogueProfiles(extractEntry(xml,"c52f-6f89-0a9c-ba93"),"Ranged Weapons")[0];
  const dualSupaShoota=catalogueProfiles(extractEntry(xml,"6fb2-3721-117c-61bf"),"Ranged Weapons")[0];
  assert.ok(armouredImpact && bigShoota && dualSupaShoota);

  const sourceHull=sourceWeapon(blitza,"Coque blindée");
  assert.deepEqual(
    {A:sourceHull.A,Hit:sourceHull.BSWS,S:sourceHull.S,AP:sourceHull.AP,D:sourceHull.D},
    {A:"3",Hit:"4+",S:"6",AP:"0",D:"1"}
  );
  assert.deepEqual(
    {A:armouredImpact.A,Hit:armouredImpact.WS,S:armouredImpact.S,AP:armouredImpact.AP,D:armouredImpact.D},
    {A:"3",Hit:"4+",S:"6",AP:"0",D:"1"}
  );

  const sourceBigShoota=sourceWeapon(blitza,"Gros fling'");
  assert.deepEqual(
    {A:sourceBigShoota.A,Hit:sourceBigShoota.BSWS,S:sourceBigShoota.S,AP:sourceBigShoota.AP,D:sourceBigShoota.D},
    {A:"3",Hit:"5+",S:"5",AP:"0",D:"1"}
  );
  assert.deepEqual(
    {A:bigShoota.A,Hit:bigShoota.BS,S:bigShoota.S,AP:bigShoota.AP,D:bigShoota.D},
    {A:"3",Hit:"5+",S:"5",AP:"0",D:"1"}
  );

  const sourceDual=sourceWeapon(blitza,"Super fling' jumelé");
  assert.deepEqual(
    {A:sourceDual.A,Hit:sourceDual.BSWS,S:sourceDual.S,AP:sourceDual.AP,D:sourceDual.D},
    {A:"4",Hit:"5+",S:"6",AP:"-1",D:"1"}
  );
  assert.deepEqual(
    {A:dualSupaShoota.A,Hit:dualSupaShoota.BS,S:dualSupaShoota.S,AP:dualSupaShoota.AP,D:dualSupaShoota.D},
    {A:"8",Hit:"5+",S:"6",AP:"-1",D:"1"}
  );
  assert.notEqual(sourceDual.A,dualSupaShoota.A,
    "ALN reports four attacks while the pinned catalogue Supa-shoota bundle has eight.");
});

test("Aldakir cannot be exported as a complete ROSZ because zero selections are ready",async()=>{
  const parsed=loadList();
  const pack=loadPack();
  const resolution=resolveAlnCatalogueUnits(parsed,pack);

  assert.equal(resolution.ready,false);
  assert.equal(resolution.resolvedUnits.length,0);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title:parsed.title
    }),
    /toutes les cartes ALN/
  );
});
