const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { buildCatalogueEntryIndex } = require("../catalogue-resolver");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const SORORITAS = path.join(FIXTURES, "sororitas-11e");
const SHARED = path.join(FIXTURES, "admech-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-sororitas-avoir-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(SORORITAS, "Imperium - Adepta Sororitas.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(SHARED, "Library - Titans.cat"), "utf8"),
      fs.readFileSync(path.join(SHARED, "Imperium - Agents of the Imperium Library.cat"), "utf8"),
      fs.readFileSync(path.join(SHARED, "Imperium - Imperial Knights - Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(SHARED, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Adepta Sororitas V11 roster preserves its source totals, duplicate cards and attached roles", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 82);

  const battleSisters = parsed.units.filter(unit => unit.name === "Escouade de Soeurs de Bataille");
  assert.equal(battleSisters.length, 2, "The two Battle Sisters cards must remain separate.");

  const arcoFlagellants = parsed.units.filter(unit => unit.name === "Arco-Flagellants");
  assert.equal(arcoFlagellants.length, 2, "The two Arco-Flagellant cards must remain separate.");

  const leaders = parsed.units.filter(unit => unit.isLeader);
  assert.equal(leaders.length, 4);
  assert.ok(leaders.every(unit => unit.roleLabel === "Meneur"));

  const supportUnits = parsed.units.filter(unit => unit.isSupport);
  assert.equal(supportUnits.length, 1);
  assert.equal(supportUnits[0].roleLabel, "Appui");

  const celestine = parsed.units.find(unit => unit.name === "Sainte Célestine");
  assert.ok(celestine);
  assert.equal(celestine.models, 3);
  assert.deepEqual(
    celestine.modelBreakdown.map(model => [model.name,model.count]).sort(),
    [["Célestine",1],["Geminae Superia",2]].sort()
  );
  assert.deepEqual(
    celestine.modelEquipment.map(model => [
      model.modelName,
      model.modelCount ?? 1,
      model.items.map(item => [item.name,item.count]).sort()
    ]),
    [
      ["Célestine",1,[["La Lame Ardente",1]]],
      ["Geminae Superia",2,[["Arme énergétique",2],["Pistolet bolter",2]]]
    ]
  );

  assert.equal(resolveFactionCatalogue("Adepta Sororitas", parsed.units).id, "adepta-sororitas");
});

test("public Adepta Sororitas V11 roster is inspected against its pinned catalogue pack", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Imperium - Adepta Sororitas");
  assert.equal(pack.rootCatalogue.id, "b39e-4401-8f3e-fdf7");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    [
      "Imperium - Agents of the Imperium Library",
      "Imperium - Imperial Knights - Library",
      "Library - Titans"
    ].sort()
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 16);
  assert.ok(
    resolution.reports.every(report => report.matched),
    JSON.stringify(resolution.reports.filter(report => !report.matched),null,2)
  );

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.equal(readyReports.length,10);
  assert.deepEqual(
    readyReports.map(report => report.unit).sort(),
    [
      "Arco-Flagellants",
      "Arco-Flagellants",
      "Célestes Sacro-saintes",
      "Escouade Repentia",
      "Escouade Retributor",
      "Escouade Zéphyrine",
      "Exo-harnais Parangon",
      "Exorcist",
      "Hospitalière",
      "Morvenn Vahl"
    ].sort()
  );

  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.equal(blockedReports.length,6);
  assert.deepEqual(
    blockedReports.map(report => report.unit).sort(),
    [
      "Chanoinesse",
      "Chanoinesse à réacteur dorsal",
      "Escouade de Soeurs de Bataille",
      "Escouade de Soeurs de Bataille",
      "Escouade Séraphine",
      "Sainte Célestine"
    ].sort()
  );

  const sacresants = readyReports.find(report => report.unit === "Célestes Sacro-saintes");
  assert.ok(sacresants);
  assert.deepEqual(
    sacresants.models.map(model => [model.name,model.count]).sort(),
    [["Celestian Sacresant",9],["Sacresant Superior",1]].sort()
  );
  for (const model of sacresants.models) {
    assert.deepEqual(
      model.equipment.map(item => [item.name,item.count]).sort(),
      [["Bolt pistol",model.count],["Hallowed mace",model.count]].sort()
    );
  }

  const hospitaller = readyReports.find(report => report.unit === "Hospitalière");
  assert.ok(hospitaller);
  assert.deepEqual(
    hospitaller.models[0].equipment.map(item => [item.name,item.count]).sort(),
    [["Bolt pistol",1],["Chirurgeon's tools",1]].sort()
  );

  const repentia = readyReports.find(report => report.unit === "Escouade Repentia");
  assert.ok(repentia);
  assert.deepEqual(
    repentia.models.map(model => [model.name,model.count]).sort(),
    [["Repentia Superior",1],["Sister Repentia",9]].sort()
  );

  const retributors = readyReports.find(report => report.unit === "Escouade Retributor");
  assert.ok(retributors);
  const retributorSuperior = retributors.models.find(model => model.name === "Retributor Superior");
  const regularRetributors = retributors.models.find(model => model.name === "Retributor");
  assert.equal(retributorSuperior?.count,1);
  assert.equal(regularRetributors?.count,4);
  assert.ok(regularRetributors.equipment.some(item =>
    item.name === "Multi-melta" && item.count === 4
  ));

  const zephyrim = readyReports.find(report => report.unit === "Escouade Zéphyrine");
  assert.ok(zephyrim);
  assert.deepEqual(
    zephyrim.models.map(model => [model.name,model.count]).sort(),
    [["Zephyrim",9],["Zephyrim Superior",1]].sort()
  );

  const morvenn = readyReports.find(report => report.unit === "Morvenn Vahl");
  assert.ok(morvenn);
  assert.deepEqual(
    morvenn.models[0].equipment.map(item => item.name).sort(),
    ["Fidelis","Lance of Illumination","Paragon missile launcher"].sort()
  );

  const battleSisters = blockedReports.filter(report =>
    report.unit === "Escouade de Soeurs de Bataille"
  );
  assert.equal(battleSisters.length,2);
  assert.ok(battleSisters.every(report =>
    report.issues.some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      issue.details.some(detail =>
        String(detail).includes("Wargear 1") || String(detail).includes("Wargear 4")
      )
    )
  ), "Mutually exclusive Battle Sister weapon groups must not be inferred from aggregate counts.");

  const canoness = blockedReports.find(report => report.unit === "Chanoinesse");
  assert.ok(canoness);
  assert.ok(canoness.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail => detail.sourceName === "Pistolet bolter") &&
    issue.details.some(detail => detail.sourceName === "Arme énergétique")
  ));

  const seraphim = blockedReports.find(report => report.unit === "Escouade Séraphine");
  assert.ok(seraphim);
  assert.ok(seraphim.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail =>
      detail.name === "Pistolet bolter" &&
      String(detail.reason || "").includes("cannot be distributed evenly")
    )
  ));

  const jumpCanoness = blockedReports.find(report =>
    report.unit === "Chanoinesse à réacteur dorsal"
  );
  assert.ok(jumpCanoness);
  assert.ok(jumpCanoness.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail => String(detail).includes("Wargear 1") &&
      String(detail).includes("max 1"))
  ));

  const saintCelestine = blockedReports.find(report => report.unit === "Sainte Célestine");
  assert.ok(saintCelestine);
  assert.ok(saintCelestine.issues.some(issue =>
    issue.code === "unresolved_models" &&
    issue.details.some(detail => detail.sourceName === "Geminae Superia")
  ));
  const sourceCelestine = parsed.units.find(unit => unit.name === "Sainte Célestine");
  const sourceGeminae = sourceCelestine.modelBreakdown.find(model => model.name === "Geminae Superia");
  assert.ok(sourceGeminae);
  assert.equal(sourceGeminae.stats.W,"2");
  assert.equal(sourceGeminae.stats.LD,"6+");

  const catalogueEntryIndex = buildCatalogueEntryIndex([
    pack.rootCatalogue,
    ...(pack.catalogues || [])
  ]);
  const catalogueCanoness = catalogueEntryIndex.get("c338-14f9-4ee-f223");
  assert.equal(catalogueCanoness?.name,"Canoness");
  const canonessWargear1 = catalogueCanoness.selectionEntryGroups.find(group =>
    group.name === "Wargear 1"
  );
  assert.ok(canonessWargear1);
  assert.ok(canonessWargear1.constraints.some(constraint =>
    constraint.type === "max" && constraint.value === 1
  ));

  const canonessRodOptions = canonessWargear1.selectionEntries.filter(option =>
    option.entryLinks.some(link => link.targetId === "c367-262e-0ded-c35c")
  );
  assert.deepEqual(
    canonessRodOptions.map(option => option.name),
    ["Plasma pistol, Power weapon, Rod of Office"]
  );
  const canonessBoltPowerOption = canonessWargear1.selectionEntries.find(option =>
    option.name === "Bolt Pistol, Power weapon"
  );
  assert.ok(canonessBoltPowerOption);
  assert.deepEqual(
    canonessBoltPowerOption.entryLinks.map(link => link.targetId).sort(),
    ["4ef1-dc81-763b-3ac3","73a2-b352-f971-e18d"].sort()
  );
  const requiredCanonessLoadoutIds = [
    "73a2-b352-f971-e18d",
    "4ef1-dc81-763b-3ac3",
    "c367-262e-0ded-c35c"
  ];
  const completeCanonessLoadoutOptions = canonessWargear1.selectionEntries.filter(option => {
    const linkedIds = new Set(option.entryLinks.map(link => link.targetId));
    return requiredCanonessLoadoutIds.every(id => linkedIds.has(id));
  });
  assert.equal(
    completeCanonessLoadoutOptions.length,
    0,
    "No single Canoness Wargear 1 parent option represents the ALN Bolt pistol + Power weapon + Rod of Office loadout."
  );

  const catalogueGeminae = catalogueEntryIndex.get("c342-31c0-252f-1b4a");
  assert.equal(catalogueGeminae?.name,"Geminae Superia");
  const catalogueGeminaeProfile = catalogueGeminae.profiles.find(profile =>
    profile.name === "Geminae Superia" && profile.typeName === "Unit"
  );
  assert.ok(catalogueGeminaeProfile);
  assert.equal(catalogueGeminaeProfile.characteristics.W,"2");
  assert.equal(catalogueGeminaeProfile.characteristics.LD,"7+");
  assert.notEqual(sourceGeminae.stats.LD,catalogueGeminaeProfile.characteristics.LD);
});


test("Adepta Sororitas ROSZ export rejects the full roster but serializes the 10 verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 10);
  assert.equal(resolution.resolvedUnits.length, 10);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 6);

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
  assert.equal($("costs").length, 0, "YellowScribe/TTS exports must omit point costs.");

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "b39e-4401-8f3e-fdf7");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 10);
  assert.deepEqual(exportedNames, expectedNames);
});
