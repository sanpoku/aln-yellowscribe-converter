const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-zinzi-2095216-v11.html"), "utf8")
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
  assert.ok(end > start, "Incomplete catalogue selection entry " + id);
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
        name: match[1].match(/\bname="([^"]+)"/)?.[1],
        ...fields
      };
    });
}

function sourceWeapon(unit, name) {
  const weapon = (unit?.weapons || []).find(item => item.name === name);
  assert.ok(weapon, "Missing ALN weapon profile " + name);
  return weapon;
}

function reportFor(resolution, name) {
  const report = resolution.reports.find(item => item.unit === name);
  assert.ok(report, "Missing resolver report " + name);
  return report;
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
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
  return ["-", "n/a", "na", "not applicable"].includes(normalized)
    ? "not-applicable"
    : normalized;
}

function assertNumericProfile(source, catalogue, { melee = false } = {}) {
  if (source.Range && catalogue.Range) {
    assert.equal(normalizeRange(source.Range), normalizeRange(catalogue.Range));
  }
  assert.deepEqual(
    {
      A: source.A,
      Hit: normalizeHit(source.BSWS),
      S: source.S,
      AP: source.AP,
      D: source.D
    },
    {
      A: catalogue.A,
      Hit: normalizeHit(melee ? catalogue.WS : catalogue.BS),
      S: catalogue.S,
      AP: catalogue.AP,
      D: catalogue.D
    }
  );
}

function hasEquipment(report, name, count = 1) {
  return (report.models || []).some(model =>
    (model.equipment || []).some(item => item.name === name && item.count === count)
  );
}

test("Zinzi eighth Orks roster resolves thirteen exact cards and preserves four blockers", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 54);
  assert.equal(resolution.reports.length, 17);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 14);
  assert.equal(resolution.reports.filter(report => report.ready !== true).length, 3);
  assert.equal(resolution.resolvedUnits.length, 14);

  const expectedReady = [
    "Ghazghkull Thraka",
    "Mekadakka de gros mek",
    "Boyz Alpagueurs",
    "Chokboyz",
    "Méganobz",
    "Boss de Guerre",
    "Groboss",
    "Motards de guerre",
    "Trike Morkitu",
    "Kopters d'la Mort",
    "Motoch'nill'",
    "Kanonnière",
    "Boss Dresseur sur Squigosaure",
    "Kommandos"
  ].sort();
  const actualReady = resolution.reports
    .filter(report => report.ready === true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(actualReady, expectedReady);

  const expectedBlocked = [
    "Mek",
    "Nobz",
    "Dred eud' la Mort"
  ].sort();
  const actualBlocked = resolution.reports
    .filter(report => report.ready !== true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(actualBlocked, expectedBlocked);

  const bossDresseur = reportFor(resolution, "Boss Dresseur sur Squigosaure");
  assert.equal(bossDresseur.ready, true);
  assert.ok(hasEquipment(bossDresseur, "Beastchoppa"));
  assert.ok(hasEquipment(bossDresseur, "Squigosaur's Jaws"));

  const meganobz = reportFor(resolution, "Méganobz");
  assert.equal(meganobz.ready, true);
  assert.ok(hasEquipment(meganobz, "Kustom Shoota", 3));
  assert.ok(hasEquipment(meganobz, "Power Klaw", 3));

  const warboss = reportFor(resolution, "Boss de Guerre");
  assert.equal(warboss.ready, true);
  assert.ok(hasEquipment(warboss, "Kombi-skorcha"));

  const mek = reportFor(resolution, "Mek");
  assert.equal(mek.ready, false);
  assert.ok(issueDetails(mek, "unmatched_equipment").some(detail =>
    detail.name === "Outils de Gros Mek" &&
    detail.reason === "ALN weapon profile conflicts with the named catalogue option"
  ));

  const kommandos = reportFor(resolution, "Kommandos");
  assert.equal(kommandos.ready, true,JSON.stringify(kommandos,null,2));
  assert.ok(!issueDetails(kommandos, "unmatched_equipment").some(detail =>
    detail.name === "Lance-rokettes"
  ),"The exact source Lance-rokettes profiles now resolve to the pinned Kommandos option.");

  const nobz = reportFor(resolution, "Nobz");
  assert.equal(nobz.ready, false);
  assert.ok(issueDetails(nobz, "unmatched_equipment").some(detail =>
    detail.name === "Kombi-rokette"
  ));
  assert.ok(issueDetails(nobz, "ambiguous_equipment").some(detail =>
    detail.sourceName === "Krazeuze Kustom"
  ));

  const dread = reportFor(resolution, "Dred eud' la Mort");
  assert.equal(dread.ready, false);
  assert.ok(hasEquipment(dread, "Dread Klaws", 2));
  assert.ok((dread.issues || []).some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    (issue.details || []).some(message =>
      typeof message === "string" &&
      /max 1 failed for Wargear 3: 2 selections/.test(message)
    )
  ), "Two source Pinces de dread cannot be forced into the catalogue's one-choice Wargear 3 group.");
});

test("Zinzi Beastchoppa, Kombi-skorcha and Meganob equipment aliases match exact profiles", () => {
  const parsed = loadList();
  const xml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");

  const beastboss = parsed.units.find(unit => unit.name === "Boss Dresseur sur Squigosaure");
  assert.ok(beastboss);
  const beastchoppa = catalogueProfiles(
    extractEntry(xml, "6084-9fb5-76d2-8487"),
    "Melee Weapons"
  );
  const standard = beastchoppa.find(profile => /Standard/.test(profile.name));
  const hunter = beastchoppa.find(profile => /Hunter/.test(profile.name));
  assert.ok(standard && hunter);
  assertNumericProfile(
    sourceWeapon(beastboss, "Kikoup’ à Bestiass - Standard"),
    standard,
    { melee: true }
  );
  assertNumericProfile(
    sourceWeapon(beastboss, "Kikoup’ à Bestiass - Chasseur"),
    hunter,
    { melee: true }
  );

  const sourceWarboss = parsed.units.find(unit => unit.name === "Boss de Guerre");
  assert.ok(sourceWarboss);
  const kombiSkorcha = catalogueProfiles(
    extractEntry(xml, "140b-0eb7-c2fc-e745"),
    "Ranged Weapons"
  );
  const skorchaShoota = kombiSkorcha.find(profile => /Shoota/.test(profile.name));
  const skorchaFlame = kombiSkorcha.find(profile => /Skorcha/.test(profile.name));
  assert.ok(skorchaShoota && skorchaFlame);
  assertNumericProfile(sourceWeapon(sourceWarboss, "Kombi-karbo - Fling'"), skorchaShoota);
  assertNumericProfile(sourceWeapon(sourceWarboss, "Kombi-karbo - Karbonizeur"), skorchaFlame);
  assert.match(sourceWeapon(sourceWarboss, "Kombi-karbo - Fling'").Keywords, /Tir Rapide 1|Touches Fatales/i);
  assert.match(skorchaShoota.Keywords, /Rapid Fire 1|Lethal Hits/i);
  assert.match(sourceWeapon(sourceWarboss, "Kombi-karbo - Karbonizeur").Keywords, /Déflagration 1|Torrent/i);
  assert.match(skorchaFlame.Keywords, /Blast 1|Torrent/i);

  const sourceMeganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.ok(sourceMeganobz);
  const kustomShoota = catalogueProfiles(
    extractEntry(xml, "8f8c-a683-33c4-7099"),
    "Ranged Weapons"
  );
  const aimed = kustomShoota.find(profile => /Aimed/.test(profile.name));
  const pointBlank = kustomShoota.find(profile => /Point Blank/.test(profile.name));
  assert.ok(aimed && pointBlank);
  assertNumericProfile(sourceWeapon(sourceMeganobz, "Fling' kustom - Ajusté"), aimed);
  assertNumericProfile(sourceWeapon(sourceMeganobz, "Fling' kustom - Bout portant"), pointBlank);
  assert.match(sourceWeapon(sourceMeganobz, "Fling' kustom - Ajusté").Keywords, /Touches Fatales/i);
  assert.match(aimed.Keywords, /Lethal Hits/i);
  assert.match(sourceWeapon(sourceMeganobz, "Fling' kustom - Bout portant").Keywords, /Torrent/i);
  assert.match(pointBlank.Keywords, /Torrent/i);

  const powerKlaw = catalogueProfiles(
    extractEntry(xml, "72e2-818b-46fa-9ef3"),
    "Melee Weapons"
  )[0];
  assert.ok(powerKlaw);
  assertNumericProfile(
    sourceWeapon(sourceMeganobz, "Pince énergetik'"),
    powerKlaw,
    { melee: true }
  );
});

test("Zinzi leaves profile and catalogue-choice conflicts blocked", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  const xml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");

  const sourceMek = parsed.units.find(unit => unit.name === "Mek");
  assert.ok(sourceMek);
  const sourceToolz = sourceWeapon(sourceMek, "Outils de Gros Mek");
  const catalogueToolz = catalogueProfiles(
    extractEntry(xml, "c6e4-e5a5-d4be-d07c"),
    "Melee Weapons"
  )[0];
  assert.ok(catalogueToolz);
  assert.deepEqual(
    { A: sourceToolz.A, Hit: sourceToolz.BSWS, S: sourceToolz.S, AP: sourceToolz.AP, D: sourceToolz.D },
    { A: "3", Hit: "3+", S: "4", AP: "0", D: "1" }
  );
  assert.deepEqual(
    { A: catalogueToolz.A, Hit: catalogueToolz.WS, S: catalogueToolz.S, AP: catalogueToolz.AP, D: catalogueToolz.D },
    { A: "3", Hit: "3+", S: "5", AP: "0", D: "1" }
  );

  const dread = reportFor(resolution, "Dred eud' la Mort");
  const sourcePincer = sourceWeapon(
    parsed.units.find(unit => unit.name === "Dred eud' la Mort"),
    "Pince de dread"
  );
  const cataloguePincer = catalogueProfiles(
    extractEntry(xml, "7cfa-bba3-f906-b473"),
    "Melee Weapons"
  )[0];
  assertNumericProfile(sourcePincer, cataloguePincer, { melee: true });
  assert.equal(dread.ready, false,
    "The weapon profile matches, but the count of two selections violates the one-choice Wargear 3 group.");
});

test("Zinzi eighth roster rejects a complete export and serializes only thirteen verified selections without points", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 2000);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 14);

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
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '));
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.doesNotMatch(xml, /<cost(?:\s|>)/i, "ROSZ selections must not contain points costs.");
  assert.doesNotMatch(xml, /name="pts"/i);
  assert.doesNotMatch(xml, /\b(?:pointsTotal|totalPoints|rosterPoints)\s*=/i);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get();
  assert.equal(exportedNames.length, 14);
  assert.deepEqual(
    exportedNames.slice().sort(),
    resolution.reports
      .filter(report => report.ready === true)
      .map(report => report.catalogueUnitName)
      .sort()
  );
});
