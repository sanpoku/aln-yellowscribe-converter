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
    fs.readFileSync(path.join(FIXTURES, "aln-orks-tof72-2076480-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function extractEntry(xml, id) {
  const openTag = /<selectionEntry\b([^>]*)>/g;
  let opening;
  let start = -1;
  while ((opening = openTag.exec(xml))) {
    if (opening[1].match(/\bid="([^"]+)"/)?.[1] === id) {
      start = opening.index;
      break;
    }
  }
  assert.ok(start >= 0, "Missing pinned catalogue entry " + id);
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
  assert.ok(weapon, "Missing source weapon " + name);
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

test("Tof72 ninth Orks roster resolves twelve exact cards and preserves three blockers", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 1930);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 95);
  assert.equal(resolution.reports.length, 15);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 12);
  assert.equal(resolution.reports.filter(report => report.ready !== true).length, 3);
  assert.equal(resolution.resolvedUnits.length, 12);

  const expectedReady = [
    "Ghazghkull Thraka",
    "Nazdreg",
    "Warboss",
    "Bigboss",
    "Boyz",
    "Gretchin",
    "Gretchin",
    "Gretchin",
    "Gretchin",
    "Gretchin",
    "Meganobz",
    "Killa Kans"
  ].sort();
  const actualReady = resolution.reports
    .filter(report => report.ready === true)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.deepEqual(actualReady, expectedReady);

  const boyz = reportFor(resolution, "Boyz");
  assert.equal(boyz.catalogueUnitName, "Boyz");
  assert.equal(boyz.ready, true,
    "The guarded Tof72 rule applies only to its exact 9 Boy + 1 Boss Nob composition.");
  assert.ok(hasEquipment(boyz,"Shoota",9));

  const boyzAliases = getDefaultFactionAliases("Xenos - Orks").units.Boyz;
  assert.equal(boyzAliases.equipmentAliases["Fling'"], "Shoota");
  assert.equal(boyzAliases.unitEquipmentAssignments["Fling'"], undefined,
    "Fling' is never routed by a generic static assignment.");
  const guardedFlingRules = boyzAliases.conditionalUnitEquipmentAssignments["Fling'"];
  const guardedFling = (Array.isArray(guardedFlingRules) ? guardedFlingRules : [guardedFlingRules])
    .find(rule => rule.when.equipmentCount === 9);
  assert.ok(guardedFling);
  assert.equal(guardedFling.model,"Boy");
  assert.deepEqual(guardedFling.when.modelBreakdown,{"Boyz":9,"Boss Nob":1});
  assert.equal(guardedFling.when.unitModels,10);
  assert.equal(guardedFling.when.equipmentCount,9);

  const kans = reportFor(resolution, "Boit'kitu");
  assert.equal(kans.catalogueUnitName, "Killa Kans");
  assert.equal(kans.ready, true);
  assert.ok(hasEquipment(kans, "Kan Blasta", 3));
  assert.ok(hasEquipment(kans, "Kan klaw", 3));

  const dreads = resolution.reports.filter(report => report.unit === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  for (const dread of dreads) {
    assert.equal(dread.catalogueUnitName, "Deff Dread");
    assert.equal(dread.ready, false);
    assert.ok(issueDetails(dread, "unmatched_equipment").some(detail =>
      detail.name === "Karbonizeur" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option" &&
      detail.candidateOptionNames?.includes("Skorcha")
    ));
    const ambiguousShoota = issueDetails(dread, "ambiguous_equipment").find(detail =>
      detail.sourceName === "Gros fling'"
    );
    assert.ok(ambiguousShoota);
    assert.equal(ambiguousShoota.candidateEntryIds.length, 2);
    assert.ok((dread.issues || []).some(issue =>
      issue.code === "catalogue_constraints_or_warnings" &&
      (issue.details || []).some(message =>
        typeof message === "string" && /max 1 failed for Wargear 3: 2 selections/.test(message)
      )
    ), "Two Pinces de dread exceed the pinned catalogue's one-choice Wargear 3 group.");
  }

  const mork = reportFor(resolution, "Morkanaute");
  assert.equal(mork.catalogueUnitName, "Morkanaut");
  assert.equal(mork.matched, true);
  assert.equal(mork.ready, false);
  assert.ok(issueDetails(mork, "unmatched_equipment").some(detail =>
    detail.name === "Lance-rokettes" &&
    detail.reason === "no matching catalogue equipment option"
  ), "The two Rokkit Launcha modes do not both match the Morkanaut option profiles.");

  assert.equal(resolution.resolvedUnits.length, 12);
});

test("Tof72 Boyz Fling assignment fails closed when any composition guard differs", () => {
  const original = loadList();
  const pack = loadPack();
  const variants = [
    {
      name: "total unit model count",
      expectedFlingCount: 9,
      mutate: unit => { unit.models = 11; }
    },
    {
      name: "aggregate Fling count",
      expectedFlingCount: 8,
      mutate: unit => {
        const item = (unit.equipmentItems || []).find(item => item.name === "Fling'");
        assert.ok(item);
        item.count = 8;
      }
    },
    {
      name: "model breakdown",
      expectedFlingCount: 9,
      mutate: unit => {
        const boy = unit.modelBreakdown.find(model => model.name === "Boyz");
        const nob = unit.modelBreakdown.find(model => model.name === "Boss Nob");
        assert.ok(boy && nob);
        boy.count = 8;
        nob.count = 2;
      }
    },
    {
      name: "Boss Nob named equipment block",
      expectedFlingCount: 9,
      mutate: unit => {
        const line = unit.modelEquipment.find(item => item.modelName === "Boss Nob");
        assert.ok(line);
        const named = line.items.find(item => item.name === "Kikoup' kustom");
        assert.ok(named);
        named.count = 2;
      }
    }
  ];

  for (const variant of variants) {
    const data = JSON.parse(JSON.stringify(original));
    const unit = data.units.find(item => item.name === "Boyz");
    assert.ok(unit);
    variant.mutate(unit);

    const resolution = resolveAlnCatalogueUnits(data, pack);
    const report = reportFor(resolution, "Boyz");
    assert.notEqual(report.ready, true,
      "Changing the " + variant.name + " must disable the Tof72-only Fling' assignment.");
    const unresolvedFling = issueDetails(report, "ambiguous_equipment").find(detail =>
      detail.name === "Fling'"
    );
    assert.ok(unresolvedFling,
      "Fling' must remain ambiguous when the " + variant.name + " does not match.");
    assert.equal(unresolvedFling.count,variant.expectedFlingCount,
      "The resolver must preserve the ALN Fling' quantity rather than manufacturing a model assignment.");
  }
});

test("Tof72 Killa Kan and Morkanaut candidates retain exact source and catalogue weapon comparisons", () => {
  const parsed = loadList();
  const xml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");

  const sourceKans = parsed.units.find(unit => unit.name === "Boit'kitu");
  assert.ok(sourceKans);
  const kanBlasta = catalogueProfiles(extractEntry(xml, "3ea6-60b4-5fb0-b40f"), "Ranged Weapons");
  assert.equal(kanBlasta.length, 3);
  const sourceDakka = sourceWeapon(sourceKans, "Klateur de Boît’ - Dakka");
  const sourceKillShot = sourceWeapon(sourceKans, "Klateur de Boît’ - Ajusté");
  const sourcePointBlank = sourceWeapon(sourceKans, "Klateur de Boît’ - Bout Portant");
  assertNumericProfile(sourceDakka, kanBlasta.find(profile => /Dakka/.test(profile.name)));
  assertNumericProfile(sourceKillShot, kanBlasta.find(profile => /Kill Shot/.test(profile.name)));
  assertNumericProfile(sourcePointBlank, kanBlasta.find(profile => /Point Blank/.test(profile.name)));
  assert.match(sourceDakka.Keywords, /Déflagration 1|Touches Soutenues 1/i);
  assert.match(kanBlasta.find(profile => /Dakka/.test(profile.name)).Keywords, /Blast 1|Sustained Hits 1/i);
  assert.match(sourcePointBlank.Keywords, /Déflagration 2|Torrent/i);
  assert.match(kanBlasta.find(profile => /Point Blank/.test(profile.name)).Keywords, /Blast 2|Torrent/i);

  const kanKlaw = catalogueProfiles(extractEntry(xml, "d7b7-a7e-ef2-783a"), "Melee Weapons")[0];
  assert.ok(kanKlaw);
  assertNumericProfile(sourceWeapon(sourceKans, "Pince de Boit'"), kanKlaw, { melee: true });

  const mork = parsed.units.find(unit => unit.name === "Morkanaute");
  assert.ok(mork);
  assertNumericProfile(
    sourceWeapon(mork, "Double Gros Fling’"),
    catalogueProfiles(extractEntry(xml, "9d75-a79d-1adb-64f5"), "Ranged Weapons")[0]
  );
  assertNumericProfile(
    sourceWeapon(mork, "Méga-klateur kustom"),
    catalogueProfiles(extractEntry(xml, "ec6f-de04-4a4a-765b"), "Ranged Weapons")[0]
  );
  assertNumericProfile(
    sourceWeapon(mork, "Mega-zapeur kustom"),
    catalogueProfiles(extractEntry(xml, "a551-a1e2-3fcd-4f4b"), "Ranged Weapons")[0]
  );
  assertNumericProfile(
    sourceWeapon(mork, "Pince de Mork"),
    catalogueProfiles(extractEntry(xml, "4d14-52f3-b6dd-b10c"), "Melee Weapons")[0],
    { melee: true }
  );

  const rokkitProfiles = catalogueProfiles(extractEntry(xml, "1129-784c-b96a-abe7"), "Ranged Weapons");
  const sourceBlasta = sourceWeapon(mork, "Lance-rokettes - Kiklat'");
  const catalogueBlasta = rokkitProfiles.find(profile => /Blasta/.test(profile.name));
  const sourceBusta = sourceWeapon(mork, "Lance-rokettes - Kikass");
  const catalogueBusta = rokkitProfiles.find(profile => /Busta/.test(profile.name));
  assert.ok(catalogueBlasta && catalogueBusta);
  assert.deepEqual(
    { A: sourceBlasta.A, Hit: normalizeHit(sourceBlasta.BSWS), S: sourceBlasta.S, AP: sourceBlasta.AP, D: sourceBlasta.D },
    { A: "2", Hit: "4+", S: "4", AP: "0", D: "1" }
  );
  assert.deepEqual(
    { A: catalogueBlasta.A, Hit: normalizeHit(catalogueBlasta.BS), S: catalogueBlasta.S, AP: catalogueBlasta.AP, D: catalogueBlasta.D },
    { A: "2", Hit: "4+", S: "5", AP: "0", D: "1" }
  );
  assert.notEqual(sourceBlasta.S, catalogueBlasta.S,
    "ALN Kiklat' is Strength 4; the pinned Morkanaut Blasta mode is Strength 5.");
  assertNumericProfile(sourceBusta, catalogueBusta);
});

test("Tof72 ninth roster rejects a complete export and serializes only twelve verified selections without points", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1930);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.resolvedUnits.length, 12);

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
  assert.doesNotMatch(xml, /<cost(?:\s|>)/i);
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
  assert.equal(exportedNames.length, 12);
  assert.deepEqual(
    exportedNames.slice().sort(),
    resolution.reports
      .filter(report => report.ready === true)
      .map(report => report.catalogueUnitName)
      .sort()
  );
});
