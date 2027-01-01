const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-ultranours-2023281-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function hasNamedEquipment(unit, modelName, expectedItems) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    expectedItems.every(expected => line.items.some(item =>
      item.name === expected.name && item.count === expected.count
    ))
  );
}

test("UltraNours twenty-fifth Orks source preserves heading/footer mismatch, repeated units and Gretchin Runtherd composition", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : V11 [2000 points]");
  assert.equal(parsed.points, 600,
    "The parser reads the real ALN footer, not the 2,000-point title.");
  assert.equal(parsed.units.length, 7);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 35);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Mozrog Skragbad",
    "Zodgrod Wortsnagga",
    "Boss de Guerre",
    "Boss de Guerre",
    "Boyz (10)",
    "Boyz (10)",
    "Gretchins avec Fouettard (11)"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [1, 1, 1, 1, 10, 10, 11]);

  const bosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");
  assert.equal(bosses.length, 2);
  assert.ok(bosses.every(unit => unit.stats.W === "6"));
  assert.ok(bosses.every(unit => unit.weapons.some(weapon => weapon.name === "Kikoup' kustom")));
  assert.ok(bosses.some(unit => (unit.enhancements || []).some(enhancement =>
    String(enhancement).includes("Tromblon Ratich'")
  )));

  const boyz = parsed.units.filter(unit => unit.name === "Boyz (10)");
  assert.equal(boyz.length, 2);
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name.trim() === "Boyz" && model.count === 9) &&
    unit.modelBreakdown.some(model => model.name.trim() === "Boss Nob" && model.count === 1)
  ));
  assert.ok(boyz.every(unit => hasNamedEquipment(unit, "Boss Nob", [
    { name: "Fling' kustom", count: 1 },
    { name: "Kalibr'", count: 1 },
    { name: "Gros kikoup'", count: 1 }
  ])));
  assert.ok(boyz.some(unit => (unit.enhancements || []).some(enhancement =>
    String(enhancement).includes("Fling' Kitu Kibrill'")
  )));

  const gretchins = parsed.units.find(unit => unit.name === "Gretchins avec Fouettard (11)");
  assert.equal(gretchins.models, 11);
  assert.ok(gretchins.modelBreakdown.some(model =>
    model.name.trim() === "Gretchins" && model.count === 10
  ));
  assert.ok(gretchins.modelBreakdown.some(model =>
    model.name.trim() === "Fouettard" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(gretchins, "Fouettard", [
    { name: "Kalibr'", count: 1 },
    { name: "Klak'grot", count: 1 }
  ]));

  assert.ok(parsed.warnings.some(warning =>
    String(warning).includes("2000") && String(warning).includes("600")
  ));
});
