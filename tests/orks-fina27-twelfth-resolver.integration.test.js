const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getDefaultFactionAliases } = require("../faction-aliases");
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
    fs.readFileSync(
      path.join(FIXTURES, "aln-orks-fina27-2125649-goffs-v11.html"),
      "utf8"
    )
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function extractEntry(xml, id) {
  const opening = new RegExp(
    '<selectionEntry\\b(?=[^>]*\\bid="' + id + '")[^>]*>'
  ).exec(xml);
  assert.ok(opening, "Missing pinned catalogue entry " + id);

  const start = opening.index;
  const token = /<\\/?selectionEntry\\b[^>]*>/g;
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
  return [...entryXml.matchAll(/<profile\\b([^>]*)>([\\s\\S]*?)<\\/profile>/g)]
    .filter(match => match[1].match(/\\btypeName="([^"]+)"/)?.[1] === typeName)
    .map(match => {
      const fields = Object.fromEntries([
        ...match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\\s\\S]*?)<\\/characteristic>/g)
      ].map(field => [field[1], field[2].replace(/<[^>]*>/g, "").trim()]));
      return {
        name: match[1].match(/\\bname="([^"]+)"/)?.[1],
        ...fields
      };
    });
}

function sourceWeapon(unit, name) {
  const weapon = (unit?.weapons || []).find(item => item.name === name);
  assert.ok(weapon, "Missing Fina27 source weapon " + name);
  return weapon;
}

function reportFor(resolution, name, index = 0) {
  const reports = resolution.reports.filter(report => report.unit === name);
  assert.ok(reports.length > index, "Missing resolver report " + name + " #" + index);
  return reports[index];
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function hasEquipment(report, name, count = 1) {
  return (report.models || []).some(model =>
    (model.equipment || []).some(item => item.name === name && item.count === count)
  );
}

function normalizeRange(value) {
  return String(value || "")
    .replace(/["\\s]/g, "")
    .normalize("NFD")
    .replace(/[\\u0300-\\u036f]/g, "")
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

test("Fina27 twelfth Orks roster resolves seven exact cards and preserves nine equipment blockers", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 1985);
  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 75);
  assert.equal(resolution.reports.length, 16);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.matched === true).length, 16);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 7);
  assert.equal(resolution.reports.filter(report => report.ready !== true).length, 9);
  assert.equal(resolution.resolvedUnits.length, 7);

  const expectedReady = [
    "Nazdreg",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Boss de Guerre",
    "Boss de Guerre",
    "Médiko",
    "Boit'kitu"
  ].sort();
  const actualReady = resolution.reports
    .filter(report => report.ready === true)
    .map(report => report.unit)
    .sort();
  assert.deepEqual(actualReady, expectedReady);

  const aliases = getDefaultFactionAliases("Xenos - Orks");
  assert.equal(aliases.units["Boss de Guerre"].equipmentAliases["Kombi-rokette"], "Kombi-rokkit");
  assert.deepEqual(
    aliases.units["Boss de Guerre"].equipmentProfileAliases["Kombi-rokette"],
    [
      "Kombi-rokette - Rokette Kikass",
      "Kombi-rokette - Fling'"
    ]
  );
  assert.equal(aliases.units["Boss de Guerre"].reportEquipmentProfileMismatches, true);

  const warbosses = resolution.reports.filter(report => report.unit === "Boss de Guerre");
  assert.equal(warbosses.length, 2);
  for (const warboss of warbosses) {
    assert.equal(warboss.catalogueUnitName, "Warboss");
    assert.equal(warboss.ready, true);
    assert.ok(hasEquipment(warboss, "Kombi-rokkit"));
    assert.ok(hasEquipment(warboss, "Power klaw"));
  }

  const mekadakkas = resolution.reports.filter(report =>
    report.unit === "Mekadakka de gros mek"
  );
  assert.equal(mekadakkas.length, 2);
  for (const mek of mekadakkas) {
    assert.equal(mek.catalogueUnitName, "Big Mek Dakkarig");
    assert.equal(mek.ready, true);
    assert.ok(hasEquipment(mek, "Blitzkannon"));
    assert.ok(hasEquipment(mek, "Multi-busta Launcha"));
    assert.ok(hasEquipment(mek, "Stompy Feet"));
  }

  const naz = reportFor(resolution, "Nazdreg");
  assert.equal(naz.catalogueUnitName, "Nazdreg");
  assert.equal(naz.ready, true);

  const medic = reportFor(resolution, "Médiko");
  assert.equal(medic.catalogueUnitName, "Painboy");
  assert.equal(medic.ready, true);

  const kans = reportFor(resolution, "Boit'kitu");
  assert.equal(kans.catalogueUnitName, "Killa Kans");
  assert.equal(kans.ready, true);
  assert.ok(hasEquipment(kans, "Kan Blasta", 3));
  assert.ok(hasEquipment(kans, "Kan klaw", 3));

  const boyz = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyz.length, 3);
  assert.ok(boyz.every(report => report.ready === false));
  assert.ok(issueDetails(boyz[0], "unmatched_equipment").some(detail =>
    detail.name === "Kalibr'" && detail.count === 18
  ));
  assert.ok(issueDetails(boyz[0], "unmatched_equipment").some(detail =>
    detail.name === "Krameur"
  ));
  assert.ok(issueDetails(boyz[0], "ambiguous_equipment").some(detail =>
    detail.sourceName === "Pince énergetik'" && detail.candidateEntryIds?.length === 3
  ));

  const trukk = reportFor(resolution, "Kamion");
  assert.equal(trukk.catalogueUnitName, "Trukk");
  assert.equal(trukk.ready, false);
  for (const name of ["Lance-rokettes", "Bélié pointu", "Pince katrap'"]) {
    assert.ok(issueDetails(trukk, "unmatched_equipment").some(detail => detail.name === name));
  }

  const tankbustas = reportFor(resolution, "Kass'Tanks");
  assert.equal(tankbustas.catalogueUnitName, "Tankbustas");
  assert.equal(tankbustas.ready, false);
  for (const name of ["Pistolet à rokettes", "Kikoup'", "Rokette Pulsor"]) {
    assert.ok(issueDetails(tankbustas, "unmatched_equipment").some(detail => detail.name === name));
  }

  const kopters = reportFor(resolution, "Kopters d'la Mort");
  assert.equal(kopters.catalogueUnitName, "Deffkoptas");
  assert.equal(kopters.ready, false);
  assert.ok(issueDetails(kopters, "unmatched_equipment").some(detail =>
    detail.name === "Lance-rokettes"
  ));
  assert.ok(issueDetails(kopters, "ambiguous_equipment").some(detail =>
    detail.sourceName === "Kustom mega-blasta" &&
    /required sibling/.test(detail.reason || "")
  ));

  const buggies = resolution.reports.filter(report => report.unit === "Buggys de guerre");
  assert.equal(buggies.length, 2);
  for (const buggy of buggies) {
    assert.equal(buggy.catalogueUnitName, "Warbuggies");
    assert.equal(buggy.ready, false);
    assert.ok(issueDetails(buggy, "unmatched_equipment").some(detail =>
      detail.name === "Spécial du mek"
    ));
    assert.ok(issueDetails(buggy, "unmatched_equipment").some(detail =>
      detail.name === "Kanon à Rivets"
    ));
  }

  const dread = reportFor(resolution, "Dred eud' la Mort");
  assert.equal(dread.catalogueUnitName, "Deff Dread");
  assert.equal(dread.ready, false);
  assert.ok(issueDetails(dread, "ambiguous_equipment").some(detail =>
    detail.sourceName === "Lance-rokettes" && detail.candidateEntryIds?.length === 2
  ));
  assert.ok(issueDetails(dread, "ambiguous_equipment").some(detail =>
    detail.sourceName === "Méga-klateur kustom" && detail.candidateEntryIds?.length === 2
  ));
});

test("Fina27 Kombi-rokkit alias requires both exact source firing profiles", () => {
  const parsed = loadList();
  const boss = parsed.units.find(unit => unit.name === "Boss de Guerre");
  assert.ok(boss);

  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");
  const catalogueCombi = catalogueProfiles(
    extractEntry(catalogueXml, "32ab-c37c-b71f-8415"),
    "Ranged Weapons"
  );
  const sourceRokkit = sourceWeapon(boss, "Kombi-rokette - Rokette Kikass");
  const sourceShoota = sourceWeapon(boss, "Kombi-rokette - Fling'");
  const catalogueBusta = catalogueCombi.find(profile => /Busta Rokkit/.test(profile.name));
  const catalogueShoota = catalogueCombi.find(profile => /Shoota/.test(profile.name));
  assert.ok(catalogueBusta && catalogueShoota);

  assertNumericProfile(sourceRokkit, catalogueBusta);
  assertNumericProfile(sourceShoota, catalogueShoota);
  assert.match(sourceShoota.Keywords, /Tir Rapide 1/i);
  assert.match(sourceShoota.Keywords, /Touches Fatales/i);
  assert.match(catalogueShoota.Keywords, /Rapid Fire 1/i);
  assert.match(catalogueShoota.Keywords, /Lethal Hits/i);

  const changed = JSON.parse(JSON.stringify(parsed));
  for (const warboss of changed.units.filter(unit => unit.name === "Boss de Guerre")) {
    const sourceMode = warboss.weapons.find(weapon =>
      weapon.name === "Kombi-rokette - Fling'"
    );
    assert.ok(sourceMode);
    sourceMode.S = "5";
  }
  const rejected = resolveAlnCatalogueUnits(changed, loadPack());
  const blockedBosses = rejected.reports.filter(report => report.unit === "Boss de Guerre");
  assert.equal(blockedBosses.length, 2);
  assert.ok(blockedBosses.every(report => report.ready === false));
  assert.ok(blockedBosses.every(report =>
    issueDetails(report, "unmatched_equipment").some(detail =>
      detail.name === "Kombi-rokette" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option"
    )
  ), "A near-match must remain blocked instead of inheriting the exact profile alias.");
});

test("Fina27 complete roster is rejected and only seven verified cards enter point-free ROSZ", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1985);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 7);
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
  assert.match(archive.filename, /\\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  assert.equal(files[0].name, archive.filename.replace(/\\.rosz$/i, ".ros"));

  const xml = await files[0].async("string");
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\\n<roster '));
  assert.match(xml, /battleScribeVersion="2\\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.doesNotMatch(xml, /<cost(?:\\s|>)/i);
  assert.doesNotMatch(xml, /name="pts"/i);
  assert.doesNotMatch(xml, /\\b(?:pointsTotal|totalPoints|rosterPoints)\\s*=/i);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get();
  assert.equal(exportedNames.length, 7);
  assert.deepEqual(
    exportedNames.slice().sort(),
    resolution.reports
      .filter(report => report.ready === true)
      .map(report => report.catalogueUnitName)
      .sort()
  );
});
