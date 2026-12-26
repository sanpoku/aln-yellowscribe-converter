const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { resolveFactionCatalogue } = require("../catalogue-source");

const FIXTURES = path.join(__dirname, "fixtures");
const GREY_KNIGHTS = path.join(FIXTURES, "grey-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-grey-knights-pandeus-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
    libraryXmls: [
      readFixture(GREY_KNIGHTS, "Imperium - Agents of the Imperium library subset.cat")
    ],
    gameSystemXml: readFixture(GREY_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

test("Pandeus Grey Knights V11 roster preserves totals, chapter routing and catalogue diagnostics", () => {
  const parsed = loadList();
  const pack = loadPack();
  const chapter = resolveFactionCatalogue("Adeptus Astartes", parsed.units);
  const resolution = resolveAlnCatalogueUnits(parsed, pack);

  assert.equal(parsed.title, "Grey Knights : Gk V11 par Pandeus");
  assert.equal(parsed.points, 1975);
  assert.equal(parsed.units.length, 14);
  assert.equal(
    parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    46
  );
  assert.equal(pack.rootCatalogue.name, "Imperium - Grey Knights");
  assert.equal(pack.rootCatalogue.id, "50c4-3e83-fe54-97c4");
  assert.equal(chapter.id, "grey-knights");
  assert.equal(chapter.name, "Grey Knights");

  assert.equal(resolution.reports.length,14);
});
