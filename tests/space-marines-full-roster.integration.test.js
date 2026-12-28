const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_MARINES = path.join(FIXTURES, "space-marines-batch-1-11e");
const DEATHWATCH = path.join(FIXTURES, "deathwatch-11e");
const GAME_SYSTEM = path.join(FIXTURES, "space-wolves-11e");

function readFixture(name) {
  return fs.readFileSync(path.join(FIXTURES, name), "utf8");
}

function extractCardRows(html) {
  const starts = [...html.matchAll(/<tr\b(?=[^>]*class="sort-unite")[^>]*>/g)];
  return starts.map(start => {
    const tags = /<\/?tr\b[^>]*>/g;
    tags.lastIndex = start.index;
    let depth = 0;
    let match;
    let end = null;

    while ((match = tags.exec(html))) {
      if (match[0].startsWith("</")) depth--;
      else depth++;
      if (depth === 0) {
        end = tags.lastIndex;
        break;
      }
    }

    assert.notEqual(end, null, "Every ALN card row must have a balanced closing tr tag.");
    const row = html.slice(start.index, end);
    const id = start[0].match(/\bid="unite_(\d+)"/)?.[1];
    assert.ok(id, "Every ALN source card must retain its row ID.");
    return { id, html: row };
  });
}

function buildCombinedSourcePage() {
  const sourceFiles = [
    "aln-space-marines-plopbaku-five-card-v11.html",
    "aln-space-marines-plopbaku-batch-2-v11.html",
    "aln-space-marines-plopbaku-batch-3-v11.html",
    "aln-space-marines-plopbaku-batch-4-v11.html"
  ];
  const rows = sourceFiles.flatMap(file =>
    extractCardRows(readFixture(file))
  );

  const html = [
    "<!doctype html>",
    '<html lang="fr"><head><meta charset="utf-8">',
    "<title>Space Marines : 2000 par Plopbaku</title></head><body>",
    "<h1>Space Marines : 2000 par Plopbaku</h1>",
    '<table class="vue_liste w100"><tbody class="sort-body" id="full-roster">',
    rows.map(row => row.html).join("\n"),
    "</tbody></table></body></html>"
  ].join("\n");

  return { html, rows };
}

function makeFactionPack(name, id, pack) {
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return {
    faction: { id, name },
    pack,
    summary: {
      catalogue: {
        id: pack.rootCatalogue.id,
        name: pack.rootCatalogue.name,
        revision: pack.rootCatalogue.revision
      }
    },
    source: { name: "pinned fixture" }
  };
}

test("complete 2,000-point Plopbaku roster preserves all 17 cards, routes both factions and exports only the seven verified selections", async t => {
  const source = buildCombinedSourcePage();
  const sourceIds = source.rows.map(row => row.id);
  const parsed = extractAlnListJson(source.html);

  assert.equal(source.rows.length, 17);
  assert.equal(new Set(sourceIds).size, 17);
  assert.equal(parsed.title, "Space Marines : 2000 par Plopbaku");
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.points, 0), 2000);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 51);

  const gameSystemXml = readFixture("space-wolves-11e/Warhammer 40,000.gst");
  const spaceMarinesPack = parseCataloguePack({
    rootXml: readFixture("space-marines-batch-1-11e/Imperium - Space Marines subset.cat"),
    gameSystemXml
  });
  const deathwatchPack = parseCataloguePack({
    rootXml: readFixture("deathwatch-11e/Imperium - Deathwatch.cat"),
    supplementalCatalogueXmls: [
      readFixture("deathwatch-11e/Imperium - Space Marines shared subset.cat")
    ],
    gameSystemXml
  });

  const packs = {
    "Space Marines": makeFactionPack("Space Marines", "space-marines", spaceMarinesPack),
    "Deathwatch": makeFactionPack("Deathwatch", "deathwatch", deathwatchPack)
  };
  const loadedFactions = [];

  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      assert.ok(loaded, "Unexpected faction catalogue request: " + name);
      loadedFactions.push(loaded.faction.id);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  t.diagnostic(JSON.stringify(resolution.reports.map((report, index) => ({
    rowId: sourceIds[index],
    sourceName: parsed.units[index].name,
    sourcePoints: parsed.units[index].points,
    factionId: report.factionId,
    routingMethod: report.routingMethod,
    matched: report.matched,
    ready: report.ready,
    catalogueUnitName: report.catalogueUnitName,
    issues: (report.issues || []).map(issue => ({
      code: issue.code,
      message: issue.message,
      details: issue.details
    }))
  })), null, 2));

  assert.deepEqual(loadedFactions, ["space-marines", "deathwatch"]);
  assert.equal(resolution.reports.length, 17);
  assert.ok(resolution.reports.every(report => report.matched));
  assert.equal(resolution.groups.length, 2);
  assert.equal(resolution.reports.filter(report =>
    report.factionId === "space-marines"
  ).length, 15);
  assert.equal(resolution.reports.filter(report =>
    report.factionId === "deathwatch"
  ).length, 2);

  const readyReports = resolution.reports.filter(report => report.ready);
  const blockedReports = resolution.reports.filter(report => !report.ready);
  assert.equal(readyReports.length, 8);
  assert.equal(blockedReports.length, 9);
  assert.ok(resolution.reports
    .filter(report => report.factionId === "deathwatch")
    .every(report => !report.ready));

  const readyIndexes = resolution.reports
    .map((report, index) => report.ready ? index : -1)
    .filter(index => index >= 0);
  const readyPoints = readyIndexes.reduce((sum, index) =>
    sum + parsed.units[index].points, 0
  );
  const readyModels = readyIndexes.reduce((sum, index) =>
    sum + parsed.units[index].models, 0
  );
  assert.equal(readyPoints, 935);
  assert.equal(readyModels, 27);
  assert.equal(resolution.ready, false);

  const spaceMarinesGroup = resolution.groups.find(group =>
    group.faction.id === "space-marines"
  );
  assert.ok(spaceMarinesGroup);
  const readyResolvedUnits = resolution.groups.flatMap(group =>
    group.resolution.resolvedUnits
  );
  assert.equal(readyResolvedUnits.length, 8);
  assert.equal(spaceMarinesGroup.resolution.resolvedUnits.length, 8);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack: spaceMarinesGroup.imported.pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const partialArchive = await buildResolvedRosterArchive({
    pack: spaceMarinesGroup.imported.pack,
    title: parsed.title,
    units: spaceMarinesGroup.resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(partialArchive.buffer));
  assert.match(partialArchive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(partialArchive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  const topLevel = $("roster > forces > force > selections > selection");
  assert.equal(topLevel.length, 8);
  assert.deepEqual(
    topLevel.map((_, node) => $(node).attr("name")).get().sort(),
    [
      "Ancient in Terminator Armour",
      "Apothecary",
      "Captain in Phobos Armour",
      "Eliminator Squad",
      "Eliminator Squad",
      "Eliminator Squad",
      "Reiver Squad",
      "Terminator Squad"
    ]
  );
  const exportedPoints = topLevel
    .map((_, node) => Number($(node).find('cost[name="pts"]').attr("value")))
    .get();
  assert.equal(exportedPoints.reduce((sum, points) => sum + points, 0), 935);
  assert.deepEqual(exportedPoints.sort((a, b) => a - b), [45, 75, 75, 85, 85, 85, 85, 400]);

  t.diagnostic(JSON.stringify({
    sourceRows: source.rows.map(row => row.id),
    points: parsed.points,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    factions: resolution.selectedFactions.map(faction => ({
      id: faction.id,
      name: faction.name
    })),
    readyCards: readyReports.map(report => report.unit),
    blockedCards: blockedReports.map(report => ({
      unit: report.unit,
      factionId: report.factionId,
      issues: (report.issues || []).map(issue => issue.code)
    })),
    partialRosz: {
      selections: topLevel.length,
      points: exportedPoints.reduce((sum, points) => sum + points, 0)
    }
  }, null, 2));
});
