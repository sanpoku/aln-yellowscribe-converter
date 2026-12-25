const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const WE = path.join(FIXTURES, "world-eaters-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function readRoster() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-world-eaters-hull-v11.html")
  );
}

function makePack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(WE, "Chaos - World Eaters.cat"),
    libraryXmls: [
      readFixture(WE, "Chaos - World Eaters Library.cat"),
      readFixture(WE, "Chaos - Chaos Knights Library.cat"),
      readFixture(WE, "Library - Titans.cat"),
      readFixture(WE, "Library - Astartes Heresy Legends.cat"),
      readFixture(WE, "Unaligned Forces.cat")
    ],
    gameSystemXml: readFixture(WE, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function resolveRoster(parsed = readRoster(), pack = makePack()) {
  return {
    parsed,
    pack,
    resolution: resolveAlnCatalogueUnits(parsed, pack)
  };
}

function modelEquipmentNames(report, modelName) {
  const model = report.models.find(item => item.name === modelName);
  assert.ok(model, `Missing resolved model ${modelName} in ${report.unit}`);
  return model.equipment.map(item => item.name).filter(name => name !== "None").sort();
}

function findReport(reports, unitName) {
  const report = reports.find(item => item.unit === unitName);
  assert.ok(report, `Missing resolution report for ${unitName}`);
  return report;
}

test("public World Eaters V11 roster preserves its measured footer, repeated cards and attached leaders", () => {
  const parsed = readRoster();
  const pack = makePack();

  assert.equal(parsed.points, 1800);
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 55);
  assert.equal(parsed.units.filter(unit => unit.isLeader).length, 3);
  assert.ok(parsed.units.every(unit =>
    unit.factionKeywords.includes("World Eaters")
  ));
  assert.equal(pack.rootCatalogue.name, "Chaos - World Eaters");
  assert.equal(pack.rootCatalogue.id, "df9a-59b2-f464-59ad");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");
  assert.equal(resolveFactionCatalogue("World Eaters", parsed.units).id, "world-eaters");

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Berzerks de Khorne"), 2);
  assert.equal(count("Octoliés"), 2);
  assert.equal(count("Ferrocerberus"), 2);
  assert.equal(count("Khârn le Félon"), 1);
  assert.equal(count("Seigneur sur Juggernaut"), 1);
  assert.equal(count("Occilié"), 1);

  const berzerkerSquads = parsed.units.filter(unit => unit.name === "Berzerks de Khorne");
  assert.deepEqual(berzerkerSquads.map(unit => unit.models).sort((a,b)=>a-b), [10,20]);
  for (const squad of berzerkerSquads) {
    assert.ok(squad.modelCompositionKnown);
    assert.deepEqual(
      squad.modelBreakdown.map(model => [model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
      [["Berzerks de Khorne",squad.models-1],["Champion Berzerk",1]].sort((a,b)=>a[0].localeCompare(b[0]))
    );
    assert.equal(squad.modelEquipment.length, 1);
    assert.equal(squad.modelEquipment[0].modelName, "Champion Berzerk");
  }

  const jakhals = parsed.units.find(unit => unit.name === "Chakhals");
  assert.equal(jakhals.models, 10);
  assert.ok(jakhals.modelCompositionKnown);
  assert.deepEqual(
    jakhals.modelBreakdown.map(model => [model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
    [["Chakhals",9],["Déshonoré",1]].sort((a,b)=>a[0].localeCompare(b[0]))
  );
  assert.equal(jakhals.modelEquipment[0].modelName, "Déshonoré");

  const octoliés = parsed.units.filter(unit => unit.name === "Octoliés");
  assert.ok(octoliés.every(unit => unit.models === 3 && unit.modelCompositionKnown));
  assert.ok(octoliés.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Champion Octolié" && model.count === 1)
  ));
  assert.ok(octoliés.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Octoliés" && model.count === 2)
  ));

  const kharn = parsed.units.find(unit => unit.name === "Khârn le Félon");
  assert.ok(kharn);
  assert.equal(kharn.isLeader, true);
});

test("World Eaters roster resolves all twelve card records to the pinned catalogue without blockers", () => {
  const { parsed, pack, resolution } = resolveRoster();

  assert.equal(resolution.reports.length, 12);
  assert.ok(
    resolution.reports.every(report => report.matched && report.ready && report.issues.length === 0),
    JSON.stringify(resolution.reports.filter(report =>
      !report.matched || !report.ready || report.issues.length
    ),null,2)
  );

  const daemonPrince = findReport(resolution.reports, "Prince Démon de Khorne");
  assert.equal(daemonPrince.catalogueUnitName, "Daemon Prince of Khorne");
  assert.deepEqual(
    modelEquipmentNames(daemonPrince,"Daemon Prince of Khorne"),
    ["Gateways to Glory","Hellforged weapons","Infernal cannon"].sort()
  );

  const berzerkers = resolution.reports.filter(report => report.unit === "Berzerks de Khorne");
  assert.equal(berzerkers.length, 2);
  assert.deepEqual(
    berzerkers.map(report => report.models.reduce((sum,model)=>sum+model.count,0)).sort((a,b)=>a-b),
    [10,20]
  );
  for (const report of berzerkers) {
    const standardCount = report.models.find(model=>model.name==="Khorne Berzerker")?.count;
    assert.equal(report.models.find(model=>model.name==="Khorne Berzerker Champion")?.count,1);
    assert.equal(standardCount,report.models.reduce((sum,model)=>sum+model.count,0)-1);
    assert.deepEqual(
      modelEquipmentNames(report,"Khorne Berzerker Champion"),
      ["Bolt pistol","Chainblade"]
    );
    assert.deepEqual(
      modelEquipmentNames(report,"Khorne Berzerker"),
      ["Bolt pistol","Chainblade"]
    );
  }

  const juggernautLord = findReport(resolution.reports,"Seigneur sur Juggernaut");
  assert.equal(juggernautLord.catalogueUnitName,"Lord on Juggernaut");
  assert.deepEqual(
    modelEquipmentNames(juggernautLord,"Lord on Juggernaut"),
    ["Archslaughterer","Bladed horn","Exalted chainblade","Plasma pistol"].sort()
  );

  const kharn = findReport(resolution.reports,"Khârn le Félon");
  assert.equal(kharn.catalogueUnitName,"Khârn the Betrayer");
  assert.deepEqual(
    modelEquipmentNames(kharn,"Khârn the Betrayer"),
    ["Gorechild","Plasma pistol"]
  );

  const jakhals = findReport(resolution.reports,"Chakhals");
  assert.equal(jakhals.catalogueUnitName,"Jakhals");
  assert.deepEqual(modelEquipmentNames(jakhals,"Dishonoured"),["Paired manglers"]);
  assert.deepEqual(modelEquipmentNames(jakhals,"Jakhal"),["Autopistol","Chainblades"]);

  const eightbound = resolution.reports.filter(report=>report.unit==="Octoliés");
  assert.equal(eightbound.length,2);
  for(const report of eightbound){
    assert.equal(report.catalogueUnitName,"Eightbound");
    assert.deepEqual(modelEquipmentNames(report,"Eightbound Champion"),["Chainblades"]);
    assert.deepEqual(modelEquipmentNames(report,"Eightbound"),["Chainblades"]);
  }

  const exalted = findReport(resolution.reports,"Octoliés Exaltés");
  assert.equal(exalted.catalogueUnitName,"Exalted Eightbound");
  assert.deepEqual(modelEquipmentNames(exalted,"Exalted Eightbound Champion"),["Chainblades"]);
  assert.deepEqual(modelEquipmentNames(exalted,"Exalted Eightbound"),["Chainblades"]);

  const slaughterbound = findReport(resolution.reports,"Occilié");
  assert.equal(slaughterbound.catalogueUnitName,"Slaughterbound");
  assert.deepEqual(
    modelEquipmentNames(slaughterbound,"Slaughterbound"),
    ["Berzerker Glaive","Lacerator and daemonic claw"].sort()
  );

  const maulerfiends = resolution.reports.filter(report=>report.unit==="Ferrocerberus");
  assert.equal(maulerfiends.length,2);
  assert.ok(maulerfiends.every(report=>report.catalogueUnitName==="Maulerfiend"));
  assert.ok(maulerfiends.every(report=>
    modelEquipmentNames(report,"Maulerfiend").join("|")==="Lasher tendrils|Maulerfiend fists"
  ));
});

test("World Eaters aliases are faction-scoped and retain the multi-profile equipment evidence", () => {
  const aliases = getDefaultFactionAliases("Chaos - World Eaters");
  assert.equal(aliases.unitAliases["Berzerks de Khorne"],"Khorne Berzerkers");
  assert.equal(aliases.modelAliases["Champion Berzerk"],"Khorne Berzerker Champion");
  assert.equal(aliases.modelAliases["Chakhals"],"Jakhal");
  assert.equal(aliases.modelAliases["Champion Octolié Exalté"],"Exalted Eightbound Champion");
  assert.deepEqual(
    aliases.units["Prince Démon de Khorne"].equipmentProfileAliases["Armes infernales"],
    ["Armes infernales - Balayage","Armes infernales - Frappe"]
  );
  assert.deepEqual(
    aliases.units["Seigneur sur Juggernaut"].equipmentProfileAliases["Pistolet à plasma"],
    ["Pistolet à plasma - Standard","Pistolet à plasma - Surcharge"]
  );
});
