const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-bilhobbit-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function extractEntry(xml, id) {
  const index = xml.indexOf('id="' + id + '"');
  assert.notEqual(index, -1, "Missing pinned catalogue entry " + id);
  const start = xml.lastIndexOf("<selectionEntry ", index);
  assert.ok(start >= 0);
  const token = /<\/?selectionEntry\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let match;
  let end = -1;
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("</")) depth--;
    else if (!match[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

function catalogueProfiles(entryXml, typeName) {
  return [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .filter(match => match[1].match(/\btypeName="([^"]+)"/)?.[1] === typeName)
    .map(match => {
      const fields = Object.fromEntries([
        ...match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
      ].map(field => [field[1], field[2].replace(/<[^>]*>/g, "").trim()]));
      return {
        name:match[1].match(/\bname="([^"]+)"/)?.[1],
        ...fields
      };
    });
}

function sourceWeapon(unit, name) {
  const weapon = (unit?.weapons || []).find(item => item.name === name);
  assert.ok(weapon, "Missing ALN weapon profile " + name);
  return weapon;
}

function normalizeRange(value) {
  return String(value || "")
    .replace(/["\s]/g, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizeHit(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (["-","n/a","na","not applicable"].includes(normalized)) return "not-applicable";
  return normalized;
}

function assertProfileMatches(source, catalogue) {
  assert.equal(normalizeRange(source.Range), normalizeRange(catalogue.Range));
  assert.deepEqual(
    {
      A:source.A,
      Hit:normalizeHit(source.BSWS),
      S:source.S,
      AP:source.AP,
      D:source.D
    },
    {
      A:catalogue.A,
      Hit:normalizeHit(catalogue.BS ?? catalogue.WS),
      S:catalogue.S,
      AP:catalogue.AP,
      D:catalogue.D
    }
  );
}

function assertKeywordPairs(source, catalogue, pairs) {
  for (const [sourcePattern,cataloguePattern] of pairs) {
    assert.match(source.Keywords,sourcePattern);
    assert.match(catalogue.Keywords,cataloguePattern);
  }
}

test("Bilhobbit Boyz exact wargear profiles map to current catalogue options without relaxing parent bundles", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  const config = aliases.units.Boyz;
  assert.equal(config.equipmentAliases["Lance-rokettes"], "Rokkit Launcha");
  assert.equal(config.equipmentAliases["Kombi-karbo"], "Kombi-skorcha");
  assert.equal(config.equipmentAliases["Kikoup' kustom"], "Kustom Choppa");
  assert.equal(config.equipmentAliases["Pince énergetik'"], "Power Klaw");
  assert.deepEqual(config.equipmentProfileAliases["Kombi-karbo"], [
    "Kombi-karbo - Fling'",
    "Kombi-karbo - Karbonizeur"
  ]);
  assert.equal(config.unitEquipmentAssignments["Lance-rokettes"], "Boy");
  assert.equal(config.reportEquipmentProfileMismatches,true);

  const parsed = loadList();
  const boyz11 = parsed.units.filter(unit => unit.name === "Boyz" && unit.models === 11);
  const boyz20 = parsed.units.filter(unit => unit.name === "Boyz" && unit.models === 20);
  assert.equal(boyz11.length,2);
  assert.equal(boyz20.length,2);

  for (const unit of [...boyz11,...boyz20]) {
    const expectedNobs = unit.models === 11 ? 1 : 2;
    const expectedBoys = unit.models - expectedNobs;
    assert.ok(unit.modelBreakdown.some(model => model.name === "Boyz" && model.count === expectedBoys));
    assert.ok(unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === expectedNobs));
    const namedNob = unit.modelEquipment.find(line => line.modelName === "Boss Nob");
    assert.ok(namedNob);
    assert.equal(namedNob.modelCount ?? 1, expectedNobs);
  }

  for (const unit of boyz11) {
    const nob = unit.modelEquipment.find(line => line.modelName === "Boss Nob");
    assert.deepEqual(
      nob.items.map(item => item.name).sort(),
      ["Kombi-karbo","Kikoup' kustom","Pince énergetik'"].sort()
    );
  }
  for (const unit of boyz20) {
    const rokkits = unit.equipmentItems.find(item => item.name === "Lance-rokettes");
    const nob = unit.modelEquipment.find(line => line.modelName === "Boss Nob");
    assert.equal(rokkits?.count,2);
    assert.deepEqual(
      nob.items.map(item => item.name).sort(),
      ["Kombi-karbo","Pince énergetik'"].sort()
    );
    assert.ok(nob.items.every(item => item.count === 2));
  }

  const catalogueXml = fs.readFileSync(path.join(ORKS,"Orks.cat"),"utf8");
  const rokkitLauncha = extractEntry(catalogueXml,"e7e6-9f76-79c0-a100");
  const kombiSkorcha = extractEntry(catalogueXml,"38e2-d230-da4e-8ea0");
  const kustomChoppa = extractEntry(catalogueXml,"f3c6-a858-1e46-cda4");
  const powerKlaw = extractEntry(catalogueXml,"d9bf-ca78-0971-95ce");

  const source = boyz20[0];
  const sourceRokkitBlasta = sourceWeapon(source,"Lance-rokettes - Kiklat’");
  const sourceRokkitBusta = sourceWeapon(source,"Lance-rokettes - Kikass");
  const rokkitProfiles = catalogueProfiles(rokkitLauncha,"Ranged Weapons");
  assertProfileMatches(sourceRokkitBlasta,rokkitProfiles.find(p=>p.name === "➤ Rokkit Launcha - Blasta"));
  assertProfileMatches(sourceRokkitBusta,rokkitProfiles.find(p=>p.name === "➤ Rokkit Launcha - Busta"));
  assertKeywordPairs(sourceRokkitBlasta,rokkitProfiles.find(p=>p.name === "➤ Rokkit Launcha - Blasta"),[
    [/Déflagration 2/i,/Blast 2/i]
  ]);

  const sourceKombiShoota = sourceWeapon(source,"Kombi-karbo - Fling'");
  const sourceKombiSkorcha = sourceWeapon(source,"Kombi-karbo - Karbonizeur");
  const skorchaProfiles = catalogueProfiles(kombiSkorcha,"Ranged Weapons");
  assertProfileMatches(sourceKombiShoota,skorchaProfiles.find(p=>p.name === "➤ Kombi-skorcha - Shoota"));
  assertKeywordPairs(sourceKombiShoota,skorchaProfiles.find(p=>p.name === "➤ Kombi-skorcha - Shoota"),[
    [/Tir Rapide 1/i,/Rapid Fire 1/i],
    [/Touches Fatales.*Non-Monstre\/Véhicule/i,/Lethal Hits: non-Monster\/Vehicle/i]
  ]);
  assertProfileMatches(sourceKombiSkorcha,skorchaProfiles.find(p=>p.name === "➤ Kombi-skorcha - Skorcha"));
  assertKeywordPairs(sourceKombiSkorcha,skorchaProfiles.find(p=>p.name === "➤ Kombi-skorcha - Skorcha"),[
    [/Torrent/i,/Torrent/i],
    [/Déflagration 1/i,/Blast 1/i]
  ]);

  assertProfileMatches(
    sourceWeapon(source,"Pince énergetik'"),
    catalogueProfiles(powerKlaw,"Melee Weapons")[0]
  );
  // This source card also requires Kustom Choppa, whose profile is individually exact.
  assertProfileMatches(
    sourceWeapon(boyz11[0],"Kikoup' kustom"),
    catalogueProfiles(kustomChoppa,"Melee Weapons")[0]
  );

  const nobEntry = extractEntry(catalogueXml,"29ae-4398-b795-026c");
  const availableNobParents = [...nobEntry.matchAll(/<selectionEntry name="([^"]+)" id="([^"]+)"/g)]
    .map(match => ({name:match[1],id:match[2]}));
  assert.ok(availableNobParents.some(item => item.name === "Kombi-skorcha, Power Klaw"));
  assert.ok(availableNobParents.some(item => item.name === "Kombi-skorcha, Kustom Choppa"));
  assert.ok(!availableNobParents.some(item =>
    /Kombi-skorcha/.test(item.name) && /Kustom Choppa/.test(item.name) && /Power Klaw/.test(item.name)
  ), "No legal single Nob parent contains Kombi-skorcha, Kustom Choppa and Power Klaw together.");
  assert.match(nobEntry,/constraint[^>]*field="selections"[^>]*type="max" value="2"/);
});

test("Bilhobbit's two 20-model Boyz cards resolve while both 11-model cards stay blocked by incompatible Nob loadouts", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed,loadPack());
  const reports = resolution.reports.filter(report => report.unit === "Boyz");
  const ready = reports.filter(report => report.ready);
  const blocked = reports.filter(report => !report.ready);
  assert.equal(reports.length,4);
  assert.equal(ready.length,2);
  assert.equal(blocked.length,2);

  for (const report of ready) {
    assert.equal(report.models.reduce((sum,model) => sum + model.count,0),20);
    assert.equal(
      report.models.filter(model => model.name === "Boy")
        .reduce((sum,model) => sum + model.count,0),
      18
    );
    assert.equal(report.models.find(model => model.name === "Nob")?.count,2);
    assert.ok(report.models.some(model =>
      model.name === "Boy" &&
      model.equipment.some(item => item.name === "Rokkit Launcha" && item.count === 2)
    ));
    assert.ok(report.issues.length === 0);
    assert.equal(report.catalogueUnitName,"Boyz");
  }
  for (const report of blocked) {
    assert.equal(report.models.reduce((sum,model) => sum + model.count,0),11);
    assert.equal(report.models.find(model => model.name === "Nob")?.count,1);
    assert.equal(report.catalogueUnitName,"Boyz");
    const ambiguous = report.issues.flatMap(issue => issue.details || []);
    for (const name of ["Kombi-karbo","Kikoup' kustom","Pince énergetik'"]) {
      assert.ok(ambiguous.some(detail =>
        detail.modelName === "Nob" && detail.sourceName === name
      ), "The incompatible 11-model Nob bundle must remain blocked at " + name);
    }
    assert.equal(
      report.issues.flatMap(issue => issue.details || [])
        .filter(detail => issue.code === "unmatched_equipment").length,
      0
    );
  }

  assert.equal(resolution.reports.filter(report => report.ready).length,12);
  assert.equal(resolution.reports.filter(report => !report.ready).length,3);
  assert.deepEqual(
    resolution.reports.filter(report => !report.ready).map(report=>report.unit).sort(),
    ["Boyz","Boyz","Kopters d'la Mort"].sort()
  );
});
