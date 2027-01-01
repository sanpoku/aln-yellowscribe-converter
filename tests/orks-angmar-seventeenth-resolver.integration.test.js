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
  return extractAlnListJson(fs.readFileSync(
    path.join(FIXTURES, "aln-orks-angmar-2109438-21-novembre-2026-v11.html"),
    "utf8"
  ));
}

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(ORKS, "Orks.cat"), "utf8"),
    gameSystemXml: fs.readFileSync(path.join(ORKS, "Warhammer 40,000.gst"), "utf8")
  });
}

function reportsFor(resolution, name) {
  return resolution.reports.filter(report => report.unit === name);
}

test("Angmar seventeenth Orks source resolves repeated cards and keeps Legends and the Stompa save mismatch fail-closed", async () => {
  const parsed = loadList();
  const pack = loadPack();

  assert.equal(parsed.title, "Orks : 21 novembre 2026 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 26);

  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  const angmarAudit = resolution.reports.map(report => ({
    unit: report.unit,
    catalogueUnitName: report.catalogueUnitName || null,
    matched: report.matched === true,
    ready: report.ready === true,
    issues: report.issues || [],
    warnings: report.warnings || []
  }));
  console.log("[Angmar seventeenth Orks resolver audit]", JSON.stringify(angmarAudit));

  assert.equal(resolution.reports.length, 14);
  const readyReports = resolution.reports.filter(report => report.ready === true);
  const blockedReports = resolution.reports.filter(report => report.ready !== true);
  assert.equal(readyReports.length, 11, JSON.stringify(angmarAudit, null, 2));
  assert.equal(blockedReports.length, 3, JSON.stringify(angmarAudit, null, 2));
  assert.equal(resolution.resolvedUnits.length, 11);
  assert.equal(resolution.ready, false,
    "The source contains explicitly unresolved Legends and vehicle/profile conflicts.");

  const legends = reportsFor(resolution, "[Legends] Boss de Guerre sur Békane");
  assert.equal(legends.length, 2);
  assert.ok(legends.every(report =>
    report.matched === false &&
    report.ready === false &&
    report.issues.some(issue => issue.code === "unit_not_found")
  ), "Both explicitly tagged Legends Warboss-on-bike cards must remain unmatched, not be routed to Warbikers.");

  const krabouilleur = reportsFor(resolution, "Krabouilleur");
  assert.equal(krabouilleur.length, 1);
  assert.equal(krabouilleur[0].matched, true,
    "The exact 14-selection / 26-model Angmar fingerprint may identify the Stompa candidate.");
  assert.equal(krabouilleur[0].catalogueUnitName, "Stompa");
  assert.equal(krabouilleur[0].ready, false,
    "The source 5++ invulnerable save must not be discarded against the pinned Stompa 6+ InSv.");
  const modelIssue = krabouilleur[0].issues.find(issue => issue.code === "unresolved_models");
  assert.ok(modelIssue, JSON.stringify(krabouilleur[0].issues, null, 2));
  const profileConflict = modelIssue.details.find(detail => detail.sourceName === "Krabouilleur");
  assert.ok(profileConflict);
  assert.equal(profileConflict.reason, "ALN model profile conflicts with the exact catalogue model profile");
  assert.equal(profileConflict.catalogueModel, "Stompa");
  assert.equal(profileConflict.sourceStats.M, "10");
  assert.equal(profileConflict.sourceStats.T, "14");
  assert.equal(profileConflict.sourceStats.SV, "2+/5++");
  assert.equal(profileConflict.sourceStats.W, "30");
  assert.equal(profileConflict.sourceStats.InvSv, "5++");
  assert.equal(profileConflict.catalogueStats.T, "14");
  assert.equal(profileConflict.catalogueStats.InSv, "6+");

  const equipmentIssue = krabouilleur[0].issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(equipmentIssue);
  assert.deepEqual(
    equipmentIssue.details.map(detail => detail.name).sort(),
    ["Gros fling'", "Kanon d'la mort et Super Rokettes", "Karbonizeur", "Méga-kikoup'", "Super gatling"].sort()
  );

  const motards = reportsFor(resolution, "Motards de guerre");
  assert.equal(motards.length, 6);
  assert.ok(motards.every(report =>
    report.matched && report.ready === true && report.catalogueUnitName === "Warbikers"
  ), "All six separate three-model biker selections should resolve to ready Warbiker selections.");

  const blitzas = reportsFor(resolution, "Blitza-Bomba");
  assert.equal(blitzas.length, 2);
  assert.ok(blitzas.every(report =>
    report.matched && report.ready === true && report.catalogueUnitName === "Blitza-bommer"
  ), "Both Blitza-Bomba copies should use the existing exact aircraft route and pass the pinned model/loadout checks.");

  const beasts = reportsFor(resolution, "Boss Dresseur");
  assert.equal(beasts.length, 2);
  assert.ok(beasts.every(report =>
    report.matched && report.ready === true && report.catalogueUnitName === "Beastboss"
  ));
  assert.equal(reportsFor(resolution, "Ghazghkull Thraka")[0].ready, true);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  assert.ok(resolution.resolvedUnits.length > 0,
    "Verified cards should remain available for an explicitly partial diagnostic ROSZ.");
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
  assert.equal(
    forces.children("selections").children("selection").length,
    11,
    "The diagnostic ROSZ must contain exactly the eleven ready ALN selections."
  );
});
