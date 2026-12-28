const test = require("node:test");
const assert = require("node:assert/strict");
const {
  getFactionCatalogueConfig,
  resolveAlnMultiFactionCatalogueUnits
} = require("../catalogue-multi-faction");

function fakePack(faction) {
  return {
    faction,
    pack: {
      rootCatalogue: {
        id: "root-" + faction.id,
        name: faction.name,
        library: false,
        revision: "1"
      },
      gameSystem: {
        id: "system-11e",
        name: "Warhammer 40,000",
        revision: "10602",
        forceEntries: [{ id: "army-roster", name: "Army Roster" }],
        costTypes: [{ id: "points", name: "pts" }]
      }
    },
    summary: {
      catalogue: { id: "root-" + faction.id, name: faction.name },
      gameSystem: { id: "system-11e" },
      libraryCount: 1,
      supplementalCatalogueCount: 1
    },
    source: { name: "fixture" }
  };
}

function fakeResolver(data) {
  return {
    ready: true,
    resolvedUnits: data.units.map(unit => ({
      alnUnit: unit,
      resolvedEntry: { entryId: "entry-" + unit.name, target: { name: unit.name } },
      loadout: { ready: true, models: [] }
    })),
    reports: data.units.map(unit => ({
      unit: unit.name,
      matched: true,
      ready: true,
      issues: []
    })),
    issues: []
  };
}

test("an Unaligned ALN list is split into distinct standalone faction forces", async () => {
  const calls = [];
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [
      { name: "Daemon unit", factionKeywords: ["Legiones Daemonica"] },
      { name: "Heretic unit", factionKeywords: ["Hereticus Astartes"] }
    ]
  };
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async name => {
      const faction = {
        "Chaos Daemons": { id: "chaos-daemons", name: "Chaos Daemons" },
        "Chaos Space Marines": { id: "chaos-space-marines", name: "Chaos Space Marines" }
      }[name];
      calls.push(faction.id);
      return fakePack(faction);
    },
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,true);
  assert.equal(result.forces.length,2);
  assert.deepEqual(calls.sort(),["chaos-daemons","chaos-space-marines"]);
  assert.deepEqual(result.selectedFactions.map(item => item.id).sort(),[
    "chaos-daemons",
    "chaos-space-marines"
  ]);
  assert.equal(result.reports[0].factionId,"chaos-daemons");
  assert.equal(result.reports[1].factionId,"chaos-space-marines");
});


test("generic Space Marine units in a mixed Unaligned list inherit its unique chapter context", async () => {
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [
      { name: "Deathwing", factionKeywords: ["Adeptus Astartes", "Dark Angels"] },
      { name: "Intercessors", factionKeywords: ["Adeptus Astartes"] },
      { name: "Unknown fortification", factionKeywords: [] }
    ]
  };
  const calls = [];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => [
      { id: "dark-angels", name: "Dark Angels", standaloneForce: true }
    ],
    loadFactionCataloguePack: async name => {
      calls.push(name);
      return fakePack({ id: "dark-angels", name });
    },
    resolveAlnCatalogueUnits: subset =>
      subset.units.some(unit => unit.name === "Unknown fortification")
        ? {
            ready: false,
            resolvedUnits: [],
            reports: subset.units.map(unit => ({
              unit: unit.name,
              matched: false,
              ready: false,
              issues: []
            })),
            issues: []
          }
        : fakeResolver(subset)
  });

  assert.equal(result.ready,false);
  assert.deepEqual(calls,["Dark Angels"]);
  assert.equal(result.reports[0].factionId,"dark-angels");
  assert.equal(result.reports[1].factionId,"dark-angels");
  assert.equal(result.reports[2].faction,null);
  assert.equal(result.issues.some(issue => issue.code === "unresolved_unit_faction"),true);
});

test("unknown units in an Unaligned ALN list do not inherit an unrelated majority faction", async () => {
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [
      { name: "Daemon unit", factionKeywords: ["Legiones Daemonica"] },
      { name: "Unknown fortification", factionKeywords: [] }
    ]
  };
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => [
      { id: "chaos-daemons", name: "Chaos Daemons", standaloneForce: true }
    ],
    loadFactionCataloguePack: async name => fakePack({
      id: "chaos-daemons",
      name
    }),
    resolveAlnCatalogueUnits: subset =>
      subset.units.some(unit => unit.name === "Unknown fortification")
        ? {
            ready: false,
            resolvedUnits: [],
            reports: subset.units.map(unit => ({
              unit: unit.name,
              matched: unit.name === "Daemon unit",
              ready: unit.name === "Daemon unit",
              issues: []
            })),
            issues: []
          }
        : fakeResolver(subset)
  });

  assert.equal(result.ready,false);
  assert.equal(result.forces.length,0);
  assert.equal(result.reports[1].faction,null);
  assert.equal(result.issues.some(issue => issue.code === "unresolved_unit_faction"),true);
});

test("generic Astartes models inherit a chapter inferred from the roster", async () => {
  const data = {
    title: "Dark Angels",
    faction: "Adeptus Astartes",
    units: [
      { name: "Intercessors", factionKeywords: ["Adeptus Astartes"] },
      { name: "Deathwing", factionKeywords: ["Adeptus Astartes", "Dark Angels"] }
    ]
  };
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async name => fakePack({
      id: "dark-angels",
      name
    }),
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,true);
  assert.equal(result.groups.length,1);
  assert.equal(result.groups[0].faction.id,"dark-angels");
});

test("a contradictory unit faction is blocked instead of being assigned to a guessed root", async () => {
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [{
      name: "Ambiguous unit",
      factionKeywords: ["Agents of the Imperium","Astra Militarum"]
    }]
  };
  let loads = 0;
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async () => {
      loads++;
      throw new Error("Should not load an ambiguous unit.");
    },
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,false);
  assert.equal(loads,0);
  assert.equal(result.issues[0].code,"ambiguous_unit_faction");
  assert.deepEqual(result.issues[0].candidates.map(item => item.id).sort(),[
    "agents-of-the-imperium",
    "astra-militarum"
  ]);
});

test("an explicit faction override keeps every unit in the chosen faction root", async () => {
  const data = {
    title: "Forced army",
    faction: "Fortifications et Non Alignés",
    units: [
      { name: "Daemon unit", factionKeywords: ["Legiones Daemonica"] },
      { name: "Heretic unit", factionKeywords: ["Hereticus Astartes"] }
    ]
  };
  const calls = [];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {
    faction: "Death Guard"
  }, {
    loadFactionCataloguePack: async name => {
      calls.push(name);
      return fakePack({ id: "death-guard", name });
    },
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,true);
  assert.equal(result.groups.length,1);
  assert.deepEqual(calls,["Death Guard"]);
  assert.equal(result.reports.every(report => report.factionId === "death-guard"),true);
});

test("a library-only Unaligned Forces catalogue cannot be forced as a faction", async () => {
  await assert.rejects(
    () => resolveAlnMultiFactionCatalogueUnits({
      title: "Invalid",
      faction: "Unaligned Forces",
      units: [{ name: "Unknown", factionKeywords: [] }]
    }, { faction: "Unaligned Forces" }),
    /not a standalone faction force/
  );
});


test("a faction resolver cannot mark a group ready after dropping ALN unit reports", async () => {
  const data = {
    title: "Complete report required",
    faction: "Death Guard",
    units: [
      { name: "Plague Marines", factionKeywords: ["Death Guard"] },
      { name: "Poxwalkers", factionKeywords: ["Death Guard"] }
    ]
  };
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async name => fakePack({
      id: "death-guard",
      name
    }),
    resolveAlnCatalogueUnits: () => ({
      ready: true,
      resolvedUnits: [],
      reports: [],
      issues: []
    })
  });

  assert.equal(result.ready,false);
  assert.equal(result.forces.length,0);
  assert.equal(result.reports.length,2);
  assert.equal(result.reports.every(report => report.ready === false),true);
  assert.equal(result.issues.some(issue => issue.code === "faction_resolution_failed"),true);
});


test("an untagged ALN unit routes to a unique matching catalogue signature", async () => {
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [{ name: "Unlabelled unit", factionKeywords: [] }]
  };
  const factions = [
    { id: "death-guard", name: "Death Guard", standaloneForce: true },
    { id: "space-marines", name: "Space Marines", standaloneForce: true }
  ];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => factions,
    loadFactionCataloguePack: async name => {
      const faction = factions.find(item => item.name === name);
      return fakePack(faction);
    },
    resolveAlnCatalogueUnits: (subset,pack) =>
      pack.rootCatalogue.id === "root-death-guard"
        ? fakeResolver(subset)
        : {
            ready: false,
            resolvedUnits: [],
            reports: subset.units.map(unit => ({
              unit: unit.name,
              matched: false,
              ready: false,
              issues: []
            })),
            issues: []
          }
  });

  assert.equal(result.ready,true);
  assert.equal(result.groups.length,1);
  assert.equal(result.groups[0].faction.id,"death-guard");
  assert.equal(result.reports[0].routingMethod,"catalogue_signature");
});

test("an untagged unit matching multiple catalogue roots remains ambiguous", async () => {
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [{ name: "Shared unit", factionKeywords: [] }]
  };
  const factions = [
    { id: "death-guard", name: "Death Guard", standaloneForce: true },
    { id: "chaos-space-marines", name: "Chaos Space Marines", standaloneForce: true }
  ];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => factions,
    loadFactionCataloguePack: async name =>
      fakePack(factions.find(item => item.name === name)),
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,false);
  assert.equal(result.groups.length,0);
  assert.equal(result.issues[0].code,"ambiguous_unit_faction");
  assert.deepEqual(result.issues[0].candidates.map(item => item.id).sort(),[
    "chaos-space-marines",
    "death-guard"
  ]);
});

test("an incomplete cross-catalogue scan cannot claim a unique faction match", async () => {
  const data = {
    title: "Mixed army",
    faction: "Fortifications et Non Alignés",
    units: [{ name: "Unlabelled unit", factionKeywords: [] }]
  };
  const factions = [
    { id: "death-guard", name: "Death Guard", standaloneForce: true },
    { id: "space-marines", name: "Space Marines", standaloneForce: true }
  ];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => factions,
    loadFactionCataloguePack: async name => {
      if (name === "Space Marines") throw new Error("Catalogue unavailable.");
      return fakePack(factions.find(item => item.name === name));
    },
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,false);
  assert.equal(result.forces.length,0);
  assert.equal(result.issues[0].code,"catalogue_discovery_incomplete");
  assert.deepEqual(result.issues[0].failedCatalogues.map(item => item.name),["Space Marines"]);
});


test("a broad Imperium header does not route untagged allied units to the majority faction", async () => {
  const data = {
    title: "Mixed Imperium roster",
    faction: "Imperium",
    units: [
      { name: "Guard unit A", factionKeywords: ["Astra Militarum"] },
      { name: "Guard unit B", factionKeywords: ["Astra Militarum"] },
      { name: "Allied unit without tags", factionKeywords: [] }
    ]
  };
  const factions = [
    { id: "astra-militarum", name: "Astra Militarum", standaloneForce: true },
    { id: "agents-of-the-imperium", name: "Agents of the Imperium", standaloneForce: true }
  ];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => factions,
    loadFactionCataloguePack: async name =>
      fakePack(factions.find(item => item.name === name)),
    resolveAlnCatalogueUnits: (subset,pack) =>
      pack.rootCatalogue.id === "root-astra-militarum"
        ? fakeResolver(subset)
        : {
            ready: false,
            resolvedUnits: [],
            reports: subset.units.map(unit => ({
              unit: unit.name,
              matched: unit.name === "Allied unit without tags",
              ready: false,
              issues: []
            })),
            issues: []
          }
  });

  assert.equal(result.ready,false);
  assert.equal(result.reports[0].factionId,"astra-militarum");
  assert.equal(result.reports[1].factionId,"astra-militarum");
  assert.equal(result.reports[2].faction,null);
  assert.equal(result.issues.some(issue =>
    issue.code === "ambiguous_unit_faction" &&
    issue.unit === "Allied unit without tags"
  ),true);
});

test("multiple chapter identities do not send generic Astartes units to the shared root", async () => {
  const data = {
    title: "Mixed Space Marines",
    faction: "Adeptus Astartes",
    units: [
      { name: "Dark Angels unit", factionKeywords: ["Adeptus Astartes","Dark Angels"] },
      { name: "Blood Angels unit", factionKeywords: ["Adeptus Astartes","Blood Angels"] },
      { name: "Generic unit", factionKeywords: ["Adeptus Astartes"] }
    ]
  };
  const factions = [
    { id: "dark-angels", name: "Dark Angels", standaloneForce: true },
    { id: "blood-angels", name: "Blood Angels", standaloneForce: true },
    { id: "space-marines", name: "Space Marines", standaloneForce: true }
  ];
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => factions,
    loadFactionCataloguePack: async name =>
      fakePack(factions.find(item => item.name === name)),
    resolveAlnCatalogueUnits: (subset,pack) => {
      if (subset.units[0].name === "Generic unit") {
        return {
          ready: false,
          resolvedUnits: [],
          reports: subset.units.map(unit => ({
            unit: unit.name,
            matched: pack.rootCatalogue.id !== "root-space-marines",
            ready: false,
            issues: []
          })),
          issues: []
        };
      }
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready,false);
  assert.equal(result.reports[0].factionId,"dark-angels");
  assert.equal(result.reports[1].factionId,"blood-angels");
  assert.equal(result.reports[2].faction,null);
  assert.equal(result.issues.some(issue =>
    issue.code === "ambiguous_unit_faction" &&
    issue.unit === "Generic unit"
  ),true);
});


test("generic Astartes cards inherit a unique chapter when the roster faction is unspecified", async () => {
  const data = {
    title: "Dark Angels roster",
    faction: "Non spécifiée",
    units: [
      { name: "Deathwing Knights", factionKeywords: ["Dark Angels","Adeptus Astartes"] },
      { name: "Intercessors", factionKeywords: ["Adeptus Astartes"] }
    ]
  };
  const result = await resolveAlnMultiFactionCatalogueUnits(data,{},{
    loadFactionCataloguePack: async name => fakePack({
      id: "dark-angels",
      name
    }),
    resolveAlnCatalogueUnits: fakeResolver
  });

  assert.equal(result.ready,true);
  assert.equal(result.groups.length,1);
  assert.equal(result.groups[0].faction.id,"dark-angels");
  assert.equal(result.reports[1].routingMethod,"chapter_roster_default");
});


test("faction-scoped unit and model aliases cannot leak across identical ALN unit names", async () => {
  const data = {
    title: "Mixed roster with duplicate unit labels",
    faction: "Non spécifiée",
    units: [
      { name: "Shared Unit", factionKeywords: ["Death Guard"] },
      { name: "Shared Unit", factionKeywords: ["Drukhari"] }
    ]
  };
  const captured = new Map();
  const config = {
    unitAliases: { "Shared Unit": "Generic shared alias" },
    units: {
      "Shared Unit": {
        equipmentAliases: { "Shared weapon": "Generic weapon" }
      }
    },
    factions: {
      "death-guard": {
        unitAliases: { "Shared Unit": "Plague Marines" },
        modelAliases: { "Shared model": "Plague Champion" },
        units: {
          "Shared Unit": {
            modelAliases: { "Shared model": "Plague Champion" },
            equipmentAliases: { "Shared weapon": "Plague knife" }
          }
        }
      },
      "drukhari": {
        unitAliases: { "Shared Unit": "Kabalite Warriors" },
        modelAliases: { "Shared model": "Sybarite" },
        units: {
          "Shared Unit": {
            modelAliases: { "Shared model": "Sybarite" },
            equipmentAliases: { "Shared weapon": "Splinter rifle" }
          }
        }
      }
    }
  };

  const result = await resolveAlnMultiFactionCatalogueUnits(data,config,{
    loadFactionCataloguePack: async name => fakePack({
      id: name === "Death Guard" ? "death-guard" : "drukhari",
      name
    }),
    resolveAlnCatalogueUnits: (subset,pack,effectiveConfig) => {
      captured.set(pack.rootCatalogue.id,effectiveConfig);
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready,true);
  assert.equal(captured.get("root-death-guard").unitAliases["Shared Unit"],"Plague Marines");
  assert.equal(captured.get("root-drukhari").unitAliases["Shared Unit"],"Kabalite Warriors");
  assert.equal(captured.get("root-death-guard").modelAliases["Shared model"],"Plague Champion");
  assert.equal(captured.get("root-drukhari").modelAliases["Shared model"],"Sybarite");
  assert.equal(
    captured.get("root-death-guard").units["Shared Unit"].equipmentAliases["Shared weapon"],
    "Plague knife"
  );
  assert.equal(
    captured.get("root-drukhari").units["Shared Unit"].equipmentAliases["Shared weapon"],
    "Splinter rifle"
  );
  assert.equal(
    captured.get("root-death-guard").units["Shared Unit"].equipmentAliases["Shared weapon"],
    "Plague knife"
  );
});

test("shared resolver aliases remain available unless a faction-specific value overrides them", async () => {
  const data = {
    title: "Mixed roster",
    faction: "Non spécifiée",
    units: [
      { name: "Shared Unit", factionKeywords: ["Death Guard"] },
      { name: "Other Unit", factionKeywords: ["Drukhari"] }
    ]
  };
  const captured = new Map();
  const result = await resolveAlnMultiFactionCatalogueUnits(data,{
    unitAliases: { "Shared Unit": "Global Shared Name" },
    equipmentAliases: { "Common weapon": "Common catalogue weapon" },
    factions: {
      "death-guard": {
        unitAliases: { "Shared Unit": "Faction-specific Death Guard name" }
      }
    }
  },{
    loadFactionCataloguePack: async name => fakePack({
      id: name === "Death Guard" ? "death-guard" : "drukhari",
      name
    }),
    resolveAlnCatalogueUnits: (subset,pack,effectiveConfig) => {
      captured.set(pack.rootCatalogue.id,effectiveConfig);
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready,true);
  assert.equal(
    captured.get("root-death-guard").unitAliases["Shared Unit"],
    "Faction-specific Death Guard name"
  );
  assert.equal(
    captured.get("root-drukhari").unitAliases["Shared Unit"],
    "Global Shared Name"
  );
  assert.equal(
    captured.get("root-drukhari").equipmentAliases["Common weapon"],
    "Common catalogue weapon"
  );
});


test("faction-scoped unit and model aliases cannot leak across identical ALN unit names", async () => {
  const data = {
    title: "Mixed roster with duplicate unit labels",
    faction: "Non spécifiée",
    units: [
      { name: "Shared Unit", factionKeywords: ["Death Guard"] },
      { name: "Shared Unit", factionKeywords: ["Drukhari"] }
    ]
  };
  const captured = new Map();
  const config = {
    unitAliases: { "Shared Unit": "Generic shared alias" },
    units: {
      "Shared Unit": {
        equipmentAliases: { "Shared weapon": "Generic weapon" }
      }
    },
    factions: {
      "death-guard": {
        unitAliases: { "Shared Unit": "Plague Marines" },
        modelAliases: { "Shared model": "Plague Champion" },
        units: {
          "Shared Unit": {
            modelAliases: { "Shared model": "Plague Champion" },
            equipmentAliases: { "Shared weapon": "Plague knife" }
          }
        }
      },
      "drukhari": {
        unitAliases: { "Shared Unit": "Kabalite Warriors" },
        modelAliases: { "Shared model": "Sybarite" },
        units: {
          "Shared Unit": {
            modelAliases: { "Shared model": "Sybarite" },
            equipmentAliases: { "Shared weapon": "Splinter rifle" }
          }
        }
      }
    }
  };

  const result = await resolveAlnMultiFactionCatalogueUnits(data,config,{
    loadFactionCataloguePack: async name => fakePack({
      id: name === "Death Guard" ? "death-guard" : "drukhari",
      name
    }),
    resolveAlnCatalogueUnits: (subset,pack,effectiveConfig) => {
      captured.set(pack.rootCatalogue.id,effectiveConfig);
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready,true);
  assert.equal(captured.get("root-death-guard").unitAliases["Shared Unit"],"Plague Marines");
  assert.equal(captured.get("root-drukhari").unitAliases["Shared Unit"],"Kabalite Warriors");
  assert.equal(captured.get("root-death-guard").modelAliases["Shared model"],"Plague Champion");
  assert.equal(captured.get("root-drukhari").modelAliases["Shared model"],"Sybarite");
  assert.equal(
    captured.get("root-death-guard").units["Shared Unit"].equipmentAliases["Shared weapon"],
    "Plague knife"
  );
  assert.equal(
    captured.get("root-drukhari").units["Shared Unit"].equipmentAliases["Shared weapon"],
    "Splinter rifle"
  );
});

test("shared resolver aliases remain available unless a faction-specific value overrides them", async () => {
  const data = {
    title: "Mixed roster",
    faction: "Non spécifiée",
    units: [
      { name: "Shared Unit", factionKeywords: ["Death Guard"] },
      { name: "Other Unit", factionKeywords: ["Drukhari"] }
    ]
  };
  const captured = new Map();
  const result = await resolveAlnMultiFactionCatalogueUnits(data,{
    unitAliases: { "Shared Unit": "Global Shared Name" },
    equipmentAliases: { "Common weapon": "Common catalogue weapon" },
    factions: {
      "death-guard": {
        unitAliases: { "Shared Unit": "Faction-specific Death Guard name" }
      }
    }
  },{
    loadFactionCataloguePack: async name => fakePack({
      id: name === "Death Guard" ? "death-guard" : "drukhari",
      name
    }),
    resolveAlnCatalogueUnits: (subset,pack,effectiveConfig) => {
      captured.set(pack.rootCatalogue.id,effectiveConfig);
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready,true);
  assert.equal(
    captured.get("root-death-guard").unitAliases["Shared Unit"],
    "Faction-specific Death Guard name"
  );
  assert.equal(
    captured.get("root-drukhari").unitAliases["Shared Unit"],
    "Global Shared Name"
  );
  assert.equal(
    captured.get("root-drukhari").equipmentAliases["Common weapon"],
    "Common catalogue weapon"
  );
});

test("faction-scoped aliases override shared keys despite case and accent differences", async () => {
  const data = {
    title: "Mixed roster",
    faction: "Non spécifiée",
    units: [{ name: "Plague Marine", factionKeywords: ["Death Guard"] }]
  };
  let resolvedConfig = null;
  const result = await resolveAlnMultiFactionCatalogueUnits(data,{
    unitAliases: { "Plague Marine": "Shared translated name" },
    equipmentAliases: { "Fusil à plasma": "Shared plasma gun" },
    units: {
      "Plague Marine": {
        equipmentAliases: { "Fusil à plasma": "Shared plasma gun" }
      }
    },
    factions: {
      "death-guard": {
        unitAliases: { "PLAGUE MARINE": "Plague Marine" },
        equipmentAliases: { "FUSIL A PLASMA": "Death Guard plasma option" },
        units: {
          "PLAGUE MARINE": {
            equipmentAliases: { "FUSIL A PLASMA": "Death Guard plasma option" }
          }
        }
      }
    }
  },{
    loadFactionCataloguePack: async name => fakePack({
      id:"death-guard",
      name
    }),
    resolveAlnCatalogueUnits: (subset,pack,config) => {
      resolvedConfig = config;
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready,true);
  assert.equal(resolvedConfig.unitAliases["PLAGUE MARINE"],"Plague Marine");
  assert.equal(resolvedConfig.unitAliases["Plague Marine"],undefined);
  assert.equal(resolvedConfig.equipmentAliases["FUSIL A PLASMA"],"Death Guard plasma option");
  assert.equal(resolvedConfig.units["PLAGUE MARINE"].equipmentAliases["FUSIL A PLASMA"],"Death Guard plasma option");
});


test("unknown faction IDs in scoped resolver settings are rejected instead of silently ignored", async () => {
  await assert.rejects(
    () => resolveAlnMultiFactionCatalogueUnits({
      title: "Unknown scoped config",
      faction: "Death Guard",
      units: [{ name: "Plague Marines", factionKeywords: ["Death Guard"] }]
    }, {
      factions: {
        "death-gaurd": {
          unitAliases: { "Plague Marines": "Plague Marines" }
        }
      }
    }, {
      getSupportedFactions: () => [
        { id: "death-guard", name: "Death Guard", standaloneForce: true }
      ]
    }),
    /Unknown faction catalogue ID.*death-gaurd/
  );
});

test("faction-scoped resolver settings must be JSON objects", async () => {
  await assert.rejects(
    () => resolveAlnMultiFactionCatalogueUnits({
      title: "Invalid scoped config",
      faction: "Death Guard",
      units: [{ name: "Plague Marines", factionKeywords: ["Death Guard"] }]
    }, {
      factions: ["death-guard"]
    }, {
      getSupportedFactions: () => [
        { id: "death-guard", name: "Death Guard", standaloneForce: true }
      ]
    }),
    /"factions" resolver setting must be an object/
  );

  await assert.rejects(
    () => resolveAlnMultiFactionCatalogueUnits({
      title: "Invalid scoped config",
      faction: "Death Guard",
      units: [{ name: "Plague Marines", factionKeywords: ["Death Guard"] }]
    }, {
      factions: { "death-guard": [] }
    }, {
      getSupportedFactions: () => [
        { id: "death-guard", name: "Death Guard", standaloneForce: true }
      ]
    }),
    /Faction resolver settings for "death-guard" must be a JSON object/
  );
});


test("built-in Miasmic Malignifier equipment alias is Death Guard scoped and user-overridable", () => {
  const deathGuard = getFactionCatalogueConfig({}, { id: "death-guard" });
  assert.equal(
    deathGuard.units["Miasmic Malignifier"].equipmentAliases["Noxious stink"],
    "Miasmic gouts"
  );

  const aeldari = getFactionCatalogueConfig({}, { id: "aeldari" });
  assert.equal(aeldari.units?.["Miasmic Malignifier"],undefined);

  const override = getFactionCatalogueConfig({
    factions: {
      "death-guard": {
        units: {
          "Miasmic Malignifier": {
            equipmentAliases: { "Noxious stink": "Custom option" }
          }
        }
      }
    }
  }, { id: "death-guard" });
  assert.equal(
    override.units["Miasmic Malignifier"].equipmentAliases["Noxious stink"],
    "Custom option"
  );
});

test("Death Guard built-in ALN aliases cover verified units and remain isolated by faction", () => {
  const deathGuard = getFactionCatalogueConfig({}, { id: "death-guard" });

  assert.equal(deathGuard.unitAliases["Biologus Putréfacteur"],"Biologus Putrifier");
  assert.equal(deathGuard.unitAliases["Essaimeur Répugnant"],"Malignant Plaguecaster");
  assert.equal(deathGuard.unitAliases["Corrupteur Nidoreux"],"Foul Blightspawn");
  assert.equal(deathGuard.unitAliases["Porte-icône"],"Icon Bearer");
  assert.equal(deathGuard.unitAliases["Chenillé Crachepeste"],"Plagueburst Crawler");
  assert.equal(deathGuard.unitAliases["Rejeton du Chaos"],"Chaos Spawn");
  assert.equal(
    deathGuard.unitAliases["Drone fétide avec Lance-peste lourd"],
    "Foetid Bloat-Drone with Heavy Blight Launcher"
  );
  assert.equal(
    deathGuard.units["Rejeton du Chaos"].modelAliases["Rejeton du Chaos"],
    "Chaos Spawn"
  );
  assert.equal(
    deathGuard.units["Drone fétide avec Lance-peste lourd"].modelAliases["Drone fétide avec Lance-peste lourd"],
    "Foetid Bloat-Drone with Heavy Blight Launcher"
  );

  assert.equal(
    deathGuard.units["Biologus Putréfacteur"].equipmentAliases["Pistolet Injector"],
    "Injector pistol"
  );
  assert.equal(
    deathGuard.units["Essaimeur Répugnant"].equipmentAliases["Vent de la Peste"],
    "Plague Wind"
  );
  assert.equal(
    deathGuard.units["Corrupteur Nidoreux"].equipmentAliases["Lance à Peste"],
    "Plague sprayer"
  );
  assert.equal(
    deathGuard.units["Marines de la Peste"].modelAliases["Champion de la Peste"],
    "Plague Champion"
  );
  assert.equal(
    deathGuard.units["Marines de la Peste"].modelAliases["Marines de la Peste"],
    "Plague Marine"
  );
  assert.equal(
    deathGuard.units["Marines de la Peste"].equipmentAliases["Couteau de la Peste"],
    "Plague knives"
  );
  assert.equal(
    deathGuard.units["Marines de la Peste"].equipmentAliases["Couteaux de la Peste"],
    "Plague knives"
  );
  assert.equal(
    deathGuard.units["Porte-icône"].equipmentAliases["Couteau de la Peste"],
    "Plague knife"
  );
  assert.equal(
    deathGuard.units["Rhino du Chaos"].equipmentCountMinimums["Combi-Bolter de la Peste additionnel"],
    2
  );
  assert.equal(
    deathGuard.units["Terminators du Linceul"].equipmentAliases["Gantelet Gicle-peste supplémentaire"],
    "Plaguespurt gauntlet"
  );
  assert.equal(
    deathGuard.units["Chenillé Crachepeste"].equipmentAliases["Canon Entropie"],
    "Entropy cannon"
  );
  assert.equal(
    deathGuard.units["Profanateur"].equipmentAliases["Canon Excruciateur"],
    "Excruciator cannon"
  );
  assert.equal(
    deathGuard.units["Profanateur"].equipmentAliases["Conflagrateur lourd"],
    "Heavy baleflamer"
  );
  assert.equal(
    deathGuard.units["Profanateur"].equipmentAliases["Lance-missiles lourd"],
    "Heavy missile launcher"
  );
  assert.equal(
    deathGuard.units["Profanateur"].equipmentAliases["Obusier Hades"],
    "Hades battle cannon"
  );
  assert.equal(
    deathGuard.units["Profanateur"].equipmentAliases["Pinces cisailleuses"],
    "Shearing claws"
  );
  assert.equal(
    deathGuard.units["Typhus"].equipmentAliases["Faucheuse d'homme de maître"],
    "Lakrimae"
  );
  assert.equal(
    deathGuard.units["Mortarion"].equipmentAliases["Vent de Pourriture"],
    "Rotwind"
  );

  const aeldari = getFactionCatalogueConfig({}, { id: "aeldari" });
  assert.equal(aeldari.unitAliases?.["Biologus Putréfacteur"],undefined);
  assert.equal(aeldari.units?.["Chenillé Crachepeste"],undefined);
});

test("Death Guard built-in ALN aliases preserve user overrides and unrelated built-ins", () => {
  const config = getFactionCatalogueConfig({
    factions: {
      "death-guard": {
        unitAliases: {
          "Biologus Putréfacteur": "Custom Biologus"
        },
        units: {
          "Biologus Putréfacteur": {
            equipmentAliases: {
              "Pistolet Injector": "Custom injector"
            }
          },
          "Rhino du Chaos": {
            equipmentCountMinimums: {
              "Combi-Bolter de la Peste additionnel": 1
            }
          }
        }
      }
    }
  }, { id: "death-guard" });

  assert.equal(
    config.unitAliases["Biologus Putréfacteur"],
    "Custom Biologus"
  );
  assert.equal(
    config.units["Biologus Putréfacteur"].equipmentAliases["Pistolet Injector"],
    "Custom injector"
  );
  assert.equal(
    config.units["Biologus Putréfacteur"].equipmentAliases["Hyper grenades buboniques"],
    "Hyper blight grenades"
  );
  assert.equal(
    config.units["Essaimeur Répugnant"].equipmentAliases["Bâton corrompu"],
    "Corrupted staff"
  );
  assert.equal(
    config.units["Rhino du Chaos"].equipmentCountMinimums["Combi-Bolter de la Peste additionnel"],
    1
  );
});

test("combined chapter labels create roster-wide candidates and block generic Astartes fallback", async () => {
  const data = {
    title: "Mixed Space Marine chapters",
    faction: "Adeptus Astartes",
    units: [
      {
        name: "Combined chapter card",
        factionKeywords: ["Adeptus Astartes Dark Angels Blood Angels"]
      },
      {
        name: "Generic Astartes unit",
        factionKeywords: ["Adeptus Astartes"]
      }
    ]
  };
  const factions = [
    { id: "dark-angels", name: "Dark Angels", standaloneForce: true },
    { id: "blood-angels", name: "Blood Angels", standaloneForce: true },
    { id: "space-marines", name: "Space Marines", standaloneForce: true }
  ];
  const catalogueLoads = [];

  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    getSupportedFactions: () => factions,
    loadFactionCataloguePack: async name => {
      catalogueLoads.push(name);
      return fakePack(factions.find(item => item.name === name));
    },
    resolveAlnCatalogueUnits: (subset, pack) => {
      if (pack.rootCatalogue.id === "root-dark-angels") {
        return fakeResolver(subset);
      }
      return {
        ready: false,
        resolvedUnits: [],
        reports: subset.units.map(unit => ({
          unit: unit.name,
          matched: false,
          ready: false,
          issues: []
        })),
        issues: []
      };
    }
  });

  assert.equal(result.ready, false);
  assert.equal(result.defaultFaction, null);
  assert.equal(result.reports[0].faction, null);
  assert.equal(result.reports[0].routingMethod, "ambiguous_chapter_keywords");
  assert.deepEqual(result.reports[0].issues[0].candidates.map(item => item.id).sort(), [
    "blood-angels",
    "dark-angels"
  ]);
  assert.equal(result.reports[1].factionId, "dark-angels");
  assert.equal(result.reports[1].routingMethod, "catalogue_signature");
  assert.deepEqual(catalogueLoads.sort(), [
    "Blood Angels",
    "Dark Angels",
    "Space Marines"
  ]);
});


test("base Space Marines ALN aliases are scoped to the generic Astartes root", () => {
  const spaceMarines = getFactionCatalogueConfig({}, { id: "space-marines" });
  assert.equal(spaceMarines.unitAliases["Apothicaire"], "Apothecary");
  assert.equal(
    spaceMarines.unitAliases["Capitaine en Armure Phobos"],
    "Captain in Phobos Armour"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Pistolet bolter Absolvor"],
    "Absolvor Bolt Pistol"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Pistolet Reductor"],
    "Reductor pistol"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Carabine bolter Instigator"],
    "Instigator bolt carbine"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Dôme-bouclier"],
    "Shield Dome"
  );
  assert.equal(
    spaceMarines.unitAliases["Doyen en armure Terminator"],
    "Ancient in Terminator Armour"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Bolter Tempête"],
    "Storm Bolter"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Arme énergétique de maître"],
    "Master-crafted power weapon"
  );
  assert.equal(
    spaceMarines.equipmentAliases["Bordée Grêle d'Acier Céleste"],
    "Ironhail skytalon array"
  );
  assert.equal(
    spaceMarines.unitAliases["Escouade Eliminator"],
    "Eliminator Squad"
  );
  assert.equal(
    spaceMarines.unitAliases["Escouade Eradicator avec fusils fuseurs"],
    "Eradicator Squad with melta rifles"
  );
  assert.equal(
    spaceMarines.units["Escouade Eliminator"].unitEquipmentCountsIncludeNamedModels,
    true
  );
  assert.equal(
    spaceMarines.units["Escouade Eradicator avec fusils fuseurs"].unitEquipmentCountsIncludeNamedModels,
    true
  );
  assert.equal(
    spaceMarines.units["Escouade Eliminator"].modelAliases["Sergent Eliminator"],
    "Eliminator Sergeant"
  );
  assert.equal(
    spaceMarines.units["Escouade Eliminator"].modelAliases["Escouade Eliminator"],
    "Eliminator"
  );
  assert.equal(
    spaceMarines.units["Escouade Eliminator"].equipmentAliases["Arquebuse laser"],
    "Las Fusil"
  );
  assert.equal(
    spaceMarines.units["Escouade Eradicator avec fusils fuseurs"].modelAliases["Sergent Eradicator"],
    "Eradicator Sergeant"
  );
  assert.equal(
    spaceMarines.units["Escouade Eradicator avec fusils fuseurs"].modelAliases["Escouade Eradicator avec fusils fuseurs"],
    "Eradicator"
  );
  assert.equal(
    spaceMarines.units["Escouade Eradicator avec fusils fuseurs"].equipmentAliases["Fusil fuseur"],
    "Melta rifle"
  );
  assert.equal(
    spaceMarines.units["Escouade Eradicator avec fusils fuseurs"].equipmentAliases["Multi-fuseur"],
    "Multi-melta"
  );

  const deathwatch = getFactionCatalogueConfig({}, { id: "deathwatch" });
  assert.equal(deathwatch.unitAliases["Apothicaire"], undefined);
  assert.equal(
    deathwatch.equipmentAliases["Pistolet Reductor"],
    undefined
  );
  assert.equal(
    deathwatch.unitAliases["Doyen en armure Terminator"],
    undefined
  );
  assert.equal(
    deathwatch.equipmentAliases["Bordée Grêle d'Acier Céleste"],
    undefined
  );
  assert.equal(deathwatch.unitAliases["Escouade Eliminator"], undefined);
  assert.equal(deathwatch.units["Escouade Eliminator"], undefined);
  assert.equal(
    deathwatch.units["Escouade Eradicator avec fusils fuseurs"],
    undefined
  );

  const blackTemplars = getFactionCatalogueConfig({}, { id: "black-templars" });
  assert.equal(blackTemplars.unitAliases["Apothicaire"], undefined);
  assert.equal(
    blackTemplars.unitAliases["Doyen en armure Terminator"],
    undefined
  );
  assert.equal(blackTemplars.unitAliases["Escouade Eliminator"], undefined);
  assert.equal(blackTemplars.units["Escouade Eradicator avec fusils fuseurs"], undefined);
});


test("a generic Space Marines list title keeps unchaptered Astartes cards out of a Deathwatch ally root", async () => {
  const data = {
    title: "Space Marines : 2000 par Plopbaku",
    faction: "Non spécifiée",
    units: [
      { name: "Apothicaire", factionKeywords: ["Adeptus Astartes"] },
      { name: "Capitaine en Armure Phobos", factionKeywords: ["Adeptus Astartes"] },
      { name: "Impulsor", factionKeywords: ["Adeptus Astartes"] },
      {
        name: "[DW] Escouade Terminator de la Deathwatch (5)",
        factionKeywords: ["Adeptus Astartes", "Deathwatch"]
      },
      {
        name: "[DW] Escouade Terminator de la Deathwatch (5)",
        factionKeywords: ["Adeptus Astartes", "Deathwatch"]
      }
    ]
  };
  const loadedFactions = [];
  const configs = new Map();
  const factions = {
    "Space Marines": { id: "space-marines", name: "Space Marines" },
    "Deathwatch": { id: "deathwatch", name: "Deathwatch" }
  };

  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async name => {
      const faction = factions[name];
      assert.ok(faction, "Unexpected faction catalogue request: " + name);
      loadedFactions.push(faction.id);
      return fakePack(faction);
    },
    resolveAlnCatalogueUnits: (subset, pack, config) => {
      configs.set(pack.rootCatalogue.name, config);
      return fakeResolver(subset);
    }
  });

  assert.equal(result.ready, true);
  assert.deepEqual(loadedFactions, ["space-marines", "deathwatch"]);
  assert.deepEqual(
    result.reports.map(report => report.factionId),
    ["space-marines", "space-marines", "space-marines", "deathwatch", "deathwatch"]
  );
  assert.equal(
    configs.get("Space Marines").unitAliases["Apothicaire"],
    "Apothecary"
  );
  assert.equal(
    configs.get("Deathwatch").unitAliases["Apothicaire"],
    undefined
  );
});
