const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries
} = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-vulkan48-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Orks V11 ALN roster preserves list totals, repeated units and mixed model records", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orks\s*:\s*Liste 2000 point/i);
  assert.equal(parsed.points, 1980);
  assert.equal(parsed.units.length, 15, "The [4X] marker expands the 11 displayed ALN units into 15 selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 69);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const grots = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.equal(grots.length, 4, "The [4X] marker must expand into four separate unit selections.");

  const meganobz = parsed.units.filter(unit => unit.name === "Méganobz");
  assert.equal(meganobz.length, 2);
  assert.ok(meganobz.every(unit => unit.models === 5));

  const tankbustas = parsed.units.filter(unit => unit.name === "Kass'Tanks");
  assert.equal(tankbustas.length, 2);
  assert.ok(tankbustas.every(unit => unit.models === 6));

  const kassTanks = parsed.units.find(unit => unit.name === "Kass'Tanks");
  assert.ok(kassTanks);
  assert.equal(kassTanks.models, 6);
  assert.ok(kassTanks.modelBreakdown.some(model => /Kass.?Tanks/.test(model.name) && model.count === 5));
  assert.ok(kassTanks.modelBreakdown.some(model => /Boss Nob/.test(model.name) && model.count === 1));
  assert.ok(kassTanks.modelEquipment.some(item => /Nob/.test(item.modelName)));

  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "orks");
});

test("Orks Big Mek and Mek Toolz retain distinct source-versus-catalogue profile conflicts", () => {
  const parsed = loadList();
  const cases = [
    {
      unit: "Gros Mek avec Kanon Shokk",
      expected: { A: "3", BSWS: "4+", S: "5", AP: "0", D: "1" }
    },
    {
      unit: "Mek",
      expected: { A: "3", BSWS: "3+", S: "4", AP: "0", D: "1" }
    }
  ];
  for (const item of cases) {
    const unit = parsed.units.find(entry => entry.name === item.unit);
    assert.ok(unit, item.unit + " must remain present in the parsed source roster.");
    const weapon = unit.weapons.find(entry => entry.name === "Outils de Gros Mek");
    assert.ok(weapon, item.unit + " must retain its ALN Toolz weapon profile.");
    assert.deepEqual(
      { A: weapon.A, BSWS: weapon.BSWS, S: weapon.S, AP: weapon.AP, D: weapon.D },
      item.expected
    );
  }

  const pack = loadPack();
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue =>
      catalogue.id !== pack.rootCatalogue.id
    )
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const optionProfiles = (model, optionName) => {
    const options = [...(model.directOptions || [])];
    function collect(groups) {
      for (const group of groups || []) {
        options.push(...(group.options || []));
        collect(group.selectionGroups || []);
      }
    }
    collect(model.selectionGroups || []);
    const matches = options.filter(option => option.name === optionName);
    assert.equal(matches.length, 1, `Expected one ${optionName} catalogue option on ${model.name}`);
    const profiles = matches[0].profiles || [];
    const melee = profiles.find(profile =>
      String(profile.typeName).toLowerCase() === "melee weapons"
    );
    assert.ok(melee, `Expected a melee profile for ${optionName}`);
    return melee.characteristics;
  };

  const catalogueCases = [
    {
      unit: "Gros Mek avec Kanon Shokk",
      catalogueUnit: "Big Mek with Shokk Attack Gun",
      option: "Big Mek's Toolz",
      expectedCatalogue: { A: "4", WS: "3+", S: "5", AP: "0", D: "1" }
    },
    {
      unit: "Mek",
      catalogueUnit: "Mek",
      option: "Mek's Toolz",
      expectedCatalogue: { A: "3", WS: "3+", S: "5", AP: "0", D: "1" }
    }
  ];
  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  for (const item of catalogueCases) {
    const sourceUnit = parsed.units.find(unit => unit.name === item.unit);
    const entry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      item.catalogueUnit,
      sourceUnit,
      [pack.rootCatalogue],
      entryIndex
    );
    assert.ok(entry, `Expected catalogue unit ${item.catalogueUnit}`);
    const models = resolveModelEntries(
      entry.entryId,
      entry.target,
      catalogueContext,
      entryIndex
    );
    assert.ok(models.length > 0);
    const model = models.find(candidate =>
      candidate.name === item.catalogueUnit
    ) || models[0];
    const catalogueProfile = optionProfiles(model, item.option);
    assert.deepEqual(
      Object.fromEntries(["A","WS","S","AP","D"].map(key => [key, catalogueProfile[key]])),
      item.expectedCatalogue
    );

    const sourceWeapon = sourceUnit.weapons.find(weapon =>
      weapon.name === "Outils de Gros Mek"
    );
    if (item.unit === "Gros Mek avec Kanon Shokk") {
      assert.notEqual(sourceWeapon.A, catalogueProfile.A);
      assert.equal(sourceWeapon.A, "3");
      assert.equal(catalogueProfile.A, "4");
      assert.equal(sourceWeapon.BSWS, "4+");
      assert.equal(catalogueProfile.WS, "3+");
      assert.equal(sourceWeapon.S, catalogueProfile.S);
    } else {
      assert.equal(sourceWeapon.A, catalogueProfile.A);
      assert.equal(sourceWeapon.BSWS, catalogueProfile.WS);
      assert.equal(sourceWeapon.S, "4");
      assert.equal(catalogueProfile.S, "5");
    }

    const report = resolution.reports.find(candidate => candidate.unit === item.unit);
    assert.ok(report);
    assert.equal(report.ready, false);
    const toolzIssue = report.issues.find(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Outils de Gros Mek")
    );
    assert.ok(toolzIssue, `Expected a Toolz equipment issue for ${item.unit}`);
    const toolzDetail = toolzIssue.details.find(detail =>
      detail.name === "Outils de Gros Mek"
    );
    assert.equal(
      toolzDetail.reason,
      "ALN weapon profile conflicts with the named catalogue option"
    );
    assert.deepEqual(toolzDetail.candidateOptionNames,[item.option]);
  }
});

test("source-backed Orks V11 roster resolves against the pinned 11th-edition catalogue", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 15);
  assert.ok(resolution.reports.every(report => report.unit));

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.equal(readyReports.length, 13);

  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.deepEqual(
    blockedReports.map(report => report.unit).sort(),
    ["Gros Mek avec Kanon Shokk", "Mek"].sort()
  );
  for (const report of blockedReports) {
    assert.ok(report.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.name === "Outils de Gros Mek")
    ));
  }


});


test("Orks ROSZ export rejects the full Vulkan48 roster but serializes the 13 verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1980);
  assert.equal(parsed.units.length, 15);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 13);
  assert.equal(resolution.resolvedUnits.length, 13);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 2);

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
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 13);
  assert.deepEqual(exportedNames, expectedNames);
});
