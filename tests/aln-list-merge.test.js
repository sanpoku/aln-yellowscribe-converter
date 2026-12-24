const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseEquipmentItem,
  isReliableModelComposition,
  normalizeLegacyAlnList,
  mergeAlnParserResults
} = require("../aln-list-merge");

test("legacy equipment strings preserve explicit model counts", () => {
  assert.deepEqual(parseEquipmentItem("Bolter (5)"), { name: "Bolter", count: 5 });
  assert.deepEqual(parseEquipmentItem("2x Plasma Gun"), { name: "Plasma Gun", count: 2 });
  assert.deepEqual(parseEquipmentItem("Power Sword x 1"), { name: "Power Sword", count: 1 });
});

test("legacy parser normalization does not invent a mixed-squad composition", () => {
  const parsed = normalizeLegacyAlnList({
    faction: "Death Guard",
    units: [{
      name: "Plague Marines",
      models: 4,
      points: 80,
      stats: { M: "5", T: "5", SV: "3+", W: "2", LD: "6+", OC: "1" },
      equipment: ["Bolter (4)"],
      factionKeywords: ["Death Guard"]
    }]
  });
  assert.equal(parsed.units[0].modelCompositionKnown, false);
  assert.deepEqual(parsed.units[0].modelBreakdown, []);
  assert.deepEqual(parsed.units[0].equipmentItems, [{ name: "Bolter", count: 4 }]);
});

test("legacy normalization restores Warlord and role prefixes in either order", () => {
  const parsed = normalizeLegacyAlnList({
    units: [
      {
        name: "Meneur : [Seigneur de Guerre] Typhus",
        models: 1,
        equipment: ["Bâton de Typhus"],
        enhancements: ["[Marteau de Mortarion] Vrilles-Effluves"]
      },
      {
        name: "[Seigneur de Guerre] Meneur : Lord of Contagion",
        models: 1,
        equipment: ["Manreaper"]
      },
      {
        name: "Appui : Plasmancien",
        models: 1,
        equipment: ["Lance plasmique"]
      }
    ]
  });

  const [typhus, lord, plasmancer] = parsed.units;
  assert.equal(typhus.name, "Typhus");
  assert.equal(typhus.sourceName, "Meneur : [Seigneur de Guerre] Typhus");
  assert.equal(typhus.isLeader, true);
  assert.equal(typhus.isWarlord, true);
  assert.equal(typhus.warlordLabel, "Seigneur de Guerre");
  assert.deepEqual(typhus.enhancements, ["[Marteau de Mortarion] Vrilles-Effluves"]);

  assert.equal(lord.name, "Lord of Contagion");
  assert.equal(lord.isLeader, true);
  assert.equal(lord.isWarlord, true);

  assert.equal(plasmancer.name, "Plasmancien");
  assert.equal(plasmancer.roleLabel, "Appui");
  assert.equal(plasmancer.isSupport, true);
  assert.equal(plasmancer.isLeader, false);
});


test("legacy parser can safely normalize a single-model unit", () => {
  const parsed = normalizeLegacyAlnList({
    faction: "Imperial Knights",
    units: [{
      name: "Armiger",
      models: 1,
      stats: { M: "12", T: "10", SV: "3+", W: "12", LD: "7+", OC: "8" },
      equipment: []
    }]
  });
  assert.equal(parsed.units[0].modelCompositionKnown, true);
  assert.deepEqual(parsed.units[0].modelBreakdown, [{
    name: "Armiger",
    count: 1,
    stats: { M: "12", T: "10", SV: "3+", W: "12", LD: "7+", OC: "8" }
  }]);
});

test("structural ALN data is enriched from legacy fields without losing model breakdown", () => {
  const structural = {
    title: "Test list",
    faction: "Non spécifiée",
    points: 0,
    units: [{
      name: "Unité française",
      sourceName: "Meneur : [Seigneur de Guerre] Unité française",
      roleLabel: "",
      isLeader: false,
      isSupport: false,
      warlordLabel: "",
      isWarlord: false,
      models: 1,
      points: 100,
      modelBreakdown: [{ name: "Modèle français", count: 1, stats: { M: "6", T: "4" } }],
      weapons: [],
      factionKeywords: []
    }, {
      name: "Unité de soutien",
      sourceName: "Appui : Unité de soutien",
      roleLabel: "",
      isLeader: false,
      isSupport: false,
      warlordLabel: "",
      isWarlord: false,
      models: 1,
      points: 55,
      modelBreakdown: [{ name: "Modèle de soutien", count: 1, stats: { M: "5", T: "4" } }],
      weapons: [],
      factionKeywords: []
    }],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    title: "Legacy",
    faction: "Space Marines",
    points: 155,
    units: [{
      name: "Meneur : [Seigneur de Guerre] Unité française",
      models: 1,
      points: 100,
      stats: { M: "6", T: "4" },
      weapons: [{ name: "Boltgun", Range: '24"', A: "2", BSWS: "3+", S: "4", AP: "0", D: "1" }],
      equipment: ["Boltgun"],
      factionKeywords: ["Adeptus Astartes"]
    }, {
      name: "Appui : Unité de soutien",
      models: 1,
      points: 55,
      stats: { M: "5", T: "4" },
      equipment: [],
      factionKeywords: []
    }],
    warnings: []
  });

  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.faction, "Non spécifiée");
  assert.equal(merged.units[0].modelCompositionKnown, true);
  assert.equal(merged.units[0].modelBreakdown[0].name, "Modèle français");
  assert.equal(merged.units[0].weapons[0].name, "Boltgun");
  assert.equal(merged.units[0].roleLabel, "Meneur");
  assert.equal(merged.units[0].isLeader, true);
  assert.equal(merged.units[0].isSupport, false);
  assert.equal(merged.units[0].warlordLabel, "Seigneur de Guerre");
  assert.equal(merged.units[0].isWarlord, true);
  assert.deepEqual(merged.units[0].factionKeywords, ["Adeptus Astartes"]);
  assert.equal(merged.units[1].roleLabel, "Appui");
  assert.equal(merged.units[1].isSupport, true);
  assert.equal(merged.units[1].isLeader, false);
});

test("structural multi-model units remain blocked when only legacy aggregate data exists", () => {
  const structural = {
    faction: "Death Guard",
    points: 80,
    units: [{
      name: "Plague Marines",
      sourceName: "Plague Marines",
      models: 4,
      points: 80,
      modelBreakdown: [],
      weapons: []
    }],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    faction: "Death Guard",
    points: 80,
    units: [{
      name: "Plague Marines",
      models: 4,
      points: 80,
      stats: { M: "5", T: "5", SV: "3+", W: "2", LD: "6+", OC: "1" },
      equipment: ["Bolter (4)"]
    }],
    warnings: []
  });
  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.units[0].modelCompositionKnown, false);
  assert.deepEqual(merged.units[0].modelBreakdown, []);
});

test("legacy parser can restore a unit omitted by the structural parser", () => {
  const structural = { faction: "Necrons", points: 100, units: [], warnings: [] };
  const legacy = normalizeLegacyAlnList({
    faction: "Necrons",
    points: 100,
    units: [{ name: "Immortals", models: 5, points: 100, equipment: [] }],
    warnings: []
  });
  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.units.length, 1);
  assert.equal(merged.units[0].name, "Immortals");
});


test("model composition without stats is accepted only when ALN names every distinct model type", () => {
  assert.equal(isReliableModelComposition({
    models: 5,
    modelBreakdown: [
      { name: "Plague Marine Champion", count: 1, stats: null },
      { name: "Plague Marine", count: 4, stats: null }
    ]
  }), true);
  assert.equal(isReliableModelComposition({
    models: 5,
    modelBreakdown: [{ name: "Plague Marines", count: 5, stats: null }]
  }), false);
});


test("page-level faction labels are not copied onto every legacy unit", () => {
  const parsed = normalizeLegacyAlnList({
    faction: "Agents of the Imperium",
    units: [
      { name: "Astra Militarum Unit", models: 1 },
      { name: "Imperial Agent", models: 1 }
    ]
  });
  assert.deepEqual(parsed.units.map(unit => unit.factionKeywords), [[], []]);
  assert.equal(parsed.faction, "Agents of the Imperium");
});


test("mixed ALN unit faction keywords are never promoted to a roster-wide faction", () => {
  const structural = {
    title: "Mixed roster",
    faction: "Non spécifiée",
    points: 200,
    units: [
      {
        name: "Plague Marines",
        sourceName: "Plague Marines",
        models: 1,
        points: 100,
        stats: { M:"5", T:"5", SV:"3+", W:"2", LD:"6+", OC:"1" },
        modelBreakdown: [{ name:"Plague Marine", count:1, stats:{M:"5",T:"5",SV:"3+",W:"2",LD:"6+",OC:"1"} }],
        factionKeywords: ["Death Guard"]
      },
      {
        name: "Imperial Agent",
        sourceName: "Imperial Agent",
        models: 1,
        points: 100,
        stats: { M:"6", T:"3", SV:"4+", W:"2", LD:"7+", OC:"1" },
        modelBreakdown: [{ name:"Imperial Agent", count:1, stats:{M:"6",T:"3",SV:"4+",W:"2",LD:"7+",OC:"1"} }],
        factionKeywords: []
      }
    ],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    faction: "Death Guard",
    points: 200,
    units: [
      { name:"Plague Marines", models:1, points:100, factionKeywords:["Death Guard"] },
      { name:"Imperial Agent", models:1, points:100, factionKeywords:[] }
    ],
    warnings: []
  });

  const merged = mergeAlnParserResults(structural,legacy);
  assert.equal(merged.faction,"Non spécifiée");
  assert.deepEqual(merged.units.map(unit=>unit.factionKeywords),[
    ["Death Guard"],
    []
  ]);
});


test("legacy equipment lines split comma-separated items and retain each count", () => {
  const parsed = normalizeLegacyAlnList({
    units: [{
      name: "Sentinel Guard Sodality",
      models: 3,
      equipment: ["Sentinel blade (3), Praesidium Shield (3), Vexilla"]
    }]
  });
  assert.deepEqual(parsed.units[0].equipmentItems, [
    { name: "Sentinel blade", count: 3 },
    { name: "Praesidium Shield", count: 3 },
    { name: "Vexilla", count: 1 }
  ]);
});

test("legacy unit names drop trailing model counts but retain the source heading", () => {
  const parsed = normalizeLegacyAlnList({
    units: [{
      name: "Plague Marines (5 + 1)",
      models: 6,
      equipment: []
    }]
  });
  assert.equal(parsed.units[0].name, "Plague Marines");
  assert.equal(parsed.units[0].sourceName, "Plague Marines (5 + 1)");
});

test("duplicate structural ALN cards are not enriched from one ambiguous legacy card", () => {
  const structural = {
    faction: "Non spécifiée",
    points: 200,
    units: [
      { name: "Plague Marines", sourceName: "Plague Marines", models: 5, points: 100, modelBreakdown: [], weapons: [], equipmentItems: [] },
      { name: "Plague Marines", sourceName: "Plague Marines", models: 5, points: 100, modelBreakdown: [], weapons: [], equipmentItems: [] }
    ],
    warnings: []
  };
  const legacy = normalizeLegacyAlnList({
    faction: "Death Guard",
    points: 100,
    units: [{
      name: "Plague Marines",
      models: 5,
      points: 100,
      weapons: [{ name: "Blight launcher" }],
      equipment: ["Blight launcher (1)"]
    }],
    warnings: []
  });

  const merged = mergeAlnParserResults(structural, legacy);
  assert.equal(merged.units.length, 2);
  assert.deepEqual(merged.units.map(unit => unit.weapons), [[], []]);
  assert.deepEqual(merged.units.map(unit => unit.equipmentItems), [[], []]);
  assert.equal(merged.faction, "Non spécifiée");
});
test("parser metadata joins by canonical unit name when heading annotations differ", () => {
  const structural = {
    faction:"Non spécifiée",
    points:120,
    units:[{
      name:"Tétrarque avec linceul de translocalisation",
      sourceName:"Tétrarque avec linceul de translocalisation",
      models:1,
      points:120,
      isWarlord:false,
      warlordLabel:"",
      enhancements:[],
      weapons:[],
      modelBreakdown:[{
        name:"Tétrarque avec linceul de translocalisation",
        count:1,
        stats:{M:"8",T:"5",SV:"3+",W:"6",LD:"6+",OC:"1"}
      }]
    }],
    warnings:[]
  };
  const legacy = normalizeLegacyAlnList({
    faction:"Necrons",
    points:120,
    units:[{
      name:"[Seigneur de Guerre] Tétrarque avec linceul de translocalisation",
      models:1,
      points:120,
      enhancements:["[Phalange d'obéissance] Conquérant éternel"],
      equipment:["Lame de Tétrarque"]
    }],
    warnings:[]
  });

  const merged = mergeAlnParserResults(structural,legacy);
  assert.equal(merged.units[0].isWarlord,true);
  assert.equal(merged.units[0].warlordLabel,"Seigneur de Guerre");
  assert.deepEqual(merged.units[0].enhancements,[
    "[Phalange d'obéissance] Conquérant éternel"
  ]);
});
