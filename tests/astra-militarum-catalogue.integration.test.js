const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries
} = require("../catalogue-resolver");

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

function resolveRoster() {
  const parsed=loadList();
  const pack=loadPack();
  const resolution=resolveAlnCatalogueUnits(parsed,pack);
  return {parsed,pack,resolution};
}

function reportFor(reports,unitName) {
  const report=reports.find(item=>item.unit===unitName);
  assert.ok(report,`Missing report for ${unitName}`);
  return report;
}

function reportsFor(reports,unitName) {
  const found=reports.filter(item=>item.unit===unitName);
  assert.ok(found.length,`Missing reports for ${unitName}`);
  return found;
}

function equipmentFor(report,modelName) {
  const model=report.models.find(item=>item.name===modelName);
  assert.ok(model,`Missing model ${modelName} in ${report.unit}`);
  return model.equipment.map(item=>item.name).filter(name=>name!=="None").sort();
}

function catalogueModelFor(parsed,pack,sourceUnitName,catalogueUnitName,modelName) {
  const sourceUnit=parsed.units.find(unit=>unit.name===sourceUnitName);
  assert.ok(sourceUnit,`Missing source unit ${sourceUnitName}`);
  const context=[pack.rootCatalogue,...(pack.catalogues||[])];
  const index=buildCatalogueEntryIndex(context);
  const entry=resolveTopLevelEntry(
    pack.rootCatalogue,context,catalogueUnitName,sourceUnit,
    pack.topLevelCatalogues,index
  );
  assert.ok(entry,`Missing catalogue entry ${catalogueUnitName}`);
  const model=resolveModelEntries(entry.entryId,entry.target,context,index)
    .find(item=>item.name===modelName);
  assert.ok(model,`Missing catalogue model ${modelName}`);
  return model;
}

function catalogueWeaponProfiles(model) {
  const profiles=[];
  function visit(groups) {
    for(const group of groups||[]) {
      for(const option of group.options||[]) profiles.push(...(option.profiles||[]));
      visit(group.selectionGroups);
    }
  }
  visit(model.selectionGroups);
  return profiles;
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
      ['Soldat Bragg "Essaye encore"',1]
    ].sort((a,b)=>a[0].localeCompare(b[0]))
  );
  assert.equal(parsed.points,2000);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),51);
  assert.equal(pack.rootCatalogue.name,"Imperium - Astra Militarum");
  assert.equal(pack.rootCatalogue.id,"b0ae-12a5-c84-ea45");
  assert.equal(pack.rootCatalogue.revision,"10602");
  assert.equal(resolveFactionCatalogue("Astra Militarum",parsed.units).id,"astra-militarum");

  const resolution=resolveAlnCatalogueUnits(parsed,pack);
  assert.equal(resolution.reports.length,parsed.units.length);
});


test("Astra Militarum named Ghosts, Scion squads and Krieg Engineers resolve their complete model loadouts",()=>{
  const {parsed,pack,resolution}=resolveRoster();
  const reports=resolution.reports;
  assert.equal(reports.length,17);
  assert.ok(reports.every(report=>report.matched));
  const ready=reports.filter(report=>report.ready);
  assert.equal(ready.length,11);
  assert.ok(ready.every(report=>report.issues.length===0));

  const ghosts=reportFor(reports,"Fantômes de Gaunt");
  assert.equal(ghosts.ready,true);
  assert.deepEqual(equipmentFor(ghosts,"Colm Corbec"),[
    "Corbec's hot-shot lascarbine","Straight silver knife"
  ].sort());
  assert.deepEqual(equipmentFor(ghosts,"Ibram Gaunt"),[
    "Bolt Pistol","Gaunt's chainsword"
  ].sort());
  assert.deepEqual(equipmentFor(ghosts,"Hlaine Larkin"),[
    "Larkin's long-las","Straight silver knife"
  ].sort());
  assert.deepEqual(equipmentFor(ghosts,"Elim Rawne"),[
    "Rawne's lascarbine","Straight silver knife"
  ].sort());
  assert.deepEqual(equipmentFor(ghosts,"Oan Mkoll"),[
    "Lascarbine","Mkoll's straight silver knife"
  ].sort());
  assert.deepEqual(equipmentFor(ghosts,"'Try Again' Bragg"),[
    "Bragg's autocannon","Straight silver knife"
  ].sort());

  const scions=reportFor(reports,"Pupilles du Tempestus");
  assert.equal(scions.ready,true);
  assert.deepEqual(equipmentFor(scions,"Tempestor"),["Plasma pistol","Power fist"]);
  const scionLoadouts=scions.models
    .filter(model=>model.name==="Tempestus Scion")
    .map(model=>model.equipment.map(item=>item.name).filter(name=>name!=="None").sort())
    .sort((a,b)=>a.join("|").localeCompare(b.join("|")));
  assert.deepEqual(scionLoadouts,[
    ["Close combat weapon","Hot-shot lasgun"],
    ["Close combat weapon","Hot-shot laspistol","Vox-caster"],
    ["Close combat weapon","Meltagun"],
    ["Close combat weapon","Plasma gun"]
  ].sort((a,b)=>a.join("|").localeCompare(b.join("|"))));
  assert.equal(scions.models.reduce((sum,model)=>sum+model.count,0),5);
  assert.equal(scions.models.filter(model=>model.name==="Tempestus Scion").reduce((sum,model)=>sum+model.count,0),4);

  const commandSquad=reportFor(reports,"Escouade d'état-major du Militarum Tempestus");
  assert.equal(commandSquad.ready,false);
  assert.ok(commandSquad.issues.some(issue=>
    issue.code==="catalogue_constraints_or_warnings" &&
    issue.details.some(detail=>String(detail).includes("max 1 failed for Wargear 1: 2 selections"))
  ));
  const tempestorPrime=catalogueModelFor(
    parsed,pack,"Escouade d'état-major du Militarum Tempestus",
    "Militarum Tempestus Command Squad","Tempestor Prime"
  );
  const tempestorWargear=tempestorPrime.selectionGroups.find(group=>group.name==="Wargear 1");
  assert.ok(tempestorWargear);
  assert.ok(tempestorWargear.constraints.some(constraint=>constraint.type==="max"&&constraint.value===1));
  const tempestorOptions=tempestorWargear.options.map(option=>option.name);
  assert.deepEqual(tempestorOptions.sort(),["Bolt pistol","Command Rod","Plasma pistol"].sort());
  assert.equal(
    tempestorOptions.some(name=>name.includes("Bolt pistol")&&name.includes("Command Rod")),
    false
  );

  const krieg=reportsFor(reports,"Sapeurs de Krieg");
  assert.equal(krieg.length,2);
  for(const report of krieg){
    assert.equal(report.ready,false);
    assert.ok(report.issues.some(issue=>
      issue.code==="unmatched_equipment" &&
      issue.details.some(detail=>detail.name==="Fusil à pompe de combat")
    ));
    assert.ok(report.issues.some(issue=>
      issue.code==="ambiguous_equipment" &&
      issue.details.some(detail=>detail.sourceName==="Pistolet mitrailleur")
    ));
  }
  const kriegSource=parsed.units.find(unit=>unit.name==="Sapeurs de Krieg");
  const sourceShotgun=kriegSource.weapons.find(weapon=>weapon.name==="Fusil à pompe de combat");
  assert.ok(sourceShotgun);
  assert.equal(sourceShotgun.Range,"18");
  assert.equal(sourceShotgun.A,"2");
  assert.equal(sourceShotgun.S,"4");
  const kriegModel=catalogueModelFor(
    parsed,pack,"Sapeurs de Krieg","Krieg Combat Engineers","Krieg Combat Engineer"
  );
  const catalogueShotgun=catalogueWeaponProfiles(kriegModel)
    .find(profile=>profile.name==="Combat shotgun");
  assert.ok(catalogueShotgun);
  assert.equal(catalogueShotgun.characteristics.Range,'12"');
  assert.equal(catalogueShotgun.characteristics.A,"2");
  assert.equal(catalogueShotgun.characteristics.S,"4");
});

test("Astra Militarum catalogue profile or composite conflicts stay explicitly blocked",()=>{
  const {parsed,pack,resolution}=resolveRoster();
  const reports=resolution.reports;

  const psyker=reportFor(reports,"Psyker Primaris");
  assert.equal(psyker.ready,false);
  assert.ok(psyker.issues.some(issue=>
    issue.code==="unmatched_equipment" &&
    issue.details.some(detail=>detail.name==="Pistolet laser")
  ));
  const psykerSource=parsed.units.find(unit=>unit.name==="Psyker Primaris");
  assert.equal(psykerSource.weapons.find(weapon=>weapon.name==="Pistolet laser").BSWS,"4+");
  const psykerModel=catalogueModelFor(parsed,pack,"Psyker Primaris","Primaris Psyker","Primaris Psyker");
  const laspistol=psykerModel.selectionGroups.flatMap(group=>group.options||[])
    .flatMap(option=>option.profiles||[]).find(profile=>profile.name==="Laspistol");
  assert.ok(laspistol);
  assert.equal(laspistol.characteristics.BS,"3+");
  assert.equal(laspistol.characteristics.A,"1");
  assert.equal(laspistol.characteristics.S,"3");
  assert.equal(laspistol.characteristics.AP,"0");
  assert.equal(laspistol.characteristics.D,"1");

  const cadian=reportFor(reports,"Troupes de Choc Cadiennes");
  assert.equal(cadian.ready,false);
  assert.ok(cadian.issues.some(issue=>
    issue.code==="ambiguous_equipment" &&
    issue.details.some(detail=>detail.sourceName==="Epée tronçonneuse")
  ));
  const sergeant=catalogueModelFor(parsed,pack,"Troupes de Choc Cadiennes","Cadian Shock Troops","Shock Trooper Sergeant");
  const sergeantOptions=[...new Set(sergeant.selectionGroups
    .flatMap(group=>group.options||[])
    .map(option=>option.parentOptionName||option.name))];
  assert.ok(sergeantOptions.includes("Bolt pistol, Chainsword"));
  assert.ok(sergeantOptions.includes("Chainsword, Laspistol"));
  assert.ok(sergeantOptions.includes("Close combat weapon, Sergeant's autogun"));
  assert.equal(
    sergeantOptions.some(name=>name.includes("Sergeant's autogun")&&name.includes("Chainsword")),
    false
  );

  const taurox=reportFor(reports,"Taurox Primus");
  assert.equal(taurox.ready,false);
  const tauroxIssues=taurox.issues.find(issue=>issue.code==="unmatched_equipment");
  assert.ok(tauroxIssues.details.some(detail=>detail.name==="Bolter Storm"));
  assert.ok(tauroxIssues.details.some(detail=>detail.name==="Canon Gatling Taurox"));
  const tauroxSource=parsed.units.find(unit=>unit.name==="Taurox Primus");
  assert.equal(tauroxSource.weapons.find(weapon=>weapon.name==="Bolter Storm").BSWS,"4+");
  assert.equal(tauroxSource.weapons.find(weapon=>weapon.name==="Canon Gatling Taurox").A,"12");
  const tauroxModel=catalogueModelFor(parsed,pack,"Taurox Primus","Taurox Prime","Taurox Prime");
  const tauroxProfiles=tauroxModel.selectionGroups.flatMap(group=>group.options||[])
    .flatMap(option=>option.profiles||[]);
  const stormBolter=tauroxProfiles.find(profile=>profile.name==="Storm bolter");
  const gatling=tauroxProfiles.find(profile=>profile.name==="Taurox gatling cannon");
  assert.ok(stormBolter && gatling);
  assert.equal(stormBolter.characteristics.BS,"3+");
  assert.equal(gatling.characteristics.A,"8");
});

test("Astra Militarum ROSZ export rejects the full roster but serializes its eleven verified selections", async () => {
  const { parsed, pack, resolution } = resolveRoster();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 51);
  assert.equal(resolution.reports.length, 17);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 11);
  assert.equal(resolution.resolvedUnits.length, 11);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 6);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  assert.equal(files[0].name, archive.filename.replace(/\.rosz$/i, ".ros"));

  const xml = await files[0].async("string");
  assert.ok(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
    "the ROS document must begin with a valid XML declaration and whitespace"
  );
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "b0ae-12a5-c84-ea45");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const topLevelSelections = forces.children("selections").children("selection");
  const exportedNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();

  assert.equal(exportedNames.length, 11);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Bullgryn Squad").length, 2);
  assert.equal(exportedNames.filter(name => name === "Leman Russ Exterminator").length, 2);
  assert.ok(!exportedNames.includes("Krieg Combat Engineers"));
  assert.ok(!exportedNames.includes("Militarum Tempestus Command Squad"));
  assert.ok(!exportedNames.includes("Primaris Psyker"));
  assert.ok(!exportedNames.includes("Cadian Shock Troops"));
  assert.ok(!exportedNames.includes("Taurox Prime"));

  const ghosts = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Gaunt's Ghosts"
  );
  assert.equal(ghosts.length, 1);
  assert.ok(ghosts.find('selection[type="model"][name="Colm Corbec"]').length > 0);
  assert.ok(ghosts.find('selection[type="model"][name="Ibram Gaunt"]').length > 0);

  const scions = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Tempestus Scions"
  );
  assert.equal(scions.length, 1);
  assert.ok(scions.find('selection[name="Meltagun"]').length > 0);
  assert.ok(scions.find('selection[name="Plasma gun"]').length > 0);
});

