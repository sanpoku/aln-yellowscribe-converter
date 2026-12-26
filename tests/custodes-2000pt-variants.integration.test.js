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

function catalogueProfiles(xml,profileName) {
  return [...xml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .filter(match=>match[1].match(/\bname="([^"]*)"/)?.[1]===profileName)
    .map(match=>({
      typeName:match[1].match(/\btypeName="([^"]*)"/)?.[1],
      characteristics:Object.fromEntries([...match[2].matchAll(
        /<characteristic\b([^>]*)>([\s\S]*?)<\/characteristic>/g
      )].map(item=>[
        item[1].match(/\bname="([^"]*)"/)?.[1],
        item[2].replace(/<[^>]*>/g,"").trim()
      ]))
    }));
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
  assert.equal(allarus.ready, false);
  assert.deepEqual(allarus.models.map(model => model.count), [6]);
  assert.ok(unmatchedEquipmentNames(allarus).includes("Lance-grenades Balistus"));
  assert.ok(unmatchedEquipmentNames(allarus).includes("Lance de gardien"));
  assert.ok(unmatchedEquipmentNames(allarus).includes("Hache de Castellan"));
  assert.ok(allarus.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(detail=>String(detail).includes("max 3") && String(detail).includes("6 models"))
  ));

  const allarusSource=parsed.units.find(unit=>unit.name==="Custodiens Allarus");
  assert.ok(allarusSource);
  const balistusSource=allarusSource.weapons.find(weapon=>weapon.name==="Lance-grenades Balistus");
  const axeSource=allarusSource.weapons.find(weapon=>weapon.name==="Hache de Castellan - Mêlée");
  const spearSource=allarusSource.weapons.find(weapon=>weapon.name==="Lance de gardien - Mêlée");
  assert.ok(balistusSource && axeSource && spearSource);
  assert.deepEqual(
    [balistusSource.Range,balistusSource.A,balistusSource.BSWS,balistusSource.S,balistusSource.AP,balistusSource.D],
    ["18","D6","2+","4","-1","1"]
  );
  assert.deepEqual(
    [axeSource.A,axeSource.BSWS,axeSource.S,axeSource.AP,axeSource.D],
    ["4","2+","9","-1","3"]
  );
  assert.deepEqual(
    [spearSource.A,spearSource.BSWS,spearSource.S,spearSource.AP,spearSource.D],
    ["5","2+","7","-2","2"]
  );
  const catalogueXml=fs.readFileSync(
    path.join(__dirname,"fixtures","adeptus-custodes-11e","Imperium - Adeptus Custodes.cat"),
    "utf8"
  );
  const balistusCatalogue=catalogueProfiles(catalogueXml,"Balistus Grenade Launcher")[0];
  const axeCatalogue=catalogueProfiles(catalogueXml,"➤ Castellan Axe")
    .find(profile=>profile.typeName==="Melee Weapons");
  const spearCatalogue=catalogueProfiles(catalogueXml,"➤ Guardian Spear")
    .find(profile=>profile.typeName==="Melee Weapons");
  assert.ok(balistusCatalogue && axeCatalogue && spearCatalogue);
  assert.deepEqual(
    [balistusCatalogue.characteristics.Range,balistusCatalogue.characteristics.A,
      balistusCatalogue.characteristics.BS,balistusCatalogue.characteristics.S,
      balistusCatalogue.characteristics.AP,balistusCatalogue.characteristics.D],
    ['18"',"3","2+","5","-1","1"]
  );
  assert.deepEqual(
    [axeCatalogue.characteristics.A,axeCatalogue.characteristics.WS,
      axeCatalogue.characteristics.S,axeCatalogue.characteristics.AP,
      axeCatalogue.characteristics.D],
    ["3","2+","10","-2","4"]
  );
  assert.deepEqual(
    [spearCatalogue.characteristics.A,spearCatalogue.characteristics.WS,
      spearCatalogue.characteristics.S,spearCatalogue.characteristics.AP,
      spearCatalogue.characteristics.D],
    ["6","2+","8","-2","2"]
  );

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

test("2000-point Custodes ROSZ export rejects the full roster but preserves both verified Venatari cards", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.units.length, 13);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 43);
  assert.equal(resolution.reports.length, 13);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 2);
  assert.equal(resolution.resolvedUnits.length, 2);

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.ok(readyReports.every(report =>
    report.catalogueUnitName === "Venatari with Verutum Lances"
  ));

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
  assert.deepEqual(exportedNames, [
    "Venatari with Verutum Lances",
    "Venatari with Verutum Lances"
  ]);
});

