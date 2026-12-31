const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-orks-fina27-2125649-goffs-v11.html"),
      "utf8"
    )
  );
}

test("Fina27 twelfth Orks Goffs source preserves its footer, all copies and model counts", () => {
  const parsed = loadList();

  assert.match(parsed.title, /Orks "Goffs" \[2000 points\]/);
  assert.equal(parsed.points, 1985,
    "The 2,000-point page heading differs from the actual ALN footer.");
  assert.equal(parsed.units.length, 16,
    "The 13 ALN unit rows expand three [2X] markers into sixteen card selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 75);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Nazdreg",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Boyz",
    "Boss de Guerre",
    "Boss de Guerre",
    "Médiko",
    "Boyz",
    "Boyz",
    "Kamion",
    "Kass'Tanks",
    "Kopters d'la Mort",
    "Boit'kitu",
    "Buggys de guerre",
    "Buggys de guerre",
    "Dred eud' la Mort"
  ]);

  const mekadakkas = parsed.units.filter(unit => unit.name === "Mekadakka de gros mek");
  assert.equal(mekadakkas.length, 2);
  assert.ok(mekadakkas.every(unit => unit.models === 1));
  assert.ok(mekadakkas.every(unit => unit.copies === 2));
  assert.ok(mekadakkas.every(unit => unit.equipmentItems.some(item =>
    item.name === "Canon Blitz" && item.count === 1
  )));

  const warbosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");
  assert.equal(warbosses.length, 2);
  assert.ok(warbosses.every(unit => unit.models === 1));
  assert.ok(warbosses.every(unit => unit.copies === 2));
  assert.ok(warbosses.every(unit => unit.roleLabel === "Meneur"));
  assert.ok(warbosses.every(unit => unit.isLeader === true));
  assert.ok(warbosses.every(unit => unit.modelBreakdown.length === 1));
  assert.ok(warbosses.every(unit => unit.equipmentItems.some(item =>
    item.name === "Kombi-rokette" && item.count === 1
  )));
  assert.ok(warbosses.every(unit => unit.equipmentItems.some(item =>
    item.name === "Pince énergetik'" && item.count === 1
  )));

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.deepEqual(boyz.map(unit => unit.models), [20, 20, 10]);
  assert.ok(boyz.slice(0, 2).every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === 1)
  ));
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boyz" && model.count === unit.models - 1)
  ));
  assert.ok(boyz.slice(0, 2).every(unit =>
    unit.modelEquipment.some(line => line.modelName === "Boss Nob")
  ));
  assert.ok(boyz.slice(0, 2).every(unit => {
    const boss = unit.modelEquipment.find(line => line.modelName === "Boss Nob");
    return boss?.items.some(item => item.name === "Fling' kustom") &&
      boss?.items.some(item => item.name === "Pince énergetik'");
  }));

  const buggies = parsed.units.filter(unit => unit.name === "Buggys de guerre");
  assert.equal(buggies.length, 2);
  assert.ok(buggies.every(unit => unit.models === 1 && unit.copies === 2));

  const tanks = parsed.units.find(unit => unit.name === "Kass'Tanks");
  assert.ok(tanks);
  assert.equal(tanks.models, 6);
  assert.deepEqual(
    tanks.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Kass'Tanks", count: 5 },
      { name: "Boss Nob", count: 1 }
    ]
  );
  assert.ok(tanks.modelEquipment.some(line =>
    line.modelName === "Boss Nob" &&
    line.items.some(item => item.name === "Pistolet à rokettes") &&
    line.items.some(item => item.name === "Kikoup'")
  ));

  const kopters = parsed.units.find(unit => unit.name === "Kopters d'la Mort");
  assert.ok(kopters);
  assert.equal(kopters.models, 6);
  assert.ok(kopters.equipmentItems.some(item =>
    item.name === "Méga-klateur kustom" && item.count === 1
  ));

  const kans = parsed.units.find(unit => unit.name === "Boit'kitu");
  assert.ok(kans);
  assert.equal(kans.models, 3);
  assert.ok(kans.equipmentItems.some(item =>
    item.name === "Klateur de Boît’" && item.count === 3
  ));

  const dread = parsed.units.find(unit => unit.name === "Dred eud' la Mort");
  assert.ok(dread);
  assert.equal(dread.models, 1);
  assert.ok(dread.equipmentItems.some(item =>
    item.name === "Lance-rokettes" && item.count === 1
  ));
});

test("ALN copy markers after attached-leader prefixes expand the card and preserve its role", () => {
  const parsed = loadList();
  const warbosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");

  assert.equal(warbosses.length, 2);
  for (const warboss of warbosses) {
    assert.equal(warboss.sourceName, "Meneur : [2X] Boss de Guerre");
    assert.equal(warboss.roleLabel, "Meneur");
    assert.equal(warboss.isLeader, true);
    assert.equal(warboss.copies, 2);
  }
});
