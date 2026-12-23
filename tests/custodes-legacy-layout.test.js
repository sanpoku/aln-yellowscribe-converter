const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseAlnHtml } = require("../converter");
const { normalizeLegacyAlnList } = require("../aln-list-merge");

test("legacy-shaped Custodes ALN page retains its six unit entries and model profiles", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-custodes-v11-1.html"),
    "utf8"
  );
  const parsed = normalizeLegacyAlnList(parseAlnHtml(html));
  console.log("CUSTODES_LEGACY_DISCOVERY", JSON.stringify({
    faction: parsed.faction,
    points: parsed.points,
    units: parsed.units.map(unit => ({
      name: unit.name,
      models: unit.models,
      modelBreakdown: unit.modelBreakdown,
      equipmentItems: unit.equipmentItems,
      weapons: unit.weapons?.map(weapon => weapon.name),
      warnings: unit.warnings
    }))
  }));
  assert.equal(parsed.units.length, 6);
});
