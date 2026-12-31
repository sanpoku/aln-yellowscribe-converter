const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-perceval34ch218-2119938-vrooom-vrooom-mothefucka-v11.html";

function loadList() {
  return extractAlnListJson(fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8"));
}

test("Perceval34Ch218 fifteenth Orks source preserves its footer and all seventeen cards", () => {
  const parsed = loadList();

  assert.equal(parsed.title, "Orks : VROOOM VROOOM MOTHEFUCKA [2000 points]");
  assert.equal(parsed.points, 1990,
    "The 2,000-point title must not override the 1,990-point source footer.");
  assert.equal(parsed.units.length, 17);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 61);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Boss Snikrot", "Boyz", "Boss de Guerre", "Groboss",
    "Boyz Alpagueurs", "Bizarboy", "Boss Dresseur", "Gretchins",
    "Kass'Tanks", "Gros Mek avec Kanon Shokk", "Méganobz", "Nazdreg",
    "Boyz sur Squigliers", "Kopters d'la Mort", "Kopters d'la Mort",
    "Kariol' Kichass'", "Chariot d'guerre"
  ]);

  const boyz = parsed.units.find(unit => unit.name === "Boyz");
  assert.equal(boyz.models, 10);
  assert.deepEqual(
    boyz.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Boyz", count: 9 }, { name: "Boss Nob", count: 1 }]
  );
  assert.ok(boyz.modelEquipment.some(line =>
    line.modelName === "Boss Nob" &&
    line.items.some(item => item.name === "Kombi-rokette") &&
    line.items.some(item => item.name === "Kikoup' kustom")
  ));

  const snagga = parsed.units.find(unit => unit.name === "Boyz Alpagueurs");
  assert.equal(snagga.models, 10);
  assert.deepEqual(
    snagga.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Boyz Alpagueurs", count: 9 }, { name: "Nob Alpagueur", count: 1 }]
  );
  assert.ok(snagga.modelEquipment.some(line =>
    line.modelName === "Nob Alpagueur" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Sékateur énergétik'")
  ));

  const kassTanks = parsed.units.find(unit => unit.name === "Kass'Tanks");
  assert.equal(kassTanks.models, 6);
  assert.deepEqual(
    kassTanks.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Kass'Tanks", count: 5 }, { name: "Boss Nob", count: 1 }]
  );
  assert.ok(kassTanks.modelEquipment.some(line =>
    line.modelName === "Boss Nob" &&
    line.items.some(item => item.name === "Pistolet à rokettes") &&
    line.items.some(item => item.name === "Kikoup'") &&
    line.items.some(item => item.name === "Marteau kikraz")
  ));

  const squighogs = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.equal(squighogs.models, 4);
  assert.deepEqual(
    squighogs.modelBreakdown.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Boyz sur Squigliers", count: 3 }, { name: "Nob sur Squig Krazeur", count: 1 }]
  );
  assert.ok(squighogs.modelEquipment.some(line =>
    line.modelName === "Nob sur Squig Krazeur" &&
    line.items.some(item => item.name === "Kalibr'") &&
    line.items.some(item => item.name === "Gros kikoup'") &&
    line.items.some(item => item.name === "Gueule de Squig")
  ));

  const kopters = parsed.units.filter(unit => unit.name === "Kopters d'la Mort");
  assert.equal(kopters.length, 2);
  assert.ok(kopters.every(unit => unit.models === 3));

  const kariol = parsed.units.find(unit => unit.name === "Kariol' Kichass'");
  assert.equal(kariol.models, 1);
  for (const name of ["Kanon kipik'", "Lobeur Lourd", "Boyz bouchers",
    "Cornes et sabots sauvages", "Lames de scie"]) {
    assert.ok(kariol.equipmentItems.some(item => item.name === name));
  }

  const chariot = parsed.units.find(unit => unit.name === "Chariot d'guerre");
  assert.equal(chariot.models, 1);
  assert.deepEqual(chariot.stats, {
    M: "10", T: "11", SV: "3+/6++", W: "16", LD: "7+", OC: "5",
    InvSv: "6++"
  });
  assert.ok(chariot.equipmentItems.some(item =>
    item.name === "Gros fling'" && item.count === 2
  ));
  for (const name of ["Masse Ekrasante", "Boule kikass", "Pince katrap'"]) {
    assert.ok(chariot.equipmentItems.some(item => item.name === name));
  }
});
