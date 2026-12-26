const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterXml,
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const { extractAlnListJson } = require("../converter");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const { buildCatalogueEntryIndex } = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const DRUKHARI = path.join(FIXTURES, "drukhari-11e");
const AELDARI = path.join(FIXTURES, "aeldari-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeDrukhariPack() {
  return parseCataloguePack({
    rootXml: readFixture(DRUKHARI, "Aeldari - Drukhari.cat"),
    libraryXmls: [
      readFixture(AELDARI, "Aeldari - Aeldari Library.cat")
    ],
    supplementalCatalogueXmls: [
      readFixture(AELDARI, "Aeldari - Craftworlds.cat")
    ],
    gameSystemXml: readFixture(AELDARI, "Warhammer 40,000.gst")
  });
}

function makeUnit(name, modelName, stats, equipmentItems, weapons, models = 1) {
  return {
    name,
    sourceName: name,
    models,
    modelBreakdown: [{ name: modelName, count: models, stats }],
    equipmentItems: equipmentItems.map(item => ({
      name: item.name,
      count: item.count ?? 1
    })),
    modelEquipment: [],
    weapons,
    enhancements: [],
    points: 0,
    isWarlord: false
  };
}

function weapon(name, Range, A, BSWS, S, AP, D) {
  return { name, Range, A, BSWS, S, AP, D };
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

function findReport(result, unitName) {
  const report = result.reports.find(item => item.unit === unitName);
  assert.ok(report, "Missing report for " + unitName);
  return report;
}

test("public Drukhari ALN list fixture preserves roster totals and named model compositions", () => {
  const { extractAlnListJson } = require("../converter");
  const parsed = extractAlnListJson(readFixture(FIXTURES, "aln-drukhari-2000pt-v11.html"));

  assert.match(parsed.title, /Drukhari\s*:\s*2000\s*v11/i);
  assert.equal(parsed.units.length, 20);
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 78);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Drukhari")));

  const kabalites = parsed.units.find(unit => unit.name === "Guerriers Kabalites");
  assert.ok(kabalites, "The public list should contain Kabalite Warriors.");
  assert.deepEqual(
    kabalites.modelBreakdown.map(model => [model.name.toLowerCase(), model.count]).sort(),
    [["guerriers kabalites", 9], ["sybarite", 1]]
  );
  assert.ok(kabalites.modelEquipment.some(item =>
    item.modelName === "Sybarite" &&
    item.items.some(equipment => equipment.name === "Pistolet disloqueur")
  ));

  const scourges = parsed.units.find(unit => unit.name === "Fléaux avec armes lourdes");
  assert.ok(scourges, "The public list should contain Scourges with Heavy Weapons.");
  assert.ok(scourges.modelEquipment.some(item => item.modelName === "Solarite"));

  const incubi = parsed.units.find(unit => unit.name === "Incubes");
  assert.ok(incubi, "The public list should contain Incubi.");
  assert.ok(incubi.modelEquipment.some(item => item.modelName === "Klaivex"));

  const cronos = parsed.units.find(unit => unit.name === "Cronos");
  assert.ok(cronos, "The public list should contain a Cronos unit.");
  assert.equal(cronos.models, 2);
  assert.deepEqual(
    cronos.equipmentItems
      .filter(item => ["Siphon mental", "Vortex mental", "Tentacules psychophages"].includes(item.name))
      .map(item => [item.name, item.count])
      .sort((a,b) => a[0].localeCompare(b[0])),
    [["Siphon mental", 2], ["Tentacules psychophages", 2], ["Vortex mental", 1]]
  );

  const catalogueResult = resolveAlnCatalogueUnits({ units: parsed.units }, makeDrukhariPack());
  const cronosReport = catalogueResult.reports.find(report => report.unit === "Cronos");
  assert.ok(cronosReport?.ready);
  assert.deepEqual(cronosReport.models.map(model => model.count).sort(), [1,1]);
  assert.ok(cronosReport.models.some(model =>
    model.equipment.some(item => item.name === "Spirit vortex") &&
    model.equipment.some(item => item.name === "Spirit syphon") &&
    model.equipment.some(item => item.name === "Spirit-leech tentacles")
  ), "Exactly one Cronos should receive the optional Spirit vortex.");
  assert.ok(cronosReport.models.some(model =>
    model.equipment.some(item => item.name === "None") &&
    model.equipment.some(item => item.name === "Spirit syphon") &&
    model.equipment.some(item => item.name === "Spirit-leech tentacles")
  ), "The second Cronos should keep the Wargear 1 default while receiving its required Wargear 2 pair.");
  assert.equal(catalogueResult.reports.length, parsed.units.length);
  const kabaliteReports = catalogueResult.reports.filter(report => report.unit === "Guerriers Kabalites");
  assert.equal(kabaliteReports.length, 4);
  assert.ok(kabaliteReports.every(report => !report.ready));
  assert.ok(kabaliteReports.every(report => report.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.modelName === "Sybarite" && detail.name === "Arme énergétique")
  )), "The pinned Sybarite catalogue has no Power weapon option; the ALN selection must remain blocked.");

  const incubiReports = catalogueResult.reports.filter(report => report.unit === "Incubes");
  assert.equal(incubiReports.length, 2);
  assert.equal(incubiReports.filter(report => report.ready).length, 1);
  assert.ok(incubiReports.some(report => report.issues.some(issue =>
    issue.code === "unit_level_catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("Wargear 3") && detail.includes("max 1"))
  )), "A second Incubi Shrine Token must violate the catalogue's max-one constraint.");
});

test("second public Drukhari ALN roster preserves Wyches, Wracks, Reavers and Hellion leaders", () => {
  const { extractAlnListJson } = require("../converter");
  const parsed = extractAlnListJson(readFixture(FIXTURES, "aln-drukhari-grioshka-2000pt-v11.html"));

  assert.match(parsed.title, /Drukhari\s*:\s*2000\s*v11/i);
  assert.equal(parsed.units.length, 23);
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 91);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Drukhari")));

  const wyches = parsed.units.filter(unit => unit.name === "Cérastes");
  assert.equal(wyches.length, 3);
  assert.ok(wyches.every(unit => unit.models === 10));
  assert.ok(wyches.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Hekatrix" && model.count === 1) &&
    unit.modelBreakdown.some(model => model.name === "Cérastes" && model.count === 9) &&
    unit.modelEquipment.some(item => item.modelName === "Hekatrix")
  ));

  const wracks = parsed.units.filter(unit => unit.name === "Gorgones");
  assert.deepEqual(wracks.map(unit => unit.models).sort((a,b) => a-b), [5,5,10]);
  assert.ok(wracks.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Acothyste" && model.count === 1) &&
    unit.modelEquipment.some(item => item.modelName === "Acothyste")
  ));

  const reavers = parsed.units.find(unit => unit.name === "Ecumeurs");
  assert.ok(reavers);
  assert.equal(reavers.models, 3);
  assert.ok(reavers.modelBreakdown.some(model => model.name === "Champion de l'Arène" && model.count === 1));
  assert.ok(reavers.modelEquipment.some(item => item.modelName === "Champion de l'Arène"));
  assert.deepEqual(
    reavers.equipmentItems
      .filter(item => ["Lance de feu", "Chapelets de caltrops"].includes(item.name))
      .map(item => [item.name, item.count])
      .sort((a,b) => a[0].localeCompare(b[0])),
    [["Chapelets de caltrops", 1], ["Lance de feu", 1]]
  );
  const reaverChampionBlock = reavers.modelEquipment.find(item =>
    item.modelName === "Champion de l'Arène"
  );
  assert.ok(reaverChampionBlock);
  assert.ok(reaverChampionBlock.items.every(item =>
    !["Lance de feu", "Chapelets de caltrops"].includes(item.name)
  ));

  const cataloguePack = makeDrukhariPack();
  const catalogueIndex = buildCatalogueEntryIndex([
    cataloguePack.rootCatalogue,
    ...(cataloguePack.catalogues || [])
  ]);
  const arenaChampionEntry = catalogueIndex.get("1158-a512-ebd1-f7c9");
  const regularReaverEntry = catalogueIndex.get("0287-e3fd-38d5-c34d");
  assert.equal(arenaChampionEntry?.name, "Arena Champion");
  assert.equal(regularReaverEntry?.name, "Reaver");
  for (const [modelName, modelEntry] of [
    ["Arena Champion", arenaChampionEntry],
    ["Reaver", regularReaverEntry]
  ]) {
    const selectableOptions = (modelEntry.selectionEntryGroups || [])
      .flatMap(group => group.selectionEntries || [])
      .map(entry => entry.name);
    assert.ok(selectableOptions.includes("Heat lance"), modelName + " must expose Heat lance.");
    assert.ok(selectableOptions.includes("Cluster caltrops"), modelName + " must expose Cluster caltrops.");
  }

  const hellions = parsed.units.filter(unit => unit.name === "Hellions");
  assert.equal(hellions.length, 2);
  assert.ok(hellions.every(unit =>
    unit.models === 5 &&
    unit.modelBreakdown.some(model => model.name === "Helliarch" && model.count === 1) &&
    unit.modelEquipment.some(item => item.modelName === "Helliarch")
  ));

  const parsedCronos = parsed.units.find(unit => unit.name === "Cronos");
  assert.ok(parsedCronos);
  assert.equal(parsedCronos.models, 2);
  assert.deepEqual(
    parsedCronos.equipmentItems
      .filter(item => ["Siphon mental", "Tentacules psychophages"].includes(item.name))
      .map(item => [item.name, item.count])
      .sort((a,b) => a[0].localeCompare(b[0])),
    [["Siphon mental", 2], ["Tentacules psychophages", 1]]
  );

  const catalogueResult = resolveAlnCatalogueUnits({ units: parsed.units }, makeDrukhariPack());
  assert.equal(catalogueResult.reports.length, parsed.units.length);
  assert.equal(catalogueResult.reports.filter(report => report.ready).length, 14);
  const cronosReport = catalogueResult.reports.find(report => report.unit === "Cronos");
  assert.ok(cronosReport && !cronosReport.ready);
  assert.ok(cronosReport.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail =>
      detail.reason?.includes("explicit child quantity conflicts with a required sibling")
    )
  ), "The second source lists only one Tentacules psychophages for two Cronos; do not infer a missing copy.");

  const wycheReports = catalogueResult.reports.filter(report => report.unit === "Cérastes");
  assert.equal(wycheReports.length, 3);
  assert.ok(wycheReports.every(report => !report.ready));
  assert.ok(wycheReports.every(report =>
    report.models.some(model => model.name === "Hekatrix" && model.count === 1) &&
    report.models.some(model => model.name === "Wych" && model.count === 9) &&
    !report.issues.some(issue => issue.code === "unresolved_models")
  ));
  assert.ok(wycheReports.every(report => report.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("Wargear 3"))
  )), "Wych weapon quantities must remain blocked when they do not form valid catalogue parent choices.");

  const wrackReports = catalogueResult.reports.filter(report => report.unit === "Gorgones");
  assert.equal(wrackReports.length, 3);
  assert.ok(wrackReports.every(report => report.ready), "All source-backed Wracks selections should resolve.");

  const reaverReport = catalogueResult.reports.find(report => report.unit === "Ecumeurs");
  assert.ok(reaverReport);
  assert.deepEqual(
    reaverReport.models.map(model => [model.name, model.count]),
    [["Arena Champion", 1], ["Reaver", 2]]
  );
  assert.ok(!reaverReport.ready);
  assert.ok(reaverReport.issues.some(issue => issue.code === "ambiguous_equipment"),
    "Heat lance and Cluster caltrops ownership must remain unresolved without model evidence.");
});

test("source-backed Drukhari entries resolve supported units and block ambiguous Hellion wargear", () => {
  const pack = makeDrukhariPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Drukhari");
  assert.equal(pack.rootCatalogue.id, "38de-521f-1ce0-44a0");

  const units = [
    makeUnit(
      "Dame Malys",
      "Dame Malys",
      { M:"7", T:"3", SV:"4+", W:"5", LD:"6+", OC:"2", InvSv:"4++" },
      [{ name:"Eventail Rasoir" }, { name:"Lame de la Dame" }],
      [
        weapon("Eventail Rasoir", "Mêlée", "6", "2+", "3", "0", "1"),
        weapon("Lame de la Dame", "Mêlée", "6", "2+", "5", "-3", "3")
      ]
    ),
    makeUnit(
      "Archonte",
      "Archonte",
      { M:"7", T:"3", SV:"4+", W:"4", LD:"6+", OC:"1", InvSv:"2++" },
      [
        { name:"Pistolet éclateur" },
        { name:"Lame dessicante" },
        { name:"Générateur d'Ombre" }
      ],
      [
        weapon("Pistolet éclateur", "12", "1", "2+", "2", "0", "1"),
        weapon("Lame dessicante", "Mêlée", "4", "2+", "3", "-2", "3")
      ]
    ),
    makeUnit(
      "Saccageur",
      "Saccageur",
      { M:"14", T:"8", SV:"4+", W:"10", LD:"7+", OC:"2", InvSv:"6++" },
      [{ name:"Lance de Ténèbres" }, { name:"Ailerons acérés" }],
      [
        weapon("Lance de Ténèbres", "36", "1", "3+", "12", "-3", "D6+2"),
        weapon("Ailerons acérés", "Mêlée", "D3+3", "4+", "6", "-1", "1")
      ]
    ),
    makeUnit(
      "Venom",
      "Venom",
      { M:"14", T:"6", SV:"4+", W:"6", LD:"7+", OC:"1", InvSv:"6++" },
      [{ name:"Canon éclateur", count:2 }, { name:"Ailerons acérés" }],
      [
        weapon("Canon éclateur", "36", "3", "3+", "3", "-1", "2"),
        weapon("Ailerons acérés", "Mêlée", "3", "4+", "5", "-1", "1")
      ]
    ),
    makeUnit(
      "Cronos",
      "Cronos",
      { M:"7", T:"7", SV:"3+", W:"7", LD:"7+", OC:"2", InvSv:"6++" },
      [
        { name:"Siphon mental", count:2 },
        { name:"Vortex mental", count:1 },
        { name:"Tentacules psychophages", count:2 }
      ],
      [
        weapon("Siphon mental", "12", "D6", "N/A", "5", "-1", "1"),
        weapon("Vortex mental", "18", "D6", "3+", "5", "-1", "1"),
        weapon("Tentacules psychophages", "Mêlée", "6", "3+", "5", "-1", "1")
      ],
      2
    ),
    makeUnit(
      "Mandragores",
      "Mandragores",
      { M:"8", T:"3", SV:"7+/5++", W:"1", LD:"7+", OC:"1" },
      [
        { name:"Ombreflamme", count:5 },
        { name:"Lame d'acier-miroir", count:5 }
      ],
      [
        weapon("Ombreflamme","18","2","3+","5","-1","1"),
        weapon("Lame d'acier-miroir","Mêlée","3","3+","5","-1","1")
      ],
      5
    ),
    makeUnit(
      "Ravageur",
      "Ravageur",
      { M:"14", T:"9", SV:"4+", W:"11", LD:"7+", OC:"3", InvSv:"6++" },
      [{ name:"Lance de Ténèbres", count:3 }, { name:"Ailerons acérés" }],
      [
        weapon("Lance de Ténèbres", "36", "1", "3+", "12", "-3", "D6+2"),
        weapon("Ailerons acérés", "Mêlée", "3", "4+", "6", "-1", "1")
      ]
    ),
    makeUnit(
      "Ravageur",
      "Ravageur",
      { M:"14", T:"9", SV:"4+", W:"11", LD:"7+", OC:"3", InvSv:"6++" },
      [{ name:"Canon désintégrateur", count:3 }, { name:"Ailerons acérés" }],
      [
        weapon("Canon désintégrateur", "36", "3", "3+", "6", "-3", "2"),
        weapon("Ailerons acérés", "Mêlée", "3", "4+", "6", "-1", "1")
      ]
    ),
    makeUnit(
      "Succube",
      "Succube",
      { M:"8", T:"3", SV:"6+/4++", W:"4", LD:"7+", OC:"1", InvSv:"4++" },
      [],
      []
    ),
    makeUnit(
      "Lelith Hesperax",
      "Lelith Hesperax",
      { M:"8", T:"3", SV:"6+/4++", W:"4", LD:"6+", OC:"1", InvSv:"4++" },
      [],
      []
    )
  ];

  const wyches=makeUnit(
    "Cérastes",
    "Cérastes",
    { M:"8",T:"3",SV:"6+/6++",W:"1",LD:"7+",OC:"2" },
    [],
    [
      weapon("Pistolet éclateur","12","1","3+","2","0","1"),
      weapon("Lame de Gladiatrice","Mêlée","5","3+","4","-2","1"),
      weapon("Pistolet disloqueur","6","1","3+","8","-4","D3"),
      weapon("Arme énergétique","Mêlée","5","3+","3","-2","1"),
      weapon("Lame d'Hekatarii","Mêlée","4","3+","3","-1","1")
    ],
    10
  );
  wyches.modelEquipment=[{
    modelName:"Hekatrix",
    equipment:"Pistolet disloqueur, Arme énergétique",
    items:[
      {name:"Pistolet disloqueur",count:1},
      {name:"Arme énergétique",count:1}
    ]
  }];
  units.push(wyches);

  // The Grioshka ALN card lists nine Splinter pistols, six Hekatarii blades
  // and three Gladiatorial weapons for nine regular Wyches. The pinned
  // catalogue offers either the linked Hekatarii blade + Splinter pistol
  // bundle or the separate Gladiatorial weapons option in one max-one group.
  // Keep the source counts visible, but do not guess which three models carry
  // which combination when the child quantities contradict the catalogue bundle.
  const wychesEquipmentConflict=resolveAlnCatalogueUnits({
    units:[{
      ...wyches,
      equipmentItems:[
        {name:"Pistolet éclateur",count:9},
        {name:"Lame d'Hekatarii",count:6},
        {name:"Lame de Gladiatrice",count:3}
      ]
    }]
  },makeDrukhariPack(),{
    units:{
      "Cérastes":{
        equipmentAliases:{
          "Pistolet éclateur":"Splinter pistol",
          "Lame d'Hekatarii":"Hekatarii blade",
          "Lame de Gladiatrice":"Gladiatorial weapons"
        },
        unitEquipmentAssignments:{
          "Pistolet éclateur":"Wych",
          "Lame d'Hekatarii":"Wych",
          "Lame de Gladiatrice":"Wych"
        }
      }
    }
  });
  assert.equal(wychesEquipmentConflict.ready,false);
  assert.equal(wychesEquipmentConflict.reports[0].ready,false);
  assert.ok(wychesEquipmentConflict.reports[0].issues.some(issue =>
    issue.code==="catalogue_constraints_or_warnings" ||
    issue.code==="ambiguous_equipment"
  ));

  const wracks=makeUnit(
    "Gorgones",
    "Gorgones",
    {M:"7",T:"4",SV:"5+/6++",W:"2",LD:"7+",OC:"2",InvSv:"6++"},
    [
      {name:"Fusil vitrificateur",count:1},
      {name:"Liquefactor",count:1},
      {name:"Ossefactor",count:1},
      {name:"Outils de torture jumelés",count:1},
      {name:"Outil de torture",count:3}
    ],
    [
      weapon("Fusil vitrificateur","36","1","3+","8","-2","3"),
      weapon("Liquefactor","12","D6","N/A","4","-1","1"),
      weapon("Ossefactor","24","1","3+","2","-2","2"),
      weapon("Outils de torture jumelés","Mêlée","2","3+","4","-1","1"),
      weapon("Outil de torture","Mêlée","2","3+","4","-1","1"),
      weapon("Pistolet hypodermique","12","1","3+","2","0","1"),
      weapon("Arme énergétique","Mêlée","3","3+","5","-2","1")
    ],
    5
  );
  wracks.modelEquipment=[{
    modelName:"Acothyst",
    equipment:"Pistolet hypodermique, Arme énergétique",
    items:[
      {name:"Pistolet hypodermique",count:1},
      {name:"Arme énergétique",count:1}
    ]
  }];
  units.push(wracks);

  const reavers=makeUnit(
    "Ecumeurs",
    "Ecumeurs",
    {M:"16",T:"4",SV:"4+/6++",W:"2",LD:"7+",OC:"2"},
    [],
    [
      weapon("Fusil éclateur","24","2","3+","2","0","1"),
      weapon("Pistolet éclateur","12","1","3+","2","0","1"),
      weapon("Lance de feu","18","1","3+","14","-4","D6"),
      weapon("Ailerons acérés","Mêlée","3","3+","4","-1","1")
    ],
    3
  );
  reavers.modelEquipment=[{
    modelName:"Champion de l'Arène",
    equipment:"Fusil éclateur, Pistolet éclateur, Ailerons acérés",
    items:[
      {name:"Fusil éclateur",count:1},
      {name:"Pistolet éclateur",count:1},
      {name:"Ailerons acérés",count:1}
    ]
  }];
  units.push(reavers);

  const reaversWithSourceGear={
    ...reavers,
    equipmentItems:[
      {name:"Fusil éclateur",count:2},
      {name:"Pistolet éclateur",count:2},
      {name:"Lance de feu",count:1},
      {name:"Ailerons acérés",count:2},
      {name:"Chapelets de caltrops",count:1}
    ]
  };
  const reaverGearResult=resolveAlnCatalogueUnits({
    units:[reaversWithSourceGear]
  },pack);
  assert.equal(reaverGearResult.ready,false);
  const reaverGearReport=findReport(reaverGearResult,"Ecumeurs");
  assert.equal(reaverGearReport.ready,false);
  for(const name of ["Lance de feu","Chapelets de caltrops"]){
    assert.ok(reaverGearReport.issues.some(issue =>
      issue.code==="ambiguous_equipment" &&
      issue.details.some(detail =>
        detail.name===name &&
        detail.candidateModelNames?.includes("Arena Champion") &&
        detail.candidateModelNames?.includes("Reaver")
      )
    ),"Expected unresolved model ownership for "+name);
  }

  const hellions=makeUnit(
    "Hellions",
    "Hellions",
    {M:"14",T:"4",SV:"4+/6++",W:"2",LD:"7+",OC:"1"},
    [],
    [],
    5
  );
  units.push(hellions);

  const hellionsWithSourceGear={
    ...hellions,
    equipmentItems:[
      {name:"Modules éclateurs",count:4},
      {name:"Vouge infernal",count:4}
    ],
    weapons:[
      weapon("Modules éclateurs","18","2","3+","2","0","1"),
      weapon("Vouge infernal","Mêlée","3","3+","4","-1","2"),
      weapon("Griffe étourdissante","Mêlée","4","3+","3","-1","1")
    ],
    modelEquipment:[{
      modelName:"Helliarch",
      equipment:"Modules éclateurs, Griffe étourdissante, Lance-grenades phantasme",
      items:[
        {name:"Modules éclateurs",count:1},
        {name:"Griffe étourdissante",count:1},
        {name:"Lance-grenades phantasme",count:1}
      ]
    }]
  };
  const hellionGearResult=resolveAlnCatalogueUnits({
    units:[hellionsWithSourceGear]
  },pack);
  assert.equal(hellionGearResult.ready,false);
  const hellionGearReport=findReport(hellionGearResult,"Hellions");
  assert.equal(hellionGearReport.ready,false);
  assert.deepEqual(
    hellionGearReport.models.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
    [["Helliarch",1],["Hellion",4]]
  );
  assert.ok(hellionGearReport.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail =>
      detail.sourceName === "Griffe étourdissante" &&
      detail.candidateEntryIds.length === 2
    )
  ));
  // The two candidate parents differ by whether the Helliarch also takes a Hellglaive;
  // the ALN per-model line does not identify that choice, so keep it blocked.

  const result = resolveAlnCatalogueUnits({ units }, pack);
  assert.equal(result.ready, false, JSON.stringify(result.reports.filter(report => !report.ready),null,2));
  assert.equal(result.resolvedUnits.length, units.length - 1);
  assert.equal(result.reports.length, units.length);
  const blockedReavers = findReport(result,"Ecumeurs");
  assert.equal(blockedReavers.ready,false);
  assert.ok(blockedReavers.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail =>
      detail.modelName === "Arena Champion" &&
      detail.name === "Ailerons acérés"
    )
  ));
  assert.ok(result.reports.filter(report => report.unit !== "Ecumeurs").every(report => report.ready));

  assert.deepEqual(equipmentNames(findReport(result, "Dame Malys")), [
    "Lady's Blade",
    "Razor fan"
  ]);
  assert.deepEqual(equipmentNames(findReport(result, "Archonte")), [
    "Huskblade",
    "Shadowfield",
    "Splinter pistol"
  ]);
  assert.deepEqual(equipmentNames(findReport(result,"Succube")),[
    "Archite glaive and agoniser"
  ]);
  assert.deepEqual(equipmentNames(findReport(result,"Lelith Hesperax")),[
    "Lelith's blades"
  ]);
  const wychesReport=findReport(result,"Cérastes");
  assert.deepEqual(wychesReport.models.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),[
    ["Hekatrix",1],
    ["Wych",9]
  ]);
  const hekatrix=wychesReport.models.find(model=>model.name==="Hekatrix");
  const regularWyches=wychesReport.models.find(model=>model.name==="Wych");
  assert.deepEqual(hekatrix.equipment.map(item=>item.name).sort(),[
    "Blast pistol","Power weapon"
  ]);
  assert.deepEqual(regularWyches.equipment.map(item=>item.name).sort(),[
    "Hekatarii blade","Splinter pistol"
  ]);

  const reaversReport=findReport(result,"Ecumeurs");
  assert.deepEqual(
    reaversReport.models.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
    [["Arena Champion",1],["Reaver",2]]
  );
  assert.deepEqual(
    reaversReport.models.find(model=>model.name==="Arena Champion").equipment.map(item=>item.name).sort(),
    ["Bladevanes","None","Splinter pistol","Splinter rifle"]
  );
  for (const reaver of reaversReport.models.filter(model=>model.name==="Reaver")) {
    assert.deepEqual(reaver.equipment.map(item=>item.name).sort(),[
      "Bladevanes","None","Splinter pistol","Splinter rifle"
    ]);
  }

  const hellionsReport=findReport(result,"Hellions");
  assert.deepEqual(
    hellionsReport.models.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),
    [["Helliarch",1],["Hellion",4]]
  );

  const wracksReport=findReport(result,"Gorgones");
  assert.deepEqual(wracksReport.models.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),[
    ["Acothyst",1],
    ["Wrack",1],
    ["Wrack",1],
    ["Wrack",1],
    ["Wrack",1]
  ]);
  assert.deepEqual(
    wracksReport.models.find(model=>model.name==="Acothyst").equipment.map(item=>item.name).sort(),
    ["Power weapon","Stinger pistol"]
  );
  const wrackLoadouts=wracksReport.models
    .filter(model=>model.name==="Wrack")
    .map(model=>model.equipment.map(item=>item.name).sort())
    .sort((a,b)=>a.join("|").localeCompare(b.join("|")));
  assert.deepEqual(wrackLoadouts,[
    ["Hexrifle","Torturer's tool"],
    ["Liquifier gun","Torturer's tool"],
    ["Ossefactor","Torturer's tool"],
    ["Twin torturer's tools"]
  ]);

  assert.deepEqual(wrackLoadouts,[
    ["Hexrifle","Torturer's tool"],
    ["Liquifier gun","Torturer's tool"],
    ["Ossefactor","Torturer's tool"],
    ["Twin torturer's tools"]
  ]);

  // The ten-model public ALN variant lists only the special weapon counts.
  // Required Torturer's tools are linked siblings in each composite catalogue
  // choice. The pinned catalogue conditionally raises each special-weapon
  // unit cap from one to two when the squad contains at least ten models.
  const tenWracks = {
    ...wracks,
    models:10,
    modelBreakdown:wracks.modelBreakdown.map(row=>({...row,count:10})),
    equipmentItems:[
      {name:"Fusil vitrificateur",count:2},
      {name:"Liquefactor",count:2},
      {name:"Ossefactor",count:2},
      {name:"Outils de torture jumelés",count:3}
    ],
    points:110
  };
  const tenWracksResult=resolveAlnCatalogueUnits({
    units:[tenWracks]
  },makeDrukhariPack());
  assert.equal(tenWracksResult.ready,true,JSON.stringify(tenWracksResult.reports,null,2));
  const tenWracksReport=findReport(tenWracksResult,"Gorgones");
  assert.equal(tenWracksReport.ready,true);
  assert.equal(tenWracksReport.issues.some(issue =>
    issue.code==="catalogue_constraints_or_warnings" &&
    issue.details.some(warning => warning.includes("unit equipment constraint max"))
  ),false);
  assert.equal(tenWracksReport.models.reduce((sum,model)=>sum+model.count,0),10);
  assert.deepEqual(
    tenWracksReport.models.filter(model=>model.name==="Wrack")
      .map(model=>[model.count,model.equipment.map(item=>item.name).sort()])
      .sort((a,b)=>a[0]-b[0] || a[1].join("|").localeCompare(b[1].join("|"))),
    [
      [2,["Hexrifle","Torturer's tool"]],
      [2,["Liquifier gun","Torturer's tool"]],
      [2,["Ossefactor","Torturer's tool"]],
      [3,["Twin torturer's tools"]]
    ]
  );
  const tenWrackEquipmentTotals=new Map();
  for(const model of tenWracksReport.models){
    for(const item of model.equipment){
      tenWrackEquipmentTotals.set(
        item.name,
        (tenWrackEquipmentTotals.get(item.name)||0)+item.count
      );
    }
  }
  assert.deepEqual([...tenWrackEquipmentTotals.entries()].sort((a,b)=>a[0].localeCompare(b[0])),[
    ["Hexrifle",2],
    ["Liquifier gun",2],
    ["Ossefactor",2],
    ["Power weapon",1],
    ["Stinger pistol",1],
    ["Torturer's tool",6],
    ["Twin torturer's tools",3]
  ]);

  // The public ALN list shows W6 for Haemonculus while the pinned catalogue
  // has W5. The translated name alone must not override that contradiction.
  const haemonculusSource = makeUnit(
    "Hémoncule",
    "Hémoncule",
    { M:"7",T:"4",SV:"5+/6++",W:"6",LD:"7+",OC:"1",InvSv:"6++" },
    [{name:"Pistolet hypodermique"},{name:"Outils et sécateur d’Hémoncule"}],
    [
      weapon("Pistolet hypodermique","12","1","2+","2","-1","D3"),
      weapon("Outils et sécateur d’Hémoncule","Mêlée","5","2+","3","-1","D3")
    ]
  );
  const catalogueEntryIndex = buildCatalogueEntryIndex([
    pack.rootCatalogue,
    ...(pack.catalogues || [])
  ]);
  const haemonculusCatalogue = catalogueEntryIndex.get("32ff-aec4-9669-c8a2");
  assert.equal(haemonculusCatalogue?.name, "Haemonculus");
  const haemonculusCatalogueProfile = haemonculusCatalogue.profiles.find(profile =>
    profile.name === "Haemonculus" && profile.typeName === "Unit"
  );
  assert.ok(haemonculusCatalogueProfile);
  assert.equal(haemonculusSource.modelBreakdown[0].stats.W, "6");
  assert.equal(haemonculusCatalogueProfile.characteristics.W, "5");

  const haemonculusMismatch=resolveAlnCatalogueUnits({
    units:[haemonculusSource]
  },pack);
  assert.equal(haemonculusMismatch.ready,false);
  assert.ok(haemonculusMismatch.reports[0].issues.some(issue =>
    issue.code==="unresolved_models"
  ));
  assert.deepEqual(equipmentNames(findReport(result, "Saccageur")), [
    "Bladevanes and chainsnares",
    "Dark lance"
  ]);
  const venomGear = findReport(result, "Venom").models[0].equipment
    .map(item => [item.name, item.count])
    .sort((a,b) => a[0].localeCompare(b[0]));
  assert.deepEqual(venomGear, [
    ["Bladevanes", 1],
    ["Splinter cannon", 2]
  ]);

  const ravagerReports = result.reports.filter(report => report.unit === "Ravageur");
  assert.equal(ravagerReports.length, 2);
  const lanceRavagerGear = ravagerReports.find(report =>
    report.models[0].equipment.some(item => item.name === "Dark lance")
  ).models[0].equipment;
  const disintegratorRavagerGear = ravagerReports.find(report =>
    report.models[0].equipment.some(item => item.name === "Disintegrator cannon")
  ).models[0].equipment;
  assert.equal(lanceRavagerGear.find(item => item.name === "Dark lance")?.count, 3);
  assert.equal(disintegratorRavagerGear.find(item => item.name === "Disintegrator cannon")?.count, 3);
  assert.equal(lanceRavagerGear.find(item => item.name === "Bladevanes")?.count, 1);
  assert.equal(disintegratorRavagerGear.find(item => item.name === "Bladevanes")?.count, 1);

  const mandrakes = findReport(result,"Mandragores");
  assert.deepEqual(mandrakes.models.map(model=>[model.name,model.count]).sort((a,b)=>a[0].localeCompare(b[0])),[
    ["Mandrake",4],
    ["Nightfiend",1]
  ]);
  assert.equal(mandrakes.models.reduce((sum,model)=>sum+model.count,0),5);
  for (const model of mandrakes.models) {
    assert.ok(model.equipment.some(item=>item.name==="Baleblast"));
    assert.ok(model.equipment.some(item=>item.name==="Glimmersteel blade"));
  }

  // Removing the per-model limits makes multiple splits possible. The
  // resolver must then preserve the unresolved model record rather than
  // inventing a Nightfiend/Mandrake ratio.
  const ambiguousPack = makeDrukhariPack();
  const mandrakeLink = ambiguousPack.rootCatalogue.entryLinks.find(link =>
    link.name === "Mandrakes"
  );
  const { findCatalogueEntry } = require("../catalogue-resolver");
  const mandrakeEntry = findCatalogueEntry(
    [ambiguousPack.rootCatalogue,...ambiguousPack.catalogues],
    mandrakeLink?.targetId
  );
  assert.ok(mandrakeEntry);
  const modelGroup = mandrakeEntry.selectionEntryGroups.find(group => group.name === "Models");
  const nightfiendEntry = modelGroup.selectionEntries.find(entry => entry.name === "Nightfiend");
  const mandrakeEntryModel = modelGroup.selectionEntries.find(entry => entry.name === "Mandrake");
  assert.ok(nightfiendEntry && mandrakeEntryModel);
  nightfiendEntry.constraints = [];
  mandrakeEntryModel.constraints = [];
  const ambiguousMandrakes = resolveAlnCatalogueUnits({
    units:[units.find(unit => unit.name === "Mandragores")]
  },ambiguousPack);
  assert.equal(ambiguousMandrakes.ready,false);
  assert.equal(ambiguousMandrakes.reports[0].ready,false);
  assert.ok(ambiguousMandrakes.reports[0].issues.some(issue =>
    issue.code === "unresolved_models"
  ));

  const cronos = findReport(result, "Cronos");
  assert.deepEqual(cronos.models.map(model => model.count).sort(), [1,1]);
  assert.ok(cronos.models.some(model =>
    model.equipment.some(item => item.name === "Spirit vortex") &&
    model.equipment.some(item => item.name === "Spirit syphon") &&
    model.equipment.some(item => item.name === "Spirit-leech tentacles")
  ));
  assert.ok(cronos.models.some(model =>
    model.equipment.some(item => item.name === "None") &&
    model.equipment.some(item => item.name === "Spirit syphon") &&
    model.equipment.some(item => item.name === "Spirit-leech tentacles")
  ));
});

test("Drukhari ALN Kabalite card preserves rifle defaults and blocks a mismatched Sybarite weapon profile", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <div class="card">
        <div class="nom"><span class="escouade">Guerriers Kabalites (10)</span></div>
        <div class="cout">110</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>7</td><td>3</td><td>4+/6++</td><td>1</td><td>7+</td><td>2</td><td class="libelle">Guerriers Kabalites</td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Fusil éclateur</td><td>24</td><td>2</td><td>3+</td><td>2</td><td>0</td><td>1</td><td>Anti-Infanterie 3+, Assaut</td></tr>
            <tr class="line"><td class="libelle">Canon éclateur</td><td>36</td><td>3</td><td>4+</td><td>3</td><td>-1</td><td>2</td><td>Anti-Infanterie 3+, Touches Soutenues 1, Lourd</td></tr>
            <tr class="line"><td class="libelle">Disloqueur</td><td>18</td><td>1</td><td>3+</td><td>8</td><td>-4</td><td>D6+1</td><td>Assaut</td></tr>
            <tr class="line"><td class="libelle">Lacérateur</td><td>18</td><td>D6</td><td>N/A</td><td>6</td><td>0</td><td>1</td><td>Assaut, Torrent</td></tr>
            <tr class="line"><td class="libelle">Lance de Ténèbres</td><td>36</td><td>1</td><td>4+</td><td>12</td><td>-3</td><td>D6+2</td><td>Lourd</td></tr>
            <tr class="line"><td class="libelle">Arme de corps à corps</td><td>Mêlée</td><td>2</td><td>3+</td><td>3</td><td>0</td><td>1</td><td></td></tr>
            <tr class="line"><td class="libelle">Pistolet disloqueur</td><td>6</td><td>1</td><td>3+</td><td>8</td><td>-3</td><td>D3</td><td>Pistolet</td></tr>
            <tr class="line"><td class="libelle">Arme énergétique</td><td>Mêlée</td><td>3</td><td>2+</td><td>3</td><td>-2</td><td>1</td><td>Anti-Infanterie 3+</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Fusil éclateur (4), Canon éclateur, Disloqueur, Lacérateur, Lance de Ténèbres, Arme de corps à corps (9)<br/>
          <i>Aptitudes</i> : Hommes de Main Cruels, Pillards Sadiques<br/>
          <i>Mots-clés</i> : Aeldari, Guerriers Kabalites, Infanterie, Kabale, Ligne<br/>
          <i>Mots-clés de faction</i> : Drukhari
          <div class="figs"><span class="libelle">Sybarite</span><i>Equipement</i> : Pistolet disloqueur, Arme énergétique, Lance-grenades phantasme</div>
        </div>
      </div>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length, 1);
  const unit = parsed.units[0];
  assert.equal(unit.name, "Guerriers Kabalites");
  assert.equal(unit.modelCompositionKnown, true);
  assert.deepEqual(unit.modelBreakdown.map(model => [model.name, model.count]), [
    ["Sybarite", 1],
    ["Guerriers Kabalites", 9]
  ]);
  assert.deepEqual(unit.equipmentItems, [
    { name:"Fusil éclateur", count:4 },
    { name:"Canon éclateur", count:1 },
    { name:"Disloqueur", count:1 },
    { name:"Lacérateur", count:1 },
    { name:"Lance de Ténèbres", count:1 },
    { name:"Arme de corps à corps", count:9 }
  ]);
  assert.equal(unit.modelEquipment.length, 1);
  assert.equal(unit.modelEquipment[0].modelName, "Sybarite");
  assert.deepEqual(unit.modelEquipment[0].items.map(item => item.name), [
    "Pistolet disloqueur",
    "Arme énergétique",
    "Lance-grenades phantasme"
  ]);

  const sourceSybaritePowerWeapon = unit.weapons.find(weapon => weapon.name === "Arme énergétique");
  assert.ok(sourceSybaritePowerWeapon);
  assert.deepEqual(
    {
      A: sourceSybaritePowerWeapon.A,
      WS: sourceSybaritePowerWeapon.BSWS,
      S: sourceSybaritePowerWeapon.S,
      AP: sourceSybaritePowerWeapon.AP,
      D: sourceSybaritePowerWeapon.D
    },
    { A: "3", WS: "2+", S: "3", AP: "-2", D: "1" }
  );

  const cataloguePack = makeDrukhariPack();
  const catalogueIndex = buildCatalogueEntryIndex([
    cataloguePack.rootCatalogue,
    ...(cataloguePack.catalogues || [])
  ]);
  const sybariteModel = catalogueIndex.get("e0c8-7993-c663-5c43");
  const sybaritePowerWeaponChoice = sybariteModel?.selectionEntryGroups
    .find(group => group.name === "Wargear 5")
    ?.selectionEntries.find(entry => entry.name === "Power weapon");
  assert.ok(sybaritePowerWeaponChoice, "Power weapon must be an actual Sybarite option.");
  const sybaritePowerWeaponLink = sybaritePowerWeaponChoice.entryLinks.find(link =>
    link.targetId === "5c0d-6701-70bb-3a38"
  );
  assert.ok(sybaritePowerWeaponLink);
  const catalogueSybaritePowerWeapon = catalogueIndex.get(sybaritePowerWeaponLink.targetId);
  assert.ok(catalogueSybaritePowerWeapon);
  const cataloguePowerWeaponProfile = catalogueSybaritePowerWeapon.profiles.find(profile =>
    profile.name === "Power weapon" && profile.typeName === "Melee Weapons"
  );
  assert.ok(cataloguePowerWeaponProfile);
  assert.deepEqual(
    {
      A: cataloguePowerWeaponProfile.characteristics.A,
      WS: cataloguePowerWeaponProfile.characteristics.WS,
      S: cataloguePowerWeaponProfile.characteristics.S,
      AP: cataloguePowerWeaponProfile.characteristics.AP,
      D: cataloguePowerWeaponProfile.characteristics.D
    },
    { A: "3", WS: "3+", S: "3", AP: "-2", D: "1" }
  );
  assert.notEqual(sourceSybaritePowerWeapon.BSWS, cataloguePowerWeaponProfile.characteristics.WS);

  const result = resolveAlnCatalogueUnits({ units: parsed.units }, makeDrukhariPack());
  assert.equal(result.ready, false, JSON.stringify(result.reports, null, 2));
  const report = findReport(result, "Guerriers Kabalites");
  assert.equal(report.ready, false);
  assert.equal(report.models.reduce((sum, model) => sum + model.count, 0), 10);
  assert.ok(report.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail =>
      detail.modelName === "Sybarite" && detail.name === "Arme énergétique"
    )
  ));

  const totals = new Map();
  for (const model of report.models) {
    for (const item of model.equipment) {
      totals.set(item.name, (totals.get(item.name) || 0) + item.count);
    }
  }
  assert.deepEqual([...totals.entries()].sort((a,b) => a[0].localeCompare(b[0])), [
    ["Blast pistol", 1],
    ["Blaster", 1],
    ["Close combat weapon", 10],
    ["Dark lance", 1],
    ["Phantasm Grenade Launcher", 1],
    ["Shredder", 1],
    ["Splinter cannon", 1],
    ["Splinter rifle", 5]
  ]);

  const scourgeHtml = `
    <html><body>
      <div class="card">
        <div class="nom"><span class="escouade">Fléaux avec armes lourdes (5)</span></div>
        <div class="cout">130</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>14</td><td>3</td><td>4+/5++</td><td>1</td><td>7+</td><td>1</td><td class="libelle">Fléaux avec armes lourdes</td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Lance de Ténèbres</td><td>36</td><td>1</td><td>4+</td><td>12</td><td>-3</td><td>D6+2</td><td>Lourd</td></tr>
            <tr class="line"><td class="libelle">Arme de corps à corps</td><td>Mêlée</td><td>2</td><td>3+</td><td>3</td><td>0</td><td>1</td><td></td></tr>
            <tr class="line"><td class="libelle">Pistolet disloqueur</td><td>6</td><td>1</td><td>3+</td><td>8</td><td>-3</td><td>D3</td><td>Pistolet</td></tr>
            <tr class="line"><td class="libelle">Arme énergétique</td><td>Mêlée</td><td>3</td><td>3+</td><td>3</td><td>-2</td><td>1</td><td>Anti-Infanterie 3+</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Lance de Ténèbres (4), Arme de corps à corps (4)<br/>
          <i>Aptitudes</i> : Evasion Aérienne, Frappe Ailée<br/>
          <i>Mots-clés</i> : Aeldari, Explosifs, Fléaux, Infanterie, Réacteur Dorsal, Vol<br/>
          <i>Mots-clés de faction</i> : Drukhari
          <div class="figs"><span class="libelle">Solarite</span><i>Equipement</i> : Pistolet disloqueur, Arme énergétique</div>
        </div>
      </div>
    </body></html>`;
  const parsedScourges = extractAlnListJson(scourgeHtml);
  assert.equal(parsedScourges.units.length, 1);
  const scourges = parsedScourges.units[0];
  assert.equal(scourges.modelCompositionKnown, true);
  assert.deepEqual(scourges.modelBreakdown.map(model => [model.name, model.count]), [
    ["Solarite", 1],
    ["Fléaux avec armes lourdes", 4]
  ]);
  assert.deepEqual(scourges.equipmentItems, [
    { name:"Lance de Ténèbres", count:4 },
    { name:"Arme de corps à corps", count:4 }
  ]);
  assert.equal(scourges.modelEquipment[0].modelName, "Solarite");

  const scourgeResult = resolveAlnCatalogueUnits(
    { units: parsedScourges.units },
    makeDrukhariPack()
  );
  assert.equal(scourgeResult.ready, true, JSON.stringify(scourgeResult.issues, null, 2));
  const scourgeReport = findReport(scourgeResult, "Fléaux avec armes lourdes");
  assert.equal(scourgeReport.models.reduce((sum, model) => sum + model.count, 0), 5);
  const scourgeTotals = new Map();
  for (const model of scourgeReport.models) {
    for (const item of model.equipment) {
      scourgeTotals.set(item.name, (scourgeTotals.get(item.name) || 0) + item.count);
    }
  }
  assert.equal(scourgeTotals.get("Dark lance"), 4);
  assert.equal(scourgeTotals.get("Close combat weapon"), 5);
  assert.equal(scourgeTotals.get("Blast pistol"), 1);
  assert.equal(scourgeTotals.get("Power weapon"), 1);

  const incubiUnit = {
    name:"Incubes",
    sourceName:"Incubes",
    models:5,
    modelBreakdown:[
      {
        name:"Incubi",
        count:4,
        stats:{M:"7",T:"3",SV:"3+/5++",W:"1",LD:"6+",OC:"1"}
      },
      {
        name:"Klaivex",
        count:1,
        stats:{M:"7",T:"3",SV:"3+/5++",W:"2",LD:"6+",OC:"1"}
      }
    ],
    equipmentItems:[
      {name:"Klaive",count:4},
      {name:"Pion de Temple Incube",count:1}
    ],
    modelEquipment:[{
      modelName:"Klaivex",
      items:[{name:"Demiklaives",count:1}]
    }],
    weapons:[
      weapon("Klaive","Mêlée","3","3+","5","-2","2"),
      weapon("Demiklaives - lame unique","Mêlée","4","3+","5","-2","2"),
      weapon("Demiklaives - lames jumelles","Mêlée","6","3+","4","-2","1")
    ],
    enhancements:[],
    points:90,
    isWarlord:false
  };
  const incubiResult = resolveAlnCatalogueUnits(
    {units:[incubiUnit]},
    makeDrukhariPack()
  );
  assert.equal(incubiResult.ready,true,JSON.stringify(incubiResult.issues,null,2));
  const incubiReport = findReport(incubiResult,"Incubes");
  assert.deepEqual(incubiReport.models.map(model => [model.name,model.count]),[
    ["Incubi",4],
    ["Klaivex",1]
  ]);
  assert.deepEqual(incubiReport.unitEquipment.map(item => [item.name,item.count]),[
    ["Incubi Shrine Token",1]
  ]);
  assert.ok(incubiReport.models.find(model => model.name === "Klaivex")
    .equipment.some(item => item.name === "Demiklaives"));
  assert.ok(incubiReport.models.find(model => model.name === "Incubi")
    .equipment.some(item => item.name === "Klaive" && item.count === 4));
  assert.ok(incubiReport.models.every(model =>
    !model.equipment.some(item => item.name === "Incubi Shrine Token")
  ));

  const incubiPack = makeDrukhariPack();
  const incubiXml = buildResolvedRosterXml({
    pack:incubiPack,
    title:"Incubi unit-level option",
    units:incubiResult.resolvedUnits
  });
  const tokenIndex = incubiXml.indexOf('name="Incubi Shrine Token"');
  const firstModelIndex = incubiXml.indexOf('name="Klaivex"');
  assert.ok(tokenIndex >= 0);
  assert.ok(firstModelIndex > tokenIndex);
  assert.match(incubiXml,/name="Incubi Shrine Token"[^>]*number="1"[^>]*type="upgrade"/);

  const doubledTokenUnit = {
    ...incubiUnit,
    models:10,
    modelBreakdown:[
      {name:"Incubi",count:9,stats:{M:"7",T:"3",SV:"3+/5++",W:"1",LD:"6+",OC:"1"}},
      {name:"Klaivex",count:1,stats:{M:"7",T:"3",SV:"3+/5++",W:"2",LD:"6+",OC:"1"}}
    ],
    equipmentItems:[
      {name:"Klaive",count:9},
      {name:"Pion de Temple Incube",count:2}
    ],
    points:180
  };
  const doubledTokenResult = resolveAlnCatalogueUnits(
    {units:[doubledTokenUnit]},
    makeDrukhariPack()
  );
  assert.equal(doubledTokenResult.ready,false);
  const doubledTokenReport = findReport(doubledTokenResult,"Incubes");
  assert.equal(doubledTokenReport.ready,false);
  assert.ok(doubledTokenReport.issues.some(issue =>
    issue.code === "unit_level_catalogue_constraints_or_warnings" &&
    issue.details.some(detail =>
      detail.includes("Wargear 3") &&
      detail.includes("max 1") &&
      detail.includes("2 selections")
    )
  ));

  const defaultTokenUnit = {
    ...incubiUnit,
    equipmentItems:[{name:"Klaive",count:4}],
    modelEquipment:incubiUnit.modelEquipment,
    points:90
  };
  const defaultTokenResult = resolveAlnCatalogueUnits(
    {units:[defaultTokenUnit]},
    makeDrukhariPack()
  );
  assert.equal(defaultTokenResult.ready,true,JSON.stringify(defaultTokenResult.issues,null,2));
  const defaultTokenReport = findReport(defaultTokenResult,"Incubes");
  assert.deepEqual(defaultTokenReport.unitEquipment.map(item => [item.name,item.count]),[
    ["None",1]
  ]);
  const defaultTokenXml = buildResolvedRosterXml({
    pack:makeDrukhariPack(),
    title:"Incubi default unit-level option",
    units:defaultTokenResult.resolvedUnits
  });
  assert.match(defaultTokenXml,/name="None"[^>]*number="1"[^>]*type="upgrade"/);
});


test("Drukhari public rosters reject full ROSZ export but serialize their verified subsets", async () => {
  const cases = [
    {
      file: "aln-drukhari-2000pt-v11.html",
      expectedUnits: 20,
      expectedPoints: 1995,
      expectedReady: 15,
      label: "Narzalion"
    },
    {
      file: "aln-drukhari-grioshka-2000pt-v11.html",
      expectedUnits: 23,
      expectedPoints: 1995,
      expectedReady: 14,
      label: "Grioshka"
    }
  ];

  for (const candidate of cases) {
    const parsed = extractAlnListJson(
      readFixture(FIXTURES, candidate.file)
    );
    const pack = makeDrukhariPack();
    const resolution = resolveAlnCatalogueUnits(
      { units: parsed.units },
      pack
    );

    assert.equal(parsed.points, candidate.expectedPoints, candidate.label);
    assert.equal(parsed.units.length, candidate.expectedUnits, candidate.label);
    assert.equal(resolution.reports.length, candidate.expectedUnits, candidate.label);
    assert.equal(resolution.ready, false, candidate.label);
    assert.equal(
      resolution.reports.filter(report => report.ready).length,
      candidate.expectedReady,
      candidate.label
    );
    assert.equal(
      resolution.resolvedUnits.length,
      candidate.expectedReady,
      candidate.label
    );

    await assert.rejects(
      () => buildResolvedRosterArchiveFromResolution({
        resolution,
        pack,
        title: parsed.title
      }),
      /toutes les cartes ALN/,
      candidate.label + " full-list ROSZ export must remain blocked"
    );

    const archive = await buildResolvedRosterArchive({
      pack,
      title: parsed.title,
      units: resolution.resolvedUnits
    });
    assert.ok(Buffer.isBuffer(archive.buffer), candidate.label);
    assert.match(archive.filename, /\.rosz$/, candidate.label);

    const opened = await JSZip.loadAsync(archive.buffer);
    const files = Object.values(opened.files).filter(file => !file.dir);
    assert.equal(files.length, 1, candidate.label);
    assert.equal(
      files[0].name,
      archive.filename.replace(/\.rosz$/i, ".ros"),
      candidate.label
    );

    const xml = await files[0].async("string");
    assert.ok(
      xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
      candidate.label + " ROS document should have a valid XML declaration"
    );
    assert.match(xml, /battleScribeVersion="2\.03"/, candidate.label);
    assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/, candidate.label);

    const $ = cheerio.load(xml, { xmlMode: true });
    const forces = $("roster > forces > force");
    assert.equal(forces.length, 1, candidate.label);
    assert.equal(forces.attr("catalogueId"), pack.rootCatalogue.id, candidate.label);
    assert.equal(
      forces.attr("catalogueRevision"),
      String(pack.rootCatalogue.revision),
      candidate.label
    );

    const exportedNames = forces.children("selections").children("selection")
      .map((_, selection) => $(selection).attr("name"))
      .get()
      .sort();
    const expectedNames = resolution.reports
      .filter(report => report.ready)
      .map(report => report.catalogueUnitName)
      .sort();
    assert.equal(exportedNames.length, candidate.expectedReady, candidate.label);
    assert.deepEqual(exportedNames, expectedNames, candidate.label);
  }
});
