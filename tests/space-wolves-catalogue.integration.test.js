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
const { resolveTopLevelEntry, buildCatalogueEntryIndex } = require("../catalogue-resolver");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-space-wolves-alexandre63-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SPACE_WOLVES, "Imperium - Space Wolves.cat"),
    supplementalCatalogueXmls: [
      readFixture(SPACE_WOLVES, "Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Alexandre63 Space Wolves V11 roster preserves source totals and routes the chapter catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const catalogueContext = [pack.rootCatalogue, ...(pack.catalogues || [])];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const directBjorn = resolveTopLevelEntry(
    pack.rootCatalogue,catalogueContext,"Bjorn the Fell-Handed",parsed.units[0],
    pack.topLevelCatalogues,entryIndex
  );
  assert.equal(directBjorn?.name,"Bjorn the Fell-Handed");
  assert.equal(directBjorn?.target?.id,"c35a-6d78-2169-3d23");

  assert.equal(parsed.title, "Space wolves : V11 par Alexandre63");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    59
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Astartes - Space Wolves");
  assert.equal(pack.rootCatalogue.id, "94bb-3284-ee14-57a1");
  assert.equal(chapter.id, "space-wolves");
  assert.equal(chapter.name, "Space Wolves");

  const wolfScoutsSource = parsed.units.find(unit =>
    unit.name === "[SW] Scouts Space Wolves"
  );
  assert.ok(wolfScoutsSource);
  assert.deepEqual(
    wolfScoutsSource.modelBreakdown
      .map(row => [row.name,row.count])
      .sort((left,right) => left[0].localeCompare(right[0])),
    [
      ["Chef de Meute Scout",1],
      ["Loup de Chasse",1],
      ["Scouts Space Wolves",4]
    ].sort((left,right) => left[0].localeCompare(right[0]))
  );
  assert.deepEqual(
    wolfScoutsSource.modelEquipment
      .map(item => [item.modelName,item.modelCount,item.items.map(entry => entry.name).sort()])
      .sort((left,right) => left[0].localeCompare(right[0])),
    [
      ["Chef de Meute Scout",1,["Arme énergétique","Pistolet à plasma"].sort()],
      ["Loup de Chasse",1,["Griffes et crocs"]]
    ].sort((left,right) => left[0].localeCompare(right[0]))
  );

  assert.equal(resolution.reports.length,16);

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(readyNames,[
    "[SW] Björn Main Funeste",
    "[SW] Chasseurs Gris",
    "[SW] Griffes Sanglantes",
    "[SW] Loups Fenrissiens",
    "[SW] Loups Fenrissiens",
    "[SW] Prêtre Loup",
    "[SW] Preneurs de Têtes Gardes Loups",
    "[SW] Preneurs de Têtes Gardes Loups",
    "[SW] Ragnar Blackmane",
    "Dreadnought Ballistus",
    "Dreadnought Brutalis"
  ].sort());

  const reportsFor = name => resolution.reports.filter(report => report.unit === name);
  const issueDetails = (report,code) => (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);

  const headtakers = reportsFor("[SW] Preneurs de Têtes Gardes Loups");
  assert.equal(headtakers.length,2);
  assert.ok(headtakers.every(report => report.ready));

  const scouts = reportsFor("[SW] Scouts Space Wolves");
  assert.equal(scouts.length,1);
  assert.equal(scouts[0].matched,true);
  assert.equal(scouts[0].ready,false);
  assert.ok(
    issueDetails(scouts[0],"unmatched_equipment").some(detail =>
      detail.name === "Couteau de combat"
    )
  );
  assert.ok(
    issueDetails(scouts[0],"ambiguous_equipment").some(detail =>
      detail.sourceName === "Pistolet à plasma" &&
      detail.candidateEntryIds?.length === 2
    )
  );

  const terminators = reportsFor("[SW] Terminators Gardes Loups");
  assert.equal(terminators.length,2);
  assert.ok(terminators.every(report =>
    report.matched && !report.ready &&
    report.issues.some(issue => issue.code === "ambiguous_equipment") &&
    report.issues.some(issue => issue.code === "catalogue_constraints_or_warnings")
  ));

  const logan = reportsFor("[SW] Logan Grimnar")[0];
  assert.ok(
    issueDetails(logan,"unmatched_equipment").some(detail =>
      detail.name === "Bolter Tempête"
    ),
    "the ALN Storm Bolter profile does not match the pinned catalogue BS characteristic"
  );

  const arjac = reportsFor("[SW] Arjac Rockfist")[0];
  assert.ok(
    issueDetails(arjac,"unmatched_equipment").some(detail =>
      detail.name === "Marteau à Ennemis"
    ),
    "the ALN Foehammer profiles must not bypass the differing catalogue range and Strength values"
  );

  assert.equal(resolution.reports.filter(report => report.ready).length,11);
  assert.equal(resolution.reports.filter(report => !report.ready).length,5);
});

test("Space Wolves ROSZ export rejects the full roster but serializes its eleven verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
  assert.equal(resolution.reports.length, 16);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 11);
  assert.equal(resolution.resolvedUnits.length, 11);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 5);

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
  assert.equal(forces.attr("catalogueId"), "94bb-3284-ee14-57a1");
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
  assert.equal(exportedNames.filter(name => name === "Wolf Guard Headtakers").length, 2);
  assert.equal(exportedNames.filter(name => name === "Fenrisian Wolves").length, 2);
  assert.ok(!exportedNames.includes("Wolf Scouts"));
  assert.ok(!exportedNames.includes("Wolf Guard Terminators"));
  assert.ok(!exportedNames.includes("Logan Grimnar"));
  assert.ok(!exportedNames.includes("Arjac Rockfist"));

  const headtakers = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Wolf Guard Headtakers"
  );
  assert.equal(headtakers.length, 2);
  assert.ok(headtakers.toArray().every(selection =>
    $(selection).find('selection[type="model"]').length > 0
  ));

  const bjorn = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Bjorn the Fell-Handed"
  );
  assert.equal(bjorn.length, 1);

  const ballistus = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Ballistus Dreadnought"
  );
  assert.equal(ballistus.length, 1);
});



test("Clink Space Wolves source preserves the named Pack Leader but does not guess the four generic Terminator loadouts", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES,"aln-space-wolves-clink-terminators.html")
  );
  const cards = parsed.units.filter(unit =>
    unit.name === "[SW] Terminators Gardes Loups"
  );
  assert.equal(cards.length,1);
  const card = cards[0];
  assert.equal(card.models,5);
  assert.deepEqual(
    card.modelBreakdown.map(row => [row.name,row.count]),
    [
      ["Chef de Meute Terminator Garde Loup",1],
      ["[SW] Terminators Gardes Loups",4]
    ]
  );
  assert.deepEqual(
    card.equipmentItems.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Arme énergétique de maître",1],
      ["Bolter Storm",1]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );
  assert.equal(card.modelEquipment.length,1);
  assert.equal(card.modelEquipment[0].modelName,"Chef de Meute Terminator Garde Loup");
  assert.deepEqual(
    card.modelEquipment[0].items.map(item => [item.name,item.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Arme énergétique de maître",1],
      ["Bolter Storm",1]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );

  const focused = {
    ...parsed,
    title:"Clink five-model Wolf Guard Terminator allocation regression",
    units:[card]
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused,pack);
  assert.equal(resolution.reports.length,1);
  assert.equal(resolution.reports[0].catalogueUnitName,"Wolf Guard Terminators");
  assert.equal(resolution.reports[0].matched,true);
  assert.equal(
    resolution.reports[0].ready,
    false,
    JSON.stringify({
      modelBreakdown:card.modelBreakdown,
      equipmentItems:card.equipmentItems,
      modelEquipment:card.modelEquipment,
      report:resolution.reports[0]
    },null,2)
  );
  assert.equal(resolution.resolvedUnits.length,0);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title:focused.title
    }),
    /toutes les cartes ALN/
  );
});
