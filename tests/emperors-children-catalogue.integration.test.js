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
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries,
  unitProfileMatches
} = require("../catalogue-resolver");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const EC = path.join(FIXTURES, "emperors-children-11e");
const CSM = path.join(FIXTURES, "chaos-space-marines-11e");
const DAEMONS = path.join(FIXTURES, "chaos-daemons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makePack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(EC, "Chaos - Emperor's Children.cat"),
    libraryXmls: [
      readFixture(EC, "Chaos - Emperor's Children Library.cat"),
      readFixture(CSM, "Chaos - Chaos Space Marines Library.cat")
    ],
    supplementalCatalogueXmls: [
      readFixture(CSM, "Chaos - Chaos Space Marines.cat")
    ],
    gameSystemXml: readFixture(DAEMONS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function readRoster() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-emperors-children-980pt.html")
  );
}

function summarize(report) {
  return {
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName,
    matched: report.matched,
    ready: report.ready,
    models: (report.models || []).map(model => ({
      name: model.name,
      count: model.count,
      equipment: (model.equipment || []).map(item => [item.name, item.count])
    })),
    issues: (report.issues || []).map(issue => ({
      code: issue.code,
      details: issue.details || []
    }))
  };
}

test("Hardal Emperor's Children roster preserves nine cards, 30 models and exact 980-point footer", () => {
  const parsed = readRoster();
  assert.equal(parsed.points, 980);
  assert.equal(parsed.units.length, 9);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 30);
  const explicitlyTagged = parsed.units
    .filter(unit => unit.factionKeywords.includes("Emperor's Children"))
    .map(unit => unit.name);
  assert.deepEqual(explicitlyTagged, [
    "Infracteurs",
    "Seigneur Exultant",
    "Tourmenteurs",
    "Tourmenteurs",
    "Rhino du Chaos",
    "Marines du Vacarme",
    "Terminators du Chaos",
    "Seigneur Kakophoniste"
  ]);
  assert.ok(parsed.units.every(unit =>
    unit.factionKeywords.length === 0 ||
    unit.factionKeywords.includes("Emperor's Children")
  ));

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Infracteurs"), 1);
  assert.equal(count("Seigneur Exultant"), 1);
  assert.equal(count("Tourmenteurs"), 2);
  assert.equal(count("Rhino du Chaos"), 1);
  assert.equal(count("Marines du Vacarme"), 1);
  assert.equal(count("Terminators du Chaos"), 1);
  assert.equal(count("Seigneur Kakophoniste"), 1);
  assert.equal(count("Ferrocerberus"), 1);

  const infiltrators = parsed.units.find(unit => unit.name === "Infracteurs");
  assert.equal(infiltrators.models, 5);
  assert.ok(infiltrators.modelCompositionKnown);
  assert.ok(infiltrators.modelBreakdown.some(model =>
    model.name === "Obsessif" && model.count === 1
  ));

  const noise = parsed.units.find(unit => unit.name === "Marines du Vacarme");
  assert.equal(noise.models, 6);
  assert.ok(noise.modelCompositionKnown);
  assert.ok(noise.modelBreakdown.some(model =>
    model.name === "Discordant" && model.count === 1
  ));

  const terminators = parsed.units.find(unit => unit.name === "Terminators du Chaos");
  assert.equal(terminators.models, 5);
  assert.ok(terminators.modelCompositionKnown);
  assert.ok(terminators.modelBreakdown.some(model =>
    model.name === "Champion Terminator" && model.count === 1
  ));
});

test("Emperor's Children faction aliases are indexed by their normalized catalogue name", () => {
  const aliases = getDefaultFactionAliases("Chaos - Emperor's Children");
  assert.equal(aliases.unitAliases["Seigneur Exultant"], "Lord Exultant");
  assert.equal(aliases.unitAliases["Marines du Vacarme"], "Noise Marines");
  assert.equal(aliases.unitAliases["Terminators du Chaos"], "Chaos Terminators");
  assert.equal(aliases.unitAliases["Seigneur Kakophoniste"], "Lord Kakophonist");
});

test("Hardal Emperor's Children roster resolves against the pinned Emperor's Children catalogue", () => {
  const parsed = readRoster();
  const pack = makePack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(pack.rootCatalogue.name, "Chaos - Emperor's Children");
  assert.equal(resolution.reports.length, 9);
  assert.ok(
    resolution.reports.every(report => report.matched),
    JSON.stringify(resolution.reports.filter(report => !report.matched).map(summarize), null, 2)
  );

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.equal(readyReports.length, 2);
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    ["Ferrocerberus", "Infracteurs"].sort()
  );
  assert.equal(resolution.reports.filter(report => !report.ready).length, 7);

  const resolvedNames = new Map(resolution.reports.map(report => [
    report.unit,
    report.catalogueUnitName
  ]));
  assert.equal(resolvedNames.get("Seigneur Exultant"), "Lord Exultant");
  assert.equal(resolvedNames.get("Marines du Vacarme"), "Noise Marines");
  assert.equal(resolvedNames.get("Terminators du Chaos"), "Chaos Terminators");
  assert.equal(resolvedNames.get("Seigneur Kakophoniste"), "Lord Kakophonist");

  const infractors = resolution.reports.find(report => report.unit === "Infracteurs");
  assert.equal(infractors.ready, true);
  assert.deepEqual(infractors.issues, []);
  const infiltratorModels = infractors.models.map(model => [model.name, model.count]).sort();
  assert.deepEqual(
    infiltratorModels,
    [["Infractor", 1], ["Infractor", 3], ["Obsessionist", 1]].sort()
  );
  const infractorIcon = infractors.models.find(model =>
    model.name === "Infractor" && model.equipment.some(item => item.name === "Icon of Excess")
  );
  assert.ok(infractorIcon);
  assert.equal(infractorIcon.count, 1);

  const maulerfiend = resolution.reports.find(report => report.unit === "Ferrocerberus");
  assert.equal(maulerfiend.ready, true);
  assert.deepEqual(
    maulerfiend.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Magma cutters", "Maulerfiend fists"].sort()
  );

  const tormentors = resolution.reports.filter(report => report.unit === "Tourmenteurs");
  assert.equal(tormentors.length, 2);
  assert.ok(tormentors.every(report => !report.ready));
  assert.ok(tormentors.every(report =>
    report.issues.some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      issue.details?.some(detail =>
        String(detail).includes("multiple mutually exclusive equipment groups")
      )
    )
  ));

  const csmLibrary = readFixture(CSM, "Chaos - Chaos Space Marines Library.cat");
  const combiBolterProfiles = [...csmLibrary.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .map(match => {
      const name = match[1].match(/\bname="([^"]+)"/)?.[1] || "";
      const type = match[1].match(/\btypeName="([^"]+)"/)?.[1] || "";
      const stats = Object.fromEntries([
        ...match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
      ].map(item => [item[1], item[2].replace(/<[^>]*>/g, "").trim()]));
      return { name, type, stats };
    })
    .filter(profile => profile.name === "Combi-bolter" && profile.type === "Ranged Weapons");
  assert.ok(combiBolterProfiles.length > 0);
  assert.ok(combiBolterProfiles.every(profile =>
    profile.stats.S === "5" && profile.stats.AP === "-1"
  ));
  const rhinoSource = parsed.units.find(unit => unit.name === "Rhino du Chaos");
  const rhinoCombiBolter = rhinoSource.weapons.find(weapon => weapon.name === "Combi-Bolter");
  assert.equal(rhinoCombiBolter.S, "4");
  assert.equal(rhinoCombiBolter.AP, "0");
  const rhinoReport = resolution.reports.find(report => report.unit === "Rhino du Chaos");
  assert.equal(rhinoReport.ready, false);
  assert.ok(rhinoReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail => detail.name === "Combi-Bolter")
  ));

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue =>
      catalogue.id !== pack.rootCatalogue.id
    )
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  function sourceAndCatalogueProfiles(unitName, catalogueName) {
    const sourceUnit = parsed.units.find(unit => unit.name === unitName);
    assert.ok(sourceUnit);
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      catalogueName,
      sourceUnit,
      pack.topLevelCatalogues,
      entryIndex
    );
    assert.ok(entry, `Missing catalogue entry for ${catalogueName}`);
    const models = resolveModelEntries(entry.entryId, entry.target, catalogueContext, entryIndex);
    const profiles = models.flatMap(model =>
      model.matchingProfiles || model.profiles || []
    ).filter(profile => profile.typeName === "Unit");
    assert.ok(profiles.length > 0, `No Unit profiles for ${catalogueName}`);
    return { sourceUnit, profiles };
  }

  const exultant = sourceAndCatalogueProfiles("Seigneur Exultant", "Lord Exultant");
  assert.equal(exultant.sourceUnit.modelBreakdown[0].stats.T, "4");
  assert.ok(exultant.profiles.every(profile => profile.characteristics.T === "5"));
  assert.ok(exultant.sourceUnit.modelBreakdown.every(model =>
    !unitProfileMatches(model.stats, exultant.profiles)
  ));

  const noise = sourceAndCatalogueProfiles("Marines du Vacarme", "Noise Marines");
  assert.ok(noise.sourceUnit.modelBreakdown.every(model => model.stats.W === "2"));
  assert.ok(noise.profiles.every(profile => profile.characteristics.W === "3"));
  assert.ok(noise.sourceUnit.modelBreakdown.every(model =>
    !unitProfileMatches(model.stats, noise.profiles)
  ));

  const terminators = sourceAndCatalogueProfiles("Terminators du Chaos", "Chaos Terminators");
  assert.ok(terminators.sourceUnit.modelBreakdown.every(model => model.stats.T === "5"));
  assert.ok(terminators.profiles.every(profile => profile.characteristics.T === "6"));
  assert.ok(terminators.sourceUnit.modelBreakdown.every(model =>
    !unitProfileMatches(model.stats, terminators.profiles)
  ));

  const kakophonist = sourceAndCatalogueProfiles("Seigneur Kakophoniste", "Lord Kakophonist");
  assert.equal(kakophonist.sourceUnit.modelBreakdown[0].stats.T, "5");
  assert.ok(kakophonist.profiles.every(profile => profile.characteristics.T === "6"));
  assert.ok(kakophonist.sourceUnit.modelBreakdown.every(model =>
    !unitProfileMatches(model.stats, kakophonist.profiles)
  ));

  for (const [unitName, expectedCatalogueName] of [
    ["Seigneur Exultant", "Lord Exultant"],
    ["Marines du Vacarme", "Noise Marines"],
    ["Terminators du Chaos", "Chaos Terminators"],
    ["Seigneur Kakophoniste", "Lord Kakophonist"]
  ]) {
    const report = resolution.reports.find(item => item.unit === unitName);
    assert.equal(report.catalogueUnitName, expectedCatalogueName);
    assert.equal(report.ready, false);
    assert.ok(report.issues.some(issue => issue.code === "unresolved_models"));
  }

});

test("Emperor's Children ROSZ export rejects the full roster but serializes its two verified selections", async () => {
  const parsed = readRoster();
  const pack = makePack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 980);
  assert.equal(parsed.units.length, 9);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 30);
  assert.equal(resolution.reports.length, 9);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 2);
  assert.equal(resolution.resolvedUnits.length, 2);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 7);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.deepEqual(readyNames, ["Infractors", "Maulerfiend"].sort());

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
  assert.equal(forces.attr("catalogueId"), "03fe-a162-4c02-f07b");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedNames, ["Infractors", "Maulerfiend"].sort());
});



test("NearX source-derived five-model Tormentors resolve the Obsessionist separately from four standard models", async () => {
  const stats = {
    M:"7",
    T:"4",
    SV:"3+",
    W:"2",
    LD:"6+",
    OC:"2",
    InvSv:""
  };
  const card = {
    name:"Tourmenteurs",
    sourceName:"Tourmenteurs",
    models:5,
    modelCounts:[5],
    modelBreakdown:[
      {name:"Obsessif",count:1,stats:{...stats}},
      {name:"Tourmenteurs",count:4,stats:{...stats}}
    ],
    modelCompositionKnown:true,
    copies:1,
    stats:{...stats},
    weapons:[
      {name:"Bolter",Range:"24",A:"2",BSWS:"3+",S:"4",AP:"0",D:"1",Keywords:"Précision",weaponType:"ranged"},
      {name:"Arme de corps à corps",Range:"Mêlée",A:"3",BSWS:"3+",S:"4",AP:"0",D:"1",Keywords:"-",weaponType:"melee"},
      {name:"Pistolet bolter",Range:"12",A:"1",BSWS:"3+",S:"4",AP:"0",D:"1",Keywords:"Pistolet, Précision",weaponType:"ranged"},
      {name:"Epée énergétique",Range:"Mêlée",A:"4",BSWS:"3+",S:"5",AP:"-2",D:"1",Keywords:"-",weaponType:"melee"}
    ],
    abilities:[],
    equipment:["Bolter (4), Arme de corps à corps (4)"],
    equipmentItems:[
      {name:"Bolter",count:4},
      {name:"Arme de corps à corps",count:4}
    ],
    modelEquipment:[
      {
        modelName:"Obsessif",
        modelCount:1,
        equipment:"Pistolet bolter, Epée énergétique",
        items:[
          {name:"Pistolet bolter",count:1},
          {name:"Epée énergétique",count:1}
        ]
      }
    ],
    keywords:["Chaos","Grenades","Infanterie","Ligne","Slaanesh","Tourmenteurs"],
    factionKeywords:["Emperor's Children"],
    enhancements:[],
    warnings:[]
  };
  const source = {
    title:"NearX Emperor's Children Jan 2026 focused Tormentor source",
    points:null,
    units:[card],
    warnings:[]
  };
  const pack = makePack();
  const resolution = resolveAlnCatalogueUnits(source,pack);
  assert.equal(resolution.reports.length,1);
  const report = resolution.reports[0];
  assert.equal(report.catalogueUnitName,"Tormentors");
  assert.equal(report.matched,true);
  assert.equal(report.ready,true,JSON.stringify(summarize(report),null,2));
  assert.deepEqual(report.models.map(model => ({
    name:model.name,
    count:model.count,
    equipment:model.equipment.map(item => item.name).sort()
  })).sort((a,b)=>a.name.localeCompare(b.name)),[
    {
      name:"Obsessionist",
      count:1,
      equipment:["Bolt pistol","Power sword"]
    },
    {
      name:"Tormentor",
      count:4,
      equipment:["Boltgun","Close combat weapon"]
    }
  ].sort((a,b)=>a.name.localeCompare(b.name)));

  assert.equal(resolution.resolvedUnits.length,1);
  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title:source.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length,1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml,{xmlMode:true});
  const selections = $("roster > forces > force > selections > selection");
  assert.equal(selections.length,1);
  assert.equal(selections.attr("name"),"Tormentors");
  const modelSelections = selections.children("selections").children("selection");
  const exportedModels = modelSelections.toArray().map(model => ({
    name:$(model).attr("name"),
    count:Number($(model).attr("number") || 1),
    equipment:Object.fromEntries($(model).children("selections").children("selection").toArray().map(item => [
      $(item).attr("name"),
      Number($(item).attr("number") || 1)
    ]))
  })).sort((a,b)=>a.name.localeCompare(b.name));
  assert.deepEqual(exportedModels,[
    {
      name:"Obsessionist",
      count:1,
      equipment:{"Bolt pistol":1,"Power sword":1}
    },
    {
      name:"Tormentor",
      count:4,
      equipment:{"Boltgun":4,"Close combat weapon":4}
    }
  ].sort((a,b)=>a.name.localeCompare(b.name)));
  assert.equal($("costs").length,0,"The generated ROSZ must remain point-free.");
});
