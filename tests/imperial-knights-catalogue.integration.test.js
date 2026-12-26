const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries
} = require("../catalogue-resolver");
const { getDefaultFactionAliases } = require("../faction-aliases");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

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

function reportFor(reports,unitName) {
  const report=reports.find(item=>item.unit===unitName);
  assert.ok(report,`Missing Imperial Knights report for ${unitName}`);
  return report;
}

function catalogueModelFor(pack,sourceUnit,modelName) {
  const context=[pack.rootCatalogue,...(pack.catalogues||[])];
  const index=buildCatalogueEntryIndex(context);
  const aliases=getDefaultFactionAliases(pack.rootCatalogue.name);
  const catalogueUnitName=aliases.unitAliases[sourceUnit.name]||sourceUnit.name;
  const entry=resolveTopLevelEntry(
    pack.rootCatalogue,context,catalogueUnitName,sourceUnit,
    pack.topLevelCatalogues,index
  );
  assert.ok(entry,`Missing catalogue entry for ${sourceUnit.name}`);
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

function unmatchedEquipmentNames(report) {
  return (report.issues||[])
    .filter(issue=>issue.code==="unmatched_equipment")
    .flatMap(issue=>issue.details||[])
    .map(detail=>detail.name);
}

test("public Imperial Knights V11 roster preserves its measured footer and pinned catalogue dependencies",()=>{
  const parsed=loadList();
  const pack=loadPack();
  const resolution=resolveAlnCatalogueUnits(parsed,pack);

  assert.equal(parsed.points,1990);
  assert.equal(parsed.units.length,9);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),9);
  assert.equal(pack.rootCatalogue.name,"Imperium - Imperial Knights");
  assert.equal(pack.rootCatalogue.id,"25dd-7aa0-6bf4-f2d5");
  assert.equal(pack.rootCatalogue.revision,"10602");
  assert.equal(pack.gameSystem.id,"sys-352e-adc2-7639-d610");
  assert.equal(resolveFactionCatalogue("Imperial Knights",parsed.units).id,"imperial-knights");

  assert.equal(resolution.reports.length,9);
  assert.ok(resolution.reports.every(report=>report.matched));
  const ready=resolution.reports.filter(report=>report.ready);
  const blocked=resolution.reports.filter(report=>!report.ready);
  assert.equal(ready.length,7);
  assert.deepEqual(
    blocked.map(report=>report.unit).sort(),
    ["Chevalier Castellan","Chevalier Destrier"]
  );

  const castellansource=parsed.units.find(unit=>unit.name==="Chevalier Castellan");
  const castellan=reportFor(resolution.reports,"Chevalier Castellan");
  assert.equal(castellan.catalogueUnitName,"Knight Castellan");
  assert.equal(castellan.ready,false);
  assert.ok(unmatchedEquipmentNames(castellan).includes("Décimateur Plasma"));

  const decimatorRows=castellansource.weapons.filter(weapon=>
    weapon.name.startsWith("Décimateur Plasma")
  );
  assert.equal(decimatorRows.length,2);
  assert.deepEqual(
    decimatorRows.map(weapon=>[
      weapon.Range,weapon.A,weapon.BSWS,weapon.S,weapon.AP,weapon.D
    ]),
    [
      ["48","D6+3","3+","8","-3","2"],
      ["48","D6+3","3+","9","-4","3"]
    ]
  );
  const castellanModel=catalogueModelFor(pack,castellansource,"Knight Castellan");
  const castellanProfiles=catalogueWeaponProfiles(castellanModel);
  const plasmaStandard=castellanProfiles.find(profile=>
    profile.name.toLowerCase().includes("plasma decimator - standard")
  );
  const plasmaSupercharge=castellanProfiles.find(profile=>
    profile.name.toLowerCase().includes("plasma decimator - supercharge")
  );
  assert.ok(plasmaStandard && plasmaSupercharge);
  assert.deepEqual(
    [plasmaStandard.characteristics.Range,plasmaStandard.characteristics.S,
      plasmaStandard.characteristics.AP,plasmaStandard.characteristics.D],
    ['36"',"9","-3","2"]
  );
  assert.deepEqual(
    [plasmaSupercharge.characteristics.Range,plasmaSupercharge.characteristics.S,
      plasmaSupercharge.characteristics.AP,plasmaSupercharge.characteristics.D],
    ['36"',"10","-4","3"]
  );

  const destrierSource=parsed.units.find(unit=>unit.name==="Chevalier Destrier");
  const destrier=reportFor(resolution.reports,"Chevalier Destrier");
  assert.equal(destrier.catalogueUnitName,"Knight Destrier");
  assert.equal(destrier.ready,false);
  assert.ok(unmatchedEquipmentNames(destrier).includes("Pieds titanesques"));
  const sourceTitanicFeet=destrierSource.weapons.find(weapon=>weapon.name==="Pieds titanesques");
  assert.ok(sourceTitanicFeet);
  assert.equal(sourceTitanicFeet.S,"7");
  const destrierModel=catalogueModelFor(pack,destrierSource,"Knight Destrier");
  const titanicFeet=catalogueWeaponProfiles(destrierModel)
    .find(profile=>profile.name==="Titanic feet");
  assert.ok(titanicFeet);
  assert.equal(titanicFeet.characteristics.S,"8");

  const lancer=reportFor(resolution.reports,"Chevalier Cerastus Lancier");
  assert.equal(lancer.catalogueUnitName,"Cerastus Knight Lancer");
  assert.equal(lancer.ready,true);
  assert.ok(lancer.issues.some(issue=>issue.code==="unmatched_enhancement"));

  const warglaives=resolution.reports.filter(report=>report.unit==="Armigère Hastaire");
  assert.equal(warglaives.length,4);
  assert.ok(warglaives.every(report=>report.ready));
  assert.ok(warglaives.every(report=>
    report.models.some(model=>model.equipment.some(item=>item.name==="Reaper chain-cleaver")) &&
    report.models.some(model=>model.equipment.some(item=>item.name==="Thermal spear"))
  ));

  const helverins=resolution.reports.filter(report=>report.unit==="Armigère Helvérien");
  assert.equal(helverins.length,2);
  assert.ok(helverins.every(report=>report.ready));
  assert.ok(helverins.every(report=>
    report.models.some(model=>model.equipment.some(item=>item.name==="Armiger autocannon"))
  ));
});


test("Imperial Knights ROSZ export rejects the full roster but serializes seven verified chassis", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 7);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 2);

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
  const exportedUnitNames = $("force > selections > selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedUnitNames, [
    "Armiger Helverin",
    "Armiger Helverin",
    "Armiger Warglaive",
    "Armiger Warglaive",
    "Armiger Warglaive",
    "Armiger Warglaive",
    "Cerastus Knight Lancer"
  ].sort());
});
