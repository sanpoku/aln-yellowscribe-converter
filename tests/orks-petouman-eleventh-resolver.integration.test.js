const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname,"fixtures");
const ORKS = path.join(FIXTURES,"orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES,"aln-orks-petouman-1956455-warhorde-2026.html"),"utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml:fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8"),
    gameSystemXml:fs.readFileSync(path.join(ORKS,"Warhammer 40,000.gst"),"utf8")
  });
}

function reportFor(resolution,name,index=0) {
  const reports=resolution.reports.filter(report=>report.unit===name);
  assert.ok(reports.length>index,"Missing resolver report "+name+" #"+index);
  return reports[index];
}

function issueDetails(report,code) {
  return (report?.issues||[])
    .filter(issue=>issue.code===code)
    .flatMap(issue=>issue.details||[]);
}

test("Petouman eleventh Orks roster preserves all seventeen source-backed blockers and exact unit routes",()=>{
  const parsed=loadList();
  const resolution=resolveAlnCatalogueUnits(parsed,loadPack());

  assert.equal(parsed.points,1995);
  assert.equal(parsed.units.length,17);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),109);
  assert.equal(resolution.reports.length,17);
  assert.equal(resolution.ready,false);
  assert.equal(resolution.reports.filter(report=>report.ready===true).length,0);
  assert.equal(resolution.reports.filter(report=>report.ready!==true).length,17);
  assert.equal(resolution.reports.filter(report=>report.matched===true).length,17);
  assert.equal(resolution.reports.some(report=>
    (report.issues||[]).some(issue=>issue.code==="unit_not_found")
  ),false,
  "Every source card now has an explicit, selectable top-level catalogue target; this does not imply a matching model or loadout.");

  const aliases=getDefaultFactionAliases("Xenos - Orks");
  assert.equal(aliases.unitAliases.Frimeurs,"Flash Gitz");
  assert.equal(aliases.unitAliases.Gretchins,"Gretchin");
  assert.equal(aliases.units.Frimeurs.modelAliases.Frimeurs,"Flash Git");
  assert.equal(aliases.units.Nobz.modelAliases.Nobz,"Nob");
  assert.equal(aliases.units.Gretchins.modelAliases,undefined,
    "The catalogue's Runtherd profile is not a selectable model in the Gretchin unit; do not invent a Fouettard model alias.");

  const ghaz=reportFor(resolution,"Ghazghkull Thraka");
  assert.equal(ghaz.catalogueUnitName,"Ghazghkull Thraka");
  assert.equal(ghaz.ready,false);
  assert.ok(issueDetails(ghaz,"unresolved_models").some(detail=>
    detail.name==="Ghazghkull Thraka"&&
    detail.sourceStats?.T==="6"&&detail.sourceStats?.W==="10"&&
    detail.catalogueStats?.T==="10"&&detail.catalogueStats?.W==="16"
  ));
  assert.ok(issueDetails(ghaz,"unresolved_models").some(detail=>
    detail.name==="Makari"&&detail.reason==="no unique catalogue model match"
  ));

  const megaWarboss=reportFor(resolution,"Boss de Guerre en Méga-armure");
  assert.equal(megaWarboss.catalogueUnitName,"Warboss in Mega Armour");
  assert.ok(issueDetails(megaWarboss,"unresolved_models").some(detail=>
    detail.sourceStats?.T==="6"&&detail.catalogueStats?.T==="7"
  ));

  for(const report of resolution.reports.filter(item=>item.unit==="Boss de Guerre")) {
    assert.equal(report.catalogueUnitName,"Warboss");
    assert.ok(issueDetails(report,"unresolved_models").some(detail=>
      detail.sourceStats?.T==="5"&&detail.catalogueStats?.T==="6"
    ));
  }

  const boyz=resolution.reports.filter(report=>report.unit==="Boyz");
  assert.equal(boyz.length,3);
  assert.deepEqual(boyz.map(report=>report.ready),[false,false,false]);
  assert.ok(issueDetails(boyz[0],"unresolved_models").some(detail=>
    detail.name==="Boss Nob"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ));
  assert.ok(issueDetails(boyz[0],"ambiguous_equipment").some(detail=>
    detail.name==="Kalibr'"&&detail.count===20
  ),"The 20-row Kalibr' aggregate cannot be distributed safely across 19 Boy + 1 Nob.");
  assert.ok(issueDetails(boyz[0],"ambiguous_equipment").some(detail=>
    detail.name==="Kikoup'"&&detail.count===20
  ));

  const trukks=resolution.reports.filter(report=>report.unit==="Kamion");
  assert.equal(trukks.length,2);
  for(const report of trukks) {
    assert.equal(report.catalogueUnitName,"Trukk");
    assert.ok(issueDetails(report,"unmatched_equipment").some(detail=>
      detail.name==="Gros fling'"&&
      detail.reason==="ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(issueDetails(report,"unmatched_equipment").some(detail=>
      detail.name==="Roues kloutées"&&
      detail.reason==="ALN weapon profile conflicts with the named catalogue option"
    ));
    assert.ok(issueDetails(report,"unmatched_equipment").some(detail=>detail.name==="Boule kikass'"));
  }

  const meganobz=reportFor(resolution,"Méganobz");
  assert.equal(meganobz.catalogueUnitName,"Meganobz");
  assert.ok(issueDetails(meganobz,"unmatched_equipment").some(detail=>
    detail.name==="Diskeuz'"&&
    detail.reason==="ALN weapon profile conflicts with the named catalogue option"&&
    detail.candidateOptionNames?.includes("Killsaw")
  ));

  const nobz=reportFor(resolution,"Nobz");
  assert.equal(nobz.catalogueUnitName,"Nobz");
  assert.ok(issueDetails(nobz,"unresolved_models").some(detail=>
    detail.name==="Nobz"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ));
  assert.ok(issueDetails(nobz,"unmatched_equipment").some(detail=>detail.name==="Kalibr'"));
  assert.ok(issueDetails(nobz,"unmatched_equipment").some(detail=>detail.name==="Pince énergetik'"));

  const frimeurs=reportFor(resolution,"Frimeurs");
  assert.equal(frimeurs.catalogueUnitName,"Flash Gitz");
  assert.equal(frimeurs.matched,true);
  assert.ok(issueDetails(frimeurs,"unresolved_models").some(detail=>
    detail.name==="Frimeurs"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ),"The exact Flash Gitz target is identified, but the ALN model has two wounds versus the pinned catalogue's three.");

  const kommandos=reportFor(resolution,"Kommandos");
  assert.ok(issueDetails(kommandos,"unresolved_models").some(detail=>
    detail.name==="Boss Nob"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ));
  assert.ok(issueDetails(kommandos,"unmatched_equipment").some(detail=>
    detail.name==="Kikoup'"&&detail.candidateOptionNames?.includes("Choppas")
  ));

  const chokboyz=reportFor(resolution,"Chokboyz");
  assert.equal(chokboyz.catalogueUnitName,"Stormboyz");
  assert.ok(issueDetails(chokboyz,"unresolved_models").some(detail=>
    detail.name==="Boss Nob"&&detail.sourceStats?.W==="2"&&detail.catalogueStats?.W==="3"
  ));
  assert.ok(issueDetails(chokboyz,"unmatched_equipment").some(detail=>
    detail.name==="Kikoup'"&&detail.candidateOptionNames?.includes("Choppas")
  ));

  const gretchins=reportFor(resolution,"Gretchins");
  assert.equal(gretchins.catalogueUnitName,"Gretchin");
  assert.equal(gretchins.matched,true);
  assert.ok(issueDetails(gretchins,"unresolved_models").some(detail=>
    detail.name==="Gretchins"&&detail.sourceStats?.SV==="7+"&&detail.sourceStats?.OC==="2"&&
    detail.catalogueStats?.Sv==="6+"&&detail.catalogueStats?.OC==="1"
  ));
  assert.ok(issueDetails(gretchins,"unresolved_models").some(detail=>
    detail.name==="Fouettard"&&detail.reason==="no unique catalogue model match"
  ),"The pinned Gretchin unit offers no selectable Runtherd model; its standalone Runtherd entry is not in this unit's Models group.");
  assert.equal(resolution.resolvedUnits.length,0);
});

test("Petouman complete roster export rejects zero verified selections and writes no points",async()=>{
  const parsed=loadList();
  const pack=loadPack();
  const resolution=resolveAlnCatalogueUnits(parsed,pack);

  assert.equal(parsed.points,1995);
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
