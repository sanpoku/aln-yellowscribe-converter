const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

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
  console.log("SORORITAS_RESOLUTION", JSON.stringify(resolution.reports.map(report => ({
    sourceUnit: report.unit,
    catalogueUnit: report.catalogueUnitName,
    matched: Boolean(report.matched),
    ready: Boolean(report.ready),
    models: report.models,
    unitEquipment: report.unitEquipment,
    enhancements: report.enhancements,
    warnings: report.warnings,
    issues: (report.issues || []).map(issue => ({
      code: issue.code,
      details: issue.details,
      enhancement: issue.enhancement,
      message: issue.message
    }))
  }))));
});
