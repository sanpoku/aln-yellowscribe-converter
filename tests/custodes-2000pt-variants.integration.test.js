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

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}

test("2000-point archived Custodes ALN roster blocks stale profiles and oversized Guard and Allarus squads", () => {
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
    2,
    JSON.stringify(resolution.reports.map(report => ({
      unit:report.unit,
      catalogueUnitName:report.catalogueUnitName,
      ready:report.ready,
      models:report.models,
      issues:report.issues
    })),null,2)
  );
  assert.equal(resolution.reports.filter(report => report.ready).length, 2);

  const trajann = resolution.reports.find(report => report.catalogueUnitName === "Trajann Valoris");
  assert.equal(trajann.ready, false);
  assert.ok(unmatchedEquipmentNames(trajann).includes("Cri d'Aigle"));

  const footCaptain = resolution.reports.find(report => report.catalogueUnitName === "Shield-Captain");
  assert.equal(footCaptain.ready, false);
  assert.ok(unmatchedEquipmentNames(footCaptain).includes("Lance de gardien"));

  const allarusCaptain = resolution.reports.find(report =>
    report.catalogueUnitName === "Shield-Captain in Allarus Terminator Armour"
  );
  assert.equal(allarusCaptain.ready, false);
  assert.ok(unmatchedEquipmentNames(allarusCaptain).includes("Lance-grenades Balistus"));
  assert.ok(unmatchedEquipmentNames(allarusCaptain).includes("Lance de gardien"));

  const jetbikeCaptain = resolution.reports.find(report =>
    report.catalogueUnitName === "Shield-Captain on Dawneagle Jetbike"
  );
  assert.equal(jetbikeCaptain.ready, false);
  assert.ok(unmatchedEquipmentNames(jetbikeCaptain).includes("Lanceur à salves"));
  assert.ok(unmatchedEquipmentNames(jetbikeCaptain).includes("Lance d'intercepteur"));

  const guards = resolution.reports.filter(report => report.catalogueUnitName === "Custodian Guard Sodality");
  assert.equal(guards.length, 2);
  assert.ok(guards.every(report => !report.ready));
  assert.ok(guards.every(report => equipmentNames(report).includes("Guardian spear")));
  assert.ok(guards.every(report => report.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings"
  )));

  const allarus = resolution.reports.find(report => report.catalogueUnitName === "Allarus Custodians");
  console.log("CUSTODES_ALLARUS_DIAGNOSTIC",JSON.stringify({
    models:allarus.models,
    issues:allarus.issues,
    equipment:equipmentNames(allarus)
  },null,2));
  assert.equal(allarus.ready, false);
  assert.deepEqual(allarus.models.map(model => model.count).sort((a,b) => a-b), [3,3]);
  assert.deepEqual(equipmentNames(allarus), [
    "Balistus grenade launcher",
    "Balistus grenade launcher",
    "Castellan axe",
    "Guardian spear"
  ]);
  assert.ok(!allarus.issues.some(issue => issue.code === "ambiguous_equipment"));
  assert.ok(allarus.issues.some(issue => issue.code === "catalogue_constraints_or_warnings"));

  const prosecutors = resolution.reports.filter(report => report.catalogueUnitName === "Prosecutor Squad");
  assert.equal(prosecutors.length, 2);
  assert.ok(prosecutors.every(report => !report.ready));
  assert.ok(prosecutors.every(report => unmatchedEquipmentNames(report).includes("Bolter")));

  const venatari = resolution.reports.filter(report =>
    report.catalogueUnitName === "Venatari with Verutum Lances"
  );
  assert.equal(venatari.length, 2);
  assert.ok(venatari.every(report => report.ready));
  assert.ok(venatari.every(report => equipmentNames(report).includes("Verutum Lance")));

  const vigilators = resolution.reports.find(report => report.catalogueUnitName === "Vigilator Squad");
  assert.equal(vigilators.ready, false);
  assert.ok(unmatchedEquipmentNames(vigilators).includes("Espadon d'éxécutrice"));

  const praetors = resolution.reports.find(report => report.catalogueUnitName === "Vertus Praetors");
  assert.equal(praetors.ready, false);
  assert.ok(unmatchedEquipmentNames(praetors).includes("Lanceur à salves"));
  assert.ok(unmatchedEquipmentNames(praetors).includes("Lance d'intercepteur"));
});
