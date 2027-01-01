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
const SOURCE = "aln-orks-adi-2116839-11-12-2026-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}


function catalogueEntryById(xml, id) {
  const opening = [...xml.matchAll(/<selectionEntry\b[^>]*>/g)]
    .find(match => match[0].match(/\bid="([^"]+)"/)?.[1] === id);
  assert.ok(opening, "Missing pinned catalogue entry " + id);
  const start = opening.index;
  const token = /<\/?selectionEntry\b[^>]*>/g;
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

function catalogueProfile(xml, entryId, profileName, typeName) {
  const entry = catalogueEntryById(xml, entryId);
  const match = [...entry.matchAll(/<profile\b([^>]*)>([\s\S]*?)<\/profile>/g)]
    .find(profile =>
      profile[1].match(/\bname="([^"]+)"/)?.[1] === profileName &&
      profile[1].match(/\btypeName="([^"]+)"/)?.[1] === typeName
    );
  assert.ok(match, "Missing pinned profile " + profileName + " (" + typeName + ")");
  return Object.fromEntries([
    ...match[2].matchAll(/<characteristic name="([^"]+)"[^>]*>([\s\S]*?)<\/characteristic>/g)
  ].map(item => [item[1], item[2].replace(/<[^>]*>/g, "").trim()]));
}

function normalizedRange(value) {
  return String(value || "").replace(/["\s]/g, "").toLowerCase();
}

function assertNumericWeaponProfile(source, catalogue) {
  assert.deepEqual({
    Range: normalizedRange(source.Range),
    A: source.A,
    Hit: source.BSWS,
    S: source.S,
    AP: source.AP,
    D: source.D
  }, {
    Range: normalizedRange(catalogue.Range),
    A: catalogue.A,
    Hit: catalogue.BS ?? catalogue.WS,
    S: catalogue.S,
    AP: catalogue.AP,
    D: catalogue.D
  });
}

test("Adi twentieth Orks source is audited against pinned catalogue revision 10602 and only ready cards enter a point-free diagnostic ROSZ", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : 11/12/2026 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 16);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 76);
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
  console.log("[Adi twentieth Orks resolver audit]", JSON.stringify(audit));

  assert.equal(resolution.reports.length, 16,
    "The resolver must keep every repeated ALN card as its own selection.");

  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);
  assert.equal(readyReports.length, 13, JSON.stringify(audit, null, 2));
  assert.equal(blockedReports.length, 3, JSON.stringify(audit, null, 2));
  assert.deepEqual(
    blockedReports.map(report => report.unit),
    ["Mek", "Mek", "Gros Mek"]
  );
  assert.equal(
    readyReports.reduce((sum, report) =>
      sum + (report.models || []).reduce((unitSum, model) => unitSum + model.count, 0), 0
    ),
    73
  );

  const catalogueXml = fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8");
  const sourceMek = parsed.units.find(unit => unit.name === "Mek");
  const sourceBigMek = parsed.units.find(unit => unit.name === "Gros Mek");
  assert.ok(sourceMek && sourceBigMek);

  const kustomMegaSlugga = catalogueProfile(
    catalogueXml,
    "45df-1f49-a53f-13eb",
    "Kustom Mega-slugga",
    "Ranged Weapons"
  );
  const mekTools = catalogueProfile(
    catalogueXml,
    "c6e4-e5a5-d4be-d07c",
    "Mek's Toolz",
    "Melee Weapons"
  );
  assertNumericWeaponProfile(
    sourceMek.weapons.find(weapon => weapon.name === "Méga kalibr' kustom"),
    kustomMegaSlugga
  );
  const sourceMekTools = sourceMek.weapons.find(weapon => weapon.name === "Outils de Gros Mek");
  assert.ok(sourceMekTools);
  assert.equal(sourceMekTools.S, "4");
  assert.equal(mekTools.S, "5",
    "ALN Outils de Gros Mek is S4; the catalogue Mek's Toolz profile is S5.");
  for (const report of resolution.reports.filter(item => item.unit === "Mek")) {
    assert.equal(report.ready, false);
    assert.ok(report.models.some(model =>
      model.equipment.some(item => item.name === "Kustom Mega-Slugga")
    ));
    assert.ok(report.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details.some(detail =>
        detail.name === "Outils de Gros Mek" &&
        detail.reason === "ALN weapon profile conflicts with the named catalogue option"
      )
    ));
  }

  const kustomMegaBlasta = catalogueProfile(
    catalogueXml,
    "ec6f-de04-4a4a-765b",
    "Kustom Mega-blasta",
    "Ranged Weapons"
  );
  const sourceMegaBlasta = sourceBigMek.weapons.find(weapon => weapon.name === "Méga-klateur kustom");
  assert.ok(sourceMegaBlasta);
  assert.equal(normalizedRange(sourceMegaBlasta.Range), normalizedRange(kustomMegaBlasta.Range));
  assert.equal(sourceMegaBlasta.A, kustomMegaBlasta.A);
  assert.equal(sourceMegaBlasta.S, kustomMegaBlasta.S);
  assert.equal(sourceMegaBlasta.AP, kustomMegaBlasta.AP);
  assert.equal(sourceMegaBlasta.BSWS, "5+");
  assert.equal(kustomMegaBlasta.BS, "4+");
  assert.equal(sourceMegaBlasta.D, "D6");
  assert.equal(kustomMegaBlasta.D, "3");
  const bigMekReport = resolution.reports.find(report => report.unit === "Gros Mek");
  assert.ok(bigMekReport);
  assert.equal(bigMekReport.ready, false);
  assert.ok(bigMekReport.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Méga-klateur kustom")
  ));

  const tankbustaReports = resolution.reports.filter(report => report.unit === "Kass'Tanks");
  assert.equal(tankbustaReports.length, 2);
  assert.ok(tankbustaReports.every(report => report.ready === true));
  assert.ok(tankbustaReports.every(report =>
    report.catalogueUnitName === "Tankbustas" &&
    report.models.some(model => model.name === "Nob" && model.count === 1 &&
      model.equipment.some(item => item.name === "Rokkit Pistol" && item.count === 2) &&
      model.equipment.some(item => item.name === "Choppa" && item.count === 1)
    ) &&
    report.models.reduce((sum, model) => sum + model.count, 0) === 6
  ));
  assert.ok(tankbustaReports.every(report =>
    report.models.some(model => model.equipment.some(item =>
      item.name === "Pulsa Rokkit (Once per battle, per unit)" && item.count === 1
    ))
  ), "Each ALN Kass'Tanks card's exact Rokette Pulsor source entry becomes one Pulsa Rokkit.");

  const nobzReports = resolution.reports.filter(report => report.unit === "Nobz");
  assert.equal(nobzReports.length, 2);
  assert.ok(nobzReports.every(report =>
    report.ready === true &&
    report.catalogueUnitName === "Nobz" &&
    report.models.some(model => model.name === "Nob" && model.count === 5 &&
      model.equipment.some(item => item.name === "Kombi-rokkit" && item.count === 5) &&
      model.equipment.some(item => item.name === "Kustom Krumpa" && item.count === 5)
    )
  ), "Both five-model Nobz cards use the exact Kombi-rokkit + Kustom Krumpa parent bundle.");

  const kopters = resolution.reports.find(report => report.unit === "Kopters d'la Mort");
  assert.ok(kopters);
  assert.equal(kopters.ready, true);
  assert.equal(kopters.catalogueUnitName, "Deffkoptas");
  assert.deepEqual(
    kopters.models.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Deffkopta", count: 3 }]
  );
  assert.ok(["Choppas", "Rokkit launcha", "Slugga", "Spinnin' blades"].every(name =>
    kopters.models[0].equipment.some(item => item.name === name && item.count === 3)
  ), "All four Kopter selections resolve to the exact second composite parent, including both Rokkit launcha modes.");
  assert.ok(resolution.reports.every(report =>
    typeof report.ready === "boolean"
  ), "Every physical ALN card must receive an explicit readiness verdict.");
  assert.equal(resolution.resolvedUnits.length,
    resolution.reports.filter(report => report.ready === true).length);
  assert.equal(resolution.ready,
    resolution.reports.every(report => report.ready === true));

  const gretchins = resolution.reports.filter(report => report.unit === "Gretchins");
  assert.equal(gretchins.length, 3,
    "The three identical Gretchin selections must not be collapsed.");
  const tanks = resolution.reports.filter(report => report.unit === "Kass'Tanks");
  assert.equal(tanks.length, 2,
    "Both separate Kass'Tanks selections must remain independently auditable.");
  const meks = resolution.reports.filter(report => report.unit === "Mek");
  assert.equal(meks.length, 2,
    "Both attached Appui Mek cards must remain distinct.");
  const nobz = resolution.reports.filter(report => report.unit === "Nobz");
  assert.equal(nobz.length, 2,
    "The two independent Nobz selections must remain distinct.");

  assert.ok(resolution.resolvedUnits.length > 0,
    "Verified cards remain available for point-free diagnostic export.");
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
