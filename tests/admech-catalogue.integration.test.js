const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const ADMECH = path.join(FIXTURES, "admech-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-admech-ebarse-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ADMECH, "Imperium - Adeptus Mechanicus.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(ADMECH, "Imperium - Adeptus Mechanicus Library.cat"), "utf8"),
      fs.readFileSync(path.join(ADMECH, "Library - Titans.cat"), "utf8"),
      fs.readFileSync(path.join(ADMECH, "Imperium - Agents of the Imperium Library.cat"), "utf8"),
      fs.readFileSync(path.join(ADMECH, "Imperium - Imperial Knights - Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(ADMECH, "Warhammer 40,000.gst"), "utf8")
  });
}

test("public Adeptus Mechanicus V11 roster preserves its 2,000-point source totals and card composition", () => {
  const parsed = loadList();

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 60);

  const rangers = parsed.units.filter(unit => unit.name === "Rangers Skitarii");
  assert.equal(rangers.length, 2, "The two Ranger cards must remain separate.");

  const attachedLeaders = parsed.units.filter(unit => unit.isLeader);
  assert.equal(attachedLeaders.length, 2);
  assert.ok(attachedLeaders.every(unit => unit.roleLabel === "Meneur"));

  const supportUnits = parsed.units.filter(unit => unit.isSupport);
  assert.equal(supportUnits.length, 2);
  assert.ok(supportUnits.every(unit => unit.roleLabel === "Appui"));

  assert.equal(parsed.units[0].name, "Thulia Ghuld");

  assert.equal(resolveFactionCatalogue("Adeptus Mechanicus", parsed.units).id, "adeptus-mechanicus");
});

test("public Adeptus Mechanicus V11 roster is inspected against its pinned catalogue pack", () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(pack.rootCatalogue.name, "Imperium - Adeptus Mechanicus");
  assert.equal(pack.rootCatalogue.id, "77b9-2f66-3f9b-5cf3");
  assert.equal(pack.rootCatalogue.revision, "10602");
  assert.deepEqual(
    pack.libraryCatalogues.map(catalogue => catalogue.name).sort(),
    [
      "Imperium - Adeptus Mechanicus Library",
      "Imperium - Agents of the Imperium Library",
      "Imperium - Imperial Knights - Library",
      "Library - Titans"
    ].sort()
  );

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 15);
  assert.ok(
    resolution.reports.every(report => report.matched),
    "Every selected AdMech card must route to the pinned catalogue."
  );
  const readyReports = resolution.reports.filter(report => report.ready);
  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.equal(readyReports.length, 13);
  assert.deepEqual(blockedReports.map(report => report.unit), ["Destructeurs Kataphron"]);
  assert.ok(
    blockedReports[0].issues.some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      (issue.details || []).some(detail => /Wargear 2.*max 1/i.test(detail))
    ),
    "The source's conflicting Wargear 2 selections must remain blocked."
  );
  console.log("ADMECH_COVERAGE", JSON.stringify({
    ready: readyReports.length,
    total: resolution.reports.length,
    blocked: blockedReports.map(report => ({
      unit: report.unit,
      issues: (report.issues || []).map(issue => issue.code)
    }))
  }));
});
