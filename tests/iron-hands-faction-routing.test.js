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

function loadIronHandsList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-iron-hands-kevmeg-v11.html"),
      "utf8"
    )
  );
}

test("public Iron Hands V11 roster identifies its chapter and routes generic Astartes cards through it", () => {
  const parsed = loadIronHandsList();

  // The page heading says 2,000 points; card costs and ALN footer measure 1,935.
  assert.equal(parsed.points, 1935);
  assert.equal(parsed.units.length, 14);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    45
  );

  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  assert.equal(chapter.id, "iron-hands");
  assert.equal(chapter.name, "Iron Hands");

  const chapterTaggedUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "iron-hands"
    )
  );
  assert.deepEqual(
    chapterTaggedUnits.map(unit => unit.name).sort(),
    ["[IH] Caanok Var", "[IH] Révérend de Fer Feirros"].sort()
  );

  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, chapter)
  }));
  assert.ok(routed.every(({ result }) => result.faction?.id === "iron-hands"));

  const directChapterRoutes = routed.filter(({ result }) =>
    result.method === "chapter_keyword"
  );
  const inheritedChapterRoutes = routed.filter(({ result }) =>
    result.method === "chapter_roster_default"
  );
  assert.equal(directChapterRoutes.length, 2);
  assert.equal(inheritedChapterRoutes.length, 12);
});
