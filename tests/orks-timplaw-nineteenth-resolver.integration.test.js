const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchive } = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");
const SOURCE = "aln-orks-timplaw-2082121-les-orks.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function xmlNodeById(xml, tag, id) {
  const opening = [...xml.matchAll(new RegExp("<" + tag + "\\b[^>]*>", "g"))]
    .find(match => match[0].match(/\bid="([^"]+)"/)?.[1] === id);
  assert.ok(opening, "Missing pinned catalogue entry " + id);
  const start = opening.index;
  const token = new RegExp("</?" + tag + "\\b[^>]*>", "g");
  token.lastIndex = start;
  let depth = 0;
  let match;
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("</")) depth--;
    else if (!match[0].endsWith("/>")) depth++;
    if (depth === 0) return xml.slice(start, token.lastIndex);
  }
  assert.fail("Unclosed catalogue entry " + id);
}

function catalogueProfile(entryXml, name, typeName) {
  const profile = [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .find(match =>
      match[1].match(/\bname="([^"]+)"/)?.[1] === name &&
      match[1].match(/\btypeName="([^"]+)"/)?.[1] === typeName
    );
  assert.ok(profile, "Missing pinned catalogue profile " + name + " (" + typeName + ")");
  return Object.fromEntries([
    ...profile[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
  ].map(match => [match[1], match[2].replace(/<[^>]*>/g, "").trim()]));
}

function sourceWeapon(unit, name) {
  const weapon = (unit.weapons || []).find(item => item.name === name);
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
  const hit = String(value ?? "").trim().toUpperCase();
  return ["-", "N/A", "NA"].includes(hit) ? "NO_ROLL" : hit;
}

function assertNumericProfile(source, catalogue) {
  assert.equal(normalizeRange(source.Range), normalizeRange(catalogue.Range));
  assert.deepEqual({
    A: source.A,
    Hit: source.BSWS,
    S: source.S,
    AP: source.AP,
    D: source.D
  }, {
    A: catalogue.A,
    Hit: catalogue.BS ?? catalogue.WS,
    S: catalogue.S,
    AP: catalogue.AP,
    D: catalogue.D
  });
}

test("Timplaw nineteenth Orks source is audited against pinned catalogue revision 10602 and only ready cards enter a point-free diagnostic ROSZ", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : Les Orks  [2000 points]");
  assert.equal(parsed.points, 1840);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 63);
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const audit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    models: report.models || [],
    issues: report.issues || [],
    warnings: report.warnings || []
  }));
  console.log("[Timplaw nineteenth Orks resolver audit]", JSON.stringify(audit));


  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");
  const squighogSource = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  const squighogReport = resolution.reports.find(report => report.unit === "Boyz sur Squigliers");
  assert.ok(squighogSource && squighogReport);
  assert.equal(squighogReport.catalogueUnitName, "Squighog Boyz");
  assert.equal(squighogReport.ready, true,
    JSON.stringify(squighogReport.issues || [], null, 2));
  assert.deepEqual(
    squighogReport.models.map(model => ({ name: model.name, count: model.count })).sort((a,b) => a.name.localeCompare(b.name)),
    [
      { name: "Nob on Smasha Squig", count: 1 },
      { name: "Squighog Boy", count: 3 }
    ].sort((a,b) => a.name.localeCompare(b.name))
  );
  const squighogBoy = squighogReport.models.find(model => model.name === "Squighog Boy");
  const squighogNob = squighogReport.models.find(model => model.name === "Nob on Smasha Squig");
  const hasEquipment = (model, name, count) => model.equipment.some(item =>
    item.name === name && item.count === count
  );
  assert.ok(hasEquipment(squighogBoy, "Squig's Jaws", 3));
  assert.ok(hasEquipment(squighogBoy, "Stikka", 3));
  assert.ok(hasEquipment(squighogBoy, "Saddlegit's Shiv", 3));
  assert.ok(hasEquipment(squighogNob, "Squig's Jaws", 1));
  assert.ok(hasEquipment(squighogNob, "Big Choppa", 1));
  assert.ok(hasEquipment(squighogNob, "Slugga", 1));

  const stikka = xmlNodeById(catalogueXml, "selectionEntry", "5efb-f61f-fdb6-a7d7");
  assertNumericProfile(
    sourceWeapon(squighogSource, "Kipik' - Tir"),
    catalogueProfile(stikka, "➤ Stikka", "Ranged Weapons")
  );
  assertNumericProfile(
    sourceWeapon(squighogSource, "Kipik' - Mêlée"),
    catalogueProfile(stikka, "➤ Stikka", "Melee Weapons")
  );
  assertNumericProfile(
    sourceWeapon(squighogSource, "Gueule de Squig"),
    catalogueProfile(
      xmlNodeById(catalogueXml, "selectionEntry", "8602-cd6c-8d9d-99ec"),
      "Squig's Jaws",
      "Melee Weapons"
    )
  );

  const dreadSource = parsed.units.find(unit => unit.name === "Dred eud' la Mort");
  const dreadReport = resolution.reports.find(report => report.unit === "Dred eud' la Mort");
  assert.ok(dreadSource && dreadReport);
  assert.equal(dreadReport.catalogueUnitName, "Deff Dread");
  assert.equal(dreadReport.ready, false);
  const dreadModel = xmlNodeById(catalogueXml, "selectionEntry", "1594-b986-e77e-d89d");
  const skorcha = catalogueProfile(
    xmlNodeById(catalogueXml, "selectionEntry", "3d27-8a4a-ff7e-9bb6"),
    "Skorcha",
    "Ranged Weapons"
  );
  const karbonizeur = sourceWeapon(dreadSource, "Karbonizeur");
  assert.deepEqual({
    Range: normalizeRange(karbonizeur.Range),
    A: karbonizeur.A,
    Hit: normalizeHit(karbonizeur.BSWS),
    S: karbonizeur.S,
    D: karbonizeur.D
  }, {
    Range: normalizeRange(skorcha.Range),
    A: skorcha.A,
    Hit: normalizeHit(skorcha.BS),
    S: skorcha.S,
    D: skorcha.D
  });
  assert.equal(karbonizeur.AP, "-1");
  assert.equal(skorcha.AP, "0",
    "The source Karbonizeur has AP -1 but the pinned Deff Dread Skorcha is AP 0.");
  assert.ok(dreadReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail =>
      detail.name === "Karbonizeur" &&
      detail.reason === "ALN weapon profile conflicts with the named catalogue option"
    )
  ));
  const bigShootaSource = sourceWeapon(dreadSource, "Gros fling'");
  const bigShoota = catalogueProfile(
    xmlNodeById(catalogueXml, "selectionEntry", "c52f-6f89-0a9c-ba93"),
    "Big shoota",
    "Ranged Weapons"
  );
  assertNumericProfile(bigShootaSource, bigShoota);
  const wargearOne = xmlNodeById(dreadModel, "selectionEntryGroup", "4a40-4484-e3b5-9106");
  const wargearTwo = xmlNodeById(dreadModel, "selectionEntryGroup", "86ca-d9db-0d2a-7a51");
  assert.ok(wargearOne.includes('name="Big shoota"'));
  assert.ok(wargearTwo.includes('name="Big shoota"'));
  assert.ok(dreadReport.issues.some(issue =>
    issue.code === "ambiguous_equipment" &&
    issue.details.some(detail =>
      detail.sourceName === "Gros fling'" &&
      detail.candidateEntryIds.length === 2
    )
  ), "Big shoota matches the ALN profile but the same catalogue option occurs in two Wargear slots.");

  assert.equal(resolution.reports.length, 18);
  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);
  assert.equal(readyReports.length, 17, JSON.stringify(audit, null, 2));
  assert.equal(blockedReports.length, 1);
  assert.deepEqual(blockedReports.map(report => report.unit), ["Dred eud' la Mort"]);
  assert.equal(
    readyReports.reduce((sum, report) =>
      sum + report.models.reduce((unitSum, model) => unitSum + model.count, 0), 0
    ),
    62
  );
  assert.ok(resolution.reports.every(report =>
    typeof report.ready === "boolean"
  ), "Every physical ALN card must receive an explicit readiness verdict.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);
  assert.equal(resolution.ready,
    resolution.reports.every(report => report.ready === true));
  assert.ok(resolution.resolvedUnits.length > 0,
    "The verified subset remains available for point-free diagnostic export.");

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.ok(archive.filename.endsWith(".rosz"));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'));
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.doesNotMatch(xml, /<cost(?:\\s|>)/i);
  assert.doesNotMatch(xml, /name="pts"/i);
  assert.doesNotMatch(xml, /\\b(?:pointsTotal|totalPoints|rosterPoints)\\s*=/i);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "a55f-b7b3-6c65-a05f");
  assert.equal(forces.attr("catalogueRevision"), "10602");
  assert.equal(forces.children("selections").children("selection").length,
    resolution.resolvedUnits.length);
});
