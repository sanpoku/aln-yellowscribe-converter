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
    fs.readFileSync(path.join(FIXTURES, "aln-orks-bilhobbit-v11.html"), "utf8")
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

function sorted(values) {
  return [...values].sort((a,b) =>
    typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b))
  );
}

test("Bilhobbit fourth Orks roster preserves source totals, repeated cards and mixed model compositions", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orcs\s+V11\s+2000/i);
  assert.equal(parsed.points, 1990, "Use the actual ALN footer total, not the advertised 2,000-point heading.");
  assert.equal(parsed.units.length, 15, "Repeated unit markers must expand into independent selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 94);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const expectedCopies = [
    ["Boyz", 4],
    ["Kamion", 2],
    ["Frimeurs", 2],
    ["Motards de guerre", 3],
    ["Kopters d'la Mort", 1],
    ["Méganobz", 1],
    ["Kanonnière", 1],
    ["Ghazghkull Thraka", 1]
  ];
  for (const [name,count] of expectedCopies) {
    assert.equal(parsed.units.filter(unit => unit.name === name).length, count, name);
  }

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.deepEqual(sorted(boyz.map(unit => unit.models)), [11, 11, 20, 20]);
  for (const unit of boyz) {
    const expectedNobs = unit.models === 11 ? 1 : 2;
    const expectedBoyz = unit.models - expectedNobs;
    assert.ok(unit.modelBreakdown.some(model => model.name === "Boyz" && model.count === expectedBoyz));
    assert.ok(unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === expectedNobs));
    assert.ok(unit.modelEquipment.some(item => item.modelName === "Boss Nob"));
  }

  const bikes = parsed.units.filter(unit => unit.name === "Motards de guerre");
  assert.ok(bikes.every(unit => unit.models === 3));
  assert.ok(bikes.every(unit =>
    unit.modelBreakdown.some(model => model.count === 2) &&
    unit.modelBreakdown.some(model => /Boss Nob/.test(model.name) && model.count === 1)
  ));
  assert.ok(bikes.every(unit => unit.modelEquipment.some(item => /Boss Nob/.test(item.modelName))));

  const deffkoptas = parsed.units.find(unit => unit.name === "Kopters d'la Mort");
  assert.ok(deffkoptas);
  assert.equal(deffkoptas.models, 3);

  const frimeurs = parsed.units.filter(unit => unit.name === "Frimeurs");
  assert.ok(frimeurs.every(unit => unit.models === 5));
});

test("Bilhobbit fourth Orks roster resolves seven exact cards and preserves all eight blockers", () => {
  const parsed = loadList();
  const pack = loadPack();
  assert.equal(pack.rootCatalogue.name, "Xenos - Orks");
  assert.equal(pack.rootCatalogue.id, "a55f-b7b3-6c65-a05f");
  assert.equal(pack.rootCatalogue.revision, "10602");

  const resolution = resolveAlnCatalogueUnits(parsed, pack);
  assert.equal(resolution.reports.length, 15);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 7);
  assert.equal(resolution.resolvedUnits.length, 7);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 8);

  const readyReports = resolution.reports.filter(report => report.ready);
  assert.ok(readyReports.every(report => report.issues.length === 0));
  assert.deepEqual(
    sorted(readyReports.map(report => report.catalogueUnitName)),
    sorted([
      "Ghazghkull Thraka",
      "Trukk",
      "Trukk",
      "Flash Gitz",
      "Flash Gitz",
      "Meganobz",
      "Gunwagon"
    ])
  );

  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.deepEqual(
    sorted(blockedReports.map(report => report.unit)),
    sorted([
      "Boyz", "Boyz", "Boyz", "Boyz",
      "Kopters d'la Mort",
      "Motards de guerre", "Motards de guerre", "Motards de guerre"
    ])
  );
  assert.ok(blockedReports.every(report => report.catalogueUnitName));

  const boyzReports = blockedReports.filter(report => report.unit === "Boyz");
  assert.equal(boyzReports.length, 4);
  for (const report of boyzReports) {
    const unmatched = issueDetails(report, "unmatched_equipment");
    const ambiguous = issueDetails(report, "ambiguous_equipment");
    assert.ok(unmatched.some(detail => detail.name === "Kombi-karbo" || detail.modelName === "Nob"));
    assert.ok(unmatched.some(detail => detail.name === "Lance-rokettes"));
    assert.ok(ambiguous.some(detail =>
      detail.sourceName === "Kikoup' kustom" || detail.sourceName === "Pince énergetik'"
    ));
  }

  const kopterReport = blockedReports.find(report => report.unit === "Kopters d'la Mort");
  assert.ok(kopterReport);
  assert.ok(issueDetails(kopterReport, "unmatched_equipment").some(detail =>
    detail.name === "Lance-rokettes"
  ));
  const kopterAmbiguities = issueDetails(kopterReport, "ambiguous_equipment");
  for (const name of ["Kalibr'", "Kikoup'", "Lames kitourn'"]) {
    assert.ok(kopterAmbiguities.some(detail => detail.sourceName === name),
      "Expected an explicit ambiguous catalogue parent for " + name);
  }

  const bikeReports = blockedReports.filter(report => report.unit === "Motards de guerre");
  assert.equal(bikeReports.length, 3);
  for (const report of bikeReports) {
    const allocation = issueDetails(report, "ambiguous_equipment").find(detail =>
      /Double Dakkafling/.test(detail.name || "")
    );
    assert.ok(allocation, "Aggregate Double Dakkafling must remain unassigned for safety.");
    assert.deepEqual(sorted(allocation.candidateModelNames), ["Biker Nob", "Warbiker"]);
  }
});

test("Bilhobbit fourth Orks roster rejects a full export and serializes only its seven verified selections without points", async () => {
  const parsed = loadList();
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.points, 1990);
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
  assert.doesNotMatch(xml, /1990/);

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
    sorted(exportedNames),
    sorted(resolution.reports.filter(report => report.ready).map(report => report.catalogueUnitName))
  );
});
