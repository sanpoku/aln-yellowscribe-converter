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

function loadUltramarinesList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-ultramarines-maxime6juninho-v11.html"),
      "utf8"
    )
  );
}

test("public Ultramarines V11 roster identifies its chapter and routes generic Astartes cards through it", t => {
  const parsed = loadUltramarinesList();
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 11);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    43
  );

  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  assert.equal(chapter.id, "ultramarines");
  assert.equal(chapter.name, "Ultramarines");

  const chapterTaggedUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "ultramarines"
    )
  );
  assert.deepEqual(
    chapterTaggedUnits.map(unit => unit.name),
    ["[UM] Marneus Calgar", "[UM] Roboute Guilliman"]
  );

  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, chapter)
  }));
  assert.ok(routed.every(({ result }) =>
    result.faction?.id === "ultramarines"
  ));

  const explicit = routed.filter(({ result }) =>
    result.method === "chapter_keyword"
  );
  const inherited = routed.filter(({ result }) =>
    result.method === "chapter_roster_default"
  );
  assert.equal(explicit.length, 2);
  assert.equal(inherited.length, 9);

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
