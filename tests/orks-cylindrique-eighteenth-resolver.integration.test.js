const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries,
  buildEquipmentProfilesByName,
  matchModelEquipmentOptions,
  resolveAlnModelLoadout
} = require("../catalogue-resolver");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(FIXTURES, "aln-orks-cylindrique-2079581-ork-v11.html"),
    "utf8"
  ));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function selectionEntryById(xml,id) {
  const opening = [...xml.matchAll(/<selectionEntry\b[^>]*>/g)]
    .find(match => match[0].match(/\bid="([^"]+)"/)?.[1] === id);
  assert.ok(opening,"Missing pinned catalogue selection entry " + id);
  const start = opening.index;
  const token = /<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let match;
  let end = -1;
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("</")) depth--;
    else if (!match[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start,end);
}

function catalogueProfile(entryXml,name,typeName = "Ranged Weapons") {
  const profile = [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .find(match =>
      match[1].match(/\bname="([^"]+)"/)?.[1] === name &&
      match[1].match(/\btypeName="([^"]+)"/)?.[1] === typeName
    );
  assert.ok(profile,"Missing catalogue ranged profile " + name);
  return Object.fromEntries([
    ...profile[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
  ].map(match => [match[1],match[2].replace(/<[^>]*>/g,"").trim()]));
}

function sourceWeapon(unit,name) {
  const weapon = (unit.weapons || []).find(item => item.name === name);
  assert.ok(weapon,"Missing ALN weapon profile " + name);
  return weapon;
}

function normalizeRange(value) {
  return String(value || "")
    .replace(/["\s]/g,"")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .toLowerCase();
}

function assertNumericProfile(source,catalogue) {
  assert.equal(normalizeRange(source.Range),normalizeRange(catalogue.Range));
  assert.deepEqual({
    A:source.A,
    Hit:source.BSWS,
    S:source.S,
    AP:source.AP,
    D:source.D
  },{
    A:catalogue.A,
    Hit:catalogue.BS ?? catalogue.WS,
    S:catalogue.S,
    AP:catalogue.AP,
    D:catalogue.D
  });
}

test("Cylindrique eighteenth Orks source is routed through the pinned catalogue without forced completeness", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : Ork v11 [2000 points]");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const boyzAliases = getDefaultFactionAliases(pack.rootCatalogue.name).units.Boyz;
  assert.equal(boyzAliases.equipmentAliases["Kombi-rokette"],"Kombi-rokkit");
  assert.deepEqual(boyzAliases.equipmentProfileAliases["Kombi-rokette"],[
    "Kombi-rokette - Rokette Kikass",
    "Kombi-rokette - Fling'"
  ]);
  assert.equal(boyzAliases.conditionalUnitEquipmentAssignments["Fling'"].length,2,
    "The 8-count Fling' route is separate from the existing 9-count Bilhobbit source rule.");

  const kamionAliases = getDefaultFactionAliases(pack.rootCatalogue.name).units.Kamion;
  assert.equal(kamionAliases.equipmentAliases["Lance-rokettes"],"Rokkit launcha");
  assert.deepEqual(kamionAliases.equipmentProfileAliases["Lance-rokettes"],[
    "Lance-rokettes - Kiklat’",
    "Lance-rokettes - Kikass"
  ]);
  assert.deepEqual(kamionAliases.equipmentProfileAliases["Gros fling'"],[
    "Double Gros Fling’"
  ]);
  assert.deepEqual(kamionAliases.equipmentProfileAliases["Roues kloutées"],[
    "Bélié pointu"
  ]);

  const catalogueXml = fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const kombiRokkit = selectionEntryById(catalogueXml,"32ab-c37c-b71f-8415");
  const catalogueBusta = catalogueProfile(kombiRokkit,"➤ Kombi-rokkit - Busta Rokkit");
  const catalogueShoota = catalogueProfile(kombiRokkit,"➤ Kombi-rokkit - Shoota");
  const trukkRokkitLauncha = selectionEntryById(catalogueXml,"4f43-98f3-f15a-324d");
  const catalogueBlasta = catalogueProfile(trukkRokkitLauncha,"➤ Rokkit launcha - Blasta");
  const trukkCatalogueBusta = catalogueProfile(trukkRokkitLauncha,"➤ Rokkit launcha - Busta");
  const kamionSourceCards = parsed.units.filter(unit => unit.name === "Kamion");
  assert.equal(kamionSourceCards.length,2);
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const catalogueEntryIndex = buildCatalogueEntryIndex(catalogueContext);
  const trukkEntry = resolveTopLevelEntry(
    pack.rootCatalogue,catalogueContext,"Trukk",kamionSourceCards[0],
    pack.topLevelCatalogues,catalogueEntryIndex,{strictAliasName:true}
  );
  assert.ok(trukkEntry,"The Kamion source must resolve its pinned Trukk root entry.");
  const trukkModels = resolveModelEntries(
    trukkEntry.entryId,trukkEntry.target,catalogueContext,catalogueEntryIndex
  );
  const trukkModel = trukkModels.find(model => model.name === "Trukk");
  assert.ok(trukkModel,"The Trukk selection must expose its model record.");
  const kamionProfiles = buildEquipmentProfilesByName(
    kamionSourceCards[0],kamionAliases.equipmentProfileAliases
  );
  const directKamionMatch = matchModelEquipmentOptions(
    trukkModel,kamionSourceCards[0].equipmentItems,
    kamionAliases.equipmentAliases,kamionProfiles
  );
  const directKamionLoadout = resolveAlnModelLoadout(
    trukkModels,
    kamionSourceCards[0],
    {
      equipmentAliases:kamionAliases.equipmentAliases,
      equipmentProfileAliases:kamionAliases.equipmentProfileAliases,
      reportEquipmentProfileMismatches:true
    }
  );
  const compactOptions = directKamionLoadout.models.flatMap(record => {
    const options = [
      ...(record.model.directOptions || []),
      ...(record.model.selectionGroups || []).flatMap(group => group.options || [])
    ];
    return record.selectedOptionIds.map(id => ({
      id,
      name:options.find(option => option.entryId === id)?.name || null,
      count:record.selectedOptionCounts[id] || 1
    }));
  });
  console.log("[Kamion direct loadout diagnostic]",JSON.stringify({
    sourceName:kamionSourceCards[0].sourceName,
    sourceItems:kamionSourceCards[0].equipmentItems,
    sourceWeaponNames:kamionSourceCards[0].weapons.map(weapon => weapon.name),
    directMatch:{
      matches:directKamionMatch.matches.map(match => ({sourceName:match.sourceName,option:match.option.name})),
      unmatched:directKamionMatch.unmatched,
      ambiguous:directKamionMatch.ambiguous
    },
    directLoadout:{
      ready:directKamionLoadout.ready,
      models:directKamionLoadout.models.map(record => ({model:record.model.name,number:record.number})),
      selectedOptions:compactOptions,
      unresolvedModels:directKamionLoadout.unresolvedModels,
      unmatchedEquipment:directKamionLoadout.unmatchedEquipment,
      ambiguousEquipment:directKamionLoadout.ambiguousEquipment,
      warnings:directKamionLoadout.warnings
    }
  }));
  for (const unit of kamionSourceCards) {
    assertNumericProfile(sourceWeapon(unit,"Lance-rokettes - Kiklat’"),catalogueBlasta);
    assertNumericProfile(sourceWeapon(unit,"Lance-rokettes - Kikass"),trukkCatalogueBusta);
  }
  const grosFlingKamion = kamionSourceCards.find(unit =>
    (unit.equipmentItems || []).some(item => item.name === "Gros fling'")
  );
  assert.ok(grosFlingKamion,"The repeated Kamion card must retain its separate Gros fling' loadout.");
  assertNumericProfile(
    sourceWeapon(grosFlingKamion,"Double Gros Fling’"),
    catalogueProfile(selectionEntryById(catalogueXml,"612a-fc1d-ef71-3d5b"),"Dual Big Shoota")
  );
  assertNumericProfile(
    sourceWeapon(grosFlingKamion,"Bélié pointu"),
    catalogueProfile(selectionEntryById(catalogueXml,"fc82-5e42-1496-1b05"),"Spiked Ram")
  );
  const boyzSourceCards = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyzSourceCards.length,3);
  for (const unit of boyzSourceCards) {
    const sourceBusta = sourceWeapon(unit,"Kombi-rokette - Rokette Kikass");
    const sourceShoota = sourceWeapon(unit,"Kombi-rokette - Fling'");
    assertNumericProfile(sourceBusta,catalogueBusta);
    assertNumericProfile(sourceShoota,catalogueShoota);
    assert.match(sourceShoota.Keywords,/Tir Rapide 1/i);
    assert.match(sourceShoota.Keywords,/Touches Fatales/i);
    assert.match(catalogueShoota.Keywords,/Rapid Fire 1/i);
    assert.match(catalogueShoota.Keywords,/Lethal Hits: non-Monster\/Vehicle/i);
  }

  const nobzAliases = getDefaultFactionAliases(pack.rootCatalogue.name).units.Nobz;
  const cylNobzRule = nobzAliases.conditionalSettings.find(rule =>
    rule.when.listTitle === parsed.title &&
    rule.when.unitSelections === 18 &&
    rule.when.modelCount === 84
  );
  assert.ok(cylNobzRule,"Nobz equipment candidates must be limited to the exact Cylindrique source fingerprint.");
  assert.equal(cylNobzRule.settings.equipmentAliases["Kombi-rokette"],"Kombi-rokkit");
  assert.equal(cylNobzRule.settings.equipmentAliases["Krazeuze Kustom"],"Kustom Krumpa");
  assert.equal(cylNobzRule.settings.equipmentAliases["Gros Fling’ Kustom"],"Kustom Big Shoota");
  assert.deepEqual(cylNobzRule.settings.equipmentProfileAliases["Kombi-rokette"],[
    "Kombi-rokette - Rokette Kikass",
    "Kombi-rokette - Fling'"
  ]);

  const nobzSource = parsed.units.find(unit => unit.name === "Nobz");
  assert.ok(nobzSource);
  const nobzKombiRokkit = catalogueProfile(
    selectionEntryById(catalogueXml,"32ab-c37c-b71f-8415"),
    "➤ Kombi-rokkit - Busta Rokkit"
  );
  const nobzKombiShoota = catalogueProfile(
    selectionEntryById(catalogueXml,"32ab-c37c-b71f-8415"),
    "➤ Kombi-rokkit - Shoota"
  );
  assertNumericProfile(sourceWeapon(nobzSource,"Kombi-rokette - Rokette Kikass"),nobzKombiRokkit);
  assertNumericProfile(sourceWeapon(nobzSource,"Kombi-rokette - Fling'"),nobzKombiShoota);
  const kustomKrumpa = catalogueProfile(
    selectionEntryById(catalogueXml,"392a-657c-8bfe-a1e6"),
    "Kustom Krumpa",
    "Melee Weapons"
  );
  assertNumericProfile(sourceWeapon(nobzSource,"Krazeuze Kustom"),kustomKrumpa);
  const kustomBigShoota = catalogueProfile(
    selectionEntryById(catalogueXml,"a699-e1c3-e17f-5098"),
    "Kustom Big Shoota"
  );
  assertNumericProfile(sourceWeapon(nobzSource,"Gros Fling’ Kustom"),kustomBigShoota);

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const audit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    issues: report.issues || [],
    warnings: report.warnings || []
  }));
  console.log("[Cylindrique eighteenth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 18);
  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);
  assert.equal(readyReports.length, 14, JSON.stringify(audit, null, 2));
  assert.equal(blockedReports.length, 4, JSON.stringify(audit, null, 2));
  assert.equal(resolution.resolvedUnits.length, 14);
  assert.equal(resolution.ready, false,
    "The resolver must not mark the source complete without exact profile and loadout proof.");

  const expectedReady = [
    ["Nazdreg", "Nazdreg"],
    ["Bizarboy", "Weirdboy"],
    ["Groboss", "Bigboss"],
    ["Médiko", "Painboy"],
    ["Boyz", "Boyz"],
    ["Frimeurs", "Flash Gitz"],
    ["Gretchins", "Gretchin"],
    ["Méganobz", "Meganobz"],
    ["Motards de guerre", "Warbikers"],
    ["Motoch'nill'", "Wartrakks"],
    ["Kanonnière", "Gunwagon"]
  ];
  for (const [sourceName,catalogueName] of expectedReady) {
    const matches = resolution.reports.filter(report => report.unit === sourceName);
    assert.ok(matches.length > 0, "Missing source selection " + sourceName);
    assert.ok(matches.every(report =>
      report.matched === true &&
      report.ready === true &&
      report.catalogueUnitName === catalogueName
    ), sourceName + " must keep its exact ready catalogue route.");
  }

  const groboss = resolution.reports.find(report => report.unit === "Groboss");
  assert.ok(groboss);
  assert.ok(
    groboss.warnings.some(issue => issue.code === "unmatched_enhancement"),
    "Groboss' unmatched M'as-tu-vu Féroce enhancement must remain a visible non-blocking warning."
  );
  assert.equal(groboss.ready, true,
    "The unresolved enhancement note must not be confused with a blocker to the exact unit loadout.");

  const bigMek = resolution.reports.find(report => report.unit === "Gros Mek");
  assert.ok(bigMek);
  assert.equal(bigMek.ready, false);
  assert.ok(bigMek.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Tracto-klateur")
  ));

  const boyz = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyz.length,3,
    "All three ten-model Boyz rows remain independent resolver reports.");
  assert.ok(boyz.every(report =>
    report.matched === true &&
    report.ready === true &&
    report.catalogueUnitName === "Boyz"
  ), "All three Boyz cards should resolve after exact Kombi-rokkit profiles and the composition-guarded 8-Shoota bearer assignment.");
  for (const report of boyz) {
    const ordinaryBoys = report.models.filter(model => model.name === "Boy");
    const bossNobs = report.models.filter(model => model.name === "Nob");
    assert.equal(ordinaryBoys.reduce((sum,model) => sum + model.count,0),9);
    assert.equal(bossNobs.reduce((sum,model) => sum + model.count,0),1);
    const equipmentCount = (models,name) => models
      .flatMap(model => model.equipment || [])
      .filter(item => item.name === name)
      .reduce((sum,item) => sum + item.count,0);
    assert.equal(equipmentCount(ordinaryBoys,"Shoota"),8,
      "The ALN's eight Fling' selections belong to eight of the nine ordinary Boy models.");
    assert.equal(equipmentCount(bossNobs,"Kombi-rokkit"),1);
    assert.equal(equipmentCount(bossNobs,"Kustom Choppa"),1);
  }

  const kamions = resolution.reports.filter(report => report.unit === "Kamion");
  assert.equal(kamions.length,2,
    "Both ALN Kamion rows remain independent Trukk selections.");
  assert.ok(kamions.every(report =>
    report.matched === true &&
    report.catalogueUnitName === "Trukk" &&
    report.ready === false &&
    report.issues.some(issue => issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Lance-rokettes"))
  ),"Both Kamion cards retain their unmatched Lance-rokettes selection and remain blocked.");

  const tankbustas = resolution.reports.find(report => report.unit === "Kass'Tanks");
  assert.ok(tankbustas);
  assert.equal(tankbustas.catalogueUnitName, "Tankbustas");
  assert.equal(tankbustas.ready, false);
  assert.ok(tankbustas.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /Wargear 2|Cannot safely split Nob|max 1 failed/i.test(String(detail)))
  ));

  const nobz = resolution.reports.find(report => report.unit === "Nobz");
  assert.ok(nobz);
  assert.equal(nobz.ready, false);
  assert.ok(!nobz.issues.some(issue => issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Kombi-rokette")));
  assert.ok(nobz.issues.some(issue => issue.code === "ambiguous_equipment" &&
    issue.details.some(detail =>
      detail.sourceName === "Krazeuze Kustom" &&
      detail.candidateEntryIds.length === 3
    )), "The exact Kustom Krumpa profile still appears in three parent bundles, and the ALN card has no named Nob carrier to distinguish them.");
  assert.ok(!nobz.issues.some(issue => issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Gros Fling’ Kustom")));
  assert.ok(nobz.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => /max 2 failed.*Kustom Big Shoota, Kustom Choppa|Kustom Big Shoota, Kustom Choppa.*max 2/i.test(String(detail)))
  ), "The exact Kustom Big Shoota profile is matched, but eight requested selections exceed the pinned catalogue group's maximum of two.");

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
  assert.ok(archive.filename.endsWith(".rosz"));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  assert.ok(xml.includes('standalone="yes"') && xml.includes("<roster "));
  assert.ok(xml.includes('battleScribeVersion="2.03"'));
  assert.ok(xml.includes('gameSystemId="sys-352e-adc2-7639-d610"'));
  assert.ok(!xml.toLowerCase().includes("<cost"));
  assert.ok(!xml.includes('name="pts"'));
  assert.ok(!["pointsTotal", "totalPoints", "rosterPoints"].some(field => xml.includes(field)));
  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");
  assert.equal(forces.children("selections").children("selection").length, 14,
    "The point-free diagnostic ROSZ may contain only the fourteen ready selections.");
});
