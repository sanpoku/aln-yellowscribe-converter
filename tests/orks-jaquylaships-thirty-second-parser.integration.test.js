const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-jaquylaships-2124198-2000.html";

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

test("Jaquylaships Orks 2000 thirty-second source preserves attached leaders, repeated cards and exact unit composition", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);
  const rows = $(".sort-unite");

  assert.equal(parsed.title, "Orks : 2000 [2000 points]");
  assert.equal(parsed.points, 2000);
  assert.equal(rows.length, 17,
    "The source has seventeen physical ALN card rows.");
  assert.equal(parsed.units.length, 19,
    "Two Kamion cards and two Gretchins cards expand their [2X] source rows into separate selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 83);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boyz",
    "Boss de Guerre",
    "Nob Portétendar",
    "Boyz",
    "Boyz",
    "Boyz Alpagueurs",
    "Boss Dresseur",
    "Kamion",
    "Kamion",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Nazdreg",
    "Méganobz",
    "Gros Mek en Méga-armure",
    "Kopters d'la Mort",
    "Motards de guerre",
    "Kanonnière"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 10, 1, 1, 10, 10, 10, 1, 1, 1, 10, 10, 5, 1, 3, 1, 3, 3, 1
  ]);

  const counts = parsed.units.reduce((out, unit) => {
    out[unit.name] = (out[unit.name] || 0) + 1;
    return out;
  }, {});
  assert.equal(counts.Boyz, 3);
  assert.equal(counts.Kamion, 2);
  assert.equal(counts.Gretchins, 2);
  assert.equal(counts.Méganobz, 2);
  assert.equal(counts["Boss de Guerre"], 1);
  assert.equal(counts["Nob Portétendar"], 1);

  const boyzCards = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyzCards.length, 3);
  for (const [index, unit] of boyzCards.entries()) {
    assert.equal(unit.models, 10, "Boyz card " + (index + 1) + " remains a ten-model unit.");
    assert.ok(unit.modelBreakdown.some(model =>
      model.name.trim() === "Boss Nob" && model.count === 1
    ));
    assert.ok(hasNamedEquipment(unit, "Boss Nob", [
      {name:"Kombi-karbo",count:1},
      {name:"Kikoup' kustom",count:1}
    ]), "Each named Boyz Boss Nob keeps its own Kombi-karbo / Kikoup' kustom loadout.");
    assert.ok(unit.equipmentItems.some(item => item.name === "Fling'" && item.count === 9));
    assert.ok(unit.equipmentItems.some(item => item.name === "Kalibr'" && item.count === 9));
    assert.ok(unit.equipmentItems.some(item => item.name === "Kikoup'" && item.count === 9));
  }

  const alpagueurs = parsed.units.find(unit => unit.name === "Boyz Alpagueurs");
  assert.ok(alpagueurs.modelBreakdown.some(model =>
    model.name.trim() === "Nob Alpagueur" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(alpagueurs, "Nob Alpagueur", [
    {name:"Kalibr'",count:1},
    {name:"Sékateur énergétik'",count:1}
  ]));

  const attachedBoss = parsed.units.find(unit => unit.name === "Boss de Guerre");
  const attachedBanner = parsed.units.find(unit => unit.name === "Nob Portétendar");
  assert.equal(attachedBoss.isLeader, true);
  assert.equal(attachedBanner.isSupport, true);
  assert.ok(rows.toArray().some(row => /Meneur\s*:\s*Boss de Guerre/.test($(row).text())));
  assert.ok(rows.toArray().some(row => /Appui\s*:\s*Nob Portétendar/.test($(row).text())));

  const motards = parsed.units.find(unit => unit.name === "Motards de guerre");
  assert.equal(motards.models, 3);
  assert.ok(motards.modelBreakdown.some(model =>
    model.name.trim() === "Boss Nob" && model.count === 1
  ));
  assert.ok(hasNamedEquipment(motards, "Boss Nob", [
    {name:"Double Kombi-rokette",count:1},
    {name:"Kikoup' kustom",count:1}
  ]));
  assert.ok(motards.equipmentItems.some(item =>
    item.name === "Double Dakkafling’" && item.count === 2
  ));

  const kopters = parsed.units.find(unit => unit.name === "Kopters d'la Mort");
  assert.ok(kopters.equipmentItems.some(item => item.name === "Lance-rokettes" && item.count === 3));
  assert.ok(kopters.equipmentItems.some(item => item.name === "Kalibr'" && item.count === 3));
  assert.ok(kopters.equipmentItems.some(item => item.name === "Kikoup'" && item.count === 3));
  assert.ok(kopters.equipmentItems.some(item => item.name === "Lames kitourn'" && item.count === 3));
  assert.ok(kopters.weapons.some(weapon => weapon.name === "Lance-rokettes - Kiklat’"));

  const gretchins = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.equal(gretchins.length, 2);
  for (const unit of gretchins) {
    assert.equal(unit.models, 10);
    assert.ok(unit.equipmentItems.some(item => item.name === "Pétoire Grot" && item.count === 10));
    assert.ok(unit.equipmentItems.some(item => item.name === "Schlass de Rékup’" && item.count === 10));
  }

  const megaSizes = parsed.units.filter(unit => unit.name === "Méganobz").map(unit => unit.models);
  assert.deepEqual(megaSizes, [5, 3],
    "The five- and three-model Meganobz cards must remain distinct.");

  const footer = $("table.total").text().replace(/\s+/g, " ");
  assert.match(footer, /2000/);
  assert.match(footer, /83/);
  assert.match(footer, /14/);
});
