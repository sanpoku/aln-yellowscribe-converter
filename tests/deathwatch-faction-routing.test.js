const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const {
  resolveFactionCatalogue,
  resolveFactionForUnit,
  resolveFactionKeyword,
  resolveFactionKeywordCandidates
} = require("../catalogue-source");
const { determineDefaultFaction } = require("../catalogue-multi-faction");

const FIXTURES = path.join(__dirname, "fixtures");

function loadDeathwatchList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-deathwatch-elshaddais-v11.html"),
      "utf8"
    )
  );
}

test("public Deathwatch V11 roster expands repeated Phobos, Spectrus, Incursor and Invictor cards", () => {
  const parsed = loadDeathwatchList();

  assert.equal(parsed.points, 1995);
  assert.equal(
    parsed.units.reduce((sum,unit) => sum + unit.points,0),
    1960
  );
  assert.ok(parsed.warnings.some(warning =>
    warning.includes("1995 points") && warning.includes("1960 points")
  ));
  assert.ok(parsed.warnings.some(warning =>
    warning.includes("2000 points") && warning.includes("1995 points")
  ));
  assert.equal(parsed.units.length, 18);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    66
  );

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Lieutenant en Armure Phobos"), 3);
  assert.equal(count("Archiviste en Armure Phobos"), 3);
  assert.equal(count("[DW] Kill Team Spectrus"), 3);
  assert.equal(count("Escouade Incursor"), 2);
  assert.equal(count("Exo-harnais tactique Invictor"), 3);

  const repeatedSpectrus = parsed.units.filter(unit =>
    unit.name === "[DW] Kill Team Spectrus"
  );
  assert.ok(repeatedSpectrus.every(unit => unit.models === 10));

  const spectrus = repeatedSpectrus[0];
  assert.equal(spectrus.modelCompositionKnown, true);
  assert.deepEqual(
    spectrus.modelBreakdown.map(model => [model.name, model.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Infiltrators de Kill Team", 7],
      ["Infiltrators de Kill Team avec fusils bolters de sniper", 3]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );
  assert.deepEqual(
    spectrus.modelEquipment.map(model => [model.modelName, model.modelCount]),
    [
      ["Infiltrators de Kill Team", 7],
      ["Infiltrators de Kill Team avec fusils bolters de sniper", 3]
    ]
  );
});

test("Deathwatch source list requires an explicit faction choice because ALN omits Deathwatch faction context", () => {
  const parsed = loadDeathwatchList();

  assert.equal(parsed.faction, "Non spécifiée");
  assert.match(parsed.title, /^Deathwatch\s*:/);

  const dependencies = {
    resolveFactionCatalogue,
    resolveFactionKeyword,
    resolveFactionKeywordCandidates
  };
  const defaultResult = determineDefaultFaction(parsed, {}, dependencies);
  assert.equal(defaultResult.faction.id, "deathwatch");
  assert.equal(defaultResult.faction.name, "Deathwatch");

  const chapter = defaultResult.faction;
  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, {
      faction:defaultResult.faction,
      chapterFallback:defaultResult.chapterFallback,
      chapterCandidates:defaultResult.chapterCandidates
    })
  }));
  assert.ok(routed.every(({ result }) => result.faction?.id === "deathwatch"));
  assert.equal(
    routed.filter(({ result }) => result.method === "chapter_roster_default").length,
    15
  );
  assert.equal(
    routed.filter(({ result }) => result.method === "roster_default").length,
    3
  );

  const explicitDeathwatchTags = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "deathwatch"
    )
  );
  assert.equal(explicitDeathwatchTags.length, 0);

  const genericAstartes = parsed.units.filter(unit =>
    (unit.factionKeywords || []).includes("Adeptus Astartes")
  );
  assert.equal(genericAstartes.length, 15);
  assert.equal(
    routed.filter(({ result }) => result.method === "chapter_roster_default").length,
    15
  );
  assert.equal(
    routed.filter(({ result }) => result.method === "roster_default").length,
    3
  );

  const spectrus = parsed.units.filter(unit => unit.name === "[DW] Kill Team Spectrus");
  assert.equal(spectrus.length, 3);
  assert.ok(spectrus.every(unit => unit.factionKeywords.length === 0));
});
