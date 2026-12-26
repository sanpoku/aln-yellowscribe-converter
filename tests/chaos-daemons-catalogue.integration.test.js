const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries,
  unitProfileMatches
} = require("../catalogue-resolver");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const DAEMONS = path.join(FIXTURES, "chaos-daemons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeChaosDaemonsPack() {
  return parseCataloguePack({
    rootXml: readFixture(DAEMONS, "Chaos - Chaos Daemons.cat"),
    libraryXmls: [
      readFixture(DAEMONS, "Chaos - Chaos Daemons Library.cat")
    ],
    gameSystemXml: readFixture(DAEMONS, "Warhammer 40,000.gst")
  });
}

function reportSummary(report) {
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

test("public Chaos Daemons 2000-point ALN roster preserves cards, leaders and model figures", () => {
  const html = readFixture(FIXTURES, "aln-chaos-daemons-2000pt.html");
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 21);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 76);
  assert.equal(parsed.units.filter(unit => unit.isLeader).length, 6);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Legiones Daemonica")));

  const named = name => parsed.units.filter(unit => unit.name === name);
  assert.equal(named("Nurglings").length, 2);
  assert.ok(named("Nurglings").every(unit => unit.models === 3));
  assert.equal(named("Portepestes").length, 2);
  assert.ok(named("Portepestes").every(unit =>
    unit.modelCompositionKnown &&
    unit.modelBreakdown.some(model => model.name === "Pouacre" && model.count === 1) &&
    unit.modelBreakdown.some(model => model.name === "Portepestes" && model.count === 9) &&
    unit.modelEquipment.some(item => item.modelName === "Pouacre")
  ));
  assert.equal(named("Sanguinaires").length, 3);
  assert.ok(named("Sanguinaires").every(unit => unit.models === 10));
  assert.equal(named("Bêtes de Nurgle").length, 3);
  assert.equal(named("Canon à Crânes").length, 2);
  assert.equal(named("Equarrisseurs").length, 1);
  assert.equal(named("Molosses de Khorne").length, 1);
  const hounds = named("Molosses de Khorne")[0];
  assert.ok(hounds.modelCompositionKnown);
  assert.deepEqual(
    hounds.modelBreakdown.map(model => [model.name, model.count]),
    [["Molosse de Sang", 1], ["Molosses de Khorne", 4]]
  );
  assert.ok(hounds.modelEquipment.some(item =>
    item.modelName === "Molosse de Sang" &&
    item.items.some(equipment => equipment.name === "Rugissement Brûlant")
  ));
});

test("source-backed Chaos Daemons roster routes every card and validates exact catalogue allocations", () => {
  const parsed = extractAlnListJson(readFixture(FIXTURES, "aln-chaos-daemons-2000pt.html"));
  const pack = makeChaosDaemonsPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(pack.rootCatalogue.name, "Chaos - Chaos Daemons");
  assert.equal(resolution.reports.length, 21);
  assert.ok(
    resolution.reports.every(report => report.matched),
    JSON.stringify(resolution.reports.filter(report => !report.matched).map(reportSummary), null, 2)
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const modelsFor = (catalogueUnitName, sourceUnit) => {
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      catalogueUnitName,
      sourceUnit,
      pack.topLevelCatalogues,
      entryIndex
    );
    assert.ok(entry, `Expected a catalogue entry for ${catalogueUnitName}`);
    return resolveModelEntries(entry.entryId, entry.target, catalogueContext, entryIndex);
  };

  const readyReports = resolution.reports.filter(report => report.ready);
  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.equal(readyReports.length, 15);
  assert.deepEqual(
    blockedReports.map(report => report.unit).sort(),
    [
      "Equarrisseurs",
      "Portepestes",
      "Portepestes",
      "Sanguinaires",
      "Sanguinaires",
      "Sanguinaires"
    ]
  );

  // The six unresolved cards have an ALN Leadership value of 6+, while every
  // corresponding model in the pinned 11th-edition catalogue has 7+.
  // Keep the mismatch visible and fail closed instead of using name aliases
  // to export contradictory model profiles.
  for (const report of blockedReports) {
    const sourceUnit = parsed.units.find((unit, index) =>
      unit.name === report.unit && resolution.reports[index] === report
    );
    assert.ok(sourceUnit);
    assert.ok(sourceUnit.modelBreakdown.length > 0);
    assert.ok(sourceUnit.modelBreakdown.every(model => model.stats?.LD === "6+"));

    const catalogueModels = modelsFor(report.catalogueUnitName, sourceUnit);
    assert.ok(catalogueModels.length > 0);
    for (const catalogueModel of catalogueModels) {
      const unitProfiles = (catalogueModel.matchingProfiles || catalogueModel.profiles || [])
        .filter(profile => String(profile.typeName).toLowerCase() === "unit");
      assert.ok(unitProfiles.length > 0);
      assert.ok(unitProfiles.every(profile => profile.characteristics.LD === "7+"));
      assert.ok(sourceUnit.modelBreakdown.every(model =>
        !unitProfileMatches(model.stats, unitProfiles)
      ));
    }
    assert.ok(report.issues.some(issue => issue.code === "unresolved_models"));
  }

  const bloodthirster = resolution.reports.find(report => report.unit === "Buveur de Sang");
  assert.deepEqual(
    bloodthirster.models[0].equipment.map(item => item.name).sort(),
    ["Great axe of Khorne", "Hellfire breath"]
  );
  const poxbringer = resolution.reports.find(report => report.unit === "Porte-Vérole");
  assert.equal(poxbringer.models[0].equipment[0].name, "Foul balesword");
  const bilepiper = resolution.reports.find(report => report.unit === "Comique Tripier");
  assert.equal(bilepiper.models[0].equipment[0].name, "Marotter");
  const hounds = resolution.reports.find(report => report.unit === "Molosses de Khorne");
  assert.deepEqual(
    hounds.models.map(model => [model.name, model.count]),
    [["Gore Hound", 1], ["Flesh Hound", 4]]
  );
  assert.ok(hounds.ready);

  const skullCannons = resolution.reports.filter(report => report.unit === "Canon à Crânes");
  assert.equal(skullCannons.length, 2);
  const nurglings = resolution.reports.filter(report => report.unit === "Nurglings");
  assert.equal(nurglings.length, 2);
  const bloodletters = resolution.reports.filter(report => report.unit === "Sanguinaires");
  assert.equal(bloodletters.length, 3);
  assert.ok(bloodletters.every(report => !report.ready));
});


test("Chaos Daemons ROSZ export rejects the full roster but serializes the 15 verified selections", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-chaos-daemons-2000pt.html")
  );
  const pack = makeChaosDaemonsPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 21);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 15);
  assert.equal(resolution.resolvedUnits.length, 15);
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

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "d265-877b-e03d-30ca");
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
