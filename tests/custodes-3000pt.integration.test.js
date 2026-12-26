const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { resolveFactionCatalogue } = require("../catalogue-source");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

function loadList() {
  return extractAlnListJson(fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-3000pt.html"),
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

function unmatchedEquipmentNames(report) {
  return (report.issues || [])
    .filter(issue => issue.code === "unmatched_equipment")
    .flatMap(issue => issue.details || [])
    .map(detail => detail.name);
}

test("3000-point Custodes ALN roster resolves Shield-Captain, Blade Champion, Guard, Aquilon and Achillus", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(resolveFactionCatalogue(parsed.faction, parsed.units).id, "adeptus-custodes");
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.points, 3000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 21);

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, 12);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 11);
  const unresolved = resolution.reports.filter(report => !report.ready);
  assert.deepEqual(unresolved.map(report => report.catalogueUnitName), ["Trajann Valoris"]);
  const trajann = unresolved[0];
  assert.ok(unmatchedEquipmentNames(trajann).includes("Cri d'Aigle"));

  const shieldCaptain = resolution.reports.find(report =>
    report.catalogueUnitName === "Shield-Captain on Dawneagle Jetbike"
  );
  assert.deepEqual(equipmentNames(shieldCaptain), ["Interceptor lance", "Salvo launcher"]);

  const bladeChampion = resolution.reports.find(report => report.catalogueUnitName === "Blade Champion");
  assert.deepEqual(equipmentNames(bladeChampion), ["Vaultswords"]);
  assert.ok(bladeChampion.enhancements.preservedAsNotes.includes(
    "[Champions Auriques] Création supérieure"
  ));

  const guard = resolution.reports.find(report => report.catalogueUnitName === "Custodian Guard Sodality");
  // Preserve the catalogue default "None" selection for the optional Vexilla group.
  assert.deepEqual(equipmentNames(guard), ["Guardian spear", "None"]);

  const vertus = resolution.reports.find(report => report.catalogueUnitName === "Vertus Praetors");
  assert.deepEqual(equipmentNames(vertus), ["Interceptor lance", "Salvo launcher"]);

  const aquilon = resolution.reports.find(report =>
    report.catalogueUnitName === "Aquilon Terminators with Solarite Power Gauntlets"
  );
  assert.deepEqual(equipmentNames(aquilon), [
    "Adrathic Combi-destructor",
    "Solarite Power Gauntlet"
  ]);

  const achillus = resolution.reports.find(report =>
    report.catalogueUnitName === "Contemptor-Achillus Dreadnought"
  );
  assert.deepEqual(equipmentNames(achillus), [
    "Dreadspear",
    "Twin Infernus Incinerator"
  ]);
});

test("3000-point Custodes ROSZ export rejects the full roster but serializes its eleven verified selections", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 3000);
  assert.equal(parsed.units.length, 12);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 21);
  assert.equal(resolution.reports.length, 12);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 11);
  assert.equal(resolution.resolvedUnits.length, 11);

  const trajann = resolution.reports.find(report =>
    report.catalogueUnitName === "Trajann Valoris"
  );
  assert.ok(trajann);
  assert.equal(trajann.ready, false);
  assert.ok(unmatchedEquipmentNames(trajann).includes("Cri d'Aigle"));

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
  assert.equal(forces.attr("catalogueId"), "1f19-6509-d906-ca10");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 11);
  assert.deepEqual(exportedNames, expectedNames);
  assert.ok(!exportedNames.includes("Trajann Valoris"));
  assert.ok(exportedNames.includes("Blade Champion"));
  assert.ok(exportedNames.includes("Contemptor-Achillus Dreadnought"));
  assert.ok(exportedNames.includes("Aquilon Terminators with Solarite Power Gauntlets"));
});

