const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { findCatalogueEntry } = require("../catalogue-resolver");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const RAVEN_GUARD = path.join(FIXTURES, "raven-guard-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-raven-guard-dbunny-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(RAVEN_GUARD, "Imperium - Raven Guard.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        RAVEN_GUARD,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function reportFor(reports, unitName) {
  const report = reports.find(item => item.unit === unitName);
  assert.ok(report, "Missing Raven Guard report for " + unitName);
  return report;
}

function issueFor(report, code) {
  return (report.issues || []).find(issue => issue.code === code);
}

test("Raven Guard V11 roster resolves nine of fourteen cards and preserves five blockers", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const allCatalogues = [pack.rootCatalogue, ...pack.catalogues];

  assert.equal(parsed.points, 1915);
  assert.equal(parsed.units.length, 14);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    64
  );
  assert.equal(resolution.reports.length, 14);
  assert.equal(pack.rootCatalogue.id, "6e59-e1ee-47ad-6ce5");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.equal(readyNames.length, 9);
  assert.deepEqual(readyNames, [
    "[RG] Aethon Shaan",
    "[RG] Kayvaan Shrike",
    "Archiviste en Armure Phobos",
    "Capitaine en Armure Phobos",
    "Chapelain à réacteur dorsal",
    "Escouade Inceptor",
    "Escouade Infiltrator",
    "Escouade de Vétérans d'Avant-garde à réacteurs dorsaux",
    "Intercessors d'assaut à réacteurs dorsaux"
  ].sort());
  assert.equal(resolution.reports.filter(report => report.matched).length, 13);
  assert.equal(resolution.resolvedUnits.length, 9);
  assert.equal(resolution.ready, false);

  const incursors = reportFor(resolution.reports, "Escouade Incursor");
  assert.ok(issueFor(incursors, "ambiguous_equipment"));
  assert.equal(issueFor(incursors, "unmatched_equipment"), undefined);
  const incursorSource = parsed.units.find(unit =>
    unit.name === "Escouade Incursor"
  );
  assert.equal(
    incursorSource.equipmentItems.find(item =>
      item.name === "Mine Disruptrice"
    )?.count,
    10
  );
  assert.deepEqual(
    incursorSource.modelBreakdown.map(row => ({
      name: row.name,
      count: row.count
    })),
    [
      { name: "Incursor Sergeant", count: 1 },
      { name: "Escouade Incursor", count: 9 }
    ]
  );
  assert.ok(incursorSource.modelEquipment.some(line =>
    line.modelName === "Incursor Sergeant" && line.items.length === 3
  ));

  const reivers = reportFor(resolution.reports, "Escouade Reiver");
  assert.ok(issueFor(reivers, "ambiguous_equipment"));
  assert.ok(issueFor(reivers, "catalogue_constraints_or_warnings"));
  const reiverSource = parsed.units.find(unit =>
    unit.name === "Escouade Reiver"
  );
  assert.equal(
    reiverSource.modelEquipment.find(line =>
      line.modelName === "Reiver Sergeant"
    )?.items.find(item => item.name === "Carabine Bolter")?.count,
    4
  );

  const phobosLieutenant = reportFor(
    resolution.reports,
    "Lieutenant en Armure Phobos"
  );
  assert.ok(issueFor(phobosLieutenant, "unmatched_equipment"));
  assert.ok(
    issueFor(phobosLieutenant, "unmatched_equipment").details.some(detail =>
      (typeof detail === "string" ? detail : detail?.name) === "Pistolet bolter"
    )
  );
  const sourcePistol = parsed.units.find(unit =>
    unit.name === "Lieutenant en Armure Phobos"
  ).weapons.find(weapon => weapon.name === "Pistolet bolter");
  const catalogueSpecialPistol = findCatalogueEntry(
    allCatalogues,
    "df68-3bb2-20da-9a40"
  ).profiles.find(profile => profile.name === "Special-issue Bolt Pistol");
  assert.deepEqual(
    [sourcePistol.Range, sourcePistol.A, sourcePistol.BSWS, sourcePistol.S, sourcePistol.AP, sourcePistol.D],
    ["12", "1", "2+", "5", "-1", "1"]
  );
  assert.deepEqual(
    [
      catalogueSpecialPistol.characteristics.Range,
      catalogueSpecialPistol.characteristics.A,
      catalogueSpecialPistol.characteristics.BS,
      catalogueSpecialPistol.characteristics.S,
      catalogueSpecialPistol.characteristics.AP,
      catalogueSpecialPistol.characteristics.D
    ],
    ['12"', "1", "3+", "5", "-2", "1"]
  );

  const invictor = reportFor(
    resolution.reports,
    "Exo-harnais tactique Invictor"
  );
  assert.ok(issueFor(invictor, "unmatched_equipment"));
  const invictorSource = parsed.units.find(unit =>
    unit.name === "Exo-harnais tactique Invictor"
  );
  const sourceIronhail = invictorSource.weapons.find(weapon =>
    weapon.name === "Mitrailleuse Grêle d'Acier jumelée"
  );
  const catalogueIronhail = findCatalogueEntry(
    allCatalogues,
    "e74e-ae70-498e-3d7b"
  ).profiles.find(profile => profile.name === "Ironhail Heavy Stubbers");
  assert.deepEqual(
    [sourceIronhail.Range, sourceIronhail.A, sourceIronhail.BSWS, sourceIronhail.S, sourceIronhail.AP, sourceIronhail.D],
    ["36", "3", "3+", "4", "0", "1"]
  );
  assert.deepEqual(
    [
      catalogueIronhail.characteristics.Range,
      catalogueIronhail.characteristics.A,
      catalogueIronhail.characteristics.BS,
      catalogueIronhail.characteristics.S,
      catalogueIronhail.characteristics.AP,
      catalogueIronhail.characteristics.D
    ],
    ['36"', "6", "3+", "4", "-1", "1"]
  );

  const lancer = reportFor(resolution.reports, "Gladiator Lancer");
  assert.equal(lancer.matched, false);
  assert.ok(issueFor(lancer, "unit_not_found"));
  const lancerCandidates = pack.catalogues.flatMap(catalogue =>
    catalogue.sharedSelectionEntries || []
  ).filter(entry => entry.name === "Gladiator Lancer");
  assert.equal(lancerCandidates.length, 2);
  assert.ok(lancerCandidates.some(entry =>
    (entry.selectionGroups || []).some(group =>
      (group.options || []).some(option => option.name === "Multi-melta")
    )
  ));
});

test("Raven Guard ROSZ export remains all-or-nothing while the nine verified cards serialize", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 9);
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
  const topLevelSelections = $("force > selections > selection");
  const exportedUnitNames = topLevelSelections
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  assert.deepEqual(exportedUnitNames, [
    "Aethon Shaan",
    "Assault Intercessors with Jump Packs",
    "Captain in Phobos Armour",
    "Chaplain with Jump Pack",
    "Inceptor Squad",
    "Infiltrator Squad",
    "Kayvaan Shrike",
    "Librarian in Phobos Armour",
    "Vanguard Veteran Squad with Jump Packs"
  ].sort());

  const aethon = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Aethon Shaan"
  );
  assert.equal(aethon.length, 1);
  assert.ok(aethon.find('selection[name="Claws of Severax"]').length > 0);
  assert.ok(aethon.find('selection[name="Heavy Bolt Pistol"]').length > 0);

  const shrike = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Kayvaan Shrike"
  );
  assert.equal(shrike.length, 1);
  assert.ok(shrike.find(`selection[name="Raven's Talons"]`).length > 0);
  assert.ok(shrike.find('selection[name="Raven\\'s Talons"]').length > 0);
});
