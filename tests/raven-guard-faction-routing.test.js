const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const {
  resolveFactionCatalogue,
  resolveFactionForUnit,
  resolveFactionKeyword
} = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");

function loadRavenGuardList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-raven-guard-dbunny-v11.html"),
      "utf8"
    )
  );
}

test("public Raven Guard V11 roster identifies its chapter and routes generic Astartes cards through it", t => {
  const parsed = loadRavenGuardList();
  assert.equal(parsed.points, 1915);
  assert.equal(parsed.units.length, 14);

  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  assert.equal(chapter.id, "raven-guard");
  assert.equal(chapter.name, "Raven Guard");

  const chapterTaggedUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "raven-guard"
    )
  );
  assert.deepEqual(
    chapterTaggedUnits.map(unit => unit.name).sort(),
    ["[RG] Aethon Shaan", "[RG] Kayvaan Shrike"].sort()
  );

  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, chapter)
  }));
  assert.ok(routed.every(({ result }) =>
    result.faction?.id === "raven-guard"
  ));

  const explicit = routed.filter(({ result }) =>
    result.method === "chapter_keyword"
  );
  const inherited = routed.filter(({ result }) =>
    result.method === "chapter_roster_default"
  );
  assert.equal(explicit.length, 2);
  assert.equal(inherited.length, 12);

  t.diagnostic(JSON.stringify({
    points: parsed.points,
    cardCount: parsed.units.length,
    modelCount: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    chapter: { id: chapter.id, name: chapter.name },
    units: parsed.units.map(unit => ({
      name: unit.name,
      models: unit.models,
      factionKeywords: unit.factionKeywords
    }))
  }, null, 2));
});
