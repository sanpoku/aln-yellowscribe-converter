const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRosterXml } = require("../converter");

function unit(name, models, points = 100) {
  return {
    name, models, points,
    stats: { M: "7", T: "3", SV: "4+", W: "1", LD: "7+", OC: "2", InvSv: "" },
    weapons: [], abilities: [], equipment: [], keywords: []
  };
}

test("Aeldari export keeps the NewRecruit catalogue and Guardian platform split", () => {
  const xml = buildRosterXml({
    title: "Aeldari regression test",
    faction: "Aldari aln",
    units: [unit("Guardian Defenders (10 + 1)", 11, 90)]
  });
  assert.match(xml, /catalogueId="34a5-8c7e-f468-82d1"/);
  assert.match(xml, /entryId="db9e-df49-2d53-3dca::e78a-4442-4ed2-66bf"/);
  assert.match(xml, /name="Guardian Defender"[^>]*number="10"/);
  assert.match(xml, /name="Heavy Weapon Platform"[^>]*number="1"/);
});

test("Dark Angels export keeps its existing catalogue identity", () => {
  const xml = buildRosterXml({
    title: "Dark Angels regression test",
    faction: "Dark Angels",
    units: [unit("Lion El'Jonson", 1, 315)]
  });
  assert.match(xml, /catalogueId="470a-6daa-9014-12df"/);
  assert.match(xml, /entryId="b74b-59ba-5719-319d::15d3-ebc7-d28b-daf4"/);
});

test("unsupported factions fail closed instead of borrowing another faction catalogue", () => {
  assert.throws(
    () => buildRosterXml({ title: "Unknown", faction: "Necrons", units: [unit("Overlord", 1)] }),
    /Faction non prise en charge/
  );
});

test("unknown units in a supported faction fail closed", () => {
  assert.throws(
    () => buildRosterXml({ title: "Aeldari", faction: "Aeldari", units: [unit("Invented Unit", 1)] }),
    /Unité non référencée/
  );
});
