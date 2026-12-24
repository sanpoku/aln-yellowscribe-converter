const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const EC = path.join(FIXTURES, "emperors-children-11e");
const CSM = path.join(FIXTURES, "chaos-space-marines-11e");
const DAEMONS = path.join(FIXTURES, "chaos-daemons-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makePack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(EC, "Chaos - Emperor's Children.cat"),
    libraryXmls: [
      readFixture(EC, "Chaos - Emperor's Children Library.cat"),
      readFixture(CSM, "Chaos - Chaos Space Marines Library.cat")
    ],
    supplementalCatalogueXmls: [
      readFixture(CSM, "Chaos - Chaos Space Marines.cat")
    ],
    gameSystemXml: readFixture(DAEMONS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function readRoster() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-emperors-children-980pt.html")
  );
}

function summarize(report) {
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

test("Hardal Emperor's Children roster preserves nine cards, 30 models and exact 980-point footer", () => {
  const parsed = readRoster();
  assert.equal(parsed.points, 980);
  assert.equal(parsed.units.length, 9);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 30);
  const explicitlyTagged = parsed.units
    .filter(unit => unit.factionKeywords.includes("Emperor's Children"))
    .map(unit => unit.name);
  assert.deepEqual(explicitlyTagged, [
    "Infracteurs",
    "Seigneur Exultant",
    "Tourmenteurs",
    "Tourmenteurs",
    "Rhino du Chaos",
    "Marines du Vacarme",
    "Terminators du Chaos",
    "Seigneur Kakophoniste"
  ]);
  assert.ok(parsed.units.every(unit =>
    unit.factionKeywords.length === 0 ||
    unit.factionKeywords.includes("Emperor's Children")
  ));

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Infracteurs"), 1);
  assert.equal(count("Seigneur Exultant"), 1);
  assert.equal(count("Tourmenteurs"), 2);
  assert.equal(count("Rhino du Chaos"), 1);
  assert.equal(count("Marines du Vacarme"), 1);
  assert.equal(count("Terminators du Chaos"), 1);
  assert.equal(count("Seigneur Kakophoniste"), 1);
  assert.equal(count("Ferrocerberus"), 1);

  const infiltrators = parsed.units.find(unit => unit.name === "Infracteurs");
  assert.equal(infiltrators.models, 5);
  assert.ok(infiltrators.modelCompositionKnown);
  assert.ok(infiltrators.modelBreakdown.some(model =>
    model.name === "Obsessif" && model.count === 1
  ));

  const noise = parsed.units.find(unit => unit.name === "Marines du Vacarme");
  assert.equal(noise.models, 6);
  assert.ok(noise.modelCompositionKnown);
  assert.ok(noise.modelBreakdown.some(model =>
    model.name === "Discordant" && model.count === 1
  ));

  const terminators = parsed.units.find(unit => unit.name === "Terminators du Chaos");
  assert.equal(terminators.models, 5);
  assert.ok(terminators.modelCompositionKnown);
  assert.ok(terminators.modelBreakdown.some(model =>
    model.name === "Champion Terminator" && model.count === 1
  ));
});

test("Emperor's Children faction aliases are indexed by their normalized catalogue name", () => {
  const aliases = getDefaultFactionAliases("Chaos - Emperor's Children");
  assert.equal(aliases.unitAliases["Seigneur Exultant"], "Lord Exultant");
  assert.equal(aliases.unitAliases["Marines du Vacarme"], "Noise Marines");
  assert.equal(aliases.unitAliases["Terminators du Chaos"], "Chaos Terminators");
  assert.equal(aliases.unitAliases["Seigneur Kakophoniste"], "Lord Kakophonist");
});

test("Hardal Emperor's Children roster resolves against the pinned Emperor's Children catalogue", () => {
  const parsed = readRoster();
  const pack = makePack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(pack.rootCatalogue.name, "Chaos - Emperor's Children");
  assert.equal(resolution.reports.length, 9);
  assert.ok(
    resolution.reports.every(report => report.matched),
    JSON.stringify(resolution.reports.filter(report => !report.matched).map(summarize), null, 2)
  );

  const infractors = resolution.reports.find(report => report.unit === "Infracteurs");
  assert.ok(infractors);
  assert.ok(infractors.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details?.some(detail => detail.name === "Icône de l'Excès")
  ));
  assert.ok(!infractors.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details?.some(detail => detail.name === "Pistolet bolter")
  ));

  const tormentors = resolution.reports.filter(report => report.unit === "Tourmenteurs");
  assert.equal(tormentors.length, 2);
  assert.ok(tormentors.every(report => report.matched));
  assert.ok(tormentors.every(report =>
    report.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details?.some(detail => detail.name === "Icône de l'Excès")
    )
  ));
  assert.ok(resolution.reports.find(report => report.unit === "Ferrocerberus").ready);
  const resolvedNames = new Map(resolution.reports.map(report => [
    report.unit,
    report.catalogueUnitName
  ]));
  assert.equal(resolvedNames.get("Seigneur Exultant"), "Lord Exultant");
  assert.equal(resolvedNames.get("Marines du Vacarme"), "Noise Marines");
  assert.equal(resolvedNames.get("Terminators du Chaos"), "Chaos Terminators");
  assert.equal(resolvedNames.get("Seigneur Kakophoniste"), "Lord Kakophonist");
  console.log("EC_RESOLUTION=" + JSON.stringify(
    resolution.reports.map(summarize),
    null,
    2
  ));
});
