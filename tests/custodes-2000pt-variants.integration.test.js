const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-2000pt-v11.html"),
    "utf8"
  ));
}

function loadPack() {
  const directory = path.join(__dirname, "fixtures", "adeptus-custodes-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Imperium - Adeptus Custodes.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

function equipmentCounts(report) {
  return report.models.flatMap(model => model.equipment.map(item => [item.name, item.count]));
}

test("2000-point Custodes ALN roster resolves new variants and blocks oversized Guard and Allarus squads", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "adeptus-custodes");
  assert.equal(parsed.units.length, 13);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 43);

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, 13);
  assert.equal(resolution.ready, false);
  assert.equal(
    resolution.resolvedUnits.length,
    10,
    JSON.stringify(resolution.reports.map(report => ({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      ready:report.ready,
      models:report.models,
      issues:report.issues
    })),null,2)
  );
  assert.equal(resolution.reports.filter(report => report.ready).length, 10);

  const footCaptain = resolution.reports.find(report => report.catalogueUnitName === "Shield-Captain");
  assert.equal(footCaptain.ready, true);
  assert.deepEqual(equipmentNames(footCaptain), ["Guardian spear"]);

  const allarusCaptain = resolution.reports.find(report =>
    report.catalogueUnitName === "Shield-Captain in Allarus Terminator Armour"
  );
  assert.equal(allarusCaptain.ready, true);
  assert.deepEqual(equipmentNames(allarusCaptain), [
    "Balistus grenade launcher",
    "Guardian spear"
  ]);

  const jetbikeCaptain = resolution.reports.find(report =>
    report.catalogueUnitName === "Shield-Captain on Dawneagle Jetbike"
  );
  assert.equal(jetbikeCaptain.ready, true);
  assert.deepEqual(equipmentNames(jetbikeCaptain), ["Interceptor lance", "Salvo launcher"]);

  const guards = resolution.reports.filter(report => report.catalogueUnitName === "Custodian Guard Sodality");
  assert.equal(guards.length, 2);
  assert.ok(guards.every(report => !report.ready));
  assert.ok(guards.every(report => equipmentNames(report).includes("Guardian spear")));
  assert.ok(guards.every(report => report.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings"
  )));

  const allarus = resolution.reports.find(report => report.catalogueUnitName === "Allarus Custodians");
  assert.equal(allarus.ready, false);
  assert.equal(allarus.models[0].count, 6);
  assert.ok(allarus.issues.some(issue => issue.code === "ambiguous_equipment"));
  assert.ok(allarus.issues.some(issue => issue.code === "catalogue_constraints_or_warnings"));

  const prosecutors = resolution.reports.filter(report => report.catalogueUnitName === "Prosecutor Squad");
  assert.equal(prosecutors.length, 2);
  assert.ok(prosecutors.every(report => report.ready));
  assert.ok(prosecutors.every(report =>
    equipmentNames(report).includes("Boltgun") && equipmentNames(report).includes("Gun Stock")
  ));

  const venatari = resolution.reports.filter(report =>
    report.catalogueUnitName === "Venatari with Verutum Lances"
  );
  assert.equal(venatari.length, 2);
  assert.ok(venatari.every(report => report.ready));
  assert.ok(venatari.every(report => equipmentNames(report).includes("Verutum Lance")));

  const vigilators = resolution.reports.find(report => report.catalogueUnitName === "Vigilator Squad");
  assert.equal(vigilators.ready, true);
  assert.ok(equipmentNames(vigilators).includes("Executioner greatblade"));

  const praetors = resolution.reports.find(report => report.catalogueUnitName === "Vertus Praetors");
  assert.equal(praetors.ready, true);
  assert.deepEqual(equipmentNames(praetors), ["Interceptor lance", "Salvo launcher"]);
});
