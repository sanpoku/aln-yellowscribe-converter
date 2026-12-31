const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

test("Tof72 ninth Orks roster preserves source totals, repeated cards and machine compositions", () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-orks-tof72-2076480-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);

  assert.match(parsed.title, /Liste orks v11/i);
  assert.equal(parsed.points, 1930,
    "The 2,000-point page heading differs from the actual ALN footer total.");
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 95);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Nazdreg",
    "Boss de Guerre",
    "Groboss",
    "Boyz",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Boit'kitu",
    "Dred eud' la Mort",
    "Dred eud' la Mort",
    "Morkanaute"
  ]);

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz);
  assert.equal(boyz.models, 10);
  assert.deepEqual(
    boyz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz", count: 9 },
      { name: "Boss Nob", count: 1 }
    ]
  );
  const bossNob = boyz.modelEquipment.find(line => line.modelName === "Boss Nob");
  assert.ok(bossNob);
  assert.deepEqual(
    bossNob.items.map(item => item.name).sort(),
    ["Kombi-karbo", "Kikoup' kustom"].sort()
  );

  const grots = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.deepEqual(grots.map(unit => unit.models), [10, 10, 10, 20, 20]);

  const meganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.equal(meganobz?.models, 5);
  assert.ok(meganobz.equipmentItems.some(item => item.name === "Arme kombinée" && item.count === 5));

  const kans = parsed.units.find(unit => unit.name === "Boit'kitu");
  assert.equal(kans?.models, 3);
  assert.deepEqual(
    kans.equipmentItems.map(item => ({ name: item.name, count: item.count })),
    [
      { name: "Klateur de Boît’", count: 3 },
      { name: "Pince de Boit'", count: 3 }
    ]
  );

  const dreads = parsed.units.filter(unit => unit.name === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  assert.ok(dreads.every(unit => unit.models === 1));
  assert.ok(dreads.every(unit =>
    unit.equipmentItems.some(item => item.name === "Pinces de dread" && item.count === 2)
  ));

  const morkanaut = parsed.units.find(unit => unit.name === "Morkanaute");
  assert.equal(morkanaut?.models, 1);
  assert.deepEqual(
    morkanaut.equipmentItems.map(item => ({ name: item.name, count: item.count })),
    [
      { name: "Double Gros Fling’", count: 2 },
      { name: "Lance-rokettes", count: 2 },
      { name: "Méga-klateur kustom", count: 1 },
      { name: "Mega-zapeur kustom", count: 1 },
      { name: "Pince de Mork", count: 1 }
    ]
  );
});
