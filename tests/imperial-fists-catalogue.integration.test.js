const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const IMPERIAL_FISTS = path.join(FIXTURES, "imperial-fists-11e");
const IMPERIAL_KNIGHTS = path.join(FIXTURES, "imperial-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-imperial-fists-lordstseb-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(IMPERIAL_FISTS, "Imperium - Imperial Fists.cat"),
    supplementalCatalogueXmls: [
      readFixture(
        IMPERIAL_FISTS,
        "Imperium - Space Marines heroes subset.cat"
      )
    ],
    gameSystemXml: readFixture(IMPERIAL_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function reportFor(reports, unitName) {
  const report = reports.find(item => item.unit === unitName);
  assert.ok(report, `Missing Imperial Fists report for ${unitName}`);
  return report;
}

function equipmentNames(report) {
  return report.models.flatMap(model =>
    (model.equipment || []).map(item => item.name)
  ).sort();
}

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}

test("Imperial Fists named heroes resolve against the chapter root and imported Space Marines entries", () => {
  const parsed = loadList();
  const pack = loadPack();
  const heroes = parsed.units.filter(unit =>
    ["[IF] Tor Garadon", "[IF] Darnath Lysander"].includes(unit.name)
  );

  assert.equal(heroes.length, 2);
  assert.equal(pack.rootCatalogue.id, "5d6e-fd3-330a-11dd");
  assert.equal(pack.catalogues.length, 1);
  assert.equal(pack.catalogues[0].id, "e0af-67df-9d63-8fb7");

  const resolution = resolveAlnCatalogueUnits(
    { ...parsed, units: heroes },
    pack
  );
  assert.equal(resolution.reports.length, 2);
  assert.equal(resolution.ready, true);

  const tor = reportFor(resolution.reports, "[IF] Tor Garadon");
  assert.equal(tor.catalogueUnitName, "Tor Garadon");
  assert.equal(tor.matched, true);
  assert.equal(tor.ready, true);
  assert.deepEqual(unmatchedEquipmentNames(tor), []);
  assert.ok(equipmentNames(tor).includes("Artificer grav-gun"));
  assert.ok(equipmentNames(tor).includes("Hand of Defiance"));

  const lysander = reportFor(resolution.reports, "[IF] Darnath Lysander");
  assert.equal(lysander.catalogueUnitName, "Darnath Lysander");
  assert.equal(lysander.matched, true);
  assert.equal(lysander.ready, true);
  assert.deepEqual(unmatchedEquipmentNames(lysander), []);
  assert.ok(equipmentNames(lysander).includes("Fist of Dorn"));
});

test("full public Imperial Fists roster routes all fifteen card records through the chapter root", (t) => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  const summary = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName,
    matched: report.matched,
    ready: report.ready,
    models: (report.models || []).map(model => ({
      name: model.name,
      count: model.count,
      equipment: (model.equipment || []).map(item => item.name)
    })),
    issues: (report.issues || []).map(issue => ({
      code: issue.code,
      details: (issue.details || []).map(detail => detail.name || detail),
      message: issue.message
    }))
  }));
  t.diagnostic(JSON.stringify(summary));

  assert.equal(parsed.points, 1955);
  assert.equal(parsed.units.length, 15);
  assert.equal(resolution.reports.length, 15);
  assert.ok(resolution.reports.every(report => report.matched));
  assert.ok(resolution.reports.every(report => report.factionId == null || report.factionId === "imperial-fists"));
});
