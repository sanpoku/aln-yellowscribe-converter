const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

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

test("Orks Big Mek and Mek Toolz keep mismatched ALN weapon profiles explicit", () => {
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
