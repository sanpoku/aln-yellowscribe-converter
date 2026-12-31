const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");

function loadList() {
  return extractAlnListJson(
    fs.readFileSync(
      path.join(FIXTURES, "aln-orks-dracos121-1879969-meks-mixed-faction.html"),
      "utf8"
    )
  );
}

test("Dracos121 fifteenth mixed-faction source preserves totals, factions, repeated cards and named models", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : Meks");
  assert.equal(parsed.points, 3035);
  assert.equal(parsed.faction, "Non spécifiée",
    "The source contains both Orks and Chaos Knights and must not be collapsed into one faction.");
  assert.equal(parsed.units.length, 19);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);

  const chaos = parsed.units.filter(unit =>
    unit.factionKeywords.includes("Chevaliers du Chaos")
  );
  const orks = parsed.units.filter(unit => unit.factionKeywords.includes("Orks"));
  assert.equal(chaos.length, 1);
  assert.equal(chaos[0].name, "Chevalier Tyran");
  assert.equal(orks.length, 18);
  assert.ok(parsed.units.every(unit =>
    unit.factionKeywords.length > 0 &&
    (unit.factionKeywords.includes("Orks") ||
      unit.factionKeywords.includes("Chevaliers du Chaos"))
  ));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boss Dresseur",
    "Gros Mek en Méga-armure",
    "Mek",
    "Mek",
    "Mek",
    "Chevalier Tyran",
    "Boyz",
    "Boyz Alpagueurs",
    "Gretchins",
    "Méganobz",
    "Méganobz",
    "Boyz sur Squigliers",
    "Boit'kitu",
    "Dred eud' la Mort",
    "Dred eud' la Mort",
    "Gorkanaute",
    "Kariol' Kichass'",
    "Morkanaute"
  ]);

  const ghaz = parsed.units.find(unit => unit.name === "Ghazghkull Thraka");
  assert.ok(ghaz);
  assert.equal(ghaz.models, 2);
  assert.deepEqual(
    ghaz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Ghazghkull Thraka", count: 1 },
      { name: "Makari", count: 1 }
    ]
  );
  assert.ok(ghaz.modelEquipment.some(line =>
    line.modelName === "Makari" &&
    line.items.some(item => item.name === "Kipik de Makari")
  ));

  const meks = parsed.units.filter(unit => unit.name === "Mek");
  assert.equal(meks.length, 3);
  assert.ok(meks.every(unit =>
    unit.sourceName === "[3X] Mek" &&
    unit.copies === 3 &&
    unit.models === 1
  ));

  const meganobz = parsed.units.filter(unit => unit.name === "Méganobz");
  assert.equal(meganobz.length, 2);
  assert.ok(meganobz.every(unit =>
    unit.sourceName === "[2X] Méganobz (5)" &&
    unit.copies === 2 &&
    unit.models === 5
  ));

  const tyrant = parsed.units.find(unit => unit.name === "Chevalier Tyran");
  assert.ok(tyrant);
  assert.deepEqual(tyrant.factionKeywords, ["Chevaliers du Chaos"]);
  assert.equal(tyrant.models, 1);
  assert.equal(tyrant.stats && Object.keys(tyrant.stats).length, 0,
    "The allied Chaos Knights card must not inherit an Orks statline.");
  assert.ok(tyrant.weapons.some(weapon =>
    weapon.name === "Lance Volcano-sulfure"
  ));
  assert.ok(tyrant.equipmentItems.some(item =>
    item.name === "Lance Volcano-sulfure" && item.count === 1
  ));

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.ok(boyz);
  assert.equal(boyz.models, 20);
  assert.deepEqual(
    boyz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz", count: 19 },
      { name: "Boss Nob", count: 1 }
    ]
  );
  assert.ok(boyz.modelEquipment.some(line =>
    line.modelName === "Boss Nob" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Arme kombinée") &&
    line.items.some(item => item.name === "Pince énergetik'")
  ));

  const snagga = parsed.units.find(unit => unit.name === "Boyz Alpagueurs");
  assert.ok(snagga);
  assert.equal(snagga.models, 20);
  assert.deepEqual(
    snagga.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz Alpagueurs", count: 19 },
      { name: "Nob Alpagueur", count: 1 }
    ]
  );
  assert.ok(snagga.modelEquipment.some(line =>
    line.modelName === "Nob Alpagueur" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Sékateur énergétik'")
  ));

  const gretchins = parsed.units.find(unit => unit.name === "Gretchins");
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

  const squighogs = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighogs);
  assert.equal(squighogs.models, 4);
  assert.deepEqual(
    squighogs.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [
      { name: "Boyz sur Squigliers", count: 3 },
      { name: "Nob sur Squig Krazeur", count: 1 }
    ]
  );
  assert.ok(squighogs.modelEquipment.some(line =>
    line.modelName === "Nob sur Squig Krazeur" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Gros kikoup'") &&
    line.items.some(item => item.name === "Mâchoires de Squiglier")
  ));

  const dreads = parsed.units.filter(unit => unit.name === "Dred eud' la Mort");
  assert.equal(dreads.length, 2);
  assert.ok(dreads.every(unit => unit.models === 1));

  const gorkanaut = parsed.units.find(unit => unit.name === "Gorkanaute");
  assert.ok(gorkanaut);
  assert.equal(gorkanaut.models, 1);

  const kariol = parsed.units.find(unit => unit.name === "Kariol' Kichass'");
  assert.ok(kariol);
  assert.equal(kariol.models, 1);

  const knightTyrant = parsed.units.find(unit => unit.name === "Chevalier Tyran");
  assert.ok(knightTyrant);
  assert.equal(knightTyrant.models, 1);
  assert.deepEqual(knightTyrant.stats, {
    M: "8",
    T: "12",
    SV: "3+/5++ (tir)",
    W: "28",
    LD: "6+",
    OC: "10",
    InvSv: "5++ (tir)"
  });
  assert.equal(knightTyrant.modelBreakdown.length, 1);
  assert.equal(knightTyrant.modelBreakdown[0].stats.InvSv, "5++ (tir)");

  const morkanaut = parsed.units.find(unit => unit.name === "Morkanaute");
  assert.ok(morkanaut);
  assert.equal(morkanaut.models, 1);
});
