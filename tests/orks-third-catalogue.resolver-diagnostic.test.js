const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-killmut-2091670-v11.html"), "utf8")
  );
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function selectionEntryById(xml, id) {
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

function selectionEntryGroupByName(xml, name) {
  const opening = new RegExp('<selectionEntryGroup name="' + name + '"[^>]*>');
  const match = opening.exec(xml);
  assert.ok(match, "Missing selection group " + name);
  const start = match.index;
  const token = /<\/?selectionEntryGroup\b[^>]*>/g;
  token.lastIndex = start;
  let depth = 0;
  let item;
  let end = -1;
  while ((item = token.exec(xml))) {
    if (item[0].startsWith("</")) depth--;
    else if (!item[0].endsWith("/>")) depth++;
    if (depth === 0) {
      end = token.lastIndex;
      break;
    }
  }
  assert.ok(end > start);
  return xml.slice(start, end);
}

test("Killmut third Orks roster resolves exact translated weapon profiles without bypassing exclusive choices", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);

  for (const unitName of ["Ghazghkull Thraka", "Gretchins", "Chariot d'guerre"]) {
    const report = resolution.reports.find(item => item.unit === unitName);
    assert.ok(report, "Missing " + unitName + " resolver report");
    assert.equal(report.ready, true, unitName + " should retain its fully verified loadout");
    assert.deepEqual(report.issues, []);
  }

  const wazdakka = resolution.reports.find(report => report.unit === "Wazdakka Gutsmek");
  assert.ok(wazdakka);
  assert.equal(wazdakka.ready, true);
  assert.deepEqual(wazdakka.issues, []);
  assert.ok(
    wazdakka.models.some(model =>
      model.equipment.some(item => item.name === "Grabba dragga")
    ),
    "The two exact Chop’-traîne profiles should select the required Grabba dragga catalogue option."
  );

  const bikeReports = resolution.reports.filter(report => report.unit === "Motards de guerre");
  assert.equal(bikeReports.length, 2);
  for (const report of bikeReports) {
    assert.ok(
      !issueDetails(report, "unmatched_equipment").some(detail =>
        detail.name === "Double Kombi-rokette"
      ),
      "Both source firing modes of Double Kombi-rokette should resolve to Dual Kombi-rokkit."
    );
    assert.ok(
      report.models.some(model =>
        model.equipment.some(item => item.name === "Dual Kombi-rokkit")
      ),
      "The Biker Nob loadout should retain the profile-verified Dual Kombi-rokkit selection."
    );
  }

  const gunwagon = resolution.reports.find(report => report.unit === "Kanonnière");
  assert.ok(gunwagon);
  assert.equal(gunwagon.ready, false);
  assert.ok(
    gunwagon.models.some(model =>
      model.name === "Gunwagon" &&
      model.equipment.some(item => item.name === "Kannon") &&
      model.equipment.some(item => item.name === "Zzap gun")
    ),
    "The source Kannon and Zzap gun names should be exposed as exact catalogue candidates."
  );
  assert.ok(
    !issueDetails(gunwagon, "unmatched_equipment").some(detail => detail.name === "Kanon"),
    "Kanon is a profile-exact candidate for Kannon, not an unknown weapon."
  );
  const gunwagonModel = selectionEntryById(
    fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    "8bfa-c22a-ae4e-52e8"
  );
  const gunwagonWargear5 = selectionEntryGroupByName(gunwagonModel, "Wargear 5");
  assert.match(gunwagonWargear5, /<constraint[^>]*type="min" value="1"/);
  assert.match(gunwagonWargear5, /<constraint[^>]*type="max" value="1"/);
  assert.match(gunwagonWargear5, /<selectionEntry name="Kannon"/);
  assert.match(gunwagonWargear5, /<selectionEntry name="Zzap gun"/);
  assert.ok(
    gunwagon.issues.length > 0,
    "The resolver must refuse the two mutually exclusive Wargear 5 options in one loadout."
  );

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );
});
