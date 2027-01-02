const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-masterchief486-2126212-meganobz-nobz.html";

function loadSource() {
  return fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8");
}

test("MasterChief486 Meganobz + nobz thirty-fourth Orks source preserves exact units, repetitions and footer", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);
  const rows = $(".sort-unite");

  assert.equal(parsed.title, "Orks : Meganobz + nobz [2000 points]");
  assert.equal(parsed.points, 1945,
    "The parser must preserve the ALN footer value, not the 2,000-point list heading.");
  assert.equal(rows.length, 14);
  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 59);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Mozrog Skragbad",
    "Mekadakka de gros mek",
    "Mekadakka de gros mek",
    "Kamion",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Nazdreg",
    "Nobz",
    "Médiko",
    "Boit'kitu",
    "Boit'kitu"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 1, 1, 10, 10, 10, 6, 1, 10, 1, 3, 3
  ]);

  const counts = parsed.units.reduce((out, unit) => {
    out[unit.name] = (out[unit.name] || 0) + 1;
    return out;
  }, {});
  assert.equal(counts["Mekadakka de gros mek"], 2);
  assert.equal(counts.Gretchins, 3);
  assert.equal(counts["Boit'kitu"], 2);
  assert.equal(counts.Méganobz, 1);
  assert.equal(counts.Nobz, 1);

  const gretchins = parsed.units.filter(unit => unit.name === "Gretchins");
  assert.deepEqual(gretchins.map(unit => unit.models), [10, 10, 10]);
  for (const unit of gretchins) {
    assert.ok(unit.equipmentItems.some(item => item.name === "Pétoire Grot" && item.count === 10));
    assert.ok(unit.equipmentItems.some(item => item.name === "Schlass de Rékup’" && item.count === 10));
  }

  const meganobz = parsed.units.find(unit => unit.name === "Méganobz");
  assert.equal(meganobz.models, 6);
  assert.ok(meganobz.equipmentItems.some(item => item.name === "Fling' kustom" && item.count === 3));
  assert.ok(meganobz.equipmentItems.some(item => item.name === "Pince énergetik'" && item.count === 3));
  assert.ok(meganobz.equipmentItems.some(item => item.name === "Paire de Diskeuz'" && item.count === 3));

  const nobz = parsed.units.find(unit => unit.name === "Nobz");
  assert.equal(nobz.models, 10);
  assert.ok(nobz.equipmentItems.some(item => item.name === "Fling' kustom" && item.count === 10));
  assert.ok(nobz.equipmentItems.some(item => item.name === "Krazeuze Kustom" && item.count === 10));
  assert.ok(nobz.equipmentItems.some(item => item.name === "Paire de Krazeuzes" && item.count === 2));

  const bossNazdreg = parsed.units.find(unit => unit.name === "Nazdreg");
  assert.ok(bossNazdreg.weapons.some(weapon => weapon.name === "Klateur Kustom X - Gatling"));
  assert.ok(bossNazdreg.weapons.some(weapon => weapon.name === "Klateur Kustom X - Fling'"));
  assert.ok(bossNazdreg.weapons.some(weapon => weapon.name === "Klateur Kustom X - Karbonizeur"));
  assert.ok(bossNazdreg.weapons.some(weapon => weapon.name === "Klateur Kustom X - Mêlée"));

  const mekdakkas = parsed.units.filter(unit => unit.name === "Mekadakka de gros mek");
  assert.equal(mekdakkas.length, 2);
  for (const unit of mekdakkas) {
    assert.ok(unit.weapons.some(weapon => weapon.name === "Canon Blitz"));
    assert.ok(unit.weapons.some(weapon => weapon.name === "Lanceur Multi-klateur"));
  }

  const kanz = parsed.units.filter(unit => unit.name === "Boit'kitu");
  assert.deepEqual(kanz.map(unit => unit.models), [3, 3]);
  for (const unit of kanz) {
    assert.ok(unit.equipmentItems.some(item => item.name === "Klateur de Boît’" && item.count === 3));
    assert.ok(unit.equipmentItems.some(item => item.name === "Pince de Boit'" && item.count === 3));
    assert.ok(unit.weapons.some(weapon => weapon.name === "Klateur de Boît’ - Bout Portant"));
    assert.ok(unit.weapons.some(weapon => weapon.name === "Klateur de Boît’ - Dakka"));
  }

  const footer = $("table.total").text().replace(/\s+/g, " ");
  assert.match(footer, /1945/);
  assert.match(footer, /55/);
  assert.match(footer, /59/);
  assert.match(footer, /12/);
});
