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

const FIXTURES = path.join(__dirname, "fixtures");
const VOTANN = path.join(FIXTURES, "leagues-of-votann-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-votann-2000p-lumiel.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(VOTANN, "Leagues of Votann.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(VOTANN, "Unaligned Forces.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(VOTANN, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Leagues of Votann ALN roster preserves the measured footer totals and card composition", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 1905);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 63);
  assert.equal(resolveFactionCatalogue("Leagues of Votann", parsed.units).id, "leagues-of-votann");

  const hekatons = parsed.units.filter(unit => unit.name === "Forteresse Mobile Hekaton");
  assert.equal(hekatons.length, 2, "The two separate Hekaton cards must not be collapsed.");
});

test("public Leagues of Votann ALN roster resolves against the pinned catalogue root", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Xenos - Leagues of Votann");
  assert.equal(pack.rootCatalogue.id, "f616-3f08-ee8e-3349");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    ["Unaligned Forces"]
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.reports.filter(report => report.ready).length, 11);
  assert.equal(resolution.resolvedUnits.length, 11);
  assert.equal(resolution.ready, false);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.deepEqual(readyNames, [
    "Brôkhyr Thunderkyn",
    "Brôkhyr Thunderkyn",
    "Cthonian Beserks",
    "Cthonian Beserks",
    "Cthonian Earthshakers",
    "Einhyr Champion",
    "Hekaton Land Fortress",
    "Hekaton Land Fortress",
    "Kapricus Carrier",
    "Memnyr Strategist",
    "Sagitaur"
  ].sort());
});

test("Buri Bane profiles resolve, but a conflicting Autoch BS value keeps the source unit blocked", () => {
  const parsed = loadList();
  const pack = loadPack();
  const buri = parsed.units.find(unit => unit.name === "Buri Aegnirssen");
  assert.ok(buri);
  const autoch = buri.weapons.find(weapon => weapon.name === "Pistolet bolter modèle Autoch");
  const strike = buri.weapons.find(weapon => weapon.name === "Fléau - Frappe");
  const sweep = buri.weapons.find(weapon => weapon.name === "Fléau - Balayage");
  assert.ok(autoch);
  assert.ok(strike);
  assert.ok(sweep);
  assert.equal(autoch.BSWS,"4+");
  assert.deepEqual(
    [strike.A,strike.BSWS,strike.S,strike.AP,strike.D,strike.Keywords],
    ["5","2+","12","-3","3","Précision"]
  );
  assert.deepEqual(
    [sweep.A,sweep.BSWS,sweep.S,sweep.AP,sweep.D],
    ["10","2+","6","-2","1"]
  );

  const sourceResolution = resolveAlnCatalogueUnits(parsed,pack);
  const sourceReport = sourceResolution.reports.find(report => report.unit === "Buri Aegnirssen");
  assert.ok(sourceReport);
  assert.equal(sourceReport.ready,false);
  assert.ok(sourceReport.models[0].equipment.some(item => item.name === "Bane"));
  assert.ok(sourceReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Pistolet bolter modèle Autoch")
  ));

  const corrected = JSON.parse(JSON.stringify(parsed));
  const correctedBuri = corrected.units.find(unit => unit.name === "Buri Aegnirssen");
  correctedBuri.weapons.find(weapon =>
    weapon.name === "Pistolet bolter modèle Autoch"
  ).BSWS = "2+";
  const correctedResolution = resolveAlnCatalogueUnits(corrected,pack);
  const correctedReport = correctedResolution.reports.find(report =>
    report.unit === "Buri Aegnirssen"
  );
  assert.ok(correctedReport);
  assert.equal(correctedReport.ready,true);
});

test("Leagues of Votann ROSZ export rejects the full roster but serializes its eleven verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1905);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 63);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 11);

  const blockedBuri = resolution.reports.find(report => report.unit === "Buri Aegnirssen");
  assert.ok(blockedBuri);
  assert.equal(blockedBuri.matched, true);
  assert.equal(blockedBuri.ready, false);
  assert.equal(blockedBuri.catalogueUnitName, "Buri Aegnirssen");
  const autochMismatch = blockedBuri.issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(autochMismatch);
  assert.ok(autochMismatch.details.some(detail =>
    detail.name === "Pistolet bolter modèle Autoch"
  ));

  const resolvedKapricus = resolution.reports.find(report => report.unit === "Porteur Kapricus");
  assert.ok(resolvedKapricus);
  assert.equal(resolvedKapricus.matched, true);
  assert.equal(resolvedKapricus.ready, true);
  assert.equal(resolvedKapricus.catalogueUnitName, "Kapricus Carrier");

  const blockedIronMaster = resolution.reports.find(report => report.unit === "Maître-Fer Brôkhyr");
  assert.ok(blockedIronMaster);
  assert.equal(blockedIronMaster.matched, true);
  assert.equal(blockedIronMaster.ready, false);
  const ironMasterModelIssue = blockedIronMaster.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(ironMasterModelIssue);
  const assistantProfileConflict = ironMasterModelIssue.details.find(detail =>
    detail.sourceName === "Assistant Cognat de Fer"
  );
  assert.ok(assistantProfileConflict);
  assert.equal(assistantProfileConflict.reason,"ALN model profile conflicts with the exact catalogue model profile");
  assert.equal(assistantProfileConflict.sourceStats.W,"2");
  assert.equal(assistantProfileConflict.catalogueStats.W,"1");

  const resolvedIronMasterModels = new Map(
    blockedIronMaster.models.map(model => [model.name,model.count])
  );
  assert.equal(resolvedIronMasterModels.get("Brôkhyr Iron-master"),1);
  assert.equal(resolvedIronMasterModels.get("E-COG with Manipulator Arms"),1);
  assert.equal(resolvedIronMasterModels.get("E-COG with Plasma Torch"),1);
  assert.equal(resolvedIronMasterModels.get("E-COG with Autoch-pattern Bolt Pistol"),1);
  assert.equal(resolvedIronMasterModels.has("Ironkin Assistant"),false);

  const blockedHearthkyn = resolution.reports.find(report => report.unit === "Guerriers Âtrekogs");
  assert.ok(blockedHearthkyn);
  assert.ok(blockedHearthkyn.issues.some(issue => issue.code === "ambiguous_equipment"));

  const resolvedBeserks = resolution.reports.filter(report => report.unit === "Beserks Cthoniens");
  assert.equal(resolvedBeserks.length, 2);
  assert.ok(resolvedBeserks.every(report => report.ready));
  assert.ok(resolvedBeserks.every(report => report.catalogueUnitName === "Cthonian Beserks"));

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
  assert.equal(forces.attr("catalogueId"), "f616-3f08-ee8e-3349");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const topLevelSelections = forces.children("selections").children("selection");
  const exportedNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();

  assert.equal(exportedNames.length, 11);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Brôkhyr Thunderkyn").length, 2);
  assert.equal(exportedNames.filter(name => name === "Hekaton Land Fortress").length, 2);
  assert.equal(exportedNames.filter(name => name === "Kapricus Carrier").length, 1);
  assert.equal(exportedNames.filter(name => name === "Cthonian Beserks").length, 2);
  assert.ok(!exportedNames.includes("Porteur Kapricus"));
  assert.ok(!exportedNames.includes("Brôkhyr Iron-master"));

  const hekatons = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Hekaton Land Fortress"
  );
  assert.equal(hekatons.length, 2);
  assert.ok(hekatons.first().find('selection[name="Panspectral Scanner"]').length > 0);

  const champions = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Einhyr Champion"
  );
  assert.equal(champions.length, 1);
  assert.ok(champions.find('selection[name="Weavefield crest"]').length > 0);

  const kapricus = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Kapricus Carrier"
  );
  assert.equal(kapricus.length, 1);
  assert.ok(kapricus.find('selection[name="Armoured hull"]').length > 0);
  assert.ok(kapricus.find('selection[name="Magna-coil autocannon"]').length > 0);
  assert.ok(kapricus.find('selection[name="Twin magna-coil autocannon"]').length > 0);
  assert.equal(
    kapricus.find('selection[name="Smoke Launcher"]').length,
    0,
    "the exact default inventory must not gain the optional Smoke Launcher"
  );

  const beserks = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Cthonian Beserks"
  );
  assert.equal(beserks.length, 2);
  for (const selection of beserks.toArray()) {
    const $unit = $(selection);
    assert.ok($unit.find('selection[name="Cthonian Beserk"]').length > 0);
    assert.ok($unit.find('selection[name="Heavy plasma axe"]').length > 0);
    assert.equal($unit.find('selection[name="Mole grenade launcher"]').length, 0);
    assert.equal($unit.find('selection[name="Concussion maul"]').length, 0);
  }
});

test("named E-COG variants are not partially split when one source loadout is incomplete or unknown", () => {
  const mutations = [
    {
      label:"one of the three named E-COG equipment blocks is missing",
      apply(modelEquipment) {
        const index = modelEquipment.findIndex(line => line.modelName === "E-COG");
        assert.notEqual(index,-1);
        modelEquipment.splice(index,1);
      }
    },
    {
      label:"one named E-COG loadout contains an unknown equipment item",
      apply(modelEquipment) {
        const line = modelEquipment.find(item => item.modelName === "E-COG");
        assert.ok(line);
        line.items.push({name:"Équipement E-COG inconnu",count:1});
      }
    }
  ];

  for (const mutation of mutations) {
    const parsed = JSON.parse(JSON.stringify(loadList()));
    const ironMaster = parsed.units.find(unit => unit.name === "Maître-Fer Brôkhyr");
    assert.ok(ironMaster);
    assert.equal(
      ironMaster.modelEquipment.filter(line => line.modelName === "E-COG").length,
      3
    );
    mutation.apply(ironMaster.modelEquipment);

    const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
    const report = resolution.reports.find(item => item.unit === "Maître-Fer Brôkhyr");
    assert.ok(report,mutation.label);
    assert.equal(report.ready,false,mutation.label);
    assert.ok(
      report.models.every(model => !model.name.startsWith("E-COG with ")),
      "the resolver must reject the entire variant split instead of accepting only the matching subset"
    );
    const unresolved = report.issues.find(issue => issue.code === "unresolved_models");
    assert.ok(unresolved,mutation.label);
    assert.ok(unresolved.details.some(detail =>
      detail.sourceName === "E-COG" &&
      detail.count === 3
    ),mutation.label);
  }
});

test("Beserk exact default-bundle mapping rejects excessive and unknown equipment inventories", () => {
  const mutations = [
    {
      label:"more axes than models",
      apply(items) {
        const axe = items.find(item => item.name === "Hache à plasma lourde");
        assert.ok(axe);
        axe.count = 6;
      }
    },
    {
      label:"an extra unrecognized item",
      apply(items) {
        items.push({name:"Équipement inconnu ajouté au test",count:1});
      }
    }
  ];

  for (const mutation of mutations) {
    const parsed = JSON.parse(JSON.stringify(loadList()));
    const beserks = parsed.units.find(unit => unit.name === "Beserks Cthoniens");
    assert.ok(beserks);
    mutation.apply(beserks.equipmentItems);

    const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
    const report = resolution.reports.find(item => item.unit === "Beserks Cthoniens");
    assert.ok(report,mutation.label);
    assert.equal(report.ready,false,mutation.label);
  }
});

test("Kapricus exact default-bundle mapping rejects incomplete and unknown equipment inventories", () => {
  const mutations = [
    {
      label:"missing one listed item",
      apply(items) {
        const index = items.findIndex(item => item.name === "Coque blindée");
        assert.notEqual(index,-1);
        items.splice(index,1);
      }
    },
    {
      label:"an extra unrecognized item",
      apply(items) {
        items.push({name:"Équipement inconnu ajouté au test",count:1});
      }
    }
  ];

  for (const mutation of mutations) {
    const parsed = JSON.parse(JSON.stringify(loadList()));
    const kapricus = parsed.units.find(unit => unit.name === "Porteur Kapricus");
    assert.ok(kapricus);
    mutation.apply(kapricus.equipmentItems);

    const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
    const report = resolution.reports.find(item => item.unit === "Porteur Kapricus");
    assert.ok(report,mutation.label);
    assert.equal(report.ready,false,mutation.label);
  }
});

