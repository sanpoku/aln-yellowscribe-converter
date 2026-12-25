const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const {
  resolveFactionCatalogue,
  resolveFactionKeyword,
  resolveFactionKeywordCandidates
} = require("../catalogue-source");
const { determineDefaultFaction } = require("../catalogue-multi-faction");

const FIXTURES = path.join(__dirname, "fixtures");

function loadWhiteScarsList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-white-scars-strangerguys-v11.html"),
      "utf8"
    )
  );
}

test("public White Scars V11 roster expands [2X] cards and preserves measured totals", () => {
  const parsed = loadWhiteScarsList();

  // Two visible ALN card rows carry a [2X] marker. The parser expands them
  // into separate unit records before totals and downstream routing are used.
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.points, 2030);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    64
  );

  const count = name => parsed.units.filter(unit => unit.name === name).length;
  assert.equal(count("Intercessor d'assaut à réacteurs dorsaux"), 2);
  assert.equal(count("Land Speeder"), 2);
  assert.equal(count("Escouade Outrider"), 3);
  assert.equal(count("Chapelain à moto"), 2);

  const repeatedJumpIntercessors = parsed.units.filter(unit =>
    unit.name === "Intercessor d'assaut à réacteurs dorsaux"
  );
  assert.ok(repeatedJumpIntercessors.every(unit => unit.models === 5));

  const repeatedLandSpeeders = parsed.units.filter(unit =>
    unit.name === "Land Speeder"
  );
  assert.ok(repeatedLandSpeeders.every(unit => unit.models === 1));
});

test("White Scars list refuses automatic chapter routing when Suboden Khan is tagged Iron Hands", () => {
  const parsed = loadWhiteScarsList();

  const korSarro = parsed.units.find(unit =>
    unit.name === "[WS] Kor'Sarro Khan"
  );
  const suboden = parsed.units.find(unit =>
    unit.name === "[WS] Suboden Khan"
  );
  assert.ok(korSarro);
  assert.ok(suboden);

  assert.ok(
    korSarro.factionKeywords.some(keyword =>
      resolveFactionKeyword(keyword)?.id === "white-scars"
    )
  );
  assert.ok(
    suboden.factionKeywords.some(keyword =>
      resolveFactionKeyword(keyword)?.id === "iron-hands"
    )
  );

  const chapterKeywords = parsed.units.flatMap(unit =>
    (unit.factionKeywords || [])
      .map(keyword => resolveFactionKeyword(keyword))
      .filter(faction => faction?.chapter)
      .map(faction => faction.id)
  );
  assert.ok(chapterKeywords.includes("white-scars"));
  assert.ok(chapterKeywords.includes("iron-hands"));

  // Never pick White Scars merely because it appears in the list title or
  // because the other 17 records use generic Adeptus Astartes keywords.
  assert.throws(
    () => resolveFactionCatalogue("Adeptus Astartes", parsed.units),
    /Several Space Marine chapter catalogues were detected.*White Scars.*Iron Hands/
  );

  const defaultResult = determineDefaultFaction(parsed, {}, {
    resolveFactionCatalogue,
    resolveFactionKeyword,
    resolveFactionKeywordCandidates
  });
  assert.equal(defaultResult.faction, null);
  assert.deepEqual(
    defaultResult.chapterCandidates.map(item => item.id).sort(),
    ["iron-hands", "white-scars"]
  );
});
