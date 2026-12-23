const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

test("Necron ALN roster parses attached Meneur and Appui roles", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-necrons-2026-v11.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  console.log("NECRON_PARSER_DISCOVERY", JSON.stringify({
    faction: parsed.faction,
    title: parsed.title,
    points: parsed.points,
    models: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    units: parsed.units.map(unit => ({
      name: unit.name,
      sourceName: unit.sourceName,
      points: unit.points,
      models: unit.models,
      roleLabel: unit.roleLabel,
      isLeader: unit.isLeader,
      isSupport: unit.isSupport,
      modelBreakdown: unit.modelBreakdown,
      equipmentItems: unit.equipmentItems,
      weapons: unit.weapons.map(weapon => weapon.name),
      warnings: unit.warnings
    }))
  }));
  assert.equal(parsed.faction, "Necrons");
  assert.equal(parsed.units.length, 18);
  assert.ok(parsed.units.some(unit => unit.roleLabel === "Appui" && unit.isSupport));
  assert.ok(parsed.units.some(unit => unit.roleLabel === "Meneur" && unit.isLeader));
});
