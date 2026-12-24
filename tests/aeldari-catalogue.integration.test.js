const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const AELDARI = path.join(FIXTURES, "aeldari-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeAeldariPack() {
  return parseCataloguePack({
    rootXml: readFixture(AELDARI, "Aeldari - Craftworlds.cat"),
    libraryXmls: [
      readFixture(AELDARI, "Aeldari - Aeldari Library.cat")
    ],
    gameSystemXml: readFixture(AELDARI, "Warhammer 40,000.gst")
  });
}

test("public Aeldari ALN roster parses and resolves against the pinned Craftworlds catalogue", () => {
  const parsed = extractAlnListJson(readFixture(FIXTURES, "aln-aeldari-2000pt-v11.html"));
  const pack = makeAeldariPack();

  assert.equal(parsed.units.length, 17);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Asuryani")));
  assert.equal(pack.rootCatalogue.name, "Xenos - Aeldari");

  const result = resolveAlnCatalogueUnits({ units: parsed.units }, pack);
  assert.equal(result.reports.length, parsed.units.length);

  assert.equal(parsed.points, 1915);
  assert.equal(result.reports.filter(report => report.ready).length, 12);

  const blocked = result.reports.filter(report => !report.ready);
  assert.deepEqual(
    blocked.map(report => report.unit).sort(),
    ["Araignées Spectrales", "Coureurs Mirages", "Gardiens Défenseurs", "Spirite", "Spirite"].sort()
  );

  const spiritseers = result.reports.filter(report => report.unit === "Spirite");
  assert.equal(spiritseers.length, 2);
  assert.ok(spiritseers.every(report =>
    report.issues.some(issue => issue.code === "unmatched_enhancement") &&
    report.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.modelName === "Spiritseer" && detail.name === "Pistolet shuriken")
    )
  ), "Spiritseer options absent from the pinned catalogue must remain blocked.");

  const guardians = result.reports.find(report => report.unit === "Gardiens Défenseurs");
  assert.ok(guardians && !guardians.ready);
  assert.ok(guardians.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail =>
      detail.name === "Arme de corps à corps" &&
      detail.candidateModelNames.includes("Guardian Defender") &&
      detail.candidateModelNames.includes("Heavy Weapon Platform")
    )
  ), "The Guardian Defender melee equipment owner must not be guessed from an aggregate count.");

  const spiders = result.reports.find(report => report.unit === "Araignées Spectrales");
  assert.ok(spiders && !spiders.ready);
  assert.ok(spiders.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Pion de Temple Aspect")
  ));

  const shroudRunners = result.reports.find(report => report.unit === "Coureurs Mirages");
  assert.ok(shroudRunners && !shroudRunners.ready);
  assert.ok(shroudRunners.issues.some(issue => issue.code === "ambiguous_enhancement"));
  assert.ok(shroudRunners.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Pistolet shuriken")
  ));

  assert.ok(result.reports.find(report => report.unit === "Gardiens de Choc")?.ready);
  assert.ok(result.reports.find(report => report.unit === "Seigneur Fantôme")?.ready);
});
