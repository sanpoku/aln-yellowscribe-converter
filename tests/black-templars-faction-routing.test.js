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

function loadBlackTemplarsList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-black-templars-dark-crusade-v11.html"),
      "utf8"
    )
  );
}

test("public Black Templars roster preserves its source totals and chapter routing", () => {
  const parsed = loadBlackTemplarsList();

  assert.equal(parsed.title, "Black Templars : Dark Crusade");
  assert.equal(parsed.points, 1995);
  assert.equal(parsed.units.length, 16);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    50
  );

  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  assert.equal(chapter.id, "black-templars");
  assert.equal(chapter.name, "Black Templars");

  const chapterTaggedUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "black-templars"
    )
  );
  assert.ok(chapterTaggedUnits.length >= 3);
  assert.ok(chapterTaggedUnits.some(unit => /Frères d'Epée/.test(unit.name)));
  assert.ok(chapterTaggedUnits.some(unit => /Grand Sénéchal Helbrecht/.test(unit.name)));

  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, chapter)
  }));
  assert.ok(
    routed.every(({ result }) => result.faction?.id === "black-templars"),
    "every source card should route to its owning chapter root"
  );

  const directChapterRoutes = routed.filter(({ result }) =>
    result.method === "chapter_keyword"
  );
  const inheritedChapterRoutes = routed.filter(({ result }) =>
    result.method === "chapter_roster_default"
  );
  assert.equal(directChapterRoutes.length, chapterTaggedUnits.length);
  assert.equal(
    directChapterRoutes.length + inheritedChapterRoutes.length,
    parsed.units.length
  );
});
