const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildCatalogueEntryIndex } = require("../catalogue-resolver");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

function loadList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-death-guard-2000pt-v11.html"),
    "utf8"
  );
  return extractAlnListJson(html);
}

function loadPack() {
  const directory = path.join(__dirname, "fixtures", "death-guard-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Chaos - Death Guard.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(directory, "Chaos - Death Guard Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}


async function verifyDeathGuardRosz({
  parsed,
  pack,
  resolution,
  expectedReady,
  fullRosterReady
}) {
  assert.equal(resolution.reports.filter(report => report.ready).length, expectedReady);
  assert.equal(resolution.resolvedUnits.length, expectedReady);
  assert.equal(resolution.ready, fullRosterReady);

  let archive;
  if (fullRosterReady) {
    archive = await buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    });
  } else {
    await assert.rejects(
      () => buildResolvedRosterArchiveFromResolution({
        resolution,
        pack,
        title: parsed.title
      }),
      /toutes les cartes ALN/
    );
    archive = await buildResolvedRosterArchive({
      pack,
      title: parsed.title,
      units: resolution.resolvedUnits
    });
  }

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
  assert.equal(forces.attr("catalogueId"), "5108-f98-63c2-53cb");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, expectedReady);
  assert.deepEqual(exportedNames, expectedNames);
}

function catalogueProfileFromXml(xml,profileName) {
  const block=[...xml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .find(match=>match[1].match(/\bname="([^"]*)"/)?.[1]===profileName);
  assert.ok(block,`Missing pinned catalogue profile ${profileName}`);
  return Object.fromEntries([...block[2].matchAll(
    /<characteristic\b([^>]*)>([\s\S]*?)<\/characteristic>/g
  )].map(match=>[
    match[1].match(/\bname="([^"]*)"/)?.[1],
    match[2].replace(/<[^>]*>/g,"").trim()
  ]));
}

test("Dylschen Death Guard Test v11 resolves compatible units and refuses stale weapon profiles", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "death-guard");
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.filter(unit => unit.name === "Rhino du Chaos").length, 2);
  assert.ok(parsed.units.some(unit => unit.name.includes("Seigneur de la Virulence")));
  assert.ok(parsed.units.some(unit => unit.name.includes("Marines de la Peste")));
  assert.ok(parsed.units.some(unit => unit.name.includes("Rejeton du Chaos")));
  assert.ok(parsed.units.some(unit => unit.name.includes("Chenillé Crachepeste")));

  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const sourceWeapon = (unitName, weaponName) =>
    parsed.units.find(unit => unit.name === unitName)?.weapons.find(weapon => weapon.name === weaponName);
  const staleMeleeProfiles = [
    {
      unit: "Biologus Putréfacteur",
      weapon: "Couteaux de la Peste",
      expected: ["Mêlée", "4", "3+", "4", "0", "1"]
    },
    {
      unit: "Marines de la Peste",
      weapon: "Couteau de la Peste",
      expected: ["Mêlée", "3", "3+", "4", "0", "1"]
    },
    {
      unit: "Corrupteur Nidoreux",
      weapon: "Arme de corps à corps",
      expected: ["Mêlée", "4", "3+", "4", "0", "1"]
    }
  ];
  for (const item of staleMeleeProfiles) {
    const source = sourceWeapon(item.unit,item.weapon);
    assert.ok(source, item.unit + " should preserve the source weapon profile for " + item.weapon);
    assert.deepEqual(
      [source.Range,source.A,source.BSWS,source.S,source.AP,source.D],
      item.expected,
      item.unit + " / " + item.weapon + " is a source profile mismatch, not a missing alias"
    );
  }
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready,false);
  assert.equal(
    resolution.resolvedUnits.length,
    11,
    JSON.stringify(resolution.reports.filter(report => !report.ready),null,2)
  );
  assert.equal(resolution.reports.filter(report => report.ready).length, 11);

  const blockedBiologus = resolution.reports.filter(report =>
    report.unit === "Biologus Putréfacteur"
  );
  assert.equal(blockedBiologus.length,2);
  assert.ok(blockedBiologus.every(report => !report.ready));
  assert.ok(blockedBiologus.every(report =>
    unmatchedEquipmentNames(report).includes("Couteaux de la Peste")
  ));

  const blockedMarines = resolution.reports.filter(report =>
    report.unit === "Marines de la Peste"
  );
  assert.equal(blockedMarines.length, 2);
  assert.ok(blockedMarines.every(report => !report.ready));
  assert.ok(blockedMarines.every(report =>
    unmatchedEquipmentNames(report).includes("Couteaux de la Peste")
  ));

  const blightspawn = resolution.reports.find(report =>
    report.catalogueUnitName === "Foul Blightspawn"
  );
  assert.equal(blightspawn.ready,false);
  assert.ok(unmatchedEquipmentNames(blightspawn).includes("Arme de corps à corps"));

  const rhinos = resolution.reports.filter(report => report.catalogueUnitName === "Chaos Rhino");
  assert.equal(rhinos.length, 2);
  assert.ok(rhinos.every(report => !report.ready));
  assert.ok(rhinos.every(report =>
    unmatchedEquipmentNames(report).includes("Combi-Bolter de la Peste") &&
    unmatchedEquipmentNames(report).includes("Combi-Bolter de la Peste additionnel")
  ));
  assert.ok(rhinos.every(report => {
    const issue=report.issues.find(entry=>entry.code==="unmatched_equipment");
    const detail=issue?.details.find(item=>item.name==="Combi-Bolter de la Peste");
    return detail?.reason==="ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Combi-bolter");
  }),JSON.stringify(rhinos.map(report=>report.issues),null,2));
  const rhinoSource = parsed.units.find(unit => unit.name === "Rhino du Chaos");
  const sourceCombi = sourceWeapon("Rhino du Chaos","Combi-Bolter de la Peste");
  assert.ok(sourceCombi);
  assert.deepEqual(
    [sourceCombi.Range,sourceCombi.A,sourceCombi.BSWS,sourceCombi.S,sourceCombi.AP,sourceCombi.D],
    ["24","2","3+","4","0","1"]
  );
  const deathGuardLibrary = fs.readFileSync(
    path.join(__dirname,"fixtures","death-guard-11e","Chaos - Death Guard Library.cat"),
    "utf8"
  );
  const catalogueCombi = catalogueProfileFromXml(deathGuardLibrary,"Combi-bolter");
  assert.deepEqual(
    [catalogueCombi.Range,catalogueCombi.A,catalogueCombi.BS,catalogueCombi.S,catalogueCombi.AP,catalogueCombi.D],
    ['24"',"2","3+","5","-1","1"]
  );

  const deathshroud = resolution.reports.filter(report =>
    report.catalogueUnitName === "Deathshroud Terminators"
  );
  assert.equal(deathshroud.length, 2);
  assert.ok(deathshroud.every(report => report.ready));
  assert.ok(deathshroud.every(report => report.models.some(model =>
    model.name === "Deathshroud Champion" &&
    model.equipment.some(item => item.name === "Plaguespurt gauntlet" && item.count === 2) &&
    model.equipment.some(item => item.name === "Icon of Despair (Aura)")
  )));

  for (const name of ["Poxwalkers", "Chaos Spawn", "Plagueburst Crawler", "Foetid Bloat-Drone with Heavy Blight Launcher"]) {
    const report = resolution.reports.find(item => item.catalogueUnitName === name);
    assert.ok(report, name + " should be present in the report");
    assert.equal(report.ready, true, name + " should resolve");
  }
});

test("second source-backed Death Guard V11 roster expands repeated Poxwalkers and Myphitic Blight-haulers", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-death-guard-second-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "death-guard");
  assert.equal(parsed.units.length, 16);
  const typhus = parsed.units.find(unit => unit.name === "Typhus");
  assert.ok(typhus);
  assert.equal(typhus.isLeader, true);
  assert.equal(typhus.isWarlord, true);

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, 16);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  const virulence = resolution.reports.find(report =>
    report.catalogueUnitName === "Lord of Virulence"
  );
  assert.ok(virulence);
  assert.equal(virulence.ready, true);
  assert.deepEqual(equipmentNames(virulence).sort(), ["Power fist", "Twin plague spewer"]);

  const resolvedTyphus = resolution.reports.find(report => report.catalogueUnitName === "Typhus");
  assert.equal(resolvedTyphus.ready, true);
  const typhusResolution = resolution.resolvedUnits.find(item =>
    item.alnUnit.name === "Typhus"
  );
  assert.ok(typhusResolution);
  assert.equal(typhusResolution.alnUnit.isWarlord, true);

  const poxwalkers = resolution.reports.filter(report => report.catalogueUnitName === "Poxwalkers");
  assert.equal(poxwalkers.length, 4);
  assert.deepEqual(poxwalkers.map(report => report.models[0].count).sort((a,b) => a-b), [10,10,10,20]);

  const haulers = resolution.reports.filter(report => report.catalogueUnitName === "Myphitic Blight-haulers");
  assert.equal(haulers.length, 2);
  assert.ok(haulers.every(report => report.ready && report.models[0].count === 2));
  assert.ok(haulers.every(report => report.models[0].equipment.every(item => item.count === 2)));

  const predator = resolution.reports.find(report => report.catalogueUnitName === "Chaos Predator Destructor");
  assert.ok(predator.models[0].equipment.some(item => item.name === "Heavy bolter" && item.count === 2));

  const defiler = resolution.reports.find(report => report.catalogueUnitName === "Defiler");
  assert.ok(defiler.models[0].equipment.some(item => item.name === "Excruciator cannon" && item.count === 2));
});

test("source-backed Aeldari V11 ALN roster resolves supported units and refuses stale or ambiguous selections", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-aeldari-2000pt-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "aeldari");
  assert.equal(parsed.units.length, 17);

  const directory = path.join(__dirname, "fixtures", "aeldari-11e");
  const pack = parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Aeldari - Craftworlds.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(directory, "Aeldari - Aeldari Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 17);
  assert.equal(resolution.ready,false);
  assert.equal(
    resolution.resolvedUnits.length,
    14,
    JSON.stringify(resolution.reports.filter(report => !report.ready),null,2)
  );
  assert.equal(resolution.reports.filter(report => report.ready).length, 14);

  const spiritseers = resolution.reports.filter(report => report.catalogueUnitName === "Spiritseer");
  assert.equal(spiritseers.length,2);
  assert.ok(spiritseers.every(report => !report.ready));
  assert.ok(spiritseers.every(report =>
    report.issues.some(issue => issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Pistolet shuriken"))
  ));

  const stormGuardians = resolution.reports.find(report => report.catalogueUnitName === "Storm Guardians");
  assert.equal(stormGuardians.ready, true);

  const guardianDefenders = resolution.reports.find(report => report.catalogueUnitName === "Guardian Defenders");
  assert.equal(guardianDefenders.ready,true);
  const guardianInfantry = guardianDefenders.models.find(model => model.name === "Guardian Defender");
  const guardianPlatform = guardianDefenders.models.find(model => model.name === "Heavy Weapon Platform");
  assert.equal(guardianInfantry?.count,10);
  assert.equal(guardianPlatform?.count,1);
  assert.ok(guardianInfantry.equipment.some(item =>
    item.name === "Close combat weapon" && item.count === 10
  ));
  assert.ok(!guardianPlatform.equipment.some(item =>
    item.name === "Close combat weapon" && item.count === 10
  ), "The ten infantry melee weapons must not be copied onto the separate platform model.");

  const warpSpiders = resolution.reports.find(report => report.catalogueUnitName === "Warp Spiders");
  assert.equal(warpSpiders.ready, true);
  assert.ok(warpSpiders.unitEquipment.some(item =>
    item.name === "Aspect Shrine Token" && item.count === 1
  ), "The Aspect Shrine Token must remain unit-level equipment, not be assigned to an individual model.");

  const shroudRunners = resolution.reports.find(report => report.catalogueUnitName === "Shroud Runners");
  assert.equal(shroudRunners.ready,false);
  assert.ok(shroudRunners.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Pistolet shuriken")
  ));

  const wraithlord = resolution.reports.find(report => report.catalogueUnitName === "Wraithlord");
  assert.equal(wraithlord.ready, true);
  assert.deepEqual(equipmentNames(wraithlord), [
    "Flamer",
    "Ghostglaive",
    "Missile launcher",
    "Wraithbone fists"
  ]);
  assert.ok(wraithlord.models[0].equipment.some(item =>
    item.name === "Missile launcher" && item.count === 2
  ));
  assert.ok(wraithlord.models[0].equipment.some(item =>
    item.name === "Flamer" && item.count === 2
  ));
});

test("public Death Guard 1000-point roster preserves seven cards and separate Champion loadouts", () => {
  const html = fs.readFileSync(
    path.join(__dirname,"fixtures","aln-death-guard-1000pt.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction,"Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction,parsed.units).id,"death-guard");
  assert.equal(parsed.units.length,7);
  assert.deepEqual(parsed.units.map(unit=>unit.name),[
    "Biologus Putréfacteur",
    "Essaimeur Répugnant",
    "Prince Démon de Nurgle",
    "Seigneur de la Virulence",
    "Marines de la Peste",
    "Terminators Rouillarques",
    "Chenillé Crachepeste"
  ]);

  const plagueMarines=parsed.units.find(unit=>unit.name==="Marines de la Peste");
  assert.equal(plagueMarines.models,10);
  assert.equal(plagueMarines.modelCompositionKnown,true);
  assert.deepEqual(
    plagueMarines.modelBreakdown.map(model=>[model.name,model.count]),
    [
      ["Champion de la Peste",1],
      ["Marines de la Peste",9]
    ]
  );
  assert.deepEqual(plagueMarines.equipmentItems,[
    {name:"Bolter de la Peste",count:9},
    {name:"Couteau de la Peste",count:9}
  ]);
  assert.equal(plagueMarines.modelEquipment.length,1);
  assert.equal(plagueMarines.modelEquipment[0].modelName,"Champion de la Peste");
  assert.deepEqual(
    plagueMarines.modelEquipment[0].items.map(item=>item.name),
    ["Bolter de la Peste","Couteaux de la Peste"]
  );

  const blightlords=parsed.units.find(unit=>unit.name==="Terminators Rouillarques");
  assert.equal(blightlords.models,5);
  assert.equal(blightlords.modelCompositionKnown,true);
  assert.deepEqual(
    blightlords.modelBreakdown.map(model=>[model.name,model.count]),
    [
      ["Champion Rouillarque",1],
      ["Terminators Rouillarques",4]
    ]
  );
  assert.deepEqual(blightlords.equipmentItems,[
    {name:"Combi-Bolter de la Peste",count:4},
    {name:"Lame bubonique",count:4}
  ]);
  assert.equal(blightlords.modelEquipment[0].modelName,"Champion Rouillarque");

  const crawler=parsed.units.find(unit=>unit.name==="Chenillé Crachepeste");
  assert.equal(crawler.models,1);
  assert.deepEqual(
    crawler.equipmentItems.map(item=>[item.name,item.count]),
    [
      ["Canon Entropie",2],
      ["Mortier Crachepeste",1],
      ["Sulfateuse",1],
      ["Chenilles blindées",1]
    ]
  );
});

test("public Death Guard 1000-point roster routes every card through the pinned catalogue resolver", () => {
  const html = fs.readFileSync(
    path.join(__dirname,"fixtures","aln-death-guard-1000pt.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed,pack);
  assert.equal(resolution.reports.length,7);
  assert.ok(resolution.reports.every(report=>report.matched));
  assert.equal(resolution.ready,false);

  assert.deepEqual(
    resolution.reports.filter(report=>report.ready).map(report=>report.catalogueUnitName),
    [
      "Biologus Putrifier",
      "Malignant Plaguecaster",
      "Daemon Prince of Nurgle",
      "Lord of Virulence",
      "Blightlord Terminators",
      "Plagueburst Crawler"
    ]
  );

  const prince=resolution.reports.find(report=>report.catalogueUnitName==="Daemon Prince of Nurgle");
  assert.equal(prince.ready,true);

  const parsedPlagueMarines=parsed.units.find(unit=>unit.name==="Marines de la Peste");
  const standardKnifeProfile=parsedPlagueMarines.weapons.find(weapon=>weapon.name==="Couteau de la Peste");
  const championKnifeProfile=parsedPlagueMarines.weapons.find(weapon=>weapon.name==="Couteaux de la Peste");
  assert.ok(standardKnifeProfile);
  assert.ok(championKnifeProfile);
  assert.deepEqual(
    [standardKnifeProfile.Range,standardKnifeProfile.A,standardKnifeProfile.BSWS,standardKnifeProfile.S,standardKnifeProfile.AP,standardKnifeProfile.D],
    ["Mêlée","3","3+","5","-1","1"]
  );
  assert.deepEqual(
    [championKnifeProfile.Range,championKnifeProfile.A,championKnifeProfile.BSWS,championKnifeProfile.S,championKnifeProfile.AP,championKnifeProfile.D],
    ["Mêlée","4","3+","5","-1","1"]
  );

  const catalogueEntryIndex = buildCatalogueEntryIndex([
    pack.rootCatalogue,
    ...(pack.catalogues || [])
  ]);
  const championEntry = catalogueEntryIndex.get("093b-1db9-4498-1db1");
  assert.equal(championEntry?.name,"Plague Champion");
  const championMeleeGroup = championEntry.selectionEntryGroups.find(group =>
    group.name === "Wargear 2"
  );
  assert.ok(championMeleeGroup);
  const championPlagueKnivesChoice = championMeleeGroup.selectionEntries.find(entry =>
    entry.name === "Plague knives"
  );
  assert.ok(championPlagueKnivesChoice);
  const championPlagueKnivesLink = championPlagueKnivesChoice.entryLinks.find(link =>
    link.targetId === "b272-376b-ffa0-5453"
  );
  assert.ok(championPlagueKnivesLink);
  const selectableChampionKnives = catalogueEntryIndex.get(championPlagueKnivesLink.targetId);
  const selectableChampionKnivesProfile = selectableChampionKnives.profiles.find(profile =>
    profile.name === "Plague knives" && profile.typeName === "Melee Weapons"
  );
  assert.ok(selectableChampionKnivesProfile);
  assert.equal(selectableChampionKnivesProfile.characteristics.A,"3");

  const separateSingularKnife = catalogueEntryIndex.get("a43a-3d7b-715e-62ce");
  assert.equal(separateSingularKnife?.name,"Plague knife");
  const separateSingularKnifeProfile = separateSingularKnife.profiles.find(profile =>
    profile.name === "Plague knife" && profile.typeName === "Melee Weapons"
  );
  assert.ok(separateSingularKnifeProfile);
  assert.equal(separateSingularKnifeProfile.characteristics.A,"4");
  assert.equal(championKnifeProfile.A,separateSingularKnifeProfile.characteristics.A);
  assert.notEqual(championKnifeProfile.A,selectableChampionKnivesProfile.characteristics.A);


  const plagueMarines=resolution.reports.find(report=>report.catalogueUnitName==="Plague Marines");
  assert.equal(plagueMarines.ready,false);
  assert.deepEqual(unmatchedEquipmentNames(plagueMarines),["Couteaux de la Peste"]);
  const championKnifeIssue=plagueMarines.issues.find(issue=>
    issue.code==="unmatched_equipment" &&
    issue.details?.some(detail=>detail.name==="Couteaux de la Peste")
  );
  assert.ok(championKnifeIssue,JSON.stringify(plagueMarines.issues,null,2));
  const championKnifeDetail=championKnifeIssue.details.find(detail=>
    detail.name==="Couteaux de la Peste"
  );
  assert.equal(championKnifeDetail.reason,
    "ALN weapon profile conflicts with the named catalogue option."
  );
  assert.ok(championKnifeDetail.candidateOptionNames?.includes("Plague knives"));
  assert.deepEqual(
    plagueMarines.models.map(model=>[model.name,model.count]),
    [
      ["Plague Champion",1],
      ["Plague Marine",9]
    ]
  );
  const champion=plagueMarines.models.find(model=>model.name==="Plague Champion");
  const standardMarines=plagueMarines.models.find(model=>model.name==="Plague Marine");
  assert.ok(champion.equipment.some(item=>item.name==="Boltgun"&&item.count===1));
  assert.ok(standardMarines.equipment.some(item=>item.name==="Boltgun"&&item.count===9));
  assert.ok(standardMarines.equipment.some(item=>item.name==="Plague knives"&&item.count===9));

  const blightlords=resolution.reports.find(report=>report.catalogueUnitName==="Blightlord Terminators");
  assert.equal(blightlords.ready,true);
  assert.deepEqual(
    blightlords.models.map(model=>[model.name,model.count]),
    [
      ["Blightlord Champion",1],
      ["Blightlord Terminator",4]
    ]
  );
  const blightlordChampion=blightlords.models.find(model=>model.name==="Blightlord Champion");
  const standardBlightlords=blightlords.models.find(model=>model.name==="Blightlord Terminator");
  assert.ok(blightlordChampion.equipment.some(item=>item.name==="Combi-bolter"&&item.count===1));
  assert.ok(blightlordChampion.equipment.some(item=>item.name==="Bubotic blade"&&item.count===1));
  assert.ok(standardBlightlords.equipment.some(item=>item.name==="Combi-bolter"&&item.count===4));
  assert.ok(standardBlightlords.equipment.some(item=>item.name==="Bubotic blade"&&item.count===4));
});

test("public Death Guard Mortar et Ions roster preserves thirteen cards and repeated vehicles", () => {
  const html = fs.readFileSync(
    path.join(__dirname,"fixtures","aln-death-guard-mortar-ions.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction,"Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction,parsed.units).id,"death-guard");
  const typhusSource=parsed.units.find(unit=>unit.name==="Typhus");
  const typhusFrappe=typhusSource.weapons.find(weapon=>weapon.name==="Faucheuse d'homme de maître - Frappe");
  assert.equal(typhusFrappe.Range,"Mêlée");
  assert.equal(typhusFrappe.weaponType,"melee");
  assert.equal(parsed.units.length,13);
  assert.deepEqual(parsed.units.map(unit=>unit.name),[
    "Mortarion",
    "Typhus",
    "Intendant",
    "Prince Démon de Nurgle",
    "Seigneur de la Virulence",
    "Marines de la Peste",
    "Rhino du Chaos",
    "Terminators du Linceul",
    "Terminators Rouillarques",
    "Véroleux",
    "Chenillé Crachepeste",
    "Chenillé Crachepeste",
    "Drone fétide avec Lance-peste lourd"
  ]);

  const crawlers=parsed.units.filter(unit=>unit.name==="Chenillé Crachepeste");
  assert.equal(crawlers.length,2);
  assert.ok(crawlers.every(unit=>unit.models===1));
  assert.ok(crawlers.every(unit=>unit.equipmentItems.some(item=>item.name==="Canon Entropie"&&item.count===2)));

  const marines=parsed.units.find(unit=>unit.name==="Marines de la Peste");
  assert.equal(marines.models,10);
  assert.equal(marines.modelCompositionKnown,true);
  assert.deepEqual(
    marines.modelBreakdown.map(model=>[model.name,model.count]),
    [
      ["Champion de la Peste",1],
      ["Marines de la Peste",9]
    ]
  );
  assert.equal(marines.modelEquipment.length,1);
  assert.equal(marines.modelEquipment[0].modelName,"Champion de la Peste");

  const rhino=parsed.units.find(unit=>unit.name==="Rhino du Chaos");
  assert.deepEqual(
    rhino.equipmentItems.map(item=>[item.name,item.count]),
    [
      ["Combi-Bolter de la Peste",1],
      ["Combi-Bolter de la Peste additionnel",1],
      ["Lanceur Havoc",1],
      ["Chenilles blindées",1]
    ]
  );

  const deathshroud=parsed.units.find(unit=>unit.name==="Terminators du Linceul");
  assert.equal(deathshroud.models,3);
  assert.equal(deathshroud.modelCompositionKnown,true);
  assert.deepEqual(
    deathshroud.modelBreakdown.map(model=>[model.name,model.count]),
    [
      ["Champion du Linceul",1],
      ["Terminators du Linceul",2]
    ]
  );
  assert.equal(deathshroud.modelEquipment[0].modelName,"Champion du Linceul");

  const blightlords=parsed.units.find(unit=>unit.name==="Terminators Rouillarques");
  assert.equal(blightlords.models,3);
  assert.equal(blightlords.modelCompositionKnown,true);
  assert.deepEqual(
    blightlords.modelBreakdown.map(model=>[model.name,model.count]),
    [
      ["Champion Rouillarque",1],
      ["Terminators Rouillarques",2]
    ]
  );
});

test("source-backed Death Guard Mortar et Ions roster resolves compatible cards and retains allocation blockers", () => {
  const html = fs.readFileSync(
    path.join(__dirname,"fixtures","aln-death-guard-mortar-ions.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());

  assert.equal(resolution.reports.length,13);
  assert.ok(resolution.reports.every(report=>report.matched));
  assert.equal(resolution.reports.filter(report=>report.ready).length,10);
  assert.equal(resolution.ready,false);

  const typhus=resolution.reports.find(report=>report.unit==="Typhus");
  assert.equal(typhus.ready,true);
  assert.deepEqual(equipmentNames(typhus),["Lakrimae"]);

  const rhino=resolution.reports.find(report=>report.unit==="Rhino du Chaos");
  assert.equal(rhino.ready,false);
  assert.ok(unmatchedEquipmentNames(rhino).includes("Combi-Bolter de la Peste"));
  const sourceRhino = parsed.units.find(unit=>unit.name==="Rhino du Chaos");
  const sourceCombi=sourceRhino.weapons.find(weapon=>weapon.name==="Combi-Bolter de la Peste");
  assert.ok(sourceCombi);
  assert.deepEqual(
    [sourceCombi.Range,sourceCombi.A,sourceCombi.BSWS,sourceCombi.S,sourceCombi.AP,sourceCombi.D],
    ["24","2","3+","4","0","1"]
  );
  const libraryXml=fs.readFileSync(
    path.join(__dirname,"fixtures","death-guard-11e","Chaos - Death Guard Library.cat"),
    "utf8"
  );
  const catalogueCombi=catalogueProfileFromXml(libraryXml,"Combi-bolter");
  assert.deepEqual(
    [catalogueCombi.Range,catalogueCombi.A,catalogueCombi.BS,catalogueCombi.S,catalogueCombi.AP,catalogueCombi.D],
    ['24"',"2","3+","5","-1","1"]
  );

  const deathshroud=resolution.reports.find(report=>report.unit==="Terminators du Linceul");
  assert.equal(deathshroud.ready,true);
  assert.deepEqual(
    deathshroud.models.map(model=>[model.name,model.count]),
    [
      ["Deathshroud Champion",1],
      ["Deathshroud Terminator",2]
    ]
  );

  const crawlers=resolution.reports.filter(report=>report.catalogueUnitName==="Plagueburst Crawler");
  assert.equal(crawlers.length,2);
  assert.ok(crawlers.every(report=>report.ready));

  const plagueMarines=resolution.reports.find(report=>report.unit==="Marines de la Peste");
  assert.equal(plagueMarines.ready,false);
  assert.ok(unmatchedEquipmentNames(plagueMarines).includes("Bolter de la Peste"));
  assert.deepEqual(
    plagueMarines.models.map(model=>[model.name,model.count]),
    [
      ["Plague Champion",1],
      ["Plague Marine",9]
    ]
  );

  const blightlords=resolution.reports.find(report=>report.unit==="Terminators Rouillarques");
  assert.equal(blightlords.ready,false);
  assert.ok(unmatchedEquipmentNames(blightlords).length>0);
  assert.equal(
    blightlords.models
      .filter(model=>model.name==="Blightlord Terminator")
      .reduce((sum,model)=>sum+model.count,0),
    2
  );

  const sourceBlightlords = parsed.units.find(unit =>
    unit.name === "Terminators Rouillarques"
  );
  assert.ok(sourceBlightlords);
  assert.deepEqual(
    sourceBlightlords.equipmentItems
      .map(item => [item.name,item.count])
      .sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Arme de corps à corps",1],
      ["Combi-Bolter de la Peste",2],
      ["Gerbe-peste",1],
      ["Lame bubonique",1]
    ]
  );
  const sourceChampion = sourceBlightlords.modelEquipment.find(item =>
    item.modelName === "Champion Rouillarque"
  );
  assert.ok(sourceChampion);
  assert.deepEqual(
    sourceChampion.items.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [["Combi-Bolter de la Peste",1],["Lame bubonique",1]]
  );

  const cataloguePack = loadPack();
  const catalogueIndex = buildCatalogueEntryIndex([
    cataloguePack.rootCatalogue,
    ...(cataloguePack.catalogues || [])
  ]);
  const standardBlightlord = catalogueIndex.get("20da-b23f-ec1b-35a7");
  assert.equal(standardBlightlord?.name,"Blightlord Terminator");
  const wargear3 = standardBlightlord.selectionEntryGroups.find(group =>
    group.name === "Wargear 3"
  );
  assert.ok(wargear3);
  const compositeOptions = wargear3.selectionEntries.map(entry => ({
    name: entry.name,
    components: entry.entryLinks.map(link => link.name).sort()
  }));
  assert.deepEqual(
    compositeOptions,
    [
      { name:"Blight launcher, Bubotic blade", components:["Blight launcher","Bubotic blade"] },
      { name:"Bubotic blade, Combi-bolter", components:["Bubotic blade","Combi-bolter"] },
      { name:"Bubotic blade, Combi-weapon", components:["Bubotic blade","Combi-weapon"] },
      { name:"Bubotic blade, Plague spewer", components:["Bubotic blade","Plague spewer"] },
      { name:"Bubotic blade, Reaper autocannon", components:["Bubotic blade","Reaper autocannon"] },
      { name:"Close combat weapon, Plague spewer", components:["Close combat weapon","Plague spewer"] },
      { name:"Flail of corruption", components:["Flail of corruption"] }
    ]
  );
  assert.equal(
    wargear3.constraints.find(constraint => constraint.type === "min")?.value,
    1
  );
  assert.equal(
    wargear3.constraints.find(constraint => constraint.type === "max")?.value,
    1
  );
  // The source requires two standard-model Wargear 3 selections. Its two
  // Combi-bolters can only come from two "Bubotic blade, Combi-bolter"
  // selections, which would also require two standard-model Bubotic blades.
  // The ALN aggregate provides only one standard-model Bubotic blade, while
  // the other model's Plague spewer + close combat weapon is a different
  // parent option and cannot also supply a Combi-bolter.
  const combiBolterComposite = compositeOptions.find(option =>
    option.name === "Bubotic blade, Combi-bolter"
  );
  assert.deepEqual(
    combiBolterComposite?.components,
    ["Bubotic blade","Combi-bolter"]
  );
  assert.equal(
    compositeOptions.filter(option =>
      option.components.includes("Combi-bolter")
    ).length,
    1
  );
  assert.equal(
    sourceBlightlords.equipmentItems.find(item =>
      item.name === "Combi-Bolter de la Peste"
    )?.count,
    2
  );
  assert.equal(
    sourceBlightlords.equipmentItems.find(item =>
      item.name === "Lame bubonique"
    )?.count,
    1
  );
  assert.ok(compositeOptions.some(option =>
    option.name === "Close combat weapon, Plague spewer"
  ));
});


test("Dylschen Death Guard Test v11 rejects its 18-card roster but serializes eleven verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.ok(Number.isFinite(parsed.points));
  assert.equal(parsed.units.length, 18);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 7);

  await verifyDeathGuardRosz({
    parsed,
    pack,
    resolution,
    expectedReady: 11,
    fullRosterReady: false
  });
});

test("Death Guard second V11 roster exports all sixteen fully resolved cards", async () => {
  const parsed = extractAlnListJson(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "aln-death-guard-second-v11.html"),
      "utf8"
    )
  );
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.units.length, 16);
  assert.equal(resolution.reports.length, 16);
  assert.equal(resolution.ready, true);
  assert.ok(resolution.reports.every(report => report.ready));

  await verifyDeathGuardRosz({
    parsed,
    pack,
    resolution,
    expectedReady: 16,
    fullRosterReady: true
  });
});

test("Death Guard Mortar et Ions roster rejects thirteen cards but serializes ten verified selections", async () => {
  const parsed = extractAlnListJson(
    fs.readFileSync(
      path.join(__dirname, "fixtures", "aln-death-guard-mortar-ions.html"),
      "utf8"
    )
  );
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.units.length, 13);
  assert.equal(resolution.reports.length, 13);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 3);

  await verifyDeathGuardRosz({
    parsed,
    pack,
    resolution,
    expectedReady: 10,
    fullRosterReady: false
  });
});
