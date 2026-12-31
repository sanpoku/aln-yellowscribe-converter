const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-orks-avactor-2042536-test-v11.html"),
      "utf8"
    )
  );
}

test("Avactor fourteenth Orks source preserves footer, all twenty-two cards and ninety models", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orks : Test \[2000 points\]/);
  assert.equal(parsed.points, 2000);
  assert.equal(parsed.units.length, 22,
    "The source's repeated-card markers expand the 12 visible unit rows into 22 cards.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 90);

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Wazdakka Gutsmek",
    "Boss Snikrot",
    "Mozrog Skragbad",
    "Boyz",
    "Boyz",
    "Boyz",
    "Kamion",
    "Kamion",
    "Kamion",
    "Gretchins avec Fouettard",
    "Kommandos",
    "Kommandos",
    "Boyz sur Squigliers",
    "Motards de guerre",
    "Motards de guerre",
    "Motards de guerre",
    "Motoch'nill'",
    "Boosta-Klasta Kustom",
    "Boosta-Klasta Kustom",
    "Boosta-Klasta Kustom",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek"
  ]);

  const warlord = parsed.units.find(unit => unit.name === "Wazdakka Gutsmek");
  assert.ok(warlord);
  assert.equal(warlord.sourceName, "[Seigneur de Guerre] Wazdakka Gutsmek");
  assert.equal(warlord.isWarlord, true);

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyz.length, 3);
  assert.ok(boyz.every(unit => unit.copies === 3 && unit.models === 10));
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boyz" && model.count === 9)
  ));
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === 1)
  ));
  assert.ok(boyz.every(unit =>
    unit.modelEquipment.some(line =>
      line.modelName === "Boss Nob" &&
      line.items.some(item => item.name === "Kalibr'") &&
      line.items.some(item => item.name === "Arme kombinée") &&
      line.items.some(item => item.name === "Lance-rokettes kombiné") &&
      line.items.some(item => item.name === "Gros kikoup'")
    )
  ));

  const trukks = parsed.units.filter(unit => unit.name === "Kamion");
  assert.equal(trukks.length, 3);
  assert.ok(trukks.every(unit => unit.copies === 3 && unit.models === 1));
  assert.ok(trukks.every(unit =>
    ["Gros fling'", "Roues kloutées", "Boule kikass'"].every(name =>
      unit.equipmentItems.some(item => item.name === name && item.count === 1)
    )
  ));

  const gretchins = parsed.units.find(unit => unit.name === "Gretchins avec Fouettard");
  assert.ok(gretchins);
  assert.equal(gretchins.models, 11);
  assert.deepEqual(
    gretchins.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Gretchins", count: 10 },
      { name: "Fouettard", count: 1 }
    ]
  );
  assert.ok(gretchins.modelEquipment.some(line =>
    line.modelName === "Fouettard" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Klak'grot")
  ));

  const kommandos = parsed.units.filter(unit => unit.name === "Kommandos");
  assert.equal(kommandos.length, 2);
  assert.ok(kommandos.every(unit => unit.copies === 2 && unit.models === 10));
  assert.ok(kommandos.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Kommandos" && model.count === 9) &&
    unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === 1)
  ));
  assert.ok(kommandos.every(unit =>
    unit.modelEquipment.some(line =>
      line.modelName === "Boss Nob" &&
      line.items.some(item => item.name === "Kalibr'") &&
      line.items.some(item => item.name === "Gros kikoup'")
    )
  ));

  const squighogs = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighogs);
  assert.equal(squighogs.models, 8);
  assert.deepEqual(
    squighogs.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz sur Squigliers", count: 7 },
      { name: "Nob sur Squig Krazeur", count: 1 }
    ]
  );
  assert.ok(squighogs.modelEquipment.some(line =>
    line.modelName === "Nob sur Squig Krazeur" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Gros kikoup'") &&
    line.items.some(item => item.name === "Mâchoires de Squiglier")
  ));

  const bikes = parsed.units.filter(unit => unit.name === "Motards de guerre");
  assert.equal(bikes.length, 3);
  assert.ok(bikes.every(unit => unit.copies === 3 && unit.models === 3));
  assert.ok(bikes.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Motards de guerre" && model.count === 2) &&
    unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === 1)
  ));
  assert.ok(bikes.every(unit =>
    unit.modelEquipment.some(line =>
      line.modelName === "Boss Nob" &&
      line.items.some(item => item.name === "Dakkafling' jumelé") &&
      line.items.some(item => item.name === "Gros kikoup'")
    )
  ));

  const klastas = parsed.units.filter(unit => unit.name === "Boosta-Klasta Kustom");
  assert.equal(klastas.length, 3);
  assert.ok(klastas.every(unit => unit.copies === 3 && unit.models === 1));
  assert.ok(klastas.every(unit =>
    ["Kanon à rivets", "Krameur d'échappement", "Pétoire", "Roues kloutées"].every(name =>
      unit.equipmentItems.some(item => item.name === name && item.count === 1)
    )
  ));

  const dakkarigs = parsed.units.filter(unit => unit.name === "Mekadakka de gros mek");
  assert.equal(dakkarigs.length, 2);
  assert.ok(dakkarigs.every(unit => unit.copies === 2 && unit.models === 1));
  assert.ok(dakkarigs.every(unit =>
    unit.equipmentItems.some(item => item.name === "Canon Blitz") &&
    unit.equipmentItems.some(item => item.name === "Lance-rokettes") &&
    unit.equipmentItems.some(item => item.name === "Pieds kikraz’")
  ));
});
