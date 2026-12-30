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
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const TS = path.join(FIXTURES, "thousand-sons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-thousand-sons-starbonnier-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(TS, "Chaos - Thousand Sons.cat"),
    libraryXmls: [
      readFixture(TS, "Chaos - Thousand Sons Library.cat"),
      readFixture(TS, "Chaos - Chaos Knights Library.cat"),
      readFixture(TS, "Library - Titans.cat"),
      readFixture(TS, "Library - Astartes Heresy Legends.cat"),
      readFixture(TS, "Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(TS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function resolveRoster() {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  return {parsed,pack,resolution};
}

function reportFor(reports,unitName) {
  const report = reports.find(item=>item.unit===unitName);
  assert.ok(report,`Missing resolution report for ${unitName}`);
  return report;
}

function reportsFor(reports,unitName) {
  const found = reports.filter(item=>item.unit===unitName);
  assert.ok(found.length,`Missing resolution reports for ${unitName}`);
  return found;
}

function equipmentFor(report,modelName) {
  const model = report.models.find(item=>item.name===modelName);
  assert.ok(model,`Missing model ${modelName} in ${report.unit}`);
  return model.equipment.map(item=>item.name).filter(name=>name!=="None").sort();
}

test("public Thousand Sons V11 roster preserves its measured footer, repeated cards and attached sorcerer", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.points,1995);
  assert.equal(parsed.units.length,14);
  assert.equal(parsed.units.reduce((sum,unit)=>sum+unit.models,0),49);
  assert.equal(parsed.units.filter(unit=>unit.isLeader).length,1);
  assert.equal(pack.rootCatalogue.name,"Chaos - Thousand Sons");
  assert.equal(pack.rootCatalogue.id,"1069-10ff-3ba9-873b");
  assert.equal(pack.rootCatalogue.revision,"10602");
  assert.equal(pack.gameSystem.id,"sys-352e-adc2-7639-d610");
  assert.equal(resolveFactionCatalogue("Thousand Sons",parsed.units).id,"thousand-sons");

  for(const name of [
    "Tzaangors",
    "Rejetons du Chaos",
    "Tzaangors Éclairés avec Grands arcs scelle-destin",
    "Mutalithe à Vortex",
    "Robots Sekhetar"
  ]) {
    assert.equal(parsed.units.filter(unit=>unit.name===name).length,2,name);
  }

  const scarab = parsed.units.find(unit=>unit.name==="Terminators du Scarabée Occulte");
  assert.ok(scarab);
  assert.equal(scarab.models,10);
  assert.ok(scarab.modelCompositionKnown);
  assert.deepEqual(
    scarab.modelBreakdown.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
    [["Sorcier du Scarabée Occulte",1],["Terminator du Scarabée Occulte",9]].sort((a,b)=>a[0].localeCompare(b[0]))
  );
  assert.equal(scarab.modelEquipment.length,1);
  assert.equal(scarab.modelEquipment[0].modelName,"Sorcier du Scarabée Occulte");
  assert.deepEqual(
    scarab.modelEquipment[0].items.map(item=>item.name).sort(),
    ["Arme de Force","Combi-bolter Inferno","Fléau Maléfique"].sort()
  );

  const aggregateEquipment = Object.fromEntries(
    scarab.equipmentItems.map(item => [item.name,item.count])
  );
  assert.deepEqual(aggregateEquipment,{
    "Combi-bolter Inferno":7,
    "Canon Faucheur d'Âmes":2,
    "Lance-missiles Pyrenfer":2,
    "Khopesh prosperien":9
  },"The nine standard Terminators' aggregate equipment counts must remain separate from the named Sorcerer's loadout.");

  const attachedSorcerer = parsed.units.find(unit=>unit.name==="Sorcier en Armure Terminator");
  assert.ok(attachedSorcerer);
  assert.equal(attachedSorcerer.isLeader,true);
});

test("Thousand Sons list resolves 13 of 14 cards while retaining the Scarab Terminator blockers", () => {
  const {parsed,pack,resolution} = resolveRoster();

  assert.equal(resolution.reports.length,14);
  assert.ok(resolution.reports.every(report=>report.matched));
  const ready = resolution.reports.filter(report=>report.ready);
  const blocked = resolution.reports.filter(report=>!report.ready);
  assert.equal(ready.length,13);
  assert.equal(blocked.length,1);
  assert.equal(blocked[0].unit,"Terminators du Scarabée Occulte");
  assert.ok(ready.every(report=>report.issues.length===0));

  const terminators = blocked[0];
  const unmatched = terminators.issues.find(issue=>issue.code==="unmatched_equipment");
  assert.ok(unmatched);
  assert.ok(unmatched.details.some(detail=>detail.name==="Fléau Maléfique"));
  const warnings = terminators.issues.find(issue=>issue.code==="catalogue_constraints_or_warnings");
  assert.ok(warnings);
  const multiGroupWarning = warnings.details.find(detail=>String(detail).includes(
    "multiple mutually exclusive equipment groups contain mixed choices"
  ));
  assert.ok(multiGroupWarning);
  assert.match(String(multiGroupWarning),/Wargear 3/);
  assert.match(String(multiGroupWarning),/Hellfyre missile rack x2/);
  assert.match(String(multiGroupWarning),/Wargear 4/);
  assert.match(String(multiGroupWarning),/Inferno combi-bolter x7/);
  assert.match(String(multiGroupWarning),/Soulreaper cannon x2/);
  assert.match(String(multiGroupWarning),/cross-group bearer allocation is not stated by the source/);

  const fixture = readFixture(FIXTURES,"aln-thousand-sons-starbonnier-v11.html");
  assert.match(fixture,/Fléau Maléfique<\/td><td>18<\/td><td>3<\/td><td>3\+<\/td><td>4<\/td><td>-3<\/td><td>1<\/td>/);
  const context = [pack.rootCatalogue,...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(context);
  const entry = resolveTopLevelEntry(
    pack.rootCatalogue,context,"Terminators du Scarabée Occulte",parsed.units.find(unit=>unit.name==="Terminators du Scarabée Occulte"),
    pack.topLevelCatalogues,entryIndex
  );
  assert.ok(entry);
  const models = resolveModelEntries(entry.entryId,entry.target,context,entryIndex);
  const sorcerer = models.find(model=>model.name==="Scarab Occult Sorcerer");
  assert.ok(sorcerer);
  const standardTerminator = models.find(model=>model.name==="Scarab Occult Terminator");
  assert.ok(standardTerminator);
  const missileRackGroup = standardTerminator.selectionGroups.find(group=>group.name==="Wargear 3");
  const primaryWeaponGroup = standardTerminator.selectionGroups.find(group=>group.name==="Wargear 4");
  assert.ok(missileRackGroup);
  assert.ok(primaryWeaponGroup);
  const isParentMaxOne = group => group.constraints.some(constraint =>
    constraint.field==="selections" &&
    constraint.scope==="parent" &&
    constraint.type==="max" &&
    Number(constraint.value)===1
  );
  assert.equal(isParentMaxOne(missileRackGroup),true);
  assert.equal(isParentMaxOne(primaryWeaponGroup),true);
  assert.deepEqual(
    missileRackGroup.options.map(option=>option.name).sort(),
    ["Hellfyre missile rack","None"].sort()
  );
  assert.deepEqual(
    primaryWeaponGroup.options.map(option=>option.name).sort(),
    ["Heavy warpflamer","Inferno combi-bolter","Soulreaper cannon"].sort()
  );
  assert.equal(missileRackGroup.defaultSelectionEntryId,"2506-973c-5520-2f4f");
  const maleficCurse = sorcerer.selectionGroups
    .flatMap(group=>group.options || [])
    .find(option=>option.name==="Malefic Curse");
  assert.ok(maleficCurse);
  const maleficProfile = maleficCurse.profiles.find(profile=>profile.name==="Malefic Curse");
  assert.ok(maleficProfile);
  assert.equal(maleficProfile.characteristics.Range,'24"');
  assert.equal(maleficProfile.characteristics.A,"3");
  assert.equal(maleficProfile.characteristics.BS,"3+");
  assert.equal(maleficProfile.characteristics.S,"4");
  assert.equal(maleficProfile.characteristics.AP,"-3");
  assert.equal(maleficProfile.characteristics.D,"1");
});

test("Thousand Sons aliases resolve composite weapons and all compatible repeated cards", () => {
  const {resolution} = resolveRoster();
  const reports = resolution.reports;

  const ahriman = reportFor(reports,"Ahriman");
  assert.equal(ahriman.ready,true);
  assert.deepEqual(equipmentFor(ahriman,"Ahriman"),[
    "Black Staff of Ahriman","Inferno bolt pistol","Transmogrifying Blast"
  ]);

  const magnus = reportFor(reports,"Magnus le Rouge");
  assert.equal(magnus.ready,true);
  assert.deepEqual(equipmentFor(magnus,"Magnus the Red"),[
    "Blade of Magnus","Gaze of Magnus","Tzeentch's Firestorm"
  ]);

  const attachedSorcerer = reportFor(reports,"Sorcier en Armure Terminator");
  assert.equal(attachedSorcerer.ready,true);
  assert.deepEqual(equipmentFor(attachedSorcerer,"Sorcerer in Terminator Armour"),[
    "Force weapon","Gaze of Hate","Inferno combi-bolter"
  ]);

  for(const report of reportsFor(reports,"Tzaangors")) {
    assert.equal(report.ready,true);
    assert.deepEqual(equipmentFor(report,"Twistbray"),["Tzaangor blades"]);
    assert.deepEqual(equipmentFor(report,"Tzaangor"),["Tzaangor blades"]);
  }

  for(const report of reportsFor(reports,"Rejetons du Chaos")) {
    assert.equal(report.ready,true);
    assert.deepEqual(equipmentFor(report,"Chaos Spawn"),["Hideous mutations"]);
  }

  for(const report of reportsFor(reports,"Tzaangors Éclairés avec Grands arcs scelle-destin")) {
    assert.equal(report.ready,true);
    assert.deepEqual(equipmentFor(report,"Aviarch"),["Close combat weapon","Fatecaster greatbow"]);
    assert.deepEqual(equipmentFor(report,"Enlightened"),["Close combat weapon","Fatecaster greatbow"]);
  }

  for(const report of reportsFor(reports,"Mutalithe à Vortex")) {
    assert.equal(report.ready,true);
    assert.deepEqual(equipmentFor(report,"Mutalith Vortex Beast"),[
      "Betentacled maw","Mutalith claws","Warp vortex"
    ]);
  }

  for(const report of reportsFor(reports,"Robots Sekhetar")) {
    assert.equal(report.ready,true);
    assert.deepEqual(equipmentFor(report,"Sekhetar Robot"),[
      "Close combat weapon","Heavy warpflamer","Hellfyre missile rack","Pyreflux meltagun"
    ]);
  }

  const aliases = getDefaultFactionAliases("Chaos - Thousand Sons");
  assert.equal(aliases.equipmentAliases["Lame de Magnus"],"Blade of Magnus");
  assert.equal(aliases.equipmentAliases["Vortex Warp"],"Warp vortex");
  assert.deepEqual(
    aliases.equipmentProfileAliases["Lame de Magnus"],
    ["Lame de Magnus - frappe","Lame de Magnus - balayage"]
  );
  assert.deepEqual(
    aliases.equipmentProfileAliases["Vortex Warp"],
    ["Vortex Warp - décharge","Vortex Warp - faisceau","Vortex Warp - torrent"]
  );
  assert.equal(
    aliases.units["Terminators du Scarabée Occulte"].unitEquipmentAssignments["Khopesh prosperien"],
    "Scarab Occult Terminator"
  );
});

test("Thousand Sons ROSZ export rejects the full roster but serializes its thirteen verified selections", async () => {
  const { parsed, pack, resolution } = resolveRoster();

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 14);
  assert.equal(resolution.reports.length, 14);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 13);
  assert.equal(resolution.resolvedUnits.length, 13);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 1);

  const scarabTerminators = reportFor(
    resolution.reports,
    "Terminators du Scarabée Occulte"
  );
  assert.equal(scarabTerminators.matched, true);
  assert.equal(scarabTerminators.ready, false);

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
  assert.equal(forces.attr("catalogueId"), "1069-10ff-3ba9-873b");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();

  assert.equal(exportedNames.length, 13);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Tzaangors").length, 2);
  assert.equal(exportedNames.filter(name => name === "Chaos Spawn").length, 2);
  assert.equal(exportedNames.filter(name => name === "Mutalith Vortex Beast").length, 2);
  assert.equal(exportedNames.filter(name => name === "Sekhetar Robots").length, 2);
  assert.ok(!exportedNames.includes("Scarab Occult Terminators"));

  const mutaliths = forces.children("selections").children(
    'selection[name="Mutalith Vortex Beast"]'
  );
  assert.equal(mutaliths.length, 2);
  assert.ok(mutaliths.first().find('selection[name="Warp vortex"]').length > 0);

  const sekhetarRobots = forces.children("selections").children(
    'selection[name="Sekhetar Robots"]'
  );
  assert.equal(sekhetarRobots.length, 2);
  assert.ok(sekhetarRobots.first().find('selection[name="Pyreflux meltagun"]').length > 0);
});

