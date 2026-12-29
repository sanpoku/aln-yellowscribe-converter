const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const { resolveTopLevelEntry, buildCatalogueEntryIndex, resolveModelEntries, resolveUnitSelectionOptions } = require("../catalogue-resolver");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const BLACK_TEMPLARS = path.join(FIXTURES, "black-templars-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-black-templars-dark-crusade-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(BLACK_TEMPLARS, "Imperium - Black Templars.cat"),
    supplementalCatalogueXmls: [
      readFixture(BLACK_TEMPLARS, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(BLACK_TEMPLARS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Black Templars chapter-owned vehicle entries outrank same-named imported Space Marine entries", () => {
  const parsed = loadList();
  const pack = loadPack();
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);

  const impulsor = parsed.units.find(unit => unit.name === "[BT] Impulsor");
  const repulsor = parsed.units.find(unit => unit.name === "[BT] Repulsor Executionner");
  assert.ok(impulsor);
  assert.ok(repulsor);

  const resolvedImpulsor = resolveTopLevelEntry(
    pack.rootCatalogue, catalogueContext, "Impulsor", impulsor,
    pack.topLevelCatalogues, entryIndex
  );
  const resolvedRepulsor = resolveTopLevelEntry(
    pack.rootCatalogue, catalogueContext, "Repulsor Executioner", repulsor,
    pack.topLevelCatalogues, entryIndex
  );

  assert.equal(resolvedImpulsor?.target.id, "fa27-4bc1-72c9-894f");
  assert.equal(resolvedRepulsor?.target.id, "a344-192f-aae2-16e5");
});

test("Black Templars pinned chapter pack loads and exposes source roster diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const phobosUnit = parsed.units.find(unit => unit.name === "Capitaine en Armure Phobos");
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const sharedSpaceMarines = pack.catalogues.find(catalogue => catalogue.id === "e0af-67df-9d63-8fb7");
  const phobosRootEntry = resolveTopLevelEntry(
    pack.rootCatalogue, catalogueContext, "Captain in Phobos Armour", phobosUnit,
    pack.topLevelCatalogues, entryIndex
  );
  const phobosSharedRootEntry = sharedSpaceMarines && resolveTopLevelEntry(
    sharedSpaceMarines, catalogueContext, "Captain in Phobos Armour", phobosUnit,
    [sharedSpaceMarines], entryIndex
  );

  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Black Templars");
  assert.equal(pack.rootCatalogue.id, "36d3-36bc-68dd-40ac");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  const swordSource = parsed.units.find(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );
  assert.ok(swordSource);
  assert.deepEqual(
    swordSource.weapons.map(weapon => weapon.name).sort(),
    [
      "Pistolet bolter Lourd",
      "Pistolet à plasma - Standard",
      "Pistolet à plasma - Surcharge",
      "Arme énergétique de maître",
      "Marteau Tonnerre",
      "Lance-flammes léger"
    ].sort()
  );


  function summarizeGroups(groups) {
    return (groups || [])
      .filter(group => /^Wargear/i.test(group.name))
      .map(group => ({
        name:group.name,
        entryGroupId:group.entryGroupId,
        constraints:group.constraints,
        options:(group.options || []).map(option => ({
          name:option.name,
          entryId:option.entryId,
          parentOptionName:option.parentOptionName,
          parentOptionId:option.parentOptionId,
          linkConstraints:option.linkConstraints,
          profiles:(option.profiles || []).map(profile => ({name:profile.name,typeName:profile.typeName}))
        }))
      }));
  }
  const selectionDiagnostics = parsed.units
    .filter(unit => /Escouade Reiver|Sword Brethren|Frères d'Epée|Land Raider|Repulsor|Escouade Incursor|Champion de l'Empereur|Capitaine en Armure Phobos/.test(unit.name))
    .map(unit => {
      const alias = {
        "[BT] Escouade de Frères d'Epée":"Sword Brethren Squad",
        "Escouade Reiver":"Reiver Squad",
        "Escouade Incursor":"Incursor Squad",
        "[BT] Repulsor Executionner":"Repulsor Executioner",
        "[BT] Champion de l'Empereur":"Emperor's Champion",
        "Capitaine en Armure Phobos":"Captain in Phobos Armour"
      }[unit.name] || unit.name;
      const resolved = resolveTopLevelEntry(
        pack.rootCatalogue,catalogueContext,alias,unit,pack.topLevelCatalogues,entryIndex
      );
      if (!resolved) return {unit:unit.name,missing:true};
      const models = resolveModelEntries(
        resolved.entryId,resolved.target,catalogueContext,entryIndex
      );
      const unitOptions = resolved.target.type === "unit"
        ? resolveUnitSelectionOptions(resolved.entryId,resolved.target,catalogueContext,entryIndex)
        : null;
      const factionDefaults = getDefaultFactionAliases(pack.rootCatalogue.name);
      const abilityAliases = factionDefaults.units?.[unit.name]?.representedAbilityAliases || {};
      return {
        unit:unit.name,
        root:{name:resolved.target.name,id:resolved.target.id,type:resolved.target.type,entryId:resolved.entryId},
        rootProfiles:(resolved.target.profiles || []).map(profile=>({name:profile.name,typeName:profile.typeName})),
        configuredAbilityAliases:abilityAliases,
        equipmentItems:unit.equipmentItems,
        models:models.map(model=>({
          name:model.name,
          profiles:(model.profiles||[]).map(profile=>({name:profile.name,typeName:profile.typeName})),
          groups:summarizeGroups(model.selectionGroups)
        })),
        unitGroups:summarizeGroups(unitOptions?.selectionGroups)
      };
    });


  assert.equal(resolution.reports.length, 16);
  assert.equal(resolution.ready,false);
  assert.equal(resolution.resolvedUnits.length,15);
  assert.equal(resolution.reports.filter(report => report.ready).length,15);

  // The aggregate equipment counts do not identify which Sword Brother carries
  // each paired weapon bundle. Several distinct parent partitions satisfy the
  // same totals, so this one card must remain blocked rather than guessed.
  const swordBrethren = resolution.reports.find(report =>
    report.unit === "[BT] Escouade de Frères d'Epée"
  );
  assert.ok(swordBrethren?.matched);
  assert.equal(swordBrethren.ready,false);
  const swordAmbiguities = swordBrethren.issues
    .filter(issue => issue.code === "ambiguous_equipment")
    .flatMap(issue => issue.details || []);
  assert.deepEqual(
    swordAmbiguities.map(item => item.sourceName).sort(),
    [
      "Arme énergétique de maître",
      "Lance-flammes léger",
      "Marteau Tonnerre",
      "Pistolet à plasma",
      "Pistolet bolter Lourd"
    ].sort()
  );
  assert.ok(swordAmbiguities.every(item => item.candidateEntryIds.length > 1));
});


test("Black Templars Dark Crusade ROSZ export rejects the full roster but serializes fifteen verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 15);
  assert.equal(resolution.resolvedUnits.length, 15);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 1);

  const swordBrethren = resolution.reports.find(report =>
    report.unit === "[BT] Escouade de Frères d'Epée"
  );
  assert.ok(swordBrethren?.matched);
  assert.equal(swordBrethren.ready, false);
  assert.ok(swordBrethren.issues.some(issue => issue.code === "ambiguous_equipment"));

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
  assert.equal(forces.attr("catalogueId"), "36d3-36bc-68dd-40ac");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 15);
  assert.deepEqual(exportedNames, expectedNames);
});


test("Freepolo Crusader Squad resolves its pinned shared entry and preserves the 5+4+1 model composition", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-black-templars-freepolo-liste-cac.html")
  );
  const sourceUnit = parsed.units.find(unit =>
    unit.name === "[BT] Escouade Crusader"
  );
  assert.ok(sourceUnit, "the named ten-model Crusader card should be extracted");
  assert.equal(sourceUnit.models, 10);
  assert.equal(sourceUnit.modelCompositionKnown, true);
  assert.deepEqual(
    sourceUnit.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Escouade Crusader", 5],
      ["Novice", 4],
      ["Frère d'Epée", 1]
    ]
  );

  const pack = loadPack();
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const resolvedEntry = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Crusader Squad",
    sourceUnit,
    pack.topLevelCatalogues,
    entryIndex
  );
  assert.ok(resolvedEntry, "the Black Templars chapter link must resolve into the shared catalogue");
  assert.equal(resolvedEntry.target.id, "8bbe-e7fc-44b7-ed94");
  assert.equal(resolvedEntry.target.name, "Crusader Squad");

  const modelEntries = resolveModelEntries(
    resolvedEntry.entryId,
    resolvedEntry.target,
    catalogueContext,
    entryIndex
  );
  const resolvedModelNames = new Set(modelEntries.map(model => model.name));
  for (const expectedName of ["Initiate", "Neophyte", "Sword Brother"]) {
    assert.ok(
      resolvedModelNames.has(expectedName),
      "the Crusader Squad composition must expose " + expectedName
    );
  }

  const isolated = {
    ...parsed,
    title: "Freepolo Crusader Squad catalogue mapping",
    units: [sourceUnit]
  };
  const resolution = resolveAlnCatalogueUnits(isolated, pack);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.ok(report.matched, JSON.stringify(report.issues, null, 2));
  assert.equal(report.catalogueUnitName, "Crusader Squad");
  assert.equal(report.ready, false, "the Sword Brother's ALN melee profile must not bypass the pinned catalogue");
  const unmatchedEquipment = report.issues
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || []);
  assert.ok(
    unmatchedEquipment.some(item =>
      item.modelName === "Sword Brother" &&
      item.name === "Arme énergétique de maître"
    ),
    JSON.stringify(report.issues, null, 2)
  );
  assert.ok(
    !unmatchedEquipment.some(item => item.name === "Epée tronçonneuse"),
    "the five Initiate Chainswords must resolve through the scoped alias"
  );
  assert.ok(
    !unmatchedEquipment.some(item =>
      item.modelName === "Initiate" && item.name === "Pistolet bolter"
    ),
    "the Bolt pistol and Initiate Chainsword rows must identify one composite parent"
  );
  assert.ok(
    !report.issues.some(issue => issue.code === "ambiguous_equipment"),
    JSON.stringify(report.issues, null, 2)
  );
  assert.ok(
    !report.issues.some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      (issue.details || []).some(detail => /Wargear [12]/.test(String(detail)))
    ),
    "one max-1 wargear slot is allowed on each of the repeated Initiate and Neophyte model copies"
  );
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 0);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: isolated.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Coldush source-backed Black Templars Sword Brethren resolve unique nine-model composite loadouts", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-black-templars-sword-brethren-coldush.html")
  );
  const swords = parsed.units.filter(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );
  assert.equal(swords.length, 2);
  assert.ok(swords.every(unit => unit.models === 9));

  const focused = {
    ...parsed,
    title: "Coldush Sword Brethren composite-loadout regression",
    units: swords
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused, pack);
  assert.equal(resolution.reports.length, 2);
  assert.equal(
    resolution.ready,
    true,
    JSON.stringify(resolution.reports, null, 2)
  );
  assert.ok(resolution.reports.every(report =>
    report.catalogueUnitName === "Sword Brethren Squad" && report.ready
  ));

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title: focused.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  const swordSelections = $("roster > forces > force > selections > selection")
    .filter((_, selection) => $(selection).attr("name") === "Sword Brethren Squad");
  assert.equal(swordSelections.length, 2);

  const collectOptions = groups => (groups || []).flatMap(group => [
    ...(group.options || []),
    ...collectOptions(group.selectionGroups)
  ]);
  const actualCompositeLoadouts = resolution.resolvedUnits.map(unit =>
    unit.loadout.models.map(modelRecord => {
      const selectedIds = new Set(modelRecord.selectedOptionIds);
      const selectedOptions = collectOptions(modelRecord.model.selectionGroups)
        .filter(option => selectedIds.has(option.entryId));
      const parentCounts = new Map();
      for (const option of selectedOptions) {
        const key = option.parentOptionId || option.entryId;
        const count = Number(modelRecord.selectedOptionCounts?.[option.entryId] ?? 1);
        const previous = parentCounts.get(key);
        if (previous && previous.count !== count) {
          throw new Error("Linked children disagree on the selected composite quantity.");
        }
        parentCounts.set(key,{
          name:option.parentOptionName || option.name,
          count
        });
      }
      return {
        number:modelRecord.number,
        composites:[...parentCounts.values()]
          .map(item => ({name:item.name,count:item.count}))
          .sort((a,b) => a.name.localeCompare(b.name))
      };
    })
  );
  assert.deepEqual(actualCompositeLoadouts, [
    [
      { number:5, composites:[{name:"Chainsword, Heavy bolt pistol",count:5}] },
      { number:2, composites:[{name:"Heavy bolt pistol, Thunder hammer",count:2}] },
      { number:2, composites:[{name:"Twin lightning claws",count:2}] }
    ],
    [
      { number:5, composites:[{name:"Heavy bolt pistol, Master-crafted power weapon",count:5}] },
      { number:2, composites:[{name:"Heavy bolt pistol, Thunder hammer",count:2}] },
      { number:2, composites:[{name:"Twin lightning claws",count:2}] }
    ]
  ]);

  const actualSerializedEquipment = swordSelections.toArray().map(selection => {
    const counts = {};
    $(selection).children("selections").children("selection").each((_, model) => {
      $(model).children("selections").children("selection").each((_, item) => {
        const name = $(item).attr("name");
        counts[name] = (counts[name] || 0) + Number($(item).attr("number") || 1);
      });
    });
    return counts;
  });
  assert.deepEqual(actualSerializedEquipment, [
    {
      "Chainsword":5,
      "Heavy bolt pistol":7,
      "Thunder hammer":2,
      "Twin lightning claws":2
    },
    {
      "Heavy bolt pistol":7,
      "Master-crafted power weapon":5,
      "Thunder hammer":2,
      "Twin lightning claws":2
    }
  ]);
  assert.equal($("costs").length, 0, "ROSZ must remain point-free for YellowScribe/TTS.");
});


test("Eamonn source-backed four-model Sword Brethren resolve one exact paired-weapon choice", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-black-templars-sword-brethren-eamonn.html")
  );
  const swords = parsed.units.filter(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );
  assert.equal(swords.length, 1);
  assert.equal(swords[0].models, 4);
  assert.deepEqual(
    swords[0].equipmentItems.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Arme énergétique de maître",4],
      ["Pistolet bolter Lourd",4]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );

  const focused = {
    ...parsed,
    title: "Eamonn four-model Sword Brethren composite regression",
    units: swords
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused, pack);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports,null,2));
  assert.equal(resolution.reports.length, 1);
  assert.equal(resolution.reports[0].catalogueUnitName, "Sword Brethren Squad");
  assert.equal(resolution.reports[0].ready, true);

  const modelRecord = resolution.resolvedUnits[0].loadout.models[0];
  assert.equal(modelRecord.number,4);
  const selectedIds = new Set(modelRecord.selectedOptionIds);
  const selectedOptions = collectSelectionOptions(modelRecord.model.selectionGroups)
    .filter(option => selectedIds.has(option.entryId));
  assert.ok(selectedOptions.length >= 2);
  assert.ok(selectedOptions.every(option =>
    option.parentOptionName === "Heavy bolt pistol, Master-crafted power weapon"
  ));
  assert.ok(selectedOptions.every(option =>
    modelRecord.selectedOptionCounts[option.entryId] === 4
  ));

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    pack,
    title: focused.title
  });
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length,1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml,{xmlMode:true});
  const sword = $("roster > forces > force > selections > selection")
    .filter((_,selection) => $(selection).attr("name") === "Sword Brethren Squad");
  assert.equal(sword.length,1);
  const model = sword.children("selections").children('selection[name="Sword Brother"]');
  assert.equal(model.length,1);
  assert.equal(model.attr("number"),"4");
  const equipment = {};
  model.children("selections").children("selection").each((_,item) => {
    equipment[$(item).attr("name")] = Number($(item).attr("number") || 1);
  });
  assert.deepEqual(equipment,{
    "Heavy bolt pistol":4,
    "Master-crafted power weapon":4
  });
  assert.equal($("costs").length,0,"The generated ROSZ must contain no point-cost nodes.");
});

function collectSelectionOptions(groups) {
  return (groups || []).flatMap(group => [
    ...(group.options || []),
    ...collectSelectionOptions(group.selectionGroups)
  ]);
}


test("Oursdele source-backed five-model Sword Brethren preserve nickname counts but reject ambiguous composite loadouts", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES,"aln-black-templars-sword-brethren-oursdele.html")
  );
  const swords = parsed.units.filter(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );
  assert.equal(swords.length,1);
  const card = swords[0];
  assert.ok(card.sourceName.includes('"ELITE"'));
  assert.equal(card.models,5);
  assert.deepEqual(card.modelCounts,[5]);
  assert.deepEqual(
    card.modelBreakdown.map(row => [row.name,row.count]),
    [["[BT] Escouade de Frères d'Epée",5]]
  );
  assert.deepEqual(
    card.equipmentItems
      .map(item => [item.name,item.count])
      .sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Arme énergétique de maître",4],
      ["Marteau Tonnerre",1],
      ["Paire de Griffes Eclair",1],
      ["Pistolet bolter Lourd",2],
      ["Pistolet à plasma",2]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );

  const focused = {
    ...parsed,
    title:"Oursdele five-model Sword Brethren ambiguity regression",
    units:swords
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused,pack);
  assert.equal(resolution.reports.length,1);
  const report = resolution.reports[0];
  assert.equal(report.catalogueUnitName,"Sword Brethren Squad");
  assert.equal(report.matched,true);
  assert.equal(report.ready,false);
  const ambiguity = report.issues.find(issue => issue.code === "ambiguous_equipment");
  assert.ok(ambiguity,JSON.stringify(report.issues,null,2));
  assert.deepEqual(
    ambiguity.details.map(item => item.sourceName).sort(),
    [
      "Arme énergétique de maître",
      "Marteau Tonnerre",
      "Pistolet bolter Lourd",
      "Pistolet à plasma"
    ].sort()
  );
  assert.ok(ambiguity.details.every(item =>
    Array.isArray(item.candidateEntryIds) && item.candidateEntryIds.length > 1
  ));
  assert.equal(resolution.ready,false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title:focused.title
    }),
    /toutes les cartes ALN/
  );
});


test("Lordstseb ten-model Sword Brethren refuse aggregate counts that overstate heavy bolt pistols", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES,"aln-black-templars-sword-brethren-lordstseb.html")
  );
  const swords = parsed.units.filter(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );
  assert.equal(swords.length,1);
  const card = swords[0];
  assert.equal(card.models,10);
  assert.deepEqual(card.modelBreakdown.map(row => [row.name,row.count]),[
    ["[BT] Escouade de Frères d'Epée",10]
  ]);
  assert.deepEqual(
    card.equipmentItems
      .map(item => [item.name,item.count])
      .sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Arme énergétique de maître",6],
      ["Marteau Tonnerre",2],
      ["Paire de Griffes Eclair",2],
      ["Pistolet bolter Lourd",10]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );

  // The catalogue's three relevant parent bundles would account for:
  // 6 HBP + master-crafted power weapon, 2 HBP + thunder hammer,
  // and 2 twin-lightning-claw models. That partition uses only 8 HBP,
  // while ALN declares 10; do not silently discard the two extra pistols.
  const focused = {
    ...parsed,
    title:"Lordstseb ten-model Sword Brethren aggregate-count conflict regression",
    units:swords
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused,pack);
  assert.equal(resolution.reports.length,1);
  const report = resolution.reports[0];
  assert.equal(report.catalogueUnitName,"Sword Brethren Squad");
  assert.equal(report.matched,true);
  assert.equal(report.ready,false,JSON.stringify(report.issues,null,2));
  const ambiguity = report.issues.find(issue => issue.code === "ambiguous_equipment");
  assert.ok(ambiguity);
  const ambiguousNames = ambiguity.details.map(item => item.sourceName).sort();
  assert.ok(ambiguousNames.includes("Pistolet bolter Lourd"));
  assert.ok(ambiguousNames.includes("Arme énergétique de maître"));
  assert.ok(ambiguousNames.includes("Marteau Tonnerre"));
  assert.ok(ambiguity.details.some(item =>
    item.sourceName === "Pistolet bolter Lourd" &&
    item.candidateEntryIds.length > 1
  ));
  assert.equal(resolution.ready,false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title:focused.title
    }),
    /toutes les cartes ALN/
  );
});
