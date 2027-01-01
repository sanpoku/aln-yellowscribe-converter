const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-cylindrique-2079581-ork-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

function hasNamedEquipment(unit, modelName, names) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    names.every(name => line.items.some(item => item.name === name))
  );
}

test("Cylindrique eighteenth Orks source preserves the measured footer, eighteen cards and repeated model groups", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : Ork v11 [2000 points]");
  assert.equal(parsed.points, 1995,
    "The 2,000-point page heading must not replace the 1,995-point ALN footer.");
  assert.equal(parsed.units.length, 18);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 84);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Nazdreg",
    "Bizarboy",
    "Groboss",
    "Gros Mek",
    "Médiko",
    "Boyz",
    "Boyz",
    "Boyz",
    "Kamion",
    "Kamion",
    "Frimeurs",
    "Gretchins",
    "Kass'Tanks",
    "Nobz",
    "Méganobz",
    "Motards de guerre",
    "Motoch'nill'",
    "Kanonnière"
  ]);

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyz.length, 3);
  assert.ok(boyz.every(unit => unit.models === 10));
  assert.ok(boyz.every(unit =>
    unit.modelBreakdown.some(model => model.name === "Boyz" && model.count === 9) &&
    unit.modelBreakdown.some(model => model.name === "Boss Nob" && model.count === 1)
  ), "All three ten-model Boyz cards retain nine ordinary Boyz and one Boss Nob.");
  assert.ok(boyz.every(unit =>
    hasNamedEquipment(unit, "Boss Nob", ["Kombi-rokette", "Kikoup' kustom"])
  ), "Each Boyz Boss Nob keeps its own Kombi-rokette and Kustom Choppa.");

  const kamions = parsed.units.filter(unit => unit.name === "Kamion");
  assert.equal(kamions.length, 2);
  assert.ok(kamions.every(unit => unit.models === 1),
    "The two Kamion cards remain independent single-vehicle selections.");

  const frimeurs = parsed.units.find(unit => unit.name === "Frimeurs");
  assert.ok(frimeurs);
  assert.equal(frimeurs.models, 10);

  const gretchins = parsed.units.find(unit => unit.name === "Gretchins");
  assert.ok(gretchins);
  assert.equal(gretchins.models, 10);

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
  assert.ok(hasNamedEquipment(tanks, "Boss Nob", ["Pistolet à rokettes", "Marteau kikraz"]));
  const bossNobLoadout = tanks.modelEquipment.find(line =>
    line.modelName.trim() === "Boss Nob"
  );
  assert.ok(bossNobLoadout);
  assert.deepEqual(
    bossNobLoadout.items.map(item => ({ name: item.name, count: item.count })),
    [
      { name: "Pistolet à rokettes", count: 2 },
      { name: "Marteau kikraz", count: 1 }
    ],
    "The source explicitly gives its one Boss Nob two Rokkit Pistols and one hammer."
  );

  const nobz = parsed.units.find(unit => unit.name === "Nobz");
  assert.ok(nobz);
  assert.equal(nobz.models, 10);

  const meganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.ok(meganobz);
  assert.equal(meganobz.models, 6);

  const motards = parsed.units.find(unit => unit.name === "Motards de guerre");
  assert.ok(motards);
  assert.equal(motards.models, 3);
  assert.deepEqual(
    motards.modelBreakdown.map(model => ({ name: model.name.trim(), count: model.count })),
    [
      { name: "Motards de guerre", count: 2 },
      { name: "Boss Nob", count: 1 }
    ]
  );
  assert.ok(hasNamedEquipment(motards, "Boss Nob", ["Double Kombi-rokette", "Kikoup' kustom"]));

  const motochnill = parsed.units.find(unit => unit.name === "Motoch'nill'");
  assert.ok(motochnill);
  assert.equal(motochnill.models, 1);

  const kannonwagon = parsed.units.find(unit => unit.name === "Kanonnière");
  assert.ok(kannonwagon);
  assert.equal(kannonwagon.models, 1);
});
