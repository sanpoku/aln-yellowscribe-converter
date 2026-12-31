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
      path.join(FIXTURES, "aln-orks-perceval34ch218-2119938-vrooom-vrooom-mothefucka-v11.html"),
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
  const equipment = [
    ...(report?.models || []).flatMap(model => model.equipment || []),
    ...(report?.unitEquipment || [])
  ];
  return equipment.some(item => item.name === name && item.count === count);
}

test("Perceval34Ch218 resolves its exact Battlewagon loadout and keeps the extra Kill Rig invulnerable save blocked", () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 61);
  assert.equal(resolution.reports.length, 17);
  assert.equal(resolution.ready, false);

  const aliases = getDefaultFactionAliases("Xenos - Orks");
  assert.equal(aliases.unitAliases["Chariot d'guerre"], undefined,
    "The Battlewagon name must not be a global alias for older Orks rosters.");
  assert.deepEqual(aliases.conditionalUnitAliases["Chariot d'guerre"], {
    catalogueUnitName: "Battlewagon",
    when: {
      listTitle: "Orks : VROOOM VROOOM MOTHEFUCKA [2000 points]",
      unitSelections: 17,
      modelCount: 61
    }
  });
  assert.deepEqual(aliases.units["Chariot d'guerre"].equipmentAliases, {
    "Gros fling'": "Big shoota",
    "Masse Ekrasante": "Crushin' Bulk",
    "Boule kikass": "Wreckin' Ball",
    "Pince katrap'": "Grabbin' Klaw"
  });
  const expectedParityGuard = [{
    when: {
      listTitle: "Orks : VROOOM VROOOM MOTHEFUCKA [2000 points]",
      unitSelections: 17,
      modelCount: 61
    },
    settings: { requireInvulnerableSaveParity: true }
  }];
  assert.deepEqual(aliases.units["Chariot d'guerre"].conditionalSettings, expectedParityGuard);
  assert.deepEqual(aliases.units["Kariol' Kichass'"].conditionalSettings, [{
    when: {
      listTitle: "Orks : VROOOM VROOOM MOTHEFUCKA [2000 points]",
      unitSelections: 17,
      modelCount: 61
    },
    settings: {
      requireInvulnerableSaveParity: true,
      modelAliases: { "Kariol' Kichass'": "Kill Rig" }
    }
  }]);

  const chariotSource = parsed.units.find(unit => unit.name === "Chariot d'guerre");
  assert.ok(chariotSource);
  assert.equal(chariotSource.stats.InvSv, "6++");

  const chariot = reportFor(resolution, "Chariot d'guerre");
  assert.equal(chariot.matched, true);
  assert.equal(chariot.catalogueUnitName, "Battlewagon");
  assert.equal(chariot.ready, true,
    "The source Unit profile, two Big shootas and all three melee options match the pinned Battlewagon entry. Report: " +
    JSON.stringify(chariot, null, 2));
  assert.ok(hasEquipment(chariot, "Big shoota", 2));
  assert.ok(hasEquipment(chariot, "Crushin' Bulk"));
  assert.ok(hasEquipment(chariot, "Wreckin' Ball"));
  assert.ok(hasEquipment(chariot, "Grabbin' Klaw"));

  const kariol = reportFor(resolution, "Kariol' Kichass'");
  assert.equal(kariol.matched, true);
  assert.equal(kariol.catalogueUnitName, "Kill Rig");
  assert.equal(kariol.ready, false,
    "The ALN 6++ is absent from the pinned Kill Rig Unit profile and must not be discarded.");
  assert.ok(issueDetails(kariol, "unresolved_models").some(detail =>
    detail.sourceStats?.InvSv === "6++" &&
    detail.catalogueStats?.InSv === ""
  ), "The exact conditional invulnerable-save mismatch must remain visible: " +
    JSON.stringify(kariol, null, 2));

  assert.ok(resolution.resolvedUnits.length >= 1);
  assert.ok(resolution.resolvedUnits.some(unit =>
    unit.alnUnit.name === "Chariot d'guerre"
  ));
});

test("Perceval34Ch218 refuses a complete export and serializes only verified selections without point costs", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(resolution.ready, false);
  assert.ok(resolution.resolvedUnits.length >= 1);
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

  const exportedSelections = forces.children("selections").children("selection");
  const exportedNames = exportedSelections.map((_, selection) => $(selection).attr("name")).get();
  const chariotEntryId = resolution.resolvedUnits.find(unit =>
    unit.alnUnit.name === "Chariot d'guerre"
  )?.resolvedEntry.entryId;
  assert.equal(exportedNames.length, resolution.resolvedUnits.length);
  assert.ok(chariotEntryId, "The verified Chariot must be present in the partial resolver output.");
  assert.ok(exportedSelections.toArray().some(selection =>
    $(selection).attr("entryId") === chariotEntryId
  ), "The serialized Battlewagon must carry the exact pinned catalogue entry ID.");
});
