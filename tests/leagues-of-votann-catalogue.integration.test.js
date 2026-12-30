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
  const buriDiagnostic = resolution.reports.find(report => report.unit === "Buri Aegnirssen");
  assert.equal(
    resolution.reports.filter(report => report.ready).length,
    12,
    JSON.stringify(buriDiagnostic,null,2)
  );
  assert.equal(resolution.resolvedUnits.length, 12);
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
    "Buri Aegnirssen",
    "Kapricus Carrier",
    "Memnyr Strategist",
    "Sagitaur"
  ].sort());
});

test("Leagues of Votann ROSZ export rejects the full roster but serializes its twelve verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1905);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 63);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 12);

  const resolvedBuri = resolution.reports.find(report => report.unit === "Buri Aegnirssen");
  assert.ok(resolvedBuri);
  assert.equal(resolvedBuri.matched, true);
  assert.equal(resolvedBuri.ready, true);
  assert.equal(resolvedBuri.catalogueUnitName, "Buri Aegnirssen");

  const resolvedKapricus = resolution.reports.find(report => report.unit === "Porteur Kapricus");
  assert.ok(resolvedKapricus);
  assert.equal(resolvedKapricus.matched, true);
  assert.equal(resolvedKapricus.ready, true);
  assert.equal(resolvedKapricus.catalogueUnitName, "Kapricus Carrier");

  const blockedIronMaster = resolution.reports.find(report => report.unit === "Maître-Fer Brôkhyr");
  assert.ok(blockedIronMaster);
  assert.equal(blockedIronMaster.matched, true);
  assert.equal(blockedIronMaster.ready, false);
  assert.ok(blockedIronMaster.issues.some(issue => issue.code === "unresolved_models"));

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

  assert.equal(exportedNames.length, 12);
  assert.deepEqual(exportedNames, expectedNames);
  assert.equal(exportedNames.filter(name => name === "Brôkhyr Thunderkyn").length, 2);
  assert.equal(exportedNames.filter(name => name === "Hekaton Land Fortress").length, 2);
  assert.equal(exportedNames.filter(name => name === "Buri Aegnirssen").length, 1);
  assert.equal(exportedNames.filter(name => name === "Kapricus Carrier").length, 1);
  assert.equal(exportedNames.filter(name => name === "Cthonian Beserks").length, 2);
  assert.ok(!exportedNames.includes("Porteur Kapricus"));
  assert.ok(!exportedNames.includes("Brôkhyr Iron-master"));

  const buriSelection = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Buri Aegnirssen"
  );
  assert.equal(buriSelection.length, 1);
  assert.ok(buriSelection.find('selection[name="Autoch-pattern bolt pistol"]').length > 0);
  assert.ok(buriSelection.find('selection[name="Bane"]').length > 0);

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

