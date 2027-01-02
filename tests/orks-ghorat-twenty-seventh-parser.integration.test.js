const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-ghorat-2109583-equipe-2026-post-tournoi.html";

function loadSource() {
  return fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8");
}

test("Ghorat twenty-seventh Orks source preserves physical cards, [3X]/[2X] expansion and the ALN heading/footer mismatch", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.title, "Orks : Equipe 2026 POST TOURNOI [2000 points]");
  assert.equal(parsed.points, 2005,
    "The parser must preserve the ALN section/footer total, not replace it with the 2,000-point title.");
  assert.equal($(".sort-unite").length, 11,
    "The archived source contains eleven physical card rows.");
  assert.equal(parsed.units.length, 16,
    "The [3X] Boyz, [2X] Chokboyz and [3X] Gretchins cards expand to sixteen selections.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 87);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Mozrog Skragbad",
    "Nazdreg",
    "Boss de Guerre en Méga-armure",
    "Boss Dresseur sur Squigosaure",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Boyz Alpagueurs",
    "Chokboyz",
    "Chokboyz",
    "Gretchins",
    "Gretchins",
    "Gretchins",
    "Méganobz",
    "Méganobz",
    "Kariol' Kichass'"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 1, 1, 1, 1, 10, 10, 10, 5, 5, 10, 10, 10, 5, 6, 1
  ]);
  assert.equal(parsed.units[0].isWarlord, true);

  const mozrog = parsed.units.find(unit => unit.name === "Mozrog Skragbad");
  assert.ok(mozrog.equipmentItems.some(item => item.name === "Étripeur" && item.count === 1));
  assert.deepEqual(
    mozrog.weapons.filter(weapon => /[ée]tripeur/i.test(weapon.name)).map(weapon => ({
      name: weapon.name,
      attacks: weapon.A,
      skill: weapon.BSWS,
      strength: weapon.S,
      ap: weapon.AP,
      damage: weapon.D
    })),
    [
      { name: "Etripeur - Standard", attacks: "6", skill: "2+", strength: "9", ap: "-2", damage: "2" },
      { name: "Étripeur - Chasseur", attacks: "6", skill: "2+", strength: "12", ap: "-2", damage: "D6+1" }
    ],
    "Both ALN Etripeur modes must survive parsing as separate source profiles."
  );

  const repeated = parsed.units.reduce((groups, unit) => {
    groups[unit.name] = (groups[unit.name] || 0) + 1;
    return groups;
  }, {});
  assert.equal(repeated["Boyz Alpagueurs"], 3);
  assert.equal(repeated.Chokboyz, 2);
  assert.equal(repeated.Gretchins, 3);

  assert.ok(parsed.warnings.some(warning =>
    /titre ALN annonce 2000 points.*sections totalisent 2005 points/i.test(warning)
  ), "The 2,000-point heading versus 2,005-point footer discrepancy must remain visible.");
});
