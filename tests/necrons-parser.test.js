const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson, parseAlnHtml } = require("../converter");
const { normalizeLegacyAlnList, mergeAlnParserResults } = require("../aln-list-merge");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries,
  resolveAlnModelLoadout
} = require("../catalogue-resolver");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

function loadNecronList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-2026-v11.html"),
    "utf8"
  );
  return extractAlnListJson(html);
}

function loadLegacyNecronList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-500pt-legacy.html"),
    "utf8"
  );
  const structural = extractAlnListJson(html);
  const legacy = normalizeLegacyAlnList(parseAlnHtml(html));
  return mergeAlnParserResults(structural, legacy);
}

function loadNecronPack() {
  const directory = path.join(__dirname, "fixtures", "necrons-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Necrons.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name));
}

function equipmentCounts(report) {
  return report.models.flatMap(model => model.equipment.map(item => [item.name, item.count]));
}

function modelCounts(report) {
  return report.models.map(model => [model.name, model.count]).sort((a,b) => a[0].localeCompare(b[0]));
}

test("Necron ALN roster parses attached Meneur and Appui roles", () => {
  const parsed = loadNecronList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "necrons");
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 54);
  assert.equal(parsed.units.filter(unit => unit.isLeader).length, 4);
  assert.equal(parsed.units.filter(unit => unit.isSupport).length, 1);
  assert.ok(parsed.units.some(unit => unit.name === "Plasmancien" && unit.roleLabel === "Appui"));
});

test("legacy Necron ALN cards preserve Warlord, model counts and enhancement metadata", () => {
  const parsed = loadLegacyNecronList();

  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "necrons");
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.points, 500);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 18);
  const shroudWarlord = parsed.units.find(unit => unit.name === "Tétrarque avec linceul de translocalisation");
  assert.equal(shroudWarlord.isWarlord, true);
  assert.equal(shroudWarlord.warlordLabel, "Seigneur de Guerre");
  assert.deepEqual(shroudWarlord.enhancements, ["[Phalange d'obéissance] Conquérant éternel"]);
  const regularTetrarch = parsed.units.find(unit => unit.name === "Tétrarque");
  assert.deepEqual(regularTetrarch.enhancements, ["[Phalange d'obéissance] Volonté inflexible"]);
});

test("Necron ALN roster resolves against the pinned 11th-edition catalogue, including Plasmacytes", () => {
  const parsed = loadNecronList();
  const pack = loadNecronPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 17);
  assert.equal(resolution.resolvedUnits.length, 17);

  // The archived ALN Tetrarch combines Tachyon arrow, Voidscythe and
  // Resurrection Orb. The pinned 11th-edition catalogue exposes these only
  // through mutually exclusive Wargear 1 bundles, so this exact combination
  // must remain blocked rather than selecting a convenient but illegal path.
  const tetrarch = resolution.reports.find(report => report.catalogueUnitName === "Overlord");
  assert.equal(tetrarch.ready, false);
  assert.ok(tetrarch.issues.some(issue => issue.code === "ambiguous_equipment"));
  assert.ok(tetrarch.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("Wargear 1"))
  ));

  const tetrarchSource = parsed.units.find(unit => unit.name === "Tétrarque");
  assert.ok(tetrarchSource);
  assert.deepEqual(
    tetrarchSource.equipmentItems
      .map(item => ({ name:item.name, count:item.count }))
      .sort((left,right) => left.name.localeCompare(right.name)),
    [
      { name:"Arbalète à tachyons", count:1 },
      { name:"Faux du Néant", count:1 },
      { name:"Orbe de résurrection", count:1 }
    ],
    "The source Tetrarch asks for all three Wargear 1 items at the same time."
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const overlordEntry = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Overlord",
    tetrarchSource,
    pack.topLevelCatalogues,
    entryIndex
  );
  assert.ok(overlordEntry);
  const overlordModels = resolveModelEntries(
    overlordEntry.entryId,
    overlordEntry.target,
    catalogueContext,
    entryIndex
  );
  const overlordModel = overlordModels.find(model => model.name === "Overlord");
  assert.ok(overlordModel);
  const wargearOne = overlordModel.selectionGroups.find(group => group.name === "Wargear 1");
  assert.ok(wargearOne);
  assert.equal(
    wargearOne.constraints.some(constraint =>
      constraint.field === "selections" &&
      constraint.scope === "parent" &&
      constraint.type === "max" &&
      Number(constraint.value) === 1
    ),
    true
  );
  const parentBundles = new Map();
  for (const option of wargearOne.options) {
    const key = option.parentOptionId;
    const bundle = parentBundles.get(key) || {
      name:option.parentOptionName,
      items:[]
    };
    bundle.items.push(option.name);
    parentBundles.set(key,bundle);
  }
  assert.deepEqual(
    [...parentBundles.values()]
      .map(bundle => ({ name:bundle.name, items:bundle.items.sort() }))
      .sort((left,right) => left.name.localeCompare(right.name)),
    [
      { name:"Overlord's blade, Tachyon arrow", items:["Overlord's blade","Tachyon arrow"] },
      { name:"Resurrection Orb, Staff of light", items:["Resurrection Orb","Staff of light"] },
      { name:"Resurrection Orb, Voidscythe", items:["Resurrection Orb","Voidscythe"] },
      { name:"Staff of light", items:["Staff of light"] },
      { name:"Voidscythe", items:["Voidscythe"] }
    ].sort((left,right) => left.name.localeCompare(right.name)),
    "The pinned Overlord catalogue offers five mutually exclusive parent bundles, none containing all three ALN items."
  );
  // The unsupported detachment enhancement remains visible as a note.
  assert.ok(tetrarch.enhancements.preservedAsNotes.some(note => note.includes("Ankh de Destroyer")));
  assert.ok(tetrarch.issues.some(issue =>
    issue.code === "unmatched_enhancement" && issue.enhancement.includes("Ankh de Destroyer")
  ));

  const ophydians = resolution.reports.find(report => report.catalogueUnitName === "Ophydian Destroyers");
  // The single Plasmacyte is nested in an exclusive per-model group. Preserve
  // two normal Destroyers and one Plasmacyte bearer as separate ROSZ selections.
  assert.deepEqual(modelCounts(ophydians).sort((a,b) => a[1]-b[1]), [
    ["Ophydian Destroyer", 1],
    ["Ophydian Destroyer", 2]
  ]);
  assert.equal(ophydians.models.reduce((sum,model) => sum + model.count,0),3);
  assert.ok(equipmentNames(ophydians).includes("Ophydian hyperphase weapons"));
  assert.deepEqual(
    ophydians.models.map(model => [
      model.count,
      model.equipment.some(item => item.name === "Plasmacyte")
    ]).sort((a,b) => a[0]-b[0]),
    [[1,true],[2,false]]
  );

  const skorpekhReports = resolution.reports.filter(report => report.catalogueUnitName === "Skorpekh Destroyers");
  assert.equal(skorpekhReports.length, 2);
  assert.deepEqual(
    skorpekhReports.map(report =>
      modelCounts(report).sort((a,b) => a[1]-b[1])
    ).sort((a,b) => a[0][1] - b[0][1]),
    [
      [["Skorpekh Destroyer", 1],["Skorpekh Destroyer", 2]],
      [["Skorpekh Destroyer", 2],["Skorpekh Destroyer", 4]]
    ]
  );
  assert.ok(skorpekhReports.every(report => equipmentNames(report).includes("Skorpekh hyperphase weapons")));
  assert.deepEqual(
    skorpekhReports.map(report => equipmentCounts(report).find(([name]) => name === "Plasmacyte")[1]).sort(),
    [1,2]
  );

  const imotekh = resolution.reports.find(report => report.catalogueUnitName === "Imotekh the Stormlord");
  assert.ok(equipmentNames(imotekh).includes("Gauntlet of Fire"));
  assert.ok(equipmentNames(imotekh).includes("Staff of the Destroyer"));

  const nekrosor = resolution.reports.find(report => report.catalogueUnitName === "Nekrosor Ammentar");
  assert.deepEqual(equipmentNames(nekrosor).sort(), [
    "Blade tail and whip coils",
    "Enmitic disintegrators",
    "Nullstone Field Generator (Aura)",
    "Unmaker Gauntlet"
  ].sort());

  const lychguard = resolution.reports.find(report => report.catalogueUnitName === "Lychguard");
  assert.ok(equipmentNames(lychguard).includes("Hyperphase sword"));
  assert.ok(equipmentNames(lychguard).includes("Dispersion Shield"));

  const reanimator = resolution.reports.find(report => report.catalogueUnitName === "Canoptek Reanimator");
  assert.ok(equipmentNames(reanimator).includes("Atomiser beam"));
  assert.ok(equipmentNames(reanimator).includes("Reanimator's claws"));

  const totalResolvedModels = resolution.reports.reduce(
    (sum, report) => sum + report.models.reduce((unitSum, model) => unitSum + model.count, 0),
    0
  );
  assert.equal(totalResolvedModels, 54);
});

test("legacy Necron uniform Immortal and Lychguard squads resolve only from full-unit equipment counts", () => {
  const parsed = loadLegacyNecronList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadNecronPack());

  assert.equal(parsed.units.length, 5);
  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 5);
  assert.equal(resolution.resolvedUnits.length, 5);

  const blockedSquads = resolution.reports.filter(report =>
    ["Immortals", "Lychguard"].includes(report.catalogueUnitName)
  );
  assert.equal(blockedSquads.length, 2);
  assert.ok(blockedSquads.every(report => report.ready));

  const immortals = parsed.units.find(unit => unit.name === "Immortels");
  assert.equal(immortals.modelCompositionKnown, false);
  assert.equal(immortals.models, 10);
  assert.deepEqual(immortals.equipmentItems, [{ name:"Carabine Tesla", count:10 }]);
  const immortalsReport = resolution.reports.find(report => report.catalogueUnitName === "Immortals");
  assert.deepEqual(modelCounts(immortalsReport), [["Immortal",10]]);
  assert.ok(equipmentNames(immortalsReport).includes("Tesla carbine"));
  assert.deepEqual(
    equipmentCounts(immortalsReport).filter(([name]) => name === "Tesla carbine"),
    [["Tesla carbine",10]]
  );

  const lychguard = parsed.units.find(unit => unit.name === "Factionnaires");
  assert.equal(lychguard.modelCompositionKnown, false);
  assert.equal(lychguard.models, 5);
  assert.deepEqual(lychguard.equipmentItems, [{ name:"Fauchard", count:5 }]);
  const lychguardReport = resolution.reports.find(report => report.catalogueUnitName === "Lychguard");
  assert.deepEqual(modelCounts(lychguardReport), [["Lychguard",5]]);
  assert.ok(equipmentNames(lychguardReport).includes("Warscythe"));
  assert.deepEqual(
    equipmentCounts(lychguardReport).filter(([name]) => name === "Warscythe"),
    [["Warscythe",5]]
  );

  const regular = resolution.reports.find(report => report.unit === "Tétrarque");
  assert.equal(regular.catalogueUnitName, "Overlord");
  assert.equal(regular.ready, true);
  assert.ok(equipmentNames(regular).includes("Tachyon arrow"));
  assert.ok(equipmentNames(regular).includes("Overlord's blade"));
  assert.equal(regular.enhancements.importedAsCatalogueSelections,1);
  assert.deepEqual(regular.enhancements.preservedAsNotes,[]);

  const shroud = resolution.reports.find(report =>
    report.unit === "Tétrarque avec linceul de translocalisation"
  );
  assert.equal(shroud.catalogueUnitName, "Overlord with Translocation Shroud");
  assert.equal(shroud.ready, true);
  const resolvedShroud = resolution.resolvedUnits.find(item =>
    item.alnUnit.name === "Tétrarque avec linceul de translocalisation"
  );
  assert.ok(resolvedShroud);
  assert.equal(resolvedShroud.alnUnit.isWarlord, true);
  assert.ok(equipmentNames(shroud).includes("Overlord's blade"));
  assert.ok(equipmentNames(shroud).includes("Resurrection Orb"));
  assert.equal(shroud.enhancements.importedAsCatalogueSelections,1);
  assert.deepEqual(shroud.enhancements.preservedAsNotes,[]);

  const plasmancer = resolution.reports.find(report => report.catalogueUnitName === "Plasmancer");
  assert.ok(equipmentNames(plasmancer).includes("Plasmic lance"));
});


test("uniform legacy squad fallback rejects partial counts, multiple equipment rows and multiple catalogue model types", () => {
  const parsed = loadLegacyNecronList();
  const pack = loadNecronPack();

  const resolveLegacyWithUnit = unitName => {
    const changed = {
      ...parsed,
      units:parsed.units
        .filter(unit => unit.name === unitName)
        .map(unit => ({...unit}))
    };
    return resolveAlnCatalogueUnits(changed,pack);
  };

  const partialCount = {
    ...parsed.units.find(unit => unit.name === "Immortels"),
    equipmentItems:[{name:"Carabine Tesla",count:9}]
  };
  const partialResolution = resolveAlnCatalogueUnits({
    ...parsed,
    units:[partialCount]
  },pack);
  const partialReport = partialResolution.reports[0];
  assert.equal(partialReport.ready,false);
  assert.ok(partialReport.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("reliable per-model breakdown"))
  ));

  const multipleEquipmentRows = {
    ...parsed.units.find(unit => unit.name === "Immortels"),
    equipmentItems:[
      {name:"Carabine Tesla",count:10},
      {name:"Eclateur Gauss",count:1}
    ]
  };
  const multipleRowsResolution = resolveAlnCatalogueUnits({
    ...parsed,
    units:[multipleEquipmentRows]
  },pack);
  const multipleRowsReport = multipleRowsResolution.reports[0];
  assert.equal(multipleRowsReport.ready,false);
  assert.ok(multipleRowsReport.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => detail.includes("reliable per-model breakdown"))
  ));

  const catalogues = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogues);
  const immortalEntry = resolveTopLevelEntry(
    pack.rootCatalogue,catalogues,"Immortals",null,pack.topLevelCatalogues,entryIndex
  );
  const lychguardEntry = resolveTopLevelEntry(
    pack.rootCatalogue,catalogues,"Lychguard",null,pack.topLevelCatalogues,entryIndex
  );
  assert.ok(immortalEntry);
  assert.ok(lychguardEntry);
  const immortalModels = resolveModelEntries(
    immortalEntry.entryId,immortalEntry.target,catalogues,entryIndex
  );
  const lychguardModels = resolveModelEntries(
    lychguardEntry.entryId,lychguardEntry.target,catalogues,entryIndex
  );
  assert.equal(immortalModels.length,1);
  assert.equal(lychguardModels.length,1);
  const mixedCatalogueLoadout = resolveAlnModelLoadout(
    [...immortalModels,...lychguardModels],
    {
      name:"Mixed legacy squad",
      models:10,
      modelCompositionKnown:false,
      modelBreakdown:[],
      equipmentItems:[{name:"Carabine Tesla",count:10}],
      modelEquipment:[]
    },
    {allowUniformSingleModelTypeLoadout:true,equipmentAliases:{"Carabine Tesla":"Tesla carbine"}}
  );
  assert.equal(mixedCatalogueLoadout.ready,false);
  assert.ok(mixedCatalogueLoadout.warnings.some(warning =>
    warning.includes("reliable per-model breakdown")
  ));
});

test("Necrons ROSZ export rejects the full Bigbess roster but serializes the 17 verified selections", async () => {
  const parsed = loadNecronList();
  const pack = loadNecronPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 18);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 17);
  assert.equal(resolution.resolvedUnits.length, 17);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 1);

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
  assert.equal(forces.attr("catalogueId"), "b654-a18a-ea1-3bf2");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 17);
  assert.deepEqual(exportedNames, expectedNames);
});


test("legacy Necron full ROSZ preserves all five cards and the Translocation Shroud Tetrarch Warlord category", async () => {
  const parsed = loadLegacyNecronList();
  const pack = loadNecronPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 500);
  assert.equal(resolution.ready, true);
  assert.equal(resolution.resolvedUnits.length, 5);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 0);

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);

  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  assert.equal($("selection > costs").length, 0);
  const selections = $("force > selections > selection");
  const exportedNames = selections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedNames, [
    "Immortals",
    "Lychguard",
    "Overlord",
    "Overlord with Translocation Shroud",
    "Plasmancer"
  ].sort());

  const shroud = selections.filter((_, selection) =>
    $(selection).attr("name") === "Overlord with Translocation Shroud"
  );
  assert.equal(shroud.length, 1);
  assert.equal(
    shroud.children("categories").children('category[name="Warlord"]').length,
    1
  );
});
