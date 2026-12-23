const test = require("node:test");
const assert = require("node:assert/strict");
const {
  resolveFactionCatalogue,
  getSupportedFactions,
  normalizeFactionName
} = require("../catalogue-source");

test("the automatic source registry indexes every 11th-edition catalogue root", () => {
  const factions = getSupportedFactions();
  assert.equal(factions.length, 37);
  assert.equal(new Set(factions.map(item => item.id)).size, 37);
});

test("faction normalization handles accents, apostrophes and punctuation", () => {
  assert.equal(normalizeFactionName("T'au Empire"), "t au empire");
  assert.equal(normalizeFactionName("Sœurs de Bataille"), "soeurs de bataille");
});

test("ALN Asuryani keyword selects the Aeldari catalogue", () => {
  const faction = resolveFactionCatalogue("Asuryani", []);
  assert.equal(faction.id, "aeldari");
  assert.equal(faction.rootFile, "Aeldari - Craftworlds.cat");
});

test("ALN chapter keywords take precedence over the generic Adeptus Astartes keyword", () => {
  const faction = resolveFactionCatalogue("Adeptus Astartes", [{
    factionKeywords: ["Imperium", "Adeptus Astartes", "Dark Angels"]
  }]);
  assert.equal(faction.id, "dark-angels");
});

test("a faction can be inferred from unit faction keywords when the list heading is generic", () => {
  const faction = resolveFactionCatalogue("Chaos", [
    { factionKeywords: ["Chaos", "Death Guard"] },
    { factionKeywords: ["Chaos", "Death Guard"] }
  ]);
  assert.equal(faction.id, "death-guard");
});

test("multiple chapter identities are rejected instead of selecting the first", () => {
  assert.throws(() => resolveFactionCatalogue("Adeptus Astartes", [
    { factionKeywords: ["Adeptus Astartes", "Dark Angels"] },
    { factionKeywords: ["Adeptus Astartes", "Blood Angels"] }
  ]), /Several Space Marine chapter catalogues/);
});

test("unsupported or generic faction labels fail closed when no specific keyword exists", () => {
  assert.throws(() => resolveFactionCatalogue("Imperium", []), /not recognized/);
});


test("roster-wide faction keywords override a single allied-unit faction label", () => {
  const faction = resolveFactionCatalogue("Agents of the Imperium", [
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Agents of the Imperium"] }
  ]);
  assert.equal(faction.id, "astra-militarum");
});


test("an explicit faction override wins when ALN roster keywords are ambiguous", () => {
  const faction = resolveFactionCatalogue("Agents of the Imperium", [
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Agents of the Imperium"] }
  ], { force: true });
  assert.equal(faction.id, "agents-of-the-imperium");
});
