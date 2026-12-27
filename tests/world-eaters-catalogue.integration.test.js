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
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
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

test("World Eaters complete ROSZ export preserves all twelve resolved card records", async () => {
  const { parsed, pack, resolution } = resolveRoster();

  assert.equal(parsed.points, 1800);
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 55);
  assert.equal(resolution.reports.length, 12);
  assert.equal(resolution.ready, true);
  assert.equal(resolution.resolvedUnits.length, 12);
  assert.ok(resolution.reports.every(report =>
    report.matched && report.ready && report.issues.length === 0
  ));

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title: parsed.title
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
  assert.equal(forces.attr("catalogueId"), "df9a-59b2-f464-59ad");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const topLevelSelections = forces.children("selections").children("selection");
  const exportedNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .map(report => report.catalogueUnitName)
    .sort();

  assert.equal(exportedNames.length, 12);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Khorne Berzerkers").length, 2);
  assert.equal(exportedNames.filter(name => name === "Eightbound").length, 2);
  assert.equal(exportedNames.filter(name => name === "Maulerfiend").length, 2);

  const daemonPrince = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Daemon Prince of Khorne"
  );
  assert.equal(daemonPrince.length, 1);
  assert.ok(daemonPrince.find('selection[name="Hellforged weapons"]').length > 0);

  const maulerfiends = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Maulerfiend"
  );
  assert.equal(maulerfiends.length, 2);
  assert.ok(maulerfiends.first().find('selection[name="Lasher tendrils"]').length > 0);
  assert.ok(maulerfiends.first().find('selection[name="Maulerfiend fists"]').length > 0);

  const slaughterbound = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Slaughterbound"
  );
  assert.equal(slaughterbound.length, 1);
  assert.ok(slaughterbound.find('selection[name="Berzerker Glaive"]').length > 0);
});



test("second public World Eaters V11 roster preserves its source composition and repeated cards", () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-world-eaters-alexandre63-v11.html")
  );
  assert.equal(parsed.units.length, 13);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.points, 0), 1990);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 54);

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Angron"), 1);
  assert.equal(count("Berzerks de Khorne"), 3);
  assert.equal(count("Khârn le Félon"), 1);
  assert.equal(count("Maître des Exécutions"), 1);
  assert.equal(count("Seigneur sur Juggernaut"), 1);
  assert.equal(count("Rhino du Chaos"), 2);
  assert.equal(count("Chakhals"), 1);
  assert.equal(count("Octoliés Exaltés"), 1);
  assert.equal(count("Occilié"), 1);
  assert.equal(count("Profanateur"), 1);

  const berzerkers = parsed.units.filter(unit => unit.name === "Berzerks de Khorne");
  assert.ok(berzerkers.every(unit => unit.models === 10 && unit.modelCompositionKnown));
  assert.ok(berzerkers.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Champion Berzerk" && model.count === 1)
  ));
  assert.ok(berzerkers.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Berzerks de Khorne" && model.count === 9)
  ));
  assert.equal(berzerkers[0].modelEquipment[0].modelName, "Champion Berzerk");

  const chakhals = parsed.units.find(unit => unit.name === "Chakhals");
  assert.ok(chakhals.modelCompositionKnown);
  assert.deepEqual(
    chakhals.modelBreakdown.map(model => [model.name, model.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [["Chakhals",9],["Déshonoré",1]].sort((a,b) => a[0].localeCompare(b[0]))
  );

  const rhinos = parsed.units.filter(unit => unit.name === "Rhino du Chaos");
  assert.deepEqual(rhinos.map(unit => unit.points), [75,75]);
});

test("second public World Eaters V11 roster resolves through the pinned catalogue", () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-world-eaters-alexandre63-v11.html")
  );
  const { resolution } = resolveRoster(parsed, makePack());
  assert.equal(resolution.reports.length, 13);

  const angron = findReport(resolution.reports, "Angron");
  assert.equal(angron.ready, true, JSON.stringify(angron.issues));
  assert.deepEqual(modelEquipmentNames(angron, "Angron"), ["Samni'arius and Spinegrinder"]);

  const rhinos = resolution.reports.filter(report => report.unit === "Rhino du Chaos");
  assert.equal(rhinos.length, 2);
  assert.ok(rhinos.every(report => report.ready), JSON.stringify(rhinos.map(report => report.issues)));

  const executioner = findReport(resolution.reports, "Maître des Exécutions");
  assert.equal(executioner.matched, true);
  assert.equal(executioner.ready, false);
  assert.ok(executioner.issues.some(issue => issue.code === "unmatched_equipment"));

  const jakhals = findReport(resolution.reports, "Chakhals");
  assert.equal(jakhals.ready, true, JSON.stringify(jakhals.issues));
  assert.ok(jakhals.models.some(model =>
    model.equipment.some(item => item.name === "Icon of Khorne")
  ), JSON.stringify(jakhals.models));

  const slaughterbound = findReport(resolution.reports, "Occilié");
  assert.equal(slaughterbound.ready, true);
  assert.equal(slaughterbound.enhancements.importedAsCatalogueSelections, 1);
  assert.deepEqual(slaughterbound.enhancements.preservedAsNotes, []);
  assert.ok(!slaughterbound.issues.some(issue => issue.code === "unmatched_enhancement"));

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.equal(readyReports.length, 8);
  assert.equal(resolution.resolvedUnits.length, 8);
  assert.equal(resolution.ready, false);
  assert.ok(resolution.reports.every(report => report.matched));

  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    [
      "Angron",
      "Chakhals",
      "Khârn le Félon",
      "Occilié",
      "Octoliés Exaltés",
      "Rhino du Chaos",
      "Rhino du Chaos",
      "Seigneur sur Juggernaut"
    ].sort()
  );

  const berzerkerReports = resolution.reports.filter(report => report.unit === "Berzerks de Khorne");
  assert.equal(berzerkerReports.length, 3);
  assert.ok(berzerkerReports.every(report => !report.ready));
  assert.ok(berzerkerReports.every(report =>
    report.issues.some(issue => issue.code === "unmatched_equipment") &&
    report.issues.some(issue => issue.code === "catalogue_constraints_or_warnings")
  ));

  const masterIssue = executioner.issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(masterIssue.details.some(detail => detail.name === "Pistolet bolter"));

  const defiler = findReport(resolution.reports, "Profanateur");
  assert.equal(defiler.ready, false);
  const defilerAmbiguity = defiler.issues.find(issue => issue.code === "ambiguous_equipment");
  assert.ok(defilerAmbiguity);
  assert.ok(defilerAmbiguity.details.some(detail => detail.sourceName === "Lance-missiles lourd"));
  assert.ok(defilerAmbiguity.details.some(detail => detail.sourceName === "Canon laser Hades"));;
});
