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
const IRON_HANDS = path.join(FIXTURES, "iron-hands-11e");
const SPACE_WOLVES = path.join(FIXTURES, "space-wolves-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-iron-hands-kevmeg-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(IRON_HANDS, "Imperium - Iron Hands.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        IRON_HANDS,
        "Imperium - Space Marines shared subset.cat"
      )
    ],
    gameSystemXml: readFixture(SPACE_WOLVES, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function reportFor(reports, unitName, predicate = () => true) {
  const report = reports.find(item =>
    item.unit === unitName && predicate(item)
  );
  assert.ok(report, `Missing Iron Hands report for ${unitName}`);
  return report;
}

function equipmentNames(report) {
  return (report.models || []).flatMap(model =>
    (model.equipment || []).map(item => item.name)
  );
}

function issueFor(report, code) {
  return (report.issues || []).find(issue => issue.code === code);
}

test("Iron Hands V11 roster resolves ten of fourteen cards and preserves all four blockers", (t) => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const allCatalogues = [pack.rootCatalogue, ...pack.catalogues];

  assert.equal(parsed.points, 1935);
  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 45);
  assert.equal(resolution.reports.length, 14);
  assert.equal(pack.rootCatalogue.id, "f27e-18c0-b73e-748e");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");
  assert.equal(pack.gameSystem.id, "sys-352e-adc2-7639-d610");

  const readyNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.unit)
    .sort();
  assert.equal(readyNames.length, 10);
  assert.deepEqual(readyNames, [
    "[IH] Caanok Var",
    "[IH] Révérend de Fer Feirros",
    "Apothicaire",
    "Apothicaire",
    "Dreadnought Ballistus",
    "Dreadnought Ballistus",
    "Escouade Eliminator",
    "Escouade Hellblaster",
    "Escouade Infernus",
    "Rhino"
  ].sort());
  assert.equal(resolution.reports.filter(report => report.matched).length, 13);
  assert.equal(resolution.resolvedUnits.length, 10);
  assert.equal(resolution.ready, false);

  const caanok = reportFor(resolution.reports, "[IH] Caanok Var");
  assert.equal(caanok.catalogueUnitName, "Caanok Var");
  assert.ok(equipmentNames(caanok).includes("Storm bolter"));
  assert.ok(equipmentNames(caanok).includes("Axiom"));

  const feirros = reportFor(resolution.reports, "[IH] Révérend de Fer Feirros");
  assert.equal(feirros.catalogueUnitName, "Iron Father Feirros");
  assert.ok(equipmentNames(feirros).includes("Gorgon's Wrath"));
  assert.ok(equipmentNames(feirros).includes("Medusan Manipuli"));

  const apothecaries = resolution.reports.filter(report =>
    report.unit === "Apothicaire" && report.ready
  );
  assert.equal(apothecaries.length, 2);
  assert.ok(apothecaries.every(report =>
    equipmentNames(report).includes("Reductor pistol")
  ));

  const rhino = reportFor(resolution.reports, "Rhino");
  assert.ok(equipmentNames(rhino).includes("Hunter-killer Missile"));

  const eliminators = resolution.reports.filter(report =>
    report.unit === "Escouade Eliminator"
  );
  assert.equal(eliminators.length, 2);
  const readyEliminator = reportFor(
    eliminators,
    "Escouade Eliminator",
    report => report.ready
  );
  assert.equal(
    readyEliminator.models.reduce((sum, model) => sum + model.count, 0),
    3
  );
  assert.ok(equipmentNames(readyEliminator).includes("Las Fusil"));

  const blockedEliminator = reportFor(
    eliminators,
    "Escouade Eliminator",
    report => !report.ready
  );
  assert.ok(issueFor(blockedEliminator, "ambiguous_equipment"));
  assert.ok(issueFor(blockedEliminator, "catalogue_constraints_or_warnings"));
  const blockedEliminatorSource = parsed.units.find(unit =>
    unit.name === "Escouade Eliminator" &&
    unit.modelBreakdown.some(row => row.name === "Escouade Eliminator")
  );
  assert.equal(
    blockedEliminatorSource.equipmentItems.find(item =>
      item.name === "Pistolet bolter"
    )?.count,
    1
  );
  assert.equal(
    blockedEliminatorSource.modelBreakdown.find(row =>
      row.name === "Escouade Eliminator"
    )?.count,
    2
  );

  const hellblaster = reportFor(resolution.reports, "Escouade Hellblaster");
  assert.ok(equipmentNames(hellblaster).includes("Plasma Incinerator"));
  assert.equal(
    hellblaster.models.reduce((sum, model) => sum + model.count, 0),
    10
  );

  const infernus = reportFor(resolution.reports, "Escouade Infernus");
  assert.ok(equipmentNames(infernus).includes("Pyreblaster"));
  assert.equal(
    infernus.models.reduce((sum, model) => sum + model.count, 0),
    10
  );

  const terminator = reportFor(
    resolution.reports,
    "Escouade Terminator"
  );
  assert.equal(terminator.ready, false);
  assert.ok(issueFor(terminator, "catalogue_constraints_or_warnings"));
  const terminatorSource = parsed.units.find(unit =>
    unit.name === "Escouade Terminator"
  );
  const terminatorSergeantLine = terminatorSource.modelEquipment.find(line =>
    line.modelName === "Sergent Terminator"
  );
  assert.ok(terminatorSergeantLine.items.some(item =>
    item.name === "Arme énergétique"
  ));
  assert.ok(terminatorSergeantLine.items.some(item =>
    item.name === "Poing tronçonneur"
  ));
  const terminatorSergeant = findCatalogueEntry(
    allCatalogues,
    "8d6f-4e34-562b-d381"
  );
  const sergeantMeleeOptions = terminatorSergeant.selectionEntryGroups
    .find(group => group.name === "Wargear 1")
    .selectionEntries.map(option => option.name)
    .sort();
  assert.deepEqual(
    sergeantMeleeOptions,
    ["Chainfist", "Power Fist", "Power Weapon"].sort()
  );
  assert.equal(
    terminatorSource.equipmentItems.find(item =>
      item.name === "Bolter Tempête"
    )?.count,
    9
  );
  assert.equal(
    terminatorSource.equipmentItems.find(item =>
      item.name === "Canon d'assaut"
    )?.count,
    2
  );

  const brutalis = reportFor(
    resolution.reports,
    "Dreadnought Brutalis"
  );
  assert.equal(brutalis.ready, false);
  assert.ok(issueFor(brutalis, "unmatched_equipment"));
  const brutalisSource = parsed.units.find(unit =>
    unit.name === "Dreadnought Brutalis"
  );
  const sourceIcarus = brutalisSource.weapons.find(weapon =>
    weapon.name === "Mitrailleuse Ironhail Icarus jumelée"
  );
  const catalogueIcarus = findCatalogueEntry(
    allCatalogues,
    "4290-63bb-ab92-09e6"
  ).profiles.find(profile => profile.typeName === "Ranged Weapons")
    .characteristics;
  assert.deepEqual(
    [sourceIcarus.Range, sourceIcarus.A, sourceIcarus.BSWS, sourceIcarus.S, sourceIcarus.AP, sourceIcarus.D],
    ["36", "3", "3+", "4", "0", "1"]
  );
  assert.deepEqual(
    [catalogueIcarus.Range, catalogueIcarus.A, catalogueIcarus.BS, catalogueIcarus.S, catalogueIcarus.AP, catalogueIcarus.D],
    ['36"', "3", "3+", "4", "-1", "1"]
  );
  assert.notEqual(sourceIcarus.AP, catalogueIcarus.AP);

  const ballistus = resolution.reports.filter(report =>
    report.unit === "Dreadnought Ballistus"
  );
  assert.equal(ballistus.length, 2);
  assert.ok(ballistus.every(report => report.ready));
  assert.ok(ballistus.every(report =>
    equipmentNames(report).includes("Ballistus missile launcher")
  ));

  const lancer = reportFor(resolution.reports, "Gladiator Lancer");
  assert.equal(lancer.matched, false);
  assert.ok(issueFor(lancer, "unit_not_found"));
  const lancerCandidates = pack.catalogues.flatMap(catalogue =>
    catalogue.sharedSelectionEntries || []
  ).filter(entry => entry.name === "Gladiator Lancer");
  assert.equal(lancerCandidates.length, 2);
  assert.ok(lancerCandidates.some(entry =>
    (entry.selectionEntryGroups || []).some(group =>
      (group.selectionEntries || []).some(option => option.name === "Multi-melta")
    )
  ));

  t.diagnostic(JSON.stringify({
    readyCards: resolution.reports
      .filter(report => report.ready)
      .map(report => report.unit),
    blockedCards: resolution.reports
      .filter(report => !report.ready)
      .map(report => ({
        unit: report.unit,
        matched: report.matched,
        issueCodes: (report.issues || []).map(issue => issue.code)
      }))
  }));
});

test("Iron Hands ROSZ export remains all-or-nothing while the ten verified cards serialize", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 10);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 4);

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
    "Apothecary",
    "Apothecary",
    "Ballistus Dreadnought",
    "Ballistus Dreadnought",
    "Caanok Var",
    "Eliminator Squad",
    "Hellblaster Squad",
    "Infernus Squad",
    "Iron Father Feirros",
    "Rhino"
  ].sort());

  const caanok = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Caanok Var"
  );
  assert.equal(caanok.length, 1);
  assert.ok(caanok.find('selection[name="Storm bolter"]').length > 0);
  assert.ok(caanok.find('selection[name="Axiom"]').length > 0);

  const hellblaster = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Hellblaster Squad"
  );
  assert.equal(hellblaster.length, 1);
  assert.ok(hellblaster.find('selection[name="Plasma Incinerator"]').length > 0);

  const ballistus = topLevelSelections.filter((_, selection) =>
    $(selection).attr("name") === "Ballistus Dreadnought"
  );
  assert.equal(ballistus.length, 2);
  assert.ok(ballistus.toArray().every(selection =>
    $(selection).find('selection[name="Ballistus missile launcher"]').length > 0
  ));
});


test("Azrael2999 independent Iron Hands source confirms the Brutalis Icarus profile mismatch and leaves the Gladiator Lancer ambiguous", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES,"aln-iron-hands-azrael2999-3500.html")
  );
  assert.equal(parsed.points,2625);
  assert.equal(parsed.units.length,23);
  assert.equal(parsed.units.reduce((sum,unit) => sum + unit.models,0),69);

  const brutalisSource = parsed.units.find(unit =>
    unit.name === "Dreadnought Brutalis"
  );
  const lancerSource = parsed.units.find(unit =>
    unit.name === "Gladiator Lancer"
  );
  assert.ok(brutalisSource);
  assert.ok(lancerSource);
  assert.equal(brutalisSource.models,1);
  assert.equal(lancerSource.models,1);

  const sourceIcarus = brutalisSource.weapons.find(weapon =>
    weapon.name === "Mitrailleuse Ironhail Icarus jumelée"
  );
  assert.deepEqual(
    [
      sourceIcarus.Range,
      sourceIcarus.A,
      sourceIcarus.BSWS,
      sourceIcarus.S,
      sourceIcarus.AP,
      sourceIcarus.D,
      sourceIcarus.Keywords
    ],
    ["36","3","3+","4","0","1","Anti-Vol 4+, Tir Rapide 3, Jumelé"]
  );
  assert.ok(
    lancerSource.equipmentItems.some(item => item.name === "Destructeur Laser Lancer")
  );
  assert.ok(
    !lancerSource.equipmentItems.some(item => /Multi-fuseur|Multi-melta/i.test(item.name))
  );

  const focused = {
    ...parsed,
    title:"Azrael2999 focused Iron Hands Brutalis and Gladiator Lancer regression",
    units:[brutalisSource,lancerSource]
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused,pack);
  assert.equal(resolution.reports.length,2);

  const brutalis = reportFor(resolution.reports,"Dreadnought Brutalis");
  assert.equal(brutalis.catalogueUnitName,"Brutalis Dreadnought");
  assert.equal(brutalis.matched,true);
  assert.equal(brutalis.ready,false);
  const brutalisIssue = issueFor(brutalis,"unmatched_equipment");
  assert.ok(brutalisIssue);
  assert.ok(brutalisIssue.details.some(item =>
    item.name === "Mitrailleuse Grêle d'Acier Icarus jumelée"
  ));

  const catalogueIcarus = findCatalogueEntry(
    [pack.rootCatalogue,...pack.catalogues],
    "4290-63bb-ab92-09e6"
  ).profiles.find(profile => profile.typeName === "Ranged Weapons")
    .characteristics;
  assert.deepEqual(
    [
      catalogueIcarus.Range,
      catalogueIcarus.A,
      catalogueIcarus.BS,
      catalogueIcarus.S,
      catalogueIcarus.AP,
      catalogueIcarus.D,
      catalogueIcarus.Keywords
    ],
    ['36"',"3","3+","4","-1","1","Anti-Fly 3+, Rapid Fire 3, Twin-linked"]
  );
  assert.notEqual(sourceIcarus.AP,catalogueIcarus.AP);
  assert.notEqual(
    sourceIcarus.Keywords.includes("Anti-Vol 4+"),
    catalogueIcarus.Keywords.includes("Anti-Fly 3+")
  );

  const lancer = reportFor(resolution.reports,"Gladiator Lancer");
  assert.equal(lancer.matched,false);
  assert.equal(lancer.ready,false);
  assert.ok(issueFor(lancer,"unit_not_found"));
  const lancerCandidates = pack.catalogues.flatMap(catalogue =>
    catalogue.sharedSelectionEntries || []
  ).filter(entry => entry.name === "Gladiator Lancer");
  assert.equal(lancerCandidates.length,2);
  assert.ok(lancerCandidates.some(entry =>
    (entry.selectionEntryGroups || []).some(group =>
      (group.selectionEntries || []).some(option => option.name === "Multi-melta")
    )
  ));

  assert.equal(resolution.ready,false);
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
