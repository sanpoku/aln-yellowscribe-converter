const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(path.join(FIXTURES, "aln-orks-bilhobbit-v11.html"), "utf8")
  );
}

test("fourth public Orks roster preserves source totals and expands repeated cards", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orks\s*:\s*Orcs V11 2000/i);
  assert.equal(parsed.points, 1990);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 94);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyz.length, 4);
  assert.deepEqual(boyz.map(unit => unit.models).sort((a,b) => a-b), [11,11,20,20]);

  const namedLeaderCard = boyz.find(unit => unit.models === 11);
  assert.ok(namedLeaderCard);
  assert.ok(
    namedLeaderCard.modelBreakdown.some(model =>
      /Boss Nob/.test(model.name) && model.count === 1
    ),
    "The named Boss Nob must remain separate from the ten ordinary Boyz."
  );
  assert.ok(
    namedLeaderCard.modelEquipment.some(item => /Boss Nob/.test(item.modelName)),
    "The Boss Nob's separate .figs equipment block must remain attached to that model."
  );

  const trukks = parsed.units.filter(unit => unit.name === "Kamion");
  assert.equal(trukks.length, 2);
  assert.ok(trukks.every(unit => unit.models === 1));

  const flashGitz = parsed.units.filter(unit => unit.name === "Frimeurs");
  assert.equal(flashGitz.length, 2);
  assert.ok(flashGitz.every(unit => unit.models === 5));

  const warbikers = parsed.units.filter(unit => unit.name === "Motards de guerre");
  assert.equal(warbikers.length, 3);
  assert.ok(warbikers.every(unit => unit.models === 3));

  const meganobz = parsed.units.filter(unit => unit.name === "Méganobz");
  assert.equal(meganobz.length, 1);
  assert.equal(meganobz[0].models, 6);
});
