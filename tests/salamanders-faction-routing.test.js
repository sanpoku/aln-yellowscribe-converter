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

function loadSalamandersList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-salamanders-thurim-greenlight-v11.html"),
      "utf8"
    )
  );
}

test("public Salamanders V11 roster identifies its chapter and routes generic Astartes cards through it", t => {
  const parsed = loadSalamandersList();
  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 17);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    48
  );

  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  assert.equal(chapter.id, "salamanders");
  assert.equal(chapter.name, "Salamanders");

  const chapterTaggedUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "salamanders"
    )
  );
  assert.deepEqual(
    chapterTaggedUnits.map(unit => unit.name),
    ["[SA] Vulkan He'stan"]
  );

  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, chapter)
  }));
  assert.ok(routed.every(({ result }) =>
    result.faction?.id === "salamanders"
  ));

  const explicit = routed.filter(({ result }) =>
    result.method === "chapter_keyword"
  );
  const inherited = routed.filter(({ result }) =>
    result.method === "chapter_roster_default"
  );
  assert.equal(explicit.length, 1);
  assert.equal(inherited.length, 16);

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
