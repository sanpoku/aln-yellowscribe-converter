const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const ORKS = path.join(FIXTURES, "orks-11e");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-avoir-2022892-v11.html"), "utf8")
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
  assert.ok(end > start, "Catalogue entry XML is incomplete for " + id);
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

function reportFor(resolution, name, index = 0) {
  const matches = resolution.reports.filter(report => report.unit === name);
  assert.ok(matches.length > index, "Missing resolver report " + name + " #" + index);
  return matches[index];
}

function issueDetails(report, code) {
  return (report?.issues || [])
    .filter(issue => issue.code === code)
    .flatMap(issue => issue.details || []);
}

function assertWeaponNumbers(source, catalogue, { melee = false } = {}) {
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
      Hit: melee ? catalogue.WS : catalogue.BS,
      S: catalogue.S,
      AP: catalogue.AP,
      D: catalogue.D
    }
  );
}

test("AVOIR seventh Orks resolver audit keeps all eighteen source cards blocked", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 94);
  assert.equal(resolution.reports.length, 18);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready === true).length, 0);
  assert.equal(resolution.reports.filter(report => report.ready !== true).length, 18);
  assert.equal(resolution.resolvedUnits.length, 0,
    "No AVOIR card is eligible for even a partial diagnostic ROSZ export.");

  const notFound = resolution.reports
    .filter(report => report.issues.some(issue => issue.code === "unit_not_found"))
    .map(report => report.unit)
    .sort();
  assert.deepEqual(notFound, [
    "Chariot d'guerre",
    "Kariol' Kitu",
    "Médiko"
  ]);

  const alpagueurs = reportFor(resolution, "Boyz Alpagueurs");
  assert.equal(alpagueurs.catalogueUnitName, "Beast Snagga Boyz");
  assert.notEqual(alpagueurs.ready, true,
    "The newly matched root entry must not bypass model equipment or composition validation.");

  for (const report of resolution.reports) {
    assert.notEqual(report.ready, true, report.unit + " must remain blocked until its full source loadout is proven.");
  }
});

test("AVOIR model composition and profile conflicts remain explicit", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  const boyz = resolution.reports.filter(report => report.unit === "Boyz");
  assert.equal(boyz.length, 3);
  for (const report of boyz) {
    assert.ok(issueDetails(report, "unresolved_models").some(detail =>
      detail.sourceName === "Boss Nob" &&
      detail.count >= 1 &&
      detail.sourceStats?.W === "2" &&
      detail.catalogueStats?.W === "3"
    ), "The ALN Boss Nob has two wounds, unlike the selectable catalogue Nob.");
  }

  const ghaz = reportFor(resolution, "Ghazghkull Thraka");
  assert.ok(issueDetails(ghaz, "unresolved_models").some(detail =>
    detail.sourceName === "Ghazghkull Thraka" &&
    detail.sourceStats?.T === "6" &&
    detail.sourceStats?.W === "10" &&
    detail.catalogueStats?.T === "10" &&
    detail.catalogueStats?.W === "16"
  ));

  const beastboss = reportFor(resolution, "Boss Dresseur");
  assert.ok(issueDetails(beastboss, "unresolved_models").some(detail =>
    detail.sourceStats?.T === "5" && detail.catalogueStats?.T === "6"
  ));

  const grots = reportFor(resolution, "Gretchins avec Fouettard");
  assert.ok(issueDetails(grots, "unresolved_models").some(detail =>
    detail.sourceName === "Gretchins" &&
    detail.sourceStats?.SV === "7+" &&
    detail.sourceStats?.OC === "2" &&
    detail.catalogueStats?.Sv === "6+" &&
    detail.catalogueStats?.OC === "1"
  ));
  assert.ok(issueDetails(grots, "unresolved_models").some(detail =>
    detail.sourceName === "Fouettard" && /no unique catalogue model/i.test(detail.reason)
  ));

  const pillards = reportFor(resolution, "Pillards");
  assert.ok((pillards.issues || []).some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    (issue.details || []).some(message =>
      typeof message === "string" && /max 9 failed for Kommando/.test(message)
    )
  ), "Ten source Pillards cannot be represented by the catalogue's nine-Kommando maximum.");
});

test("AVOIR Mek and Deff Dread weapon candidates fail exact profile comparison", () => {
  const parsed = loadList();
  const xml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");

  const mek = parsed.units.find(unit => unit.name === "Mek");
  assert.ok(mek);
  const sourceMegaSlugga = sourceWeapon(mek, "Méga kalibr' kustom");
  const catalogueMegaSlugga = catalogueProfiles(
    extractEntry(xml, "45df-1f49-a53f-13eb"),
    "Ranged Weapons"
  )[0];
  assert.ok(catalogueMegaSlugga);
  assert.deepEqual(
    { A: sourceMegaSlugga.A, Hit: sourceMegaSlugga.BSWS, S: sourceMegaSlugga.S, AP: sourceMegaSlugga.AP, D: sourceMegaSlugga.D },
    { A: "D3", Hit: "5+", S: "8", AP: "-2", D: "D6" }
  );
  assert.notDeepEqual(
    { A: sourceMegaSlugga.A, Hit: sourceMegaSlugga.BSWS, S: sourceMegaSlugga.S, AP: sourceMegaSlugga.AP, D: sourceMegaSlugga.D },
    { A: catalogueMegaSlugga.A, Hit: catalogueMegaSlugga.BS, S: catalogueMegaSlugga.S, AP: catalogueMegaSlugga.AP, D: catalogueMegaSlugga.D }
  );

  const sourceMekToolz = sourceWeapon(mek, "Klé à molett’");
  const catalogueMekToolz = catalogueProfiles(
    extractEntry(xml, "c6e4-e5a5-d4be-d07c"),
    "Melee Weapons"
  )[0];
  assert.ok(catalogueMekToolz);
  assert.deepEqual(
    { A: catalogueMekToolz.A, Hit: catalogueMekToolz.WS, S: catalogueMekToolz.S, AP: catalogueMekToolz.AP, D: catalogueMekToolz.D },
    { A: "3", Hit: "3+", S: "5", AP: "0", D: "1" }
  );
  assert.deepEqual(
    { A: sourceMekToolz.A, Hit: sourceMekToolz.BSWS, S: sourceMekToolz.S, AP: sourceMekToolz.AP, D: sourceMekToolz.D },
    { A: "3", Hit: "3+", S: "4", AP: "0", D: "1" }
  );
  assert.notEqual(sourceMekToolz.S, catalogueMekToolz.S,
    "The ALN Klé à molett’ strength is 4, while catalogue Mek's Toolz is strength 5.");
});

test("AVOIR vehicle, transport and Deffkopta conflicts are not bypassed by name aliases", () => {
  const parsed = loadList();
  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());

  const kamion = reportFor(resolution, "Kamion");
  const kamionMismatches = issueDetails(kamion, "unmatched_equipment");
  for (const name of ["Gros fling'", "Roues kloutées", "Boule kikass'"]) {
    assert.ok(kamionMismatches.some(detail =>
      detail.name === name && /no matching catalogue equipment option|profile conflicts/.test(detail.reason)
    ), name + " remains unresolved on the Kamion.");
  }

  const shokkMek = reportFor(resolution, "Gros Mek avec Kanon Shokk");
  assert.ok(issueDetails(shokkMek, "unmatched_equipment").some(detail =>
    detail.name === "Kanon Shokk" && /profile conflicts/.test(detail.reason)
  ));

  const dread = reportFor(resolution, "Dred eud' la Mort");
  for (const name of ["Pince de dread", "Pieds kikraz’", "Karbonizeur"]) {
    assert.ok(issueDetails(dread, "unmatched_equipment").some(detail => detail.name === name),
      name + " must not be assigned to an unverified Deff Dread option.");
  }

  const sourceDread = parsed.units.find(unit => unit.name === "Dred eud' la Mort");
  const sourceClaw = sourceWeapon(sourceDread, "Pince de dread");
  const catalogueClaw = catalogueProfiles(
    extractEntry(fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"), "7cfa-bba3-f906-b473"),
    "Melee Weapons"
  )[0];
  assert.ok(catalogueClaw);
  assert.equal(sourceClaw.A, "4");
  assert.equal(catalogueClaw.A, "5");
  assert.equal(sourceClaw.BSWS, catalogueClaw.WS);
  assert.deepEqual(
    { S: sourceClaw.S, AP: sourceClaw.AP, D: sourceClaw.D },
    { S: catalogueClaw.S, AP: catalogueClaw.AP, D: catalogueClaw.D }
  );

  const koptas = reportFor(resolution, "Kopters d'la Mort");
  const koptaMismatches = issueDetails(koptas, "unmatched_equipment");
  for (const name of ["Rokettes de kopter", "Lames kitourn'"]) {
    assert.ok(koptaMismatches.some(detail =>
      detail.name === name && /profile conflicts/.test(detail.reason)
    ), name + " differs from its similarly named catalogue option.");
  }
  assert.ok(issueDetails(koptas, "ambiguous_equipment").some(detail =>
    detail.sourceName === "Kalibr'" && detail.candidateEntryIds?.length === 2
  ), "Kalibr' appears under two different catalogue Deffkopta parent bundles.");
});
