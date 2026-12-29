const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const CATALOGUE = path.join(FIXTURES, "black-templars-11e");

function loadPack() {
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(CATALOGUE, "Imperium - Black Templars.cat"), "utf8"),
    supplementalCatalogueXmls: [
      fs.readFileSync(path.join(CATALOGUE, "Imperium - Space Marines shared subset.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(CATALOGUE, "Warhammer 40,000.gst"), "utf8")
  });
}

test("Arnagol repeated five-model Sword Brethren cards retain ambiguous composite equipment and refuse ROSZ export", async () => {
  const html = fs.readFileSync(
    path.join(FIXTURES, "aln-black-templars-arnagol-frere-epee.html"),
    "utf8"
  );
  const parsed = extractAlnListJson(html);
  const swords = parsed.units.filter(unit =>
    unit.name === "[BT] Escouade de Frères d'Epée"
  );

  assert.equal(parsed.points, 1985);
  // ALN's footer counts 11 army units; the parser keeps the five attached
  // character cards and repeated selections as separate card records.
  assert.equal(parsed.units.length, 16);
  assert.equal(swords.length, 2);
  assert.ok(swords.every(unit => unit.models === 5));
  const expectedEquipment = [
    ["Arme énergétique de maître", 3],
    ["Lance-flammes léger", 2],
    ["Marteau Tonnerre", 1],
    ["Paire de Griffes Eclair", 1],
    ["Pistolet à plasma", 1],
    ["Pistolet bolter Lourd", 2]
  ];
  for (const card of swords) {
    assert.deepEqual(
      card.equipmentItems
        .map(item => [item.name, item.count])
        .sort((a, b) => a[0].localeCompare(b[0])),
      expectedEquipment
    );
  }

  const focused = {
    ...parsed,
    title: "Arnagol five-model Sword Brethren composite-loadout regression",
    units: swords
  };
  const pack = loadPack();
  const resolution = resolveAlnCatalogueUnits(focused, pack);

  assert.equal(resolution.reports.length, 2);
  assert.equal(resolution.ready, false);
  assert.ok(resolution.reports.every(report =>
    report.matched &&
    report.catalogueUnitName === "Sword Brethren Squad" &&
    report.ready === false
  ));

  for (const report of resolution.reports) {
    const ambiguous = (report.issues || [])
      .filter(issue => issue.code === "ambiguous_equipment")
      .flatMap(issue => issue.details || []);
    assert.deepEqual(
      ambiguous.map(item => item.sourceName).sort(),
      [
        "Arme énergétique de maître",
        "Lance-flammes léger",
        "Marteau Tonnerre",
        "Pistolet à plasma",
        "Pistolet bolter Lourd"
      ].sort()
    );
    assert.ok(ambiguous.every(item => item.candidateEntryIds.length > 1));
  }

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: focused.title
    }),
    /toutes les cartes ALN/
  );
});
