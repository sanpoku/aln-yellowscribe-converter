const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-blaize741-2126318-2000-pts-fun.html";

function loadSource() {
  return fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8");
}

function hasNamedEquipment(unit, modelName, expectedItems) {
  return (unit.modelEquipment || []).some(line =>
    line.modelName.trim() === modelName &&
    expectedItems.every(expected => line.items.some(item =>
      item.name === expected.name && item.count === expected.count
    ))
  );
}

test("Blaize741 Orks 2000 Pts Fun thirty-third source preserves all card rows, three Boyz units and exact ALN totals", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);
  const rows = $(".sort-unite");

  assert.equal(parsed.title, "Orks : 2000 Pts Fun [2000 points]");
  assert.equal(parsed.points, 1970,
    "The parser must use the ALN footer points (1,970), not the 2,000-point list heading.");
  assert.equal(rows.length, 15);
  assert.equal(parsed.units.length, 15);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 70);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Mekadakka de gros mek",
    "Trike Morkitu",
    "Boyz",
    "Médiko",
    "Boyz",
    "Boss de Guerre",
    "Boyz",
    "Bizarboy",
    "Kamion",
    "Gretchins",
    "Boyz sur Squigliers",
    "Mozrog Skragbad",
    "Dred eud' la Mort",
    "Klat'jet Wazboum"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 6, 1, 20, 1, 20, 1, 1, 10, 4, 1, 1, 1
  ]);

  const boyzCards = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyzCards.length, 3);
  assert.deepEqual(boyzCards.map(unit => unit.models), [6, 20, 20]);
  assert.ok(hasNamedEquipment(boyzCards[0], "Boss Nob", [
    {name:"Kombi-karbo",count:1},
    {name:"Kikoup' kustom",count:1}
  ]));
  assert.ok(boyzCards[0].equipmentItems.some(item => item.name === "Fling'" && item.count === 5));
  assert.ok(boyzCards[1].equipmentItems.some(item => item.name === "Fling'" && item.count === 19));
  assert.ok(hasNamedEquipment(boyzCards[1], "Boss Nob", [
    {name:"Fling' kustom",count:2},
    {name:"Kikoup' kustom",count:2}
  ]));
  assert.ok(hasNamedEquipment(boyzCards[2], "Boss Nob", [
    {name:"Fling' kustom",count:2},
    {name:"Kikoup' kustom",count:2}
  ]));

  const trike = parsed.units.find(unit => unit.name === "Trike Morkitu");
  assert.ok(trike.weapons.some(weapon => weapon.name === "Jet kitu - kram'"));
  assert.ok(trike.weapons.some(weapon => weapon.name === "Pince Kichop' - Tir"));
  const mekadakka = parsed.units.find(unit => unit.name === "Mekadakka de gros mek");
  assert.ok(mekadakka.weapons.some(weapon => weapon.name === "Canon Blitz"));
  assert.ok(mekadakka.weapons.some(weapon => weapon.name === "Lanceur Multi-klateur"));
  const squighog = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighog.weapons.some(weapon => weapon.name === "Kipik' - Tir"));
  assert.ok(squighog.weapons.some(weapon => weapon.name === "Kipik' - Mêlée"));
  assert.ok(squighog.equipmentItems.some(item => item.name === "Schlass de grot de selle" && item.count === 3));
  assert.ok(squighog.equipmentItems.some(item => item.name === "Gueule de Squig" && item.count === 3));

  const gretchins = parsed.units.find(unit => unit.name === "Gretchins");
  assert.ok(gretchins.equipmentItems.some(item => item.name === "Pétoire Grot" && item.count === 10));
  assert.ok(gretchins.equipmentItems.some(item => item.name === "Schlass de Rékup’" && item.count === 10));
  const dred = parsed.units.find(unit => unit.name === "Dred eud' la Mort");
  assert.ok(dred.equipmentItems.some(item => item.name === "Pinces de dread" && item.count === 1));
  assert.ok(dred.equipmentItems.some(item => item.name === "Pince en rab'" && item.count === 2));

  const footer = $("table.total").text().replace(/\s+/g, " ");
  assert.match(footer, /1970/);
  assert.match(footer, /70/);
  assert.match(footer, /11/);
});
