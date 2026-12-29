const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");

test("Freepolo Black Templars Crusader Squad counts Novice groups declared in named .figs labels", () => {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-black-templars-freepolo-liste-cac.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.points, 2000);

  const crusader = parsed.units.find(unit =>
    unit.name.includes("Escouade Crusader")
  );
  assert.ok(crusader, "the named Crusader card should be extracted");
  assert.equal(crusader.models, 10);
  assert.equal(crusader.modelCompositionKnown, true);

  assert.deepEqual(
    crusader.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Escouade Crusader", 5],
      ["Novice", 4],
      ["Frère d'Epée", 1]
    ]
  );

  assert.deepEqual(
    crusader.modelEquipment.map(model => [
      model.modelName,
      model.modelCount ?? 1,
      model.items.map(item => [item.name, item.count])
    ]),
    [
      [
        "Frère d'Epée",
        1,
        [
          ["Pistolet bolter Lourd", 1],
          ["Arme énergétique de maître", 1]
        ]
      ],
      [
        "Novice",
        4,
        [
          ["Pistolet bolter", 4],
          ["Epée tronçonneuse de novice", 4]
        ]
      ]
    ]
  );

  assert.deepEqual(
    crusader.equipmentItems.map(item => [item.name, item.count]),
    [
      ["Pistolet bolter", 5],
      ["Epée tronçonneuse", 5]
    ]
  );
});
