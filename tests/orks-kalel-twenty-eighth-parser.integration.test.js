const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-kalel-2114945-speed.html";

function loadSource() {
  return fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8");
}

test("Kalel 76110 Speed twenty-eighth Orks source preserves physical cards, [2X] repetitions and the ALN footer discrepancy", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.title, "Orks : Speed [2000 points]");
  assert.equal(parsed.points, 1940,
    "The parser must preserve the ALN section/footer total, not replace it with the 2,000-point page heading.");
  assert.equal($(".sort-unite").length, 14,
    "The archived source contains fourteen physical card rows.");
  assert.equal(parsed.units.length, 18,
    "Four [2X] markers expand fourteen physical rows into eighteen selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 92);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Mozrog Skragbad",
    "Wazdakka Gutsmek",
    "Boss de Guerre",
    "Fouettard",
    "Fouettard",
    "Mekadakka de gros mek",
    "Boyz",
    "Gretchins",
    "Gretchins",
    "Boyz sur Squigliers",
    "Kopters d'la Mort",
    "Kopters d'la Mort",
    "Motards de guerre",
    "Trike Morkitu",
    "Motards de guerre",
    "Motoch'nill'",
    "Motoch'nill'",
    "Chariot d'guerre"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 1, 1, 1, 20, 20, 20, 4, 3, 3, 6, 1, 6, 1, 1, 1
  ]);

  const repeated = parsed.units.reduce((groups, unit) => {
    groups[unit.name] = (groups[unit.name] || 0) + 1;
    return groups;
  }, {});
  assert.equal(repeated.Fouettard, 2);
  assert.equal(repeated.Gretchins, 2);
  assert.equal(repeated["Kopters d'la Mort"], 2);
  assert.equal(repeated["Motards de guerre"], 2);
  assert.equal(repeated["Motoch'nill'"], 2);

  const trike = parsed.units.find(unit => unit.name === "Trike Morkitu");
  assert.ok(trike, "The Meneur: Trike Morkitu card must remain a distinct parsed selection.");

  const squighog = parsed.units.find(unit => unit.name === "Boyz sur Squigliers");
  assert.ok(squighog.equipmentItems.some(item => item.name === "Kipik'" && item.count === 3));
  assert.ok(squighog.equipmentItems.some(item => item.name === "Gueule de Squig" && item.count === 3));
  assert.deepEqual(
    squighog.weapons.filter(weapon => /Kipik'/i.test(weapon.name)).map(weapon => ({
      name: weapon.name,
      range: weapon.Range,
      attacks: weapon.A,
      skill: weapon.BSWS,
      strength: weapon.S,
      ap: weapon.AP,
      damage: weapon.D
    })),
    [
      { name: "Kipik' - Tir", range: "9", attacks: "1", skill: "5+", strength: "5", ap: "-1", damage: "2" },
      { name: "Kipik' - Mêlée", range: "Mêlée", attacks: "3", skill: "3+", strength: "5", ap: "-1", damage: "2" }
    ],
    "Both ALN Kipik modes must survive parsing as separate source profiles."
  );

  assert.ok(parsed.warnings.some(warning =>
    /titre ALN annonce 2000 points.*sections totalisent 1940 points/i.test(warning)
  ), "The 2,000-point heading versus 1,940-point footer discrepancy must remain visible.");
});
