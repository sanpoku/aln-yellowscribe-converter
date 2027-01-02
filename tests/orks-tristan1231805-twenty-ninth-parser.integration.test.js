const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const cheerio = require("cheerio");
const { extractAlnListJson } = require("../converter");

const FIXTURES = path.join(__dirname, "fixtures");
const SOURCE = "aln-orks-tristan1231805-2119187-ork.html";

function loadSource() {
  return fs.readFileSync(path.join(FIXTURES, SOURCE), "utf8");
}

test("Tristan1231805 Ork twenty-ninth source preserves all fifteen card rows and attached leaders/support models", () => {
  const html = loadSource();
  const $ = cheerio.load(html);
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.title, "Orks : Ork [1500 points]");
  assert.equal(parsed.points, 1500);
  assert.equal($(".sort-unite").length, 15,
    "The source contains fifteen physical army-card rows, including repeated Boyz, Boss de Guerre and Médiko cards.");
  assert.equal(parsed.units.length, 15,
    "Attached leaders and support characters remain explicit source selections rather than being dropped or folded into adjacent units.");
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 89);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Orks")));

  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Ghazghkull Thraka",
    "Boyz",
    "Boss de Guerre",
    "Médiko",
    "Boyz",
    "Boss de Guerre",
    "Médiko",
    "Gretchins",
    "Fouettard",
    "Gretchins",
    "Fouettard",
    "Chokboyz",
    "Méganobz",
    "Boss de Guerre en Méga-armure",
    "Kopters d'la Mort"
  ]);
  assert.deepEqual(parsed.units.map(unit => unit.models), [
    1, 20, 1, 1, 20, 1, 1, 20, 1, 10, 1, 5, 3, 1, 3
  ]);

  const boyz = parsed.units.filter(unit => unit.name === "Boyz");
  assert.equal(boyz.length, 2);
  assert.ok(boyz.every(unit => unit.models === 20));
  assert.ok(boyz.every(unit =>
    unit.equipmentItems.some(item => item.name === "Fling'" && item.count === 19)
  ));

  const warbosses = parsed.units.filter(unit => unit.name === "Boss de Guerre");
  const medics = parsed.units.filter(unit => unit.name === "Médiko");
  const runtherds = parsed.units.filter(unit => unit.name === "Fouettard");
  assert.equal(warbosses.length, 2);
  assert.equal(medics.length, 2);
  assert.equal(runtherds.length, 2);

  const choppers = parsed.units.find(unit => unit.name === "Chokboyz");
  assert.ok(choppers.equipmentItems.some(item => item.name === "Pince énergetik'" && item.count === 1));

  assert.ok(parsed.units.some(unit => unit.name === "Kopters d'la Mort"));
  assert.ok(parsed.units.some(unit => unit.name === "Méganobz"));
});
