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

function catalogueProfile(entryXml, name) {
  const profile = [...entryXml.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .find(match =>
      match[1].match(/\bname="([^"]+)"/)?.[1] === name &&
      match[1].match(/\btypeName="([^"]+)"/)?.[1] === "Ranged Weapons"
    );
  assert.ok(profile, "Missing catalogue ranged profile " + name);
  return Object.fromEntries([
    ...profile[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
  ].map(match => [match[1], match[2].replace(/<[^>]*>/g, "").trim()]));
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

function assertWeaponProfileMatches(source, catalogue) {
  assert.equal(normalizeRange(source.Range), normalizeRange(catalogue.Range));
  assert.deepEqual(
    {
      A: source.A,
      Hit: source.BSWS,
      S: source.S,
      AP: source.AP,
      D: source.D
    },
    {
      A: catalogue.A,
      Hit: catalogue.BS,
      S: catalogue.S,
      AP: catalogue.AP,
      D: catalogue.D
    }
  );
}

function assertKeywordPairs(source, catalogue, pairs) {
  for (const [sourcePattern, cataloguePattern] of pairs) {
    assert.match(source.Keywords, sourcePattern);
    assert.match(catalogue.Keywords, cataloguePattern);
  }
}

test("Bilhobbit Frimeurs map all three exact Fling' de luxe profiles to the Flash Git Snazzgun", () => {
  const aliases = getDefaultFactionAliases("Xenos - Orks");
  assert.equal(aliases.units.Frimeurs.equipmentAliases["Fling' de luxe"], "Snazzgun");
  assert.deepEqual(aliases.units.Frimeurs.equipmentProfileAliases["Fling' de luxe"], [
    "Fling' de luxe - Dékoup'",
    "Fling' de luxe - Dakka",
    "Fling' de luxe - Tir Fatal"
  ]);
  assert.equal(aliases.units.Frimeurs.reportEquipmentProfileMismatches, true);

  const parsed = loadList();
  const frimeurs = parsed.units.filter(unit => unit.name === "Frimeurs");
  assert.equal(frimeurs.length, 2);
  assert.ok(frimeurs.every(unit => unit.models === 5));

  const sourceUnit = frimeurs[0];
  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");
  const snazzgun = selectionEntryById(catalogueXml, "f606-38ce-2ada-4fbd");

  const cases = [
    {
      source: "Fling' de luxe - Dékoup'",
      catalogue: "➤ Snazzgun - Cutta",
      keywords: [[/A Risque/i, /Hazardous/i], [/Fusion 2/i, /Melta 2/i]]
    },
    {
      source: "Fling' de luxe - Dakka",
      catalogue: "➤ Snazzgun - Dakka",
      keywords: [
        [/Touches Soutenues 1/i, /Sustained Hits 1/i],
        [/Touches Fatales.*Non-Véhicule\/Monstre/i, /Lethal Hits: non-Monster\/Vehicle/i]
      ]
    },
    {
      source: "Fling' de luxe - Tir Fatal",
      catalogue: "➤ Snazzgun - Kill Shot",
      keywords: [[/A Risque/i, /Hazardous/i]]
    }
  ];

  for (const item of cases) {
    const source = sourceWeapon(sourceUnit, item.source);
    const catalogue = catalogueProfile(snazzgun, item.catalogue);
    assertWeaponProfileMatches(source, catalogue);
    assertKeywordPairs(source, catalogue, item.keywords);
  }

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  const reports = resolution.reports.filter(report => report.unit === "Frimeurs");
  assert.equal(reports.length, 2);
  assert.ok(reports.every(report => report.ready));
  assert.ok(reports.every(report => report.catalogueUnitName === "Flash Gitz"));
  assert.ok(reports.every(report => report.issues.length === 0));
  assert.equal(resolution.reports.filter(report => report.ready).length, 10);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 5);
});
