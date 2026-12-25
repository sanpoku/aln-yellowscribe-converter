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
const { getDefaultFactionAliases } = require("../faction-aliases");

const FIXTURES = path.join(__dirname, "fixtures");

function loadImperialFistsList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-imperial-fists-lordstseb-v11.html"),
      "utf8"
    )
  );
}

test("public Imperial Fists roster identifies its chapter and routes generic Astartes cards through it", () => {
  const parsed = loadImperialFistsList();

  assert.equal(parsed.points, 1955);
  assert.equal(parsed.units.length, 15);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    36
  );

  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  assert.equal(chapter.id, "imperial-fists");
  assert.equal(chapter.name, "Imperial Fists");

  const chapterTaggedUnits = parsed.units.filter(unit =>
    (unit.factionKeywords || []).some(keyword =>
      resolveFactionKeyword(keyword)?.id === "imperial-fists"
    )
  );
  assert.deepEqual(
    chapterTaggedUnits.map(unit => unit.name).sort(),
    ["[IF] Darnath Lysander", "[IF] Tor Garadon"]
  );

  const routed = parsed.units.map(unit => ({
    unit,
    result: resolveFactionForUnit(unit, chapter)
  }));
  assert.ok(routed.every(({ result }) => result.faction?.id === "imperial-fists"));

  const directChapterRoutes = routed.filter(({ result }) =>
    result.method === "chapter_keyword"
  );
  const inheritedChapterRoutes = routed.filter(({ result }) =>
    result.method === "chapter_roster_default"
  );
  assert.equal(directChapterRoutes.length, 2);
  assert.equal(inheritedChapterRoutes.length, 13);
});

test("Imperial Fists named-character aliases target the chapter root's exact entries", () => {
  const aliases = getDefaultFactionAliases(
    "Imperium - Adeptus Astartes - Imperial Fists"
  );

  assert.equal(aliases.unitAliases["[IF] Tor Garadon"], "Tor Garadon");
  assert.equal(aliases.modelAliases["[IF] Tor Garadon"], "Tor Garadon");
  assert.equal(aliases.unitAliases["[IF] Darnath Lysander"], "Darnath Lysander");
  assert.equal(aliases.modelAliases["[IF] Darnath Lysander"], "Darnath Lysander");

  assert.equal(
    aliases.units["[IF] Tor Garadon"].equipmentAliases["Fusil à gravitons d'artificier"],
    "Artificer grav-gun"
  );
  assert.equal(
    aliases.units["[IF] Tor Garadon"].equipmentAliases["Main de Défi"],
    "Hand of Defiance"
  );
  assert.equal(
    aliases.units["[IF] Darnath Lysander"].equipmentAliases["Poing de Dorn"],
    "Fist of Dorn"
  );
});
