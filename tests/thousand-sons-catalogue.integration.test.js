const test = require("node:test");
const assert = require("node:assert/strict");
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
  assert.ok(warnings.details.some(detail=>String(detail).includes(
    "multiple mutually exclusive equipment groups contain mixed choices"
  )));
  assert.ok(warnings.details.some(detail=>String(detail).includes("Wargear 3")));
  assert.ok(warnings.details.some(detail=>String(detail).includes("Wargear 4")));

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
