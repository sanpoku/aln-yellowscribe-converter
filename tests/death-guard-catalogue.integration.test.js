const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

function loadList() {
  const html = fs.readFileSync(
    path.join(__dirname, "fixtures", "aln-death-guard-2000pt-v11.html"),
    "utf8"
  );
  return extractAlnListJson(html);
}

function loadPack() {
  const directory = path.join(__dirname, "fixtures", "death-guard-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(directory, "Chaos - Death Guard.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(directory, "Chaos - Death Guard Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(directory, "Warhammer 40,000.gst"), "utf8")
  });
}

test("source-backed Death Guard V11 ALN roster parses and resolves against the pinned faction catalogue", () => {
  const parsed = loadList();
  assert.equal(parsed.faction, "Death Guard");
  assert.ok(parsed.units.length >= 12, JSON.stringify(parsed.units.map(unit => unit.name)));
  assert.ok(parsed.units.some(unit => unit.name.includes("Seigneur de la Virulence")));
  assert.ok(parsed.units.some(unit => unit.name.includes("Marines de la Peste")));
  assert.ok(parsed.units.some(unit => unit.name.includes("Rejeton du Chaos")));
  assert.ok(parsed.units.some(unit => unit.name.includes("Chenillé Crachepeste")));

  const resolution = resolveAlnCatalogueUnits(parsed, loadPack());
  assert.equal(resolution.reports.length, parsed.units.length);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
});
