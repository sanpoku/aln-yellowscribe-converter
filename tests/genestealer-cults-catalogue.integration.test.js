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
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const GSC = path.join(FIXTURES, "genestealer-cults-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-genestealer-cults-bio-tibs.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(GSC, "Genestealer Cults.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(GSC, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(GSC, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Genestealer Cults ALN Bio roster preserves its 2,000-point, 102-model footer totals", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 102);
  assert.equal(parsed.units.length, 23); // Includes seven attached character/support rows; ALN footer counts 16 independent units.
  assert.equal(resolveFactionCatalogue("Genestealer Cults", parsed.units).id, "genestealer-cults");
});

test("public Genestealer Cults ALN Bio roster resolves against the pinned faction catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Genestealer Cults");
  assert.equal(pack.rootCatalogue.id, "3bdf-a114-5035-c6ac");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name),
    ["Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, parsed.units.length);
  assert.equal(resolution.ready, false);

  const factionAliases = getDefaultFactionAliases(pack.rootCatalogue.name);
  assert.deepEqual(
    factionAliases.units.Benefictus.equipmentProfileAliases["Cascade psionique"],
    [
      "Cascade psionique - Feu sorcier",
      "Cascade psionique - Feu sorcier focalisé"
    ]
  );

  const jackalSource = parsed.units.find(unit => unit.name === "Chacals Atalans");
  assert.ok(jackalSource);
  assert.equal(jackalSource.models,5);
  assert.deepEqual(
    jackalSource.modelBreakdown.map(row => ({name:row.name,count:row.count})),
    [
      {name:"Chacals Atalans",count:4},
      {name:"Wolfquad Atalan",count:1}
    ]
  );
  assert.equal(jackalSource.modelEquipment.length,1);
  assert.equal(jackalSource.modelEquipment[0].modelName,"Wolfquad Atalan");
  assert.deepEqual(
    jackalSource.modelEquipment[0].items.map(item => item.name),
    ["Arme de poing d'Atalan","Mitrailleuse","Arme de corps à corps"]
  );

  const jackalReport = resolution.reports.find(report => report.unit === "Chacals Atalans");
  assert.ok(jackalReport);
  assert.equal(jackalReport.matched,true);
  assert.equal(jackalReport.ready,false);
  assert.equal(jackalReport.catalogueUnitName,"Atalan Jackals");
  const jackalModels = new Map(jackalReport.models.map(model => [model.name,model.count]));
  assert.equal(jackalModels.get("Atalan Jackal"),4);
  assert.equal(jackalModels.get("Atalan Wolfquad"),1);
  const wolfquad = jackalReport.models.find(model => model.name === "Atalan Wolfquad");
  assert.ok(wolfquad.equipment.some(item => item.name === "Heavy stubber"),
    "the catalogue default remains visible in diagnostics, but the explicit profile block keeps the card non-exportable");
  assert.ok(wolfquad.equipment.some(item => item.name === "Atalan small arms"));
  assert.ok(wolfquad.equipment.some(item => item.name === "Close combat weapon"));
  const heavyStubberConflict = jackalReport.issues.find(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail => detail.name === "Mitrailleuse")
  );
  assert.ok(heavyStubberConflict);
  const heavyStubberDetail = heavyStubberConflict.details.find(detail =>
    detail.name === "Mitrailleuse"
  );
  assert.equal(heavyStubberDetail.reason,
    "ALN lists Rapid Fire 3 but omits the catalogue Heavy stubber's Assault keyword."
  );
  assert.deepEqual(heavyStubberDetail.candidateOptionNames,["Heavy stubber"]);

  const acolyteFlamersSource = parsed.units.find(unit =>
    unit.name === "Hybrides Acolytes avec lance-flammes légers"
  );
  const acolyteAutopistolsSource = parsed.units.find(unit =>
    unit.name === "Hybrides Acolytes avec pistolets mitrailleurs"
  );
  assert.ok(acolyteFlamersSource);
  assert.ok(acolyteAutopistolsSource);
  for (const source of [acolyteFlamersSource,acolyteAutopistolsSource]) {
    assert.equal(source.models,5);
    assert.deepEqual(
      source.modelBreakdown.map(row => ({name:row.name,count:row.count})),
      [
        {name:"Acolyte Leader",count:1},
        {name:source.name,count:4}
      ]
    );
    assert.equal(source.modelEquipment.length,1);
    assert.equal(source.modelEquipment[0].modelName,"Acolyte Leader");
  }
  assert.deepEqual(
    acolyteFlamersSource.modelEquipment[0].items.map(item=>item.name),
    ["Lance-flammes léger","Bio-armes de Leader"]
  );
  assert.deepEqual(
    acolyteAutopistolsSource.modelEquipment[0].items.map(item=>item.name),
    ["Pistolet Mitrailleur","Griffes et poignard de Cultiste"]
  );
  const autopistolSourceCounts = new Map(
    acolyteAutopistolsSource.equipmentItems.map(item=>[item.name,Number(item.count)])
  );
  assert.equal(autopistolSourceCounts.get("Pistolet Mitrailleur"),4);
  assert.equal(autopistolSourceCounts.get("Griffes et poignard de Cultiste"),4);
  assert.equal(autopistolSourceCounts.get("Icône du Culte"),1);

  const flamerReport = resolution.reports.find(report =>
    report.unit === "Hybrides Acolytes avec lance-flammes légers"
  );
  const autopistolReport = resolution.reports.find(report =>
    report.unit === "Hybrides Acolytes avec pistolets mitrailleurs"
  );
  assert.ok(flamerReport);
  assert.ok(autopistolReport);
  assert.equal(flamerReport.matched,true);
  assert.equal(flamerReport.ready,true,JSON.stringify(flamerReport.issues,null,2));
  assert.equal(flamerReport.models.reduce((sum,model)=>sum+model.count,0),5);
  assert.equal(
    flamerReport.models.find(model=>model.name==="Acolyte Leader")?.count,
    1
  );
  assert.equal(
    flamerReport.models.filter(model=>model.name==="Acolyte Hybrid")
      .reduce((sum,model)=>sum+model.count,0),
    4
  );
  const flamerLeader = flamerReport.models.find(model=>model.name==="Acolyte Leader");
  assert.ok(flamerLeader.equipment.some(item=>item.name==="Hand flamer"));
  assert.ok(flamerLeader.equipment.some(item=>item.name==="Leader's cult weapons"));

  assert.equal(autopistolReport.matched,true);
  assert.equal(
    autopistolReport.models.reduce((sum,model)=>sum+model.count,0),
    5
  );
  assert.equal(autopistolReport.ready,true,JSON.stringify(autopistolReport.issues,null,2));
  const autopistolLeader = autopistolReport.models.find(model=>model.name==="Acolyte Leader");
  const autopistolHybrids = autopistolReport.models.filter(model=>model.name==="Acolyte Hybrid");
  assert.equal(autopistolLeader?.count,1);
  assert.ok(autopistolLeader.equipment.some(item=>item.name==="Autopistol"));
  assert.ok(autopistolLeader.equipment.some(item=>item.name==="Cult claws and knife"));
  assert.equal(autopistolHybrids.reduce((sum,model)=>sum+model.count,0),4);
  const autopistolBearers = autopistolHybrids.filter(model=>
    model.equipment.some(item=>item.name==="Autopistol")
  );
  const iconBearers = autopistolHybrids.filter(model=>
    model.equipment.some(item=>item.name==="Cult Icon")
  );
  assert.equal(autopistolBearers.reduce((sum,model)=>sum+model.count,0),3);
  assert.equal(iconBearers.reduce((sum,model)=>sum+model.count,0),1);
  assert.ok(autopistolHybrids.every(model=>
    model.equipment.some(item=>item.name==="Cult claws and knife")
  ));

  for (const setting of [false,true]) {
    const alternative = resolveAlnCatalogueUnits(parsed,pack,{
      units:{
        "Hybrides Acolytes avec pistolets mitrailleurs":{
          unitEquipmentCountsIncludeNamedModels:setting
        }
      }
    });
    const report = alternative.reports.find(item=>
      item.unit==="Hybrides Acolytes avec pistolets mitrailleurs"
    );
    assert.ok(report);
    assert.equal(report.ready,false,
      "subtracting none or all named equipment cannot account for the source's 3 Autopistol / 4 claws / 1 Icon bundle counts");
  }

  const purestrainReports = resolution.reports.filter(report =>
    report.unit === "Genestealers Pure-souche"
  );
  assert.equal(purestrainReports.length,2);
  assert.deepEqual(
    purestrainReports.map(report => report.models.reduce((sum,model)=>sum+model.count,0)),
    [10,5]
  );
  assert.ok(purestrainReports.every(report => {
    const model = report.models.find(entry=>entry.name==="Purestrain Genestealer");
    const profileConflict = report.issues.find(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details?.some(detail=>detail.name==="Griffes et Serres de Cultiste")
    );
    const detail = profileConflict?.details.find(item =>
      item.name === "Griffes et Serres de Cultiste"
    );
    return report.matched === true &&
      report.ready === false &&
      report.catalogueUnitName === "Purestrain Genestealers" &&
      report.models.length === 1 &&
      Number(model?.count) > 0 &&
      model?.equipment.some(item=>item.name==="Cult claws and talons") &&
      detail?.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail?.candidateOptionNames?.includes("Cult claws and talons");
  }),JSON.stringify(purestrainReports,null,2));

  const metamorphSources = parsed.units.filter(unit =>
    unit.name === "Hybrides Métamorphes"
  );
  assert.equal(metamorphSources.length,3);
  assert.ok(metamorphSources.every(source => {
    const leader = source.modelBreakdown.find(row=>row.name==="Leader Métamorphe");
    const hybrids = source.modelBreakdown.find(row=>row.name==="Hybrides Métamorphes");
    return source.models === 10 &&
      leader?.count === 1 &&
      hybrids?.count === 9 &&
      source.modelEquipment.length === 1 &&
      source.modelEquipment[0].modelName === "Leader Métamorphe" &&
      source.modelEquipment[0].items.map(item=>item.name).includes("Lance-flammes léger") &&
      source.modelEquipment[0].items.map(item=>item.name).includes("Bio-armes de Leader");
  }));

  const metamorphReports = resolution.reports.filter(report =>
    report.unit === "Hybrides Métamorphes"
  );
  assert.equal(metamorphReports.length,3);
  assert.ok(metamorphReports.every(report => {
    const leader = report.models.find(model=>model.name==="Metamorph Leader");
    const hybrids = report.models.filter(model=>model.name==="Hybrid Metamorph");
    const hybridCount = hybrids.reduce((sum,model)=>sum+model.count,0);
    const iconBearer = hybrids.find(model=>
      model.equipment.some(item=>item.name==="Cult Icon")
    );
    const handFlamerBearers = hybrids.filter(model=>
      model.equipment.some(item=>item.name==="Hand flamer")
    );
    const mutationCount = hybrids.reduce((sum,model)=>
      sum + (model.equipment.find(item=>item.name==="Metamorph mutations")?.count || 0),0
    );
    return report.matched === true &&
      report.ready === true &&
      report.catalogueUnitName === "Hybrid Metamorphs" &&
      report.models.reduce((sum,model)=>sum+model.count,0) === 10 &&
      leader?.count === 1 &&
      hybridCount === 9 &&
      leader.equipment.some(item=>item.name==="Hand flamer") &&
      leader.equipment.some(item=>item.name==="Leader's cult weapons") &&
      iconBearer?.count === 1 &&
      handFlamerBearers.reduce((sum,model)=>sum+model.count,0) === 8 &&
      mutationCount === 9;
  }),JSON.stringify(metamorphReports,null,2));

  const benefictusReports = resolution.reports.filter(report => report.unit === "Benefictus");
  assert.equal(benefictusReports.length, 3);
  assert.ok(benefictusReports.every(report => {
    const psychicCascade = report.models?.[0]?.equipment?.some(
      item => item.name === "Psionic Cascade"
    );
    const meleeConflict = report.issues?.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details?.some(detail => detail.name === "Arme de corps à corps")
    );
    return report.ready === false && psychicCascade && meleeConflict;
  }), "each Benefictus must retain the two-mode psychic cascade and remain blocked by its conflicting melee profile");

  const biophagusReports = resolution.reports.filter(report=>report.unit==="Biophagus");
  assert.equal(biophagusReports.length,3);
  assert.ok(biophagusReports.every(report =>
    report.matched === true &&
    report.ready === false &&
    report.issues.some(issue=>
      issue.code === "unmatched_equipment" &&
      issue.details?.some(detail=>
        detail.name === "Pistolet Mitrailleur" &&
        detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
        detail.candidateOptionNames?.includes("Autopistol")
      )
    )
  ),JSON.stringify(biophagusReports.map(report=>report.issues),null,2));
  const sourceBiophagus = parsed.units.find(unit=>unit.name==="Biophagus");
  const sourceBiophagusPistol = sourceBiophagus.weapons.find(weapon=>
    weapon.name==="Pistolet Mitrailleur"
  );
  assert.equal(sourceBiophagusPistol.BSWS,"4+");

  const patriarchReport = resolution.reports.find(report=>report.unit==="Patriarche");
  assert.ok(patriarchReport);
  assert.equal(patriarchReport.matched,true);
  assert.equal(patriarchReport.ready,false);
  const patriarchConflict = patriarchReport.issues.find(issue=>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail=>detail.name==="Serres de Patriarche")
  );
  assert.ok(patriarchConflict,JSON.stringify(patriarchReport.issues,null,2));
  const patriarchDetail = patriarchConflict.details.find(detail=>
    detail.name==="Serres de Patriarche"
  );
  assert.equal(patriarchDetail.reason,"ALN weapon profile conflicts with the named catalogue option");
  assert.ok(patriarchDetail.candidateOptionNames?.includes("Patriarch's claws"));
  const sourcePatriarch = parsed.units.find(unit=>unit.name==="Patriarche");
  const sourcePatriarchClaws = sourcePatriarch.weapons.find(weapon=>
    weapon.name==="Serres de Patriarche"
  );
  assert.deepEqual(
    [sourcePatriarchClaws.A,sourcePatriarchClaws.BSWS,sourcePatriarchClaws.S,
      sourcePatriarchClaws.AP,sourcePatriarchClaws.D],
    ["5","2+","6","-2","2"]
  );

  const sourceBenefictus = parsed.units.find(unit => unit.name === "Benefictus");
  const sourceMeleeWeapon = sourceBenefictus.weapons.find(
    weapon => weapon.name === "Arme de corps à corps"
  );
  assert.deepEqual(
    [sourceMeleeWeapon.A, sourceMeleeWeapon.BSWS, sourceMeleeWeapon.S, sourceMeleeWeapon.AP, sourceMeleeWeapon.D],
    ["1", "4+", "4", "0", "1"]
  );
  assert.equal(resolution.resolvedUnits.length, 8,
    "The verified subset contains three Goliath Trucks, both Acolyte loadouts and three Metamorph cards.");
  assert.ok(resolution.resolvedUnits.length < parsed.units.length);
});

test("Metamorph squad weapon modes and named Leader equipment remain profile-checked", () => {
  const parsed = JSON.parse(JSON.stringify(loadList()));
  const metamorph = parsed.units.find(unit=>unit.name==="Hybrides Métamorphes");
  assert.ok(metamorph);
  const strike = metamorph.weapons.find(weapon =>
    weapon.name === "Mutations métamorphes - Frappe"
  );
  assert.ok(strike);
  assert.equal(strike.S,"5");
  strike.S = "6";

  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const report = resolution.reports.find(item =>
    item.unit === "Hybrides Métamorphes" &&
    item.models.reduce((sum,model)=>sum+model.count,0) === 10
  );
  assert.ok(report);
  assert.equal(report.matched,true);
  assert.equal(report.ready,false);
  assert.ok(report.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail=>detail.name==="Mutations métamorphes")
  ),JSON.stringify(report.issues,null,2));
});

test("Purestrain Genestealers remain blocked by ALN Strength 4 versus catalogue Strength 6", () => {
  const parsed = JSON.parse(JSON.stringify(loadList()));
  const purestrains = parsed.units.filter(unit =>
    unit.name === "Genestealers Pure-souche"
  );
  assert.equal(purestrains.length,2);
  assert.ok(purestrains.every(unit =>
    unit.weapons.find(weapon=>weapon.name==="Griffes et Serres de Cultiste")?.S === "4"
  ));

  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const reports = resolution.reports.filter(item =>
    item.unit === "Genestealers Pure-souche"
  );
  assert.equal(reports.length,2);
  assert.ok(reports.every(report=>report.ready===false));
  assert.ok(reports.every(report=>report.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail =>
      detail.name==="Griffes et Serres de Cultiste" &&
      detail.reason==="ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Cult claws and talons")
    )
  )),JSON.stringify(reports.map(report=>report.issues),null,2));

  // The exact same cards become ready only in a fixture whose source
  // characteristic agrees with the pinned catalogue; the name alias alone
  // must never suppress the profile check.
  const corrected = JSON.parse(JSON.stringify(parsed));
  for (const unit of corrected.units.filter(item=>item.name==="Genestealers Pure-souche")) {
    unit.weapons.find(weapon=>weapon.name==="Griffes et Serres de Cultiste").S = "6";
  }
  const correctedResolution = resolveAlnCatalogueUnits(corrected,loadPack());
  const correctedReports = correctedResolution.reports.filter(report =>
    report.unit === "Genestealers Pure-souche"
  );
  assert.ok(correctedReports.every(report=>report.ready===true),
    JSON.stringify(correctedReports.map(report=>report.issues),null,2));
});

test("Atalan Jackals map the four standard models and the separately equipped Wolfquad", () => {
  const parsed = loadList();
  const pack = loadPack();
  const source = parsed.units.find(unit => unit.name === "Chacals Atalans");
  assert.ok(source);
  const mitrailleuse = source.weapons.find(weapon => weapon.name === "Mitrailleuse");
  assert.ok(mitrailleuse);
  assert.deepEqual(
    [mitrailleuse.Range,mitrailleuse.A,mitrailleuse.BSWS,mitrailleuse.S,mitrailleuse.AP,mitrailleuse.D],
    ["36","3","4+","4","0","1"]
  );

  const changed = JSON.parse(JSON.stringify(parsed));
  const changedJackal = changed.units.find(unit => unit.name === "Chacals Atalans");
  changedJackal.weapons.find(weapon => weapon.name === "Arme de poing d'Atalan").BSWS = "3+";
  const changedResolution = resolveAlnCatalogueUnits(changed,pack);
  const changedReport = changedResolution.reports.find(report =>
    report.unit === "Chacals Atalans"
  );
  assert.ok(changedReport);
  assert.equal(changedReport.ready,false);
  assert.ok(changedReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail => detail.name === "Arme de poing d'Atalan")
  ),"a numerical pistol-profile mismatch must also block the complete card");
});

test("Achilles Ridgerunner maps Flare launcher and Spotter but preserves Wargear 3 max-one blocker", () => {
  const parsed = loadList();
  const pack = loadPack();
  const source = parsed.units.find(unit=>unit.name==="Tout-terrain Achilles");
  assert.ok(source);
  const sourceEquipment = new Set(source.equipmentItems.map(item=>item.name));
  for (const name of [
    "Mitrailleuse jumelée",
    "Mortier Lourd",
    "Roues de tout-terrain",
    "Lance-leurres",
    "Scrutateur"
  ]) assert.ok(sourceEquipment.has(name),`source equipment contains ${name}`);

  const catalogueXml = fs.readFileSync(path.join(GSC,"Genestealer Cults.cat"),"utf8");
  const unitStart = catalogueXml.indexOf('<selectionEntry name="Achilles Ridgerunners"');
  assert.notEqual(unitStart,-1);
  const unitEnd = catalogueXml.indexOf("</selectionEntry>",unitStart);
  assert.notEqual(unitEnd,-1);
  const modelStart = catalogueXml.indexOf('<selectionEntry name="Achilles Ridgerunner"',unitStart);
  assert.notEqual(modelStart,-1);
  const groupStart = catalogueXml.indexOf('<selectionEntryGroup name="Wargear 3"',modelStart);
  assert.notEqual(groupStart,-1);
  const groupEnd = catalogueXml.indexOf("</selectionEntryGroup>",groupStart);
  assert.notEqual(groupEnd,-1);
  const groupXml = catalogueXml.slice(groupStart,groupEnd+"</selectionEntryGroup>".length);
  assert.match(groupXml,/<constraint[^>]*type="max"[^>]*value="1"/,
    "the pinned Wargear 3 group enforces at most one equipment option");
  const options = [...groupXml.matchAll(/<selectionEntry name="([^"]+)"[^>]*type="upgrade"/g)]
    .map(match=>match[1]);
  assert.deepEqual(options,["Flare launcher","Spotter","Survey Augur"]);

  const resolution = resolveAlnCatalogueUnits(parsed,pack);
  const report = resolution.reports.find(item=>item.unit==="Tout-terrain Achilles");
  assert.ok(report,JSON.stringify(resolution.reports.filter(item=>/Achilles/.test(item.unit)),null,2));
  assert.equal(report.matched,true);
  assert.equal(report.ready,false,
    "the ALN source asks for two equipment options that share a max-one catalogue group");
  assert.equal(report.catalogueUnitName,"Achilles Ridgerunners");
  assert.ok(report.issues.length>0,JSON.stringify(report,null,2));
  assert.ok(report.models.some(model=>
    model.name==="Achilles Ridgerunner" &&
    model.count===1 &&
    ["Heavy mortar","Twin heavy stubber","Armoured hull"]
      .every(name=>model.equipment.some(item=>item.name===name))
  ),JSON.stringify(report.models,null,2));
});

test("Neophyte Leader's ALN weapon combination conflicts with its exclusive catalogue Wargear 3 bundles", () => {
  const parsed = loadList();
  const pack = loadPack();
  const cards = parsed.units.filter(unit => unit.name === "Hybrides Neophytes");
  assert.equal(cards.length,3,"the three separate ten-model Neophyte cards must remain distinct");

  const expectedLeaderItems = [
    "Arme à feu d'hybride",
    "Pistolet Mitrailleur",
    "Arme énergétique"
  ];
  for (const card of cards) {
    assert.equal(card.models,10);
    assert.deepEqual(
      card.modelBreakdown.map(row => ({name:row.name,count:row.count})),
      [
        {name:"Neophyte Leader",count:1},
        {name:"Hybrides Neophytes",count:9}
      ]
    );
    assert.equal(card.modelEquipment.length,1);
    assert.equal(card.modelEquipment[0].modelName,"Neophyte Leader");
    assert.deepEqual(card.modelEquipment[0].items.map(item => item.name),expectedLeaderItems);
    const aggregateCounts = new Map(
      card.equipmentItems.map(item => [item.name,Number(item.count)])
    );
    assert.equal(aggregateCounts.get("Arme à feu d'hybride"),5);
    assert.equal(aggregateCounts.get("Pistolet Mitrailleur"),5);
    assert.equal(aggregateCounts.get("Arme de corps à corps"),9);
    assert.equal(aggregateCounts.get("Canon sismique"),1);
    assert.equal(aggregateCounts.get("Lance-grenades"),1);
    assert.equal(aggregateCounts.get("Laser minier"),1);
    assert.equal(aggregateCounts.get("Mitrailleuse"),1);
  }

  const catalogueXml = fs.readFileSync(path.join(GSC,"Genestealer Cults.cat"),"utf8");
  const unitStart = catalogueXml.indexOf('<selectionEntry name="Neophyte Hybrids"');
  assert.notEqual(unitStart,-1);
  const leaderStart = catalogueXml.indexOf('<selectionEntry name="Neophyte Leader"',unitStart);
  assert.notEqual(leaderStart,-1);
  const groupStart = catalogueXml.indexOf('<selectionEntryGroup name="Wargear 3"',leaderStart);
  assert.notEqual(groupStart,-1);
  const groupEnd = catalogueXml.indexOf("</selectionEntryGroup>",groupStart);
  assert.notEqual(groupEnd,-1);
  const groupXml = catalogueXml.slice(groupStart,groupEnd+"</selectionEntryGroup>".length);
  assert.match(groupXml,/<constraint[^>]*type="max" value="1"/);
  const parentBundles = [...groupXml.matchAll(
    /<selectionEntry name="([^"]+)"[^>]*type="upgrade"/g
  )].map(match=>match[1]);
  assert.deepEqual(parentBundles,[
    "Anointed pistol, Chainsword",
    "Anointed pistol, Power weapon",
    "Close combat weapon, Hybrid firearm"
  ]);
  assert.equal(
    parentBundles.some(bundle=>bundle.includes("Power weapon")&&bundle.includes("Hybrid firearm")),
    false,
    "the source Leader requests Hybrid firearm and Power weapon together, but no single Wargear 3 parent bundle contains both"
  );

  const resolution = resolveAlnCatalogueUnits(parsed,pack);
  const reports = resolution.reports.filter(report => report.unit === "Hybrides Neophytes");
  assert.equal(reports.length,3);
  assert.ok(reports.every(report=>report.ready===false),
    "the three repeated cards must remain blocked until the Leader's incompatible composite loadout is resolved");
  assert.equal(resolution.resolvedUnits.length,8,
    "the three Goliath Trucks, both Acolyte loadouts and three fully resolved Metamorph cards are verified");
});

test("Genestealer Cults ROSZ export rejects the full roster but preserves every verified selection", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 102);
  assert.equal(resolution.ready, false);
  assert.ok(resolution.resolvedUnits.length >= 3);
  assert.ok(resolution.resolvedUnits.length < resolution.reports.length);

  const readyReports = resolution.reports.filter(report => report.ready);
  const expectedNames = readyReports
    .map(report => report.catalogueUnitName)
    .sort();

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
  assert.equal(forces.attr("catalogueId"), "3bdf-a114-5035-c6ac");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.equal(exportedNames.length, resolution.resolvedUnits.length);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Goliath Truck").length, 3);
  assert.equal(exportedNames.filter(name => name === "Acolyte Hybrids with Hand Flamers").length,1);
  assert.equal(exportedNames.filter(name => name === "Acolyte Hybrids with Autopistols").length,1);
  assert.equal(exportedNames.filter(name => name === "Hybrid Metamorphs").length,3);
  assert.equal(exportedNames.filter(name => name === "Achilles Ridgerunners").length,0,
    "the Achilles card is excluded while Flare launcher and Spotter violate Wargear 3 max 1");
  assert.equal(exportedNames.includes("Purestrain Genestealers"),false,
    "both Purestrain squads remain excluded while their melee profile differs");
  assert.equal(exportedNames.includes("Atalan Jackals"),false);
  assert.equal(exportedNames.includes("Neophyte Hybrids"),false);
  assert.equal(exportedNames.includes("Achilles Ridgerunners"),false,
    "the two source-selected Wargear 3 options cannot be exported together");
});

