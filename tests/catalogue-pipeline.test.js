const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { matchModelEquipmentOptions } = require("../catalogue-resolver");

function makePack(options = {}) {
  const rootName = options.rootName || "Example Faction";
  const entryName = options.entryName || "Example Hero";
  return {
    rootCatalogue: {
      id: "root-cat",
      name: rootName,
      entryLinks: [{
        id: "hero-link",
        name: entryName,
        targetId: "hero-entry"
      }]
    },
    catalogues: [{
      sharedSelectionEntries: [{
        id: "hero-entry",
        name: entryName,
        type: "model",
        profiles: [],
        selectionEntries: options.enhancementOptions || [],
        selectionEntryGroups: [],
        entryLinks: []
      }]
    }],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
}

function makeUnit(overrides = {}) {
  return {
    name: "Example Hero",
    sourceName: "Example Hero",
    models: 1,
    modelBreakdown: [{
      name: "Example Hero",
      count: 1,
      stats: { M: "6", T: "4", SV: "3+", W: "5", LD: "6+", OC: "1" }
    }],
    weapons: [],
    equipmentItems: [],
    modelEquipment: [],
    enhancements: [],
    points: 100,
    isWarlord: false,
    ...overrides
  };
}

test("generic ALN pipeline resolves a matching catalogue model without faction-specific mappings", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit()] },
    makePack()
  );
  assert.equal(result.ready, true);
  assert.equal(result.issues.length, 0);
  assert.equal(result.resolvedUnits.length, 1);
  assert.equal(result.reports[0].catalogueUnitName, "Example Hero");
  assert.deepEqual(result.reports[0].models, [{
    name: "Example Hero",
    count: 1,
    equipment: []
  }]);
});

test("generic ALN pipeline applies built-in French aliases for a recognized faction root", () => {
  const pack = makePack({
    rootName: "Imperium - Adeptus Custodes",
    entryName: "Allarus Custodians"
  });
  const result = resolveAlnCatalogueUnits(
    {
      units: [makeUnit({
        name: "Custodiens Allarus",
        sourceName: "Custodiens Allarus",
        modelBreakdown: [{
          name: "Allarus Custodians",
          count: 1,
          stats: { M: "5", T: "7", SV: "2+", W: "4", LD: "6+", OC: "2" }
        }]
      })]
    },
    pack
  );

  assert.equal(result.ready, true);
  assert.equal(result.issues.length, 0);
  assert.equal(result.reports[0].catalogueUnitName, "Allarus Custodians");
});

test("explicit unit aliases override a built-in faction alias", () => {
  const pack = makePack({
    rootName: "Imperium - Adeptus Custodes",
    entryName: "Allarus Custodians"
  });
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({
      name: "Custodiens Allarus",
      sourceName: "Custodiens Allarus"
    })] },
    pack,
    { unitAliases: { "Custodiens Allarus": "Missing Explicit Target" } }
  );

  assert.equal(result.ready, false);
  assert.equal(result.reports[0].catalogueUnitName, "Missing Explicit Target");
  assert.equal(result.issues[0].code, "unit_not_found");
});

test("generic ALN pipeline supports explicit unit-name aliases", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ name: "Héros d'exemple", sourceName: "Héros d'exemple" })] },
    makePack(),
    { unitAliases: { "Héros d'exemple": "Example Hero" } }
  );
  assert.equal(result.ready, true);
  assert.equal(result.reports[0].catalogueUnitName, "Example Hero");
});

test("generic ALN pipeline blocks unknown units instead of inventing catalogue IDs", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({
      name: "Unknown Unit",
      sourceName: "Unknown Unit",
      modelBreakdown: [{ name: "Unknown Unit", count: 1, stats: null }]
    })] },
    makePack()
  );
  assert.equal(result.ready, false);
  assert.equal(result.resolvedUnits.length, 0);
  assert.equal(result.issues[0].code, "unit_not_found");
});

test("generic ALN pipeline resolves enhancements separately from ordinary equipment", () => {
  const pack = makePack();
  const hero = pack.catalogues[0].sharedSelectionEntries[0];
  hero.entryLinks = [{
    id:"enhancements-link",
    name:"Enhancements",
    targetId:"enhancement-group",
    type:"selectionEntryGroup"
  }];
  pack.catalogues[0].sharedSelectionEntryGroups = [{
    id:"enhancement-group",
    name:"Enhancements",
    defaultSelectionEntryId:"none-choice",
    constraints:[{field:"selections",scope:"parent",type:"max",value:1}],
    selectionEntries:[{
      id:"none-choice",
      name:"None",
      type:"upgrade",
      profiles:[],
      selectionEntries:[],
      selectionEntryGroups:[],
      entryLinks:[],
      constraints:[]
    },{
      id:"enhancement-id",
      name:"Example Enhancement",
      type:"upgrade",
      profiles:[],
      selectionEntries:[],
      selectionEntryGroups:[],
      entryLinks:[],
      constraints:[]
    },{
      id:"other-enhancement-id",
      name:"Other Enhancement",
      type:"upgrade",
      profiles:[],
      selectionEntries:[],
      selectionEntryGroups:[],
      entryLinks:[],
      constraints:[]
    }],
    selectionEntryGroups:[],
    entryLinks:[]
  }];
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ enhancements: ["Amélioration exemple"] })] },
    pack,
    { enhancementAliases: { "Amélioration exemple": "Example Enhancement" } }
  );

  assert.equal(result.ready, true);
  assert.equal(result.issues.length, 0);

  const multiModelEnhancement = resolveAlnCatalogueUnits({
    units:[makeUnit({
      models:2,
      modelBreakdown:[{
        name:"Example Hero",
        count:2,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      enhancements:["Amélioration exemple"]
    })]
  },pack,{
    enhancementAliases:{"Amélioration exemple":"Example Enhancement"}
  });
  assert.equal(multiModelEnhancement.ready,true);
  assert.deepEqual(
    multiModelEnhancement.resolvedUnits[0].loadout.unresolvedEnhancements,
    ["Amélioration exemple"]
  );
  assert.equal(
    multiModelEnhancement.reports[0].warnings.some(warning =>
      warning.code === "ambiguous_enhancement" &&
      warning.candidateModels.some(name => name.includes("physical owner not identified"))
    ),
    true
  );

  assert.deepEqual(
    result.resolvedUnits[0].loadout.models[0].selectedOptionIds,
    ["hero-link::hero-entry::enhancements-link::enhancement-id"]
  );
  assert.deepEqual(result.reports[0].models[0].equipment, [{
    entryId: "hero-link::hero-entry::enhancements-link::enhancement-id",
    name: "Example Enhancement",
    count: 1
  }]);
  assert.deepEqual(
    result.resolvedUnits[0].loadout.models[0].model.directOptions,
    []
  );

  const conflictingEnhancement = resolveAlnCatalogueUnits({
    units:[makeUnit({
      equipmentItems:[{name:"Other Enhancement",count:1}],
      enhancements:["Amélioration exemple"]
    })]
  },pack,{
    enhancementAliases:{"Amélioration exemple":"Example Enhancement"}
  });
  assert.equal(conflictingEnhancement.ready,false);
  assert.ok(conflictingEnhancement.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(item => item.name === "Other Enhancement")
  ));
  assert.deepEqual(
    conflictingEnhancement.reports[0].models[0].equipment.map(item => item.name),
    ["Example Enhancement"]
  );

  const unitPack = {
    rootCatalogue:{
      id:"unit-root",
      name:"Example Faction",
      entryLinks:[{id:"unit-link",name:"Example Unit",targetId:"unit-entry",type:"selectionEntry"}]
    },
    catalogues:[{
      sharedSelectionEntries:[{
        id:"unit-entry",
        name:"Example Unit",
        type:"unit",
        profiles:[],
        selectionEntries:[{
          id:"unit-model",
          name:"Example Hero",
          type:"model",
          profiles:[{typeName:"Unit",characteristics:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}}],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[]
        }],
        selectionEntryGroups:[],
        entryLinks:[{
          id:"unit-upgrades-link",
          name:"Unit Upgrades",
          targetId:"unit-upgrade-group",
          type:"selectionEntryGroup"
        }]
      }],
      sharedSelectionEntryGroups:[{
        id:"unit-upgrade-group",
        name:"Unit Upgrades",
        constraints:[{field:"selections",scope:"parent",type:"max",value:2}],
        selectionEntries:[{
          id:"unit-upgrade",
          name:"Unit Upgrade",
          type:"upgrade",
          profiles:[],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[],
          constraints:[]
        },{
          id:"unit-enhancement",
          name:"Unit Enhancement",
          type:"upgrade",
          profiles:[],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[],
          constraints:[]
        }],
        selectionEntryGroups:[],
        entryLinks:[]
      }]
    }],
    gameSystem:{id:"sys-352e-adc2-7639-d610"}
  };
  const unitResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[{name:"Option française",count:1}],
      enhancements:["Amélioration unité"]
    })]
  },unitPack,{
    equipmentAliases:{"Option française":"Unit Upgrade"},
    enhancementAliases:{"Amélioration unité":"Unit Enhancement"}
  });
  assert.equal(unitResult.ready,true,JSON.stringify(unitResult.issues));
  assert.deepEqual(unitResult.reports[0].unitEquipment,[
    {
      entryId:"unit-link::unit-entry::unit-upgrades-link::unit-upgrade",
      name:"Unit Upgrade",
      count:1
    },
    {
      entryId:"unit-link::unit-entry::unit-upgrades-link::unit-enhancement",
      name:"Unit Enhancement",
      count:1
    }
  ]);

  const brokenRequiredPack = {
    ...unitPack,
    catalogues:unitPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:(catalogue.sharedSelectionEntries || []).map(entry =>
        entry.id !== "unit-entry" ? entry : {
          ...entry,
          entryLinks:[],
          selectionEntryGroups:[{
            id:"required-unit-upgrade-group",
            name:"Required unit upgrade",
            constraints:[{
              field:"selections",
              scope:"parent",
              type:"min",
              value:1
            }],
            selectionEntries:[],
            selectionEntryGroups:[],
            entryLinks:[]
          }]
        }
      )
    }))
  };
  const brokenRequiredResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },brokenRequiredPack);
  assert.equal(brokenRequiredResult.ready,false);
  assert.ok(brokenRequiredResult.issues.some(issue =>
    issue.code === "unit_level_catalogue_constraints_or_warnings" &&
    issue.details.some(warning => warning.includes("Required unit upgrade"))
  ));

  const unitEntryScopePack = {
    ...unitPack,
    catalogues:unitPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:(catalogue.sharedSelectionEntries || []).map(entry =>
        entry.id !== "unit-entry" ? entry : {
          ...entry,
          constraints:[{
            field:"selections",
            scope:"unit",
            type:"max",
            value:0
          }]
        }
      )
    }))
  };
  const unitEntryScopeResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[{name:"Option française",count:1}],
      enhancements:["Amélioration unité"]
    })]
  },unitEntryScopePack,{
    equipmentAliases:{"Option française":"Unit Upgrade"},
    enhancementAliases:{"Amélioration unité":"Unit Enhancement"}
  });
  assert.equal(unitEntryScopeResult.ready,false);
  assert.ok(unitEntryScopeResult.issues.some(issue =>
    issue.code === "unit_level_catalogue_constraints_or_warnings" &&
    issue.details.some(warning =>
      warning.includes("unit equipment constraint max 0") &&
      warning.includes("Example Unit")
    )
  ));

  const linkedModelPack = {
    ...unitPack,
    rootCatalogue:{
      ...unitPack.rootCatalogue,
      entryLinks:[{
        id:"unit-link",
        name:"Example Unit",
        targetId:"unit-entry",
        type:"selectionEntry"
      }]
    },
    catalogues:unitPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:[
        ...(catalogue.sharedSelectionEntries || []).map(entry =>
          entry.id !== "unit-entry" ? entry : {
            ...entry,
            selectionEntries:[],
            selectionEntryGroups:[],
            entryLinks:[{
              id:"linked-models-link",
              name:"Models",
              targetId:"linked-models-group",
              type:"selectionEntryGroup"
            }]
          }
        ),
        {
          id:"linked-unit-model",
          name:"Example Hero",
          type:"model",
          profiles:[{
            typeName:"Unit",
            characteristics:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
          }],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[]
        }
      ],
      sharedSelectionEntryGroups:[
        ...(catalogue.sharedSelectionEntryGroups || []),
        {
          id:"linked-models-group",
          name:"Models",
          constraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[{
            id:"linked-model-entry-link",
            name:"Example Hero",
            targetId:"linked-unit-model",
            type:"selectionEntry"
          }]
        }
      ]
    }))
  };
  const linkedModelResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },linkedModelPack);
  assert.equal(linkedModelResult.ready,true,JSON.stringify(linkedModelResult.issues));
  assert.deepEqual(linkedModelResult.reports[0].models.map(model=>[
    model.name,
    model.count
  ]),[["Example Hero",1]]);
  assert.equal(
    linkedModelResult.resolvedUnits[0].loadout.models[0].model.entryId,
    "unit-link::unit-entry::linked-models-link::linked-models-group::linked-model-entry-link::linked-unit-model"
  );

  const brokenGroupLinkPack = {
    ...linkedModelPack,
    catalogues:linkedModelPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntryGroups:(catalogue.sharedSelectionEntryGroups || []).map(group =>
        group.id !== "linked-models-group" ? group : {
          ...group,
          entryLinks:(group.entryLinks || []).map(link => ({
            ...link,
            constraints:[{
              field:"selections",
              scope:"parent",
              type:"min",
              value:2
            }]
          }))
        }
      )
    }))
  };
  const brokenGroupLinkResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      models:1,
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },brokenGroupLinkPack);
  assert.equal(brokenGroupLinkResult.ready,false);
  assert.ok(brokenGroupLinkResult.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(warning => warning.includes("model selection constraint min 2"))
  ));

  const directLinkedModelPack = {
    ...unitPack,
    rootCatalogue:{
      ...unitPack.rootCatalogue,
      entryLinks:[{
        id:"unit-link",
        name:"Example Unit",
        targetId:"unit-entry",
        type:"selectionEntry"
      }]
    },
    catalogues:unitPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:[
        ...(catalogue.sharedSelectionEntries || []).map(entry =>
          entry.id !== "unit-entry" ? entry : {
            ...entry,
            selectionEntries:[],
            selectionEntryGroups:[],
            entryLinks:[{
              id:"direct-model-link",
              name:"Example Hero",
              targetId:"direct-linked-model",
              type:"selectionEntry"
            }]
          }
        ),
        {
          id:"direct-linked-model",
          name:"Example Hero",
          type:"model",
          profiles:[{
            typeName:"Unit",
            characteristics:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
          }],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[]
        }
      ]
    }))
  };
  const directLinkedModelResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },directLinkedModelPack);
  assert.equal(directLinkedModelResult.ready,true,JSON.stringify(directLinkedModelResult.issues));
  assert.equal(
    directLinkedModelResult.resolvedUnits[0].loadout.models[0].model.entryId,
    "unit-link::unit-entry::direct-model-link::direct-linked-model"
  );

  const brokenDirectLinkPack = {
    ...directLinkedModelPack,
    catalogues:directLinkedModelPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:(catalogue.sharedSelectionEntries || []).map(entry =>
        entry.id !== "unit-entry" ? entry : {
          ...entry,
          entryLinks:(entry.entryLinks || []).map(link => ({
            ...link,
            constraints:[{
              field:"selections",
              scope:"parent",
              type:"min",
              value:2
            }]
          }))
        }
      )
    }))
  };
  const brokenDirectLinkResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      models:1,
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },brokenDirectLinkPack);
  assert.equal(brokenDirectLinkResult.ready,false);
  assert.ok(brokenDirectLinkResult.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(warning => warning.includes("model selection constraint min 2"))
  ));

  const constrainedModelPack = {
    ...unitPack,
    catalogues:unitPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:(catalogue.sharedSelectionEntries || []).map(entry =>
        entry.id !== "unit-entry" ? entry : {
          ...entry,
          selectionEntries:(entry.selectionEntries || []).map(model =>
            model.id !== "unit-model" ? model : {
              ...model,
              constraints:[{
                field:"selections",
                scope:"parent",
                type:"min",
                value:2
              },{
                field:"selections",
                scope:"parent",
                type:"max",
                value:2
              }]
            }
          )
        }
      )
    }))
  };
  const constrainedModelResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      models:1,
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },constrainedModelPack);
  assert.equal(constrainedModelResult.ready,false);
  assert.ok(constrainedModelResult.issues.some(issue =>
    issue.code === "catalogue_constraints_or_warnings" &&
    issue.details.some(warning => warning.includes("model selection constraint min 2"))
  ));

  const constrainedUnitPack = {
    ...unitPack,
    catalogues:unitPack.catalogues.map(catalogue => ({
      ...catalogue,
      sharedSelectionEntries:(catalogue.sharedSelectionEntries || []).map(entry =>
        entry.id !== "unit-entry" ? entry : {
          ...entry,
          constraints:[{
            field:"selections",
            scope:"parent",
            type:"min",
            value:2
          }]
        }
      )
    }))
  };
  const constrainedUnitResult = resolveAlnCatalogueUnits({
    units:[makeUnit({
      name:"Example Unit",
      sourceName:"Example Unit",
      models:1,
      modelBreakdown:[{
        name:"Example Hero",
        count:1,
        stats:{M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      equipmentItems:[],
      enhancements:[]
    })]
  },constrainedUnitPack);
  assert.equal(constrainedUnitResult.ready,false);
  assert.ok(constrainedUnitResult.issues.some(issue =>
    issue.code === "unit_level_catalogue_constraints_or_warnings" &&
    issue.details.some(warning => warning.includes("model selection constraint min 2"))
  ));
});

test("generic ALN pipeline preserves an enhancement absent from the model catalogue as a note", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ enhancements: ["Unknown Enhancement"] })] },
    makePack()
  );
  assert.equal(result.ready, true);
  assert.equal(result.resolvedUnits.length, 1);
  assert.deepEqual(result.resolvedUnits[0].loadout.unresolvedEnhancements, ["Unknown Enhancement"]);
  assert.deepEqual(result.reports[0].enhancements.preservedAsNotes, ["Unknown Enhancement"]);
  assert.equal(result.reports[0].warnings.some(issue => issue.code === "unmatched_enhancement"), true);
});

test("generic ALN pipeline preserves ambiguous enhancements as notes without blocking model import", () => {
  const pack = makePack({
    enhancementOptions: [
      { id: "enhancement-a", name: "Example Enhancement", type: "upgrade" },
      { id: "enhancement-b", name: "Example Enhancement", type: "upgrade" }
    ]
  });
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ enhancements: ["Example Enhancement"] })] },
    pack
  );
  assert.equal(result.ready, true);
  assert.deepEqual(result.resolvedUnits[0].loadout.unresolvedEnhancements, ["Example Enhancement"]);
  assert.equal(result.reports[0].warnings.some(issue => issue.code === "ambiguous_enhancement"), true);
});


test("equipment resolver prefers a unique standalone option over the same linked item inside a composite option", () => {
  const model = {
    directOptions: [],
    selectionGroups: [{
      name: "Wargear 3",
      options: [
        {
          name: "Boltgun",
          entryId: "composite-boltgun",
          parentOptionName: "Boltgun, Icon of Despair (Aura)",
          parentOptionId: "composite-option"
        },
        {
          name: "Boltgun",
          entryId: "standalone-boltgun",
          parentOptionName: "Boltgun",
          parentOptionId: "standalone-option"
        }
      ],
      selectionGroups: []
    }]
  };
  const result = matchModelEquipmentOptions(
    model,
    [{ name: "Plague Boltgun", count: 4 }],
    { "Plague Boltgun": "Boltgun" }
  );
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].option.entryId, "standalone-boltgun");
  assert.deepEqual(result.unmatched, []);
  assert.deepEqual(result.ambiguous, []);
});

test("equipment resolver keeps duplicate standalone parent options ambiguous", () => {
  const model = {
    directOptions: [],
    selectionGroups: [{
      options: [
        { name: "Boltgun", entryId: "boltgun-a", parentOptionName: "Boltgun" },
        { name: "Boltgun", entryId: "boltgun-b", parentOptionName: "Boltgun" }
      ],
      selectionGroups: []
    }]
  };
  const result = matchModelEquipmentOptions(
    model,
    [{ name: "Plague Boltgun", count: 4 }],
    { "Plague Boltgun": "Boltgun" }
  );
  assert.equal(result.matches.length, 0);
  assert.equal(result.ambiguous.length, 1);
});


test("equipment resolver distributes an exact repeated composite choice across mandatory groups", () => {
  const makeGroup = (groupId, parentId, gatlingId, flamerId) => ({
    name: groupId,
    entryGroupId: groupId,
    constraints: [
      { field: "selections", scope: "parent", type: "min", value: 1 },
      { field: "selections", scope: "parent", type: "max", value: 1 }
    ],
    options: [
      {
        name: "Despoiler gatling cannon",
        entryId: gatlingId,
        entryGroupId: groupId,
        parentOptionName: "Despoiler gatling cannon, Heavy darkflamer",
        parentOptionId: parentId,
        linkConstraints: [
          { field: "selections", scope: "parent", type: "min", value: 1 },
          { field: "selections", scope: "parent", type: "max", value: 1 }
        ]
      },
      {
        name: "Heavy darkflamer",
        entryId: flamerId,
        entryGroupId: groupId,
        parentOptionName: "Despoiler gatling cannon, Heavy darkflamer",
        parentOptionId: parentId,
        linkConstraints: [
          { field: "selections", scope: "parent", type: "min", value: 1 },
          { field: "selections", scope: "parent", type: "max", value: 1 }
        ]
      }
    ],
    selectionGroups: []
  });
  const model = {
    directOptions: [],
    selectionGroups: [
      makeGroup("wargear-3", "gatling-bundle-3", "gatling-3", "flamer-3"),
      makeGroup("wargear-4", "gatling-bundle-4", "gatling-4", "flamer-4")
    ]
  };

  const result = matchModelEquipmentOptions(
    model,
    [{ name: "Canon gatling Pillard", count: 2 }],
    { "Canon gatling Pillard": "Despoiler gatling cannon" }
  );

  assert.deepEqual(result.ambiguous, []);
  assert.deepEqual(result.unmatched, []);
  assert.deepEqual(result.selectedOptionCounts, {
    "gatling-3": 1,
    "gatling-4": 1,
    "flamer-3": 1,
    "flamer-4": 1
  });
  assert.equal(result.matches.length, 4);
  assert.equal(result.matches.filter(match =>
    match.option.name === "Despoiler gatling cannon"
  ).length, 2);
  assert.equal(result.matches.filter(match =>
    match.option.name === "Heavy darkflamer" && match.inferredFromCompositeParent
  ).length, 2);
});


test("resolver splits mixed exclusive Plague Marine wargear into per-loadout model groups", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model = {
    name: "Plague Marine",
    entryId: "plague-link::plague-unit::models::plague-marine",
    from: "group",
    entryGroupId: "plague-link::plague-unit::models",
    group: "Models",
    entryGroupConstraints: [],
    profiles: [],
    directOptions: [],
    constraints: [],
    selectionGroups: [
      {
        id: "wargear-3",
        name: "Wargear 3",
        entryGroupId: "wargear-3",
        constraints: [{ field: "selections", scope: "parent", type: "max", value: 1 }],
        options: [
          { name: "Boltgun", entryId: "boltgun-option", from: "group", entryGroupId: "wargear-3", group: "Wargear 3" },
          { name: "Blight launcher", entryId: "blight-launcher-option", from: "group", entryGroupId: "wargear-3", group: "Wargear 3" }
        ],
        selectionGroups: []
      },
      {
        id: "wargear-2",
        name: "Wargear 2",
        entryGroupId: "wargear-2",
        constraints: [{ field: "selections", scope: "parent", type: "max", value: 1 }],
        options: [
          { name: "Plague knives", entryId: "plague-knives-option", from: "group", entryGroupId: "wargear-2", group: "Wargear 2" }
        ],
        selectionGroups: []
      }
    ]
  };
  const loadout = resolveAlnModelLoadout([model], {
    name: "Plague Marines",
    models: 4,
    modelBreakdown: [{ name: "Plague Marine", count: 4 }],
    equipmentItems: [
      { name: "Plague Boltgun", count: 3 },
      { name: "Blight launcher", count: 1 },
      { name: "Plague knife", count: 4 }
    ],
    modelEquipment: []
  }, {
    equipmentAliases: {
      "Plague Boltgun": "Boltgun",
      "Plague knife": "Plague knives"
    }
  });

  assert.equal(loadout.ready, true);
  assert.deepEqual(loadout.warnings, []);
  assert.deepEqual(loadout.models.map(record => ({
    name: record.model.name,
    count: record.number,
    options: record.selectedOptionCounts
  })), [
    {
      name: "Plague Marine",
      count: 3,
      options: { "boltgun-option": 3, "plague-knives-option": 3 }
    },
    {
      name: "Plague Marine",
      count: 1,
      options: { "blight-launcher-option": 1, "plague-knives-option": 1 }
    }
  ]);
});


test("Deathshroud Terminators resolve Champion double-gauntlet composite wargear and two regular Terminators", () => {
  const champ = {
    name: "Deathshroud Champion",
    entryId: "deathshroud-link::deathshroud-unit::models::champion",
    from: "group",
    entryGroupId: "deathshroud-models",
    group: "Models",
    entryGroupConstraints: [
      { field: "selections", scope: "parent", type: "min", value: 3 },
      { field: "selections", scope: "parent", type: "max", value: 6 }
    ],
    profiles: [],
    categoryLinks: [],
    constraints: [],
    directOptions: [],
    selectionGroups: [
      {
        id: "champ-wargear-1",
        name: "Wargear 1",
        constraints: [
          { field: "selections", scope: "parent", type: "min", value: 1 },
          { field: "selections", scope: "parent", type: "max", value: 1 }
        ],
        options: [{
          name: "Icon of Despair (Aura)",
          entryId: "champ-icon",
          entryGroupId: "champ-wargear-1",
          parentOptionName: "Icon of Despair (Aura)",
          parentOptionId: "champ-icon-parent",
          linkConstraints: [
            { field: "selections", scope: "parent", type: "min", value: 1 },
            { field: "selections", scope: "parent", type: "max", value: 1 }
          ]
        }],
        selectionGroups: []
      },
      {
        id: "champ-wargear-2",
        name: "Wargear 2",
        constraints: [
          { field: "selections", scope: "parent", type: "min", value: 1 },
          { field: "selections", scope: "parent", type: "max", value: 1 }
        ],
        options: [
          {
            name: "Manreaper",
            entryId: "champ-manreaper-one",
            entryGroupId: "champ-wargear-2",
            parentOptionName: "Manreaper, Plaguespurt gauntlet",
            parentOptionId: "champ-one-gauntlet-choice",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 1 },
              { field: "selections", scope: "parent", type: "max", value: 1 }
            ]
          },
          {
            name: "Plaguespurt gauntlet",
            entryId: "champ-gauntlet-one",
            entryGroupId: "champ-wargear-2",
            parentOptionName: "Manreaper, Plaguespurt gauntlet",
            parentOptionId: "champ-one-gauntlet-choice",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 1 },
              { field: "selections", scope: "parent", type: "max", value: 1 }
            ]
          },
          {
            name: "Manreaper",
            entryId: "champ-manreaper-two",
            entryGroupId: "champ-wargear-2",
            parentOptionName: "Manreaper, 2x Plaguespurt gauntlet",
            parentOptionId: "champ-two-gauntlets-choice",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 1 },
              { field: "selections", scope: "parent", type: "max", value: 1 }
            ]
          },
          {
            name: "Plaguespurt gauntlet",
            entryId: "champ-gauntlet-two",
            entryGroupId: "champ-wargear-2",
            parentOptionName: "Manreaper, 2x Plaguespurt gauntlet",
            parentOptionId: "champ-two-gauntlets-choice",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 2 },
              { field: "selections", scope: "parent", type: "max", value: 2 }
            ]
          }
        ],
        selectionGroups: []
      }
    ]
  };

  const terminator = {
    name: "Deathshroud Terminator",
    entryId: "deathshroud-link::deathshroud-unit::models::terminator",
    from: "group",
    entryGroupId: "deathshroud-models",
    group: "Models",
    entryGroupConstraints: champ.entryGroupConstraints,
    profiles: [],
    categoryLinks: [],
    constraints: [],
    directOptions: [],
    selectionGroups: [{
      id: "terminator-wargear",
      name: "Wargear 3",
      constraints: [
        { field: "selections", scope: "parent", type: "min", value: 1 },
        { field: "selections", scope: "parent", type: "max", value: 1 }
      ],
      options: [
        {
          name: "Manreaper",
          entryId: "terminator-manreaper",
          entryGroupId: "terminator-wargear",
          parentOptionName: "Manreaper, Plaguespurt gauntlet",
          parentOptionId: "terminator-standard-choice",
          linkConstraints: [
            { field: "selections", scope: "parent", type: "min", value: 1 },
            { field: "selections", scope: "parent", type: "max", value: 1 }
          ]
        },
        {
          name: "Plaguespurt gauntlet",
          entryId: "terminator-gauntlet",
          entryGroupId: "terminator-wargear",
          parentOptionName: "Manreaper, Plaguespurt gauntlet",
          parentOptionId: "terminator-standard-choice",
          linkConstraints: [
            { field: "selections", scope: "parent", type: "min", value: 1 },
            { field: "selections", scope: "parent", type: "max", value: 1 }
          ]
        }
      ],
      selectionGroups: []
    }]
  };

  const unitEntry = {
    id: "deathshroud-unit",
    name: "Deathshroud Terminators",
    type: "unit",
    profiles: [],
    categoryLinks: [],
    selectionEntries: [],
    selectionEntryGroups: [{
      id: "deathshroud-models",
      name: "Models",
      constraints: [
        { field: "selections", scope: "parent", type: "min", value: 3 },
        { field: "selections", scope: "parent", type: "max", value: 6 }
      ],
      selectionEntries: [],
      selectionEntryGroups: []
    }]
  };
  const pack = {
    rootCatalogue: {
      id: "death-guard-root",
      name: "Chaos - Death Guard",
      entryLinks: [{
        id: "deathshroud-link",
        name: "Deathshroud Terminators",
        targetId: "deathshroud-unit"
      }]
    },
    catalogues: [{
      sharedSelectionEntries: [unitEntry],
      selectionEntries: []
    }],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
  // Resolve the actual unit entry and then supply the catalogue model tree as
  // a parsed pack would, keeping this regression focused on equipment mapping.
  const data = {
    units: [{
      name: "Terminators du Linceul",
      sourceName: "Terminators du Linceul",
      models: 3,
      points: 160,
      modelBreakdown: [
        { name: "Champion du Linceul", count: 1 },
        { name: "Terminators du Linceul", count: 2 }
      ],
      equipmentItems: [
        { name: "Gantelet Gicle-peste", count: 2 },
        { name: "Faucheuse d'Hommes", count: 2 }
      ],
      modelEquipment: [{
        modelName: "Champion du Linceul",
        items: [
          { name: "Gantelet Gicle-peste", count: 1 },
          { name: "Gantelet Gicle-peste supplémentaire", count: 1 },
          { name: "Faucheuse d'Hommes", count: 1 },
          { name: "Icône du Désespoir (Aura)", count: 1 }
        ]
      }],
      weapons: [],
      abilities: ["Garde Silencieuse", "La Mort Approche", "Bienfait de Nurgle (Aura)", "Frappe en Profondeur"],
      enhancements: [],
      isWarlord: false
    }]
  };
  // The models are returned by resolveModelEntries in the production path.
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const original = pack.catalogues[0].sharedSelectionEntries;
  unitEntry.selectionEntryGroups[0].selectionEntries = [];
  pack.catalogues[0].sharedSelectionEntries[0] = {
    ...unitEntry,
    selectionEntryGroups: [{
      ...unitEntry.selectionEntryGroups[0],
      selectionEntries: [],
      // Inject the exact resolved model records that the XML resolver would
      // return for these two catalogue entries.
      selectionEntryGroups: []
    }]
  };
  const resolvedEntry = resolveTopLevelEntry(pack.rootCatalogue,pack.catalogues,"Deathshroud Terminators");
  assert.ok(resolvedEntry);
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
  const customPack = {
    ...pack,
    catalogues: [{
      sharedSelectionEntries: [{
        ...unitEntry,
        selectionEntryGroups: [{
          id: "deathshroud-models",
          name: "Models",
          constraints: champ.entryGroupConstraints,
          selectionEntries: [],
          selectionEntryGroups: []
        }]
      }]
    }]
  };
  const resolution = resolveAlnModelLoadout([champ,terminator],data.units[0],{
    modelAliases: {
      "Champion du Linceul": "Deathshroud Champion",
      "Terminators du Linceul": "Deathshroud Terminator"
    },
    equipmentAliases: {
      "Gantelet Gicle-peste": "Plaguespurt gauntlet",
      "Gantelet Gicle-peste supplémentaire": "Plaguespurt gauntlet",
      "Faucheuse d'Hommes": "Manreaper",
      "Icône du Désespoir (Aura)": "Icon of Despair (Aura)"
    }
  });
  assert.equal(resolution.ready,true,JSON.stringify(resolution,null,2));
  assert.deepEqual(resolution.warnings,[]);
  assert.deepEqual(resolution.models.map(record => ({
    name:record.model.name,
    count:record.number,
    options:record.selectedOptionCounts
  })),[
    {
      name:"Deathshroud Champion",
      count:1,
      options:{
        "champ-icon":1,
        "champ-manreaper-two":1,
        "champ-gauntlet-two":2
      }
    },
    {
      name:"Deathshroud Terminator",
      count:2,
      options:{
        "terminator-manreaper":2,
        "terminator-gauntlet":2
      }
    }
  ]);
});


test("catalogue XML parser retains linked-option quantity constraints", () => {
  const { parseCatalogueXml } = require("../catalogue-xml");
  const xml = `
    <catalogue id="test-cat" name="Test" gameSystemId="test-system" library="true">
      <sharedSelectionEntries>
        <selectionEntry id="composite" name="Manreaper, 2x Plaguespurt gauntlet" type="upgrade">
          <entryLinks>
            <entryLink id="gauntlet-link" name="Plaguespurt gauntlet" targetId="gauntlet" type="selectionEntry">
              <constraints>
                <constraint id="gauntlet-min" field="selections" scope="parent" type="min" value="2"/>
                <constraint id="gauntlet-max" field="selections" scope="parent" type="max" value="2"/>
              </constraints>
            </entryLink>
          </entryLinks>
        </selectionEntry>
      </sharedSelectionEntries>
    </catalogue>`;
  const parsed = parseCatalogueXml(xml);
  const link = parsed.sharedSelectionEntries[0].entryLinks[0];
  assert.deepEqual(link.constraints.map(item=>[item.type,item.value]),[
    ["min",2],
    ["max",2]
  ]);
});


test("resolver applies a required catalogue default when ALN leaves a wargear slot unspecified", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model = {
    name: "Deathshroud Champion",
    entryId: "unit::champion",
    from: "group",
    entryGroupId: "unit::models",
    group: "Models",
    entryGroupConstraints: [],
    directOptions: [],
    selectionGroups: [
      {
        id: "wargear-1",
        name: "Wargear 1",
        defaultSelectionEntryId: "none-choice",
        constraints: [
          { field: "selections", scope: "parent", type: "min", value: 1 },
          { field: "selections", scope: "parent", type: "max", value: 1 }
        ],
        options: [
          {
            name: "None",
            entryId: "unit::champion::none",
            parentOptionId: "none-choice",
            parentOptionName: "None",
            number: 1
          },
          {
            name: "Icon of Despair (Aura)",
            entryId: "unit::champion::icon",
            parentOptionId: "icon-choice",
            parentOptionName: "Icon of Despair (Aura)",
            number: 1
          }
        ],
        selectionGroups: []
      },
      {
        id: "wargear-2",
        name: "Wargear 2",
        constraints: [
          { field: "selections", scope: "parent", type: "min", value: 1 },
          { field: "selections", scope: "parent", type: "max", value: 1 }
        ],
        options: [
          {
            name: "Manreaper",
            entryId: "unit::champion::manreaper-one",
            entryGroupId: "champ-wargear-2",
            parentOptionId: "one-gauntlet",
            parentOptionName: "Manreaper, Plaguespurt gauntlet",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 1 },
              { field: "selections", scope: "parent", type: "max", value: 1 }
            ]
          },
          {
            name: "Plaguespurt gauntlet",
            entryId: "unit::champion::gauntlet-one",
            entryGroupId: "champ-wargear-2",
            parentOptionId: "one-gauntlet",
            parentOptionName: "Manreaper, Plaguespurt gauntlet",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 1 },
              { field: "selections", scope: "parent", type: "max", value: 1 }
            ]
          },
          {
            name: "Manreaper",
            entryId: "unit::champion::manreaper-two",
            entryGroupId: "champ-wargear-2",
            parentOptionId: "two-gauntlets",
            parentOptionName: "Manreaper, 2x Plaguespurt gauntlet",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 1 },
              { field: "selections", scope: "parent", type: "max", value: 1 }
            ]
          },
          {
            name: "Plaguespurt gauntlet",
            entryId: "unit::champion::gauntlet-two",
            entryGroupId: "champ-wargear-2",
            parentOptionId: "two-gauntlets",
            parentOptionName: "Manreaper, 2x Plaguespurt gauntlet",
            linkConstraints: [
              { field: "selections", scope: "parent", type: "min", value: 2 },
              { field: "selections", scope: "parent", type: "max", value: 2 }
            ]
          }
        ],
        selectionGroups: []
      }
    ]
  };

  const result = resolveAlnModelLoadout([model], {
    name: "Deathshroud Terminators",
    models: 1,
    modelBreakdown: [{ name: "Deathshroud Champion", count: 1 }],
    equipmentItems: [],
    modelEquipment: [{
      modelName: "Deathshroud Champion",
      items: [
        { name: "Plaguespurt gauntlet", count: 1 },
        { name: "Additional Plaguespurt gauntlet", count: 1 },
        { name: "Manreaper", count: 1 }
      ]
    }]
  }, {
    equipmentAliases: {
      "Additional Plaguespurt gauntlet": "Plaguespurt gauntlet"
    }
  });

  assert.equal(result.ready,true,JSON.stringify({
    warnings:result.warnings,
    unresolvedModels:result.unresolvedModels,
    unmatchedEquipment:result.unmatchedEquipment,
    ambiguousEquipment:result.ambiguousEquipment,
    models:result.models.map(record=>({
      number:record.number,
      selectedOptionIds:record.selectedOptionIds,
      selectedOptionCounts:record.selectedOptionCounts
    }))
  },null,2));
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(result.unmatchedEquipment,[]);
  assert.deepEqual(result.models[0].selectedOptionCounts,{
    "unit::champion::none":1,
    "unit::champion::manreaper-two":1,
    "unit::champion::gauntlet-two":2
  });
});


test("top-level catalogue name matching normalizes ALN case and punctuation and rejects collisions", () => {
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const catalogueEntry = {
    id: "biologus-entry",
    name: "Biologus Putrifier",
    type: "model"
  };
  const root = {
    entryLinks: [{
      id: "biologus-link",
      name: "Biologus Putrifier",
      targetId: "biologus-entry"
    }]
  };
  const catalogues = [{ sharedSelectionEntries: [catalogueEntry] }];

  assert.ok(resolveTopLevelEntry(root,catalogues,"BIOLOGUS PUTRIFIER"));
  assert.ok(resolveTopLevelEntry(root,catalogues,"Biologus-Putrifier"));
  assert.ok(resolveTopLevelEntry(root,catalogues,"  Biologus   Putrifier  "));

  const ambiguousRoot = {
    entryLinks: [
      { id:"myphitic-a", name:"Myphitic Blight-haulers", targetId:"a" },
      { id:"myphitic-b", name:"Myphitic Blight haulers", targetId:"b" }
    ]
  };
  assert.equal(resolveTopLevelEntry(ambiguousRoot,[], "Myphitic Blight Haulers"),null);
});


test("single-model Rhino equipment lines aggregate into the matching 2x Combi-bolter plus Havoc launcher composite", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const track = {
    name:"Armoured tracks",
    entryId:"rhino::tracks",
    entryGroupId:"rhino::wargear-1",
    parentOptionId:"tracks-choice",
    parentOptionName:"Armoured tracks",
    number:1
  };
  const wargearTwo = {
    id:"rhino-wargear-2",
    name:"Wargear 2",
    constraints:[
      {field:"selections",scope:"parent",type:"min",value:1},
      {field:"selections",scope:"parent",type:"max",value:1}
    ],
    options:[
      {
        name:"Combi-bolter",entryId:"rhino::one-combi",entryGroupId:"rhino-wargear-2",
        parentOptionId:"one-combi-havoc",parentOptionName:"Combi-bolter, Havoc launcher",
        linkConstraints:[{field:"selections",scope:"parent",type:"min",value:1},{field:"selections",scope:"parent",type:"max",value:1}]
      },
      {
        name:"Havoc launcher",entryId:"rhino::one-havoc",entryGroupId:"rhino-wargear-2",
        parentOptionId:"one-combi-havoc",parentOptionName:"Combi-bolter, Havoc launcher",
        linkConstraints:[{field:"selections",scope:"parent",type:"min",value:1},{field:"selections",scope:"parent",type:"max",value:1}]
      },
      {
        name:"Combi-bolter",entryId:"rhino::two-combi",entryGroupId:"rhino-wargear-2",
        parentOptionId:"two-combi-havoc",parentOptionName:"2x Combi-bolter, Havoc launcher",
        linkConstraints:[{field:"selections",scope:"parent",type:"min",value:2},{field:"selections",scope:"parent",type:"max",value:2}]
      },
      {
        name:"Havoc launcher",entryId:"rhino::two-havoc",entryGroupId:"rhino-wargear-2",
        parentOptionId:"two-combi-havoc",parentOptionName:"2x Combi-bolter, Havoc launcher",
        linkConstraints:[{field:"selections",scope:"parent",type:"min",value:1},{field:"selections",scope:"parent",type:"max",value:1}]
      },
      {
        name:"Combi-bolter",entryId:"rhino::two-combi-only",entryGroupId:"rhino-wargear-2",
        parentOptionId:"two-combi-only",parentOptionName:"2x Combi-bolter",
        linkConstraints:[{field:"selections",scope:"parent",type:"min",value:2},{field:"selections",scope:"parent",type:"max",value:2}]
      },
      {
        name:"Combi-bolter",entryId:"rhino::default-combi",entryGroupId:"rhino-wargear-2",
        parentOptionId:"single-combi",parentOptionName:"Combi-bolter",
        linkConstraints:[{field:"selections",scope:"parent",type:"min",value:1},{field:"selections",scope:"parent",type:"max",value:1}]
      }
    ],
    selectionGroups:[]
  };
  const model = {
    name:"Chaos Rhino",
    entryId:"rhino-model",
    from:"entry",
    profiles:[],
    categoryLinks:[],
    constraints:[],
    directOptions:[],
    selectionGroups:[
      {
        id:"rhino-wargear-1",
        name:"Wargear 1",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:1}
        ],
        options:[track],
        selectionGroups:[]
      },
      wargearTwo
    ]
  };
  const unit = {
    name:"Rhino du Chaos",
    models:1,
    equipmentItems:[
      {name:"Combi-Bolter de la Peste",count:1},
      {name:"Combi-Bolter de la Peste additionnel",count:1},
      {name:"Lanceur Havoc",count:1},
      {name:"Chenilles blindées",count:1}
    ],
    modelBreakdown:[],
    modelEquipment:[],
    weapons:[]
  };
  const result = resolveAlnModelLoadout([model],unit,{
    equipmentAliases:{
      "Combi-Bolter de la Peste":"Combi-bolter",
      "Combi-Bolter de la Peste additionnel":"Combi-bolter",
      "Lanceur Havoc":"Havoc launcher",
      "Chenilles blindées":"Armoured tracks"
    }
  });
  assert.equal(result.ready,true,JSON.stringify({
    warnings:result.warnings,
    unresolvedModels:result.unresolvedModels,
    unmatchedEquipment:result.unmatchedEquipment,
    ambiguousEquipment:result.ambiguousEquipment
  },null,2));
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(result.unmatchedEquipment,[]);
  assert.deepEqual(result.ambiguousEquipment,[]);
  assert.equal(result.models.length,1);
  assert.deepEqual(result.models[0].selectedOptionCounts,{
    "rhino::tracks":1,
    "rhino::two-combi":2,
    "rhino::two-havoc":1
  });
});


test("Myphitic Blight-Haulers plural ALN model resolves to the unique singular model and its four-item collective wargear choice", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const parentId = "myphitic-all-four-wargear";
  const groupId = "myphitic-wargear-1";
  const option = (name,id) => ({
    name,
    entryId:"myphitic::"+id,
    entryGroupId:groupId,
    parentOptionId:parentId,
    parentOptionName:"Bile spurt, Gnashing maw, Missile launcher, Multi-melta",
    linkConstraints:[
      {field:"selections",scope:"parent",type:"min",value:1},
      {field:"selections",scope:"parent",type:"max",value:1}
    ]
  });
  const model = {
    name:"Myphitic Blight-hauler",
    entryId:"myphitic-model",
    from:"group",
    entryGroupId:"myphitic-models",
    group:"Models",
    entryGroupConstraints:[
      {field:"selections",scope:"parent",type:"min",value:1},
      {field:"selections",scope:"parent",type:"max",value:2}
    ],
    profiles:[],
    categoryLinks:[],
    constraints:[],
    directOptions:[],
    selectionGroups:[{
      id:groupId,
      name:"Wargear 1",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        option("Bile spurt","bile-spurt"),
        option("Gnashing maw","gnashing-maw"),
        option("Missile launcher","missile-launcher"),
        option("Multi-melta","multi-melta")
      ],
      selectionGroups:[]
    }]
  };
  const unit = {
    name:"Myphitic Blight-Haulers",
    models:1,
    modelBreakdown:[{name:"Myphitic Blight-Haulers",count:1}],
    modelEquipment:[],
    equipmentItems:[
      {name:"Bile spurt",count:1},
      {name:"Gnashing maw",count:1},
      {name:"Missile launcher",count:1},
      {name:"Multi-melta",count:1}
    ],
    weapons:[],
    enhancements:[]
  };
  const result = resolveAlnModelLoadout([model],unit);
  assert.equal(result.ready,true,JSON.stringify({
    warnings:result.warnings,
    unresolvedModels:result.unresolvedModels,
    unmatchedEquipment:result.unmatchedEquipment,
    ambiguousEquipment:result.ambiguousEquipment
  },null,2));
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(result.unresolvedModels,[]);
  assert.deepEqual(result.unmatchedEquipment,[]);
  assert.deepEqual(result.ambiguousEquipment,[]);
  assert.equal(result.models.length,1);
  assert.equal(result.models[0].model.name,"Myphitic Blight-hauler");
  assert.deepEqual(result.models[0].selectedOptionCounts,{
    "myphitic::bile-spurt":1,
    "myphitic::gnashing-maw":1,
    "myphitic::missile-launcher":1,
    "myphitic::multi-melta":1
  });
});

test("plural ALN model fallback rejects ambiguous singular catalogue model names", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const makeModel = (entryId) => ({
    name:"Myphitic Blight-hauler",
    entryId,
    from:"group",
    entryGroupId:"myphitic-models",
    group:"Models",
    entryGroupConstraints:[],
    profiles:[],
    categoryLinks:[],
    constraints:[],
    directOptions:[],
    selectionGroups:[]
  });
  const result = resolveAlnModelLoadout([
    makeModel("myphitic-model-a"),
    makeModel("myphitic-model-b")
  ],{
    name:"Myphitic Blight-Haulers",
    models:1,
    modelBreakdown:[{name:"Myphitic Blight-Haulers",count:1}],
    modelEquipment:[],
    equipmentItems:[],
    weapons:[],
    enhancements:[]
  });
  assert.equal(result.ready,false);
  assert.equal(result.unresolvedModels.length,1);
  assert.equal(result.unresolvedModels[0].reason,"no unique catalogue model match");
});


test("Blightlord Terminators resolve ALN Plague combi-bolter and Bubotique blade on Champion plus two composite standard models", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");

  const champion = {
    name:"Blightlord Champion",
    entryId:"blightlord::champion",
    from:"group",
    entryGroupId:"blightlord::models",
    group:"Models",
    entryGroupConstraints:[
      {field:"selections",scope:"parent",type:"min",value:3},
      {field:"selections",scope:"parent",type:"max",value:10}
    ],
    profiles:[],
    categoryLinks:[],
    constraints:[
      {field:"selections",scope:"parent",type:"min",value:1},
      {field:"selections",scope:"parent",type:"max",value:1}
    ],
    directOptions:[],
    selectionGroups:[
      {
        id:"blightlord::champion-wargear-1",
        name:"Wargear 1",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:1}
        ],
        options:[{
          name:"Bubotic blade",
          entryId:"blightlord::champion-bubotic",
          entryGroupId:"blightlord::champion-wargear-1",
          parentOptionId:"blightlord::champion-bubotic-choice",
          parentOptionName:"Bubotic blade",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }],
        selectionGroups:[]
      },
      {
        id:"blightlord::champion-wargear-2",
        name:"Wargear 2",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:1}
        ],
        options:[{
          name:"Combi-bolter",
          entryId:"blightlord::champion-combi",
          entryGroupId:"blightlord::champion-wargear-2",
          parentOptionId:"blightlord::champion-combi-choice",
          parentOptionName:"Combi-bolter",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }],
        selectionGroups:[]
      }
    ]
  };

  const standard = {
    name:"Blightlord Terminator",
    entryId:"blightlord::terminator",
    from:"group",
    entryGroupId:"blightlord::models",
    group:"Models",
    entryGroupConstraints:[
      {field:"selections",scope:"parent",type:"min",value:3},
      {field:"selections",scope:"parent",type:"max",value:10}
    ],
    profiles:[],
    categoryLinks:[],
    constraints:[
      {field:"selections",scope:"parent",type:"min",value:2},
      {field:"selections",scope:"parent",type:"max",value:9}
    ],
    directOptions:[],
    selectionGroups:[{
      id:"blightlord::terminator-wargear-3",
      name:"Wargear 3",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        {
          name:"Bubotic blade",
          entryId:"blightlord::standard-bubotic",
          entryGroupId:"blightlord::terminator-wargear-3",
          parentOptionId:"blightlord::standard-bundle",
          parentOptionName:"Bubotic blade, Combi-bolter",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Combi-bolter",
          entryId:"blightlord::standard-combi",
          entryGroupId:"blightlord::terminator-wargear-3",
          parentOptionId:"blightlord::standard-bundle",
          parentOptionName:"Bubotic blade, Combi-bolter",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Bubotic blade",
          entryId:"blightlord::standard-bubotic-plague",
          entryGroupId:"blightlord::terminator-wargear-3",
          parentOptionId:"blightlord::standard-plague-bundle",
          parentOptionName:"Bubotic blade, Plague spewer",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Plague spewer",
          entryId:"blightlord::standard-plague-spewer",
          entryGroupId:"blightlord::terminator-wargear-3",
          parentOptionId:"blightlord::standard-plague-bundle",
          parentOptionName:"Bubotic blade, Plague spewer",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }
      ],
      selectionGroups:[]
    }]
  };

  const unit = {
    name:"Blightlord Terminators",
    models:3,
    modelBreakdown:[
      {name:"Blightlord Champion",count:1},
      {name:"Blightlord Terminator",count:2}
    ],
    modelEquipment:[{
      modelName:"Blightlord Champion",
      equipment:"Champion loadout",
      items:[
        {name:"Plague combi-bolter",count:1},
        {name:"Bubotique blade",count:1}
      ]
    }],
    equipmentItems:[
      {name:"Plague combi-bolter",count:2},
      {name:"Bubotique blade",count:2}
    ],
    weapons:[],
    enhancements:[]
  };

  const aliases = {
    "Plague combi-bolter":"Combi-bolter",
    "Bubotique blade":"Bubotic blade",
    "Bubotic blade":"Bubotic blade"
  };
  const result = resolveAlnModelLoadout([champion,standard],unit,{
    equipmentAliases:aliases
  });

  assert.equal(result.ready,true,JSON.stringify({
    warnings:result.warnings,
    unresolvedModels:result.unresolvedModels,
    unmatchedEquipment:result.unmatchedEquipment,
    ambiguousEquipment:result.ambiguousEquipment
  },null,2));
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(result.unresolvedModels,[]);
  assert.deepEqual(result.unmatchedEquipment,[]);
  assert.deepEqual(result.ambiguousEquipment,[]);
  assert.equal(result.models.length,2);

  const championResult=result.models.find(row=>row.model.name==="Blightlord Champion");
  const standardResult=result.models.find(row=>row.model.name==="Blightlord Terminator");
  assert.equal(championResult.number,1);
  assert.equal(standardResult.number,2);
  assert.deepEqual(championResult.selectedOptionCounts,{
    "blightlord::champion-bubotic":1,
    "blightlord::champion-combi":1
  });
  assert.deepEqual(standardResult.selectedOptionCounts,{
    "blightlord::standard-bubotic":2,
    "blightlord::standard-combi":2
  });
});


test("generic ALN pipeline resolves a translated unit name from a unique catalogue stat profile", () => {
  const stats = { M: "6", T: "4", SV: "3+", W: "5", LD: "6+", OC: "1" };
  const pack = {
    rootCatalogue: {
      id: "root-cat",
      name: "Example Faction",
      entryLinks: [{
        id: "hero-link",
        name: "English Catalogue Hero",
        targetId: "hero-entry"
      }]
    },
    catalogues: [{
      sharedSelectionEntries: [{
        id: "hero-entry",
        name: "English Catalogue Hero",
        type: "model",
        profiles: [{
          id: "hero-profile",
          name: "English Catalogue Hero",
          typeName: "Unit",
          characteristics: { M: "6", T: "4", Sv: "3+", W: "5", Ld: "6+", OC: "1" }
        }],
        selectionEntries: [],
        selectionEntryGroups: [],
        entryLinks: []
      }]
    }],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
  const unit = makeUnit({
    name: "Héros traduit",
    sourceName: "Héros traduit",
    modelBreakdown: [{ name: "Modèle traduit", count: 1, stats }]
  });
  const { unitProfileMatches, resolveTopLevelEntry } = require("../catalogue-resolver");
  assert.equal(unitProfileMatches(stats, pack.catalogues[0].sharedSelectionEntries[0].profiles), true);
  assert.ok(resolveTopLevelEntry(pack.rootCatalogue, pack.catalogues, "Héros traduit", unit));

  const result = resolveAlnCatalogueUnits({ units: [unit] }, pack);
  assert.equal(result.ready, true);
  assert.equal(result.issues.length, 0);
  assert.equal(result.reports[0].catalogueUnitName, "English Catalogue Hero");
  assert.deepEqual(result.resolvedUnits[0].loadout.models.map(model => model.model.name), ["English Catalogue Hero"]);
});

test("profile-based unit resolution refuses two catalogue units with identical stat profiles", () => {
  const stats = { M: "6", T: "4", SV: "3+", W: "5", LD: "6+", OC: "1" };
  const makeEntry = id => ({
    id,
    name: id,
    type: "model",
    profiles: [{
      id: id + "-profile",
      name: id,
      typeName: "Unit",
      characteristics: { M: "6", T: "4", Sv: "3+", W: "5", Ld: "6+", OC: "1" }
    }],
    selectionEntries: [],
    selectionEntryGroups: [],
    entryLinks: []
  });
  const pack = {
    rootCatalogue: {
      id: "root-cat",
      name: "Example Faction",
      entryLinks: [
        { id: "link-a", name: "English Hero A", targetId: "hero-a" },
        { id: "link-b", name: "English Hero B", targetId: "hero-b" }
      ]
    },
    catalogues: [{ sharedSelectionEntries: [makeEntry("hero-a"), makeEntry("hero-b")] }],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
  const unit = makeUnit({
    name: "Héros traduit",
    sourceName: "Héros traduit",
    modelBreakdown: [{ name: "Modèle traduit", count: 1, stats }]
  });

  const result = resolveAlnCatalogueUnits({ units: [unit] }, pack);
  assert.equal(result.ready, false);
  assert.equal(result.issues[0].code, "unit_not_found");
});


test("model stat profiles plus model-specific weapon profiles disambiguate translated model names", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const stats = { M: "6", T: "4", SV: "3+", W: "2", LD: "6+", OC: "1" };
  const unitProfile = {
    typeName: "Unit",
    characteristics: { M: "6", T: "4", Sv: "3+", W: "2", Ld: "6+", OC: "1" }
  };
  const swordProfile = {
    typeName: "Melee Weapons",
    characteristics: { Range: "Mêlée", A: "4", WS: "3+", S: "5", AP: "-2", D: "2" }
  };
  const models = [
    {
      name: "Standard Model",
      entryId: "standard-model",
      profiles: [unitProfile],
      directOptions: [{
        name: "Boltgun",
        entryId: "standard-boltgun",
        profiles: [{ typeName: "Ranged Weapons", characteristics: { Range: '24"', A: "2", BS: "3+", S: "4", AP: "0", D: "1" } }],
        linkConstraints: []
      }],
      selectionGroups: []
    },
    {
      name: "Champion Model",
      entryId: "champion-model",
      profiles: [unitProfile],
      directOptions: [{
        name: "Power Sword",
        entryId: "champion-sword",
        profiles: [swordProfile],
        linkConstraints: []
      }],
      selectionGroups: []
    }
  ];
  const unit = {
    name: "Unité française",
    models: 1,
    modelBreakdown: [{ name: "Modèle français", count: 1, stats }],
    modelEquipment: [{
      modelName: "Modèle français",
      items: [{ name: "Épée française", count: 1 }]
    }],
    equipmentItems: [],
    weapons: [{
      name: "Épée française",
      Range: "Mêlée",
      A: "4",
      BSWS: "3+",
      S: "5",
      AP: "-2",
      D: "2"
    }]
  };

  const result = resolveAlnModelLoadout(models, unit);
  assert.equal(result.ready, true);
  assert.equal(result.models.length, 1);
  assert.equal(result.models[0].model.name, "Champion Model");
  assert.deepEqual(result.models[0].selectedOptionIds, ["champion-sword"]);
});


test("profile-based unit matching also supports catalogues with direct root selection entries", () => {
  const stats = { M: "5", T: "5", SV: "2+", W: "6", LD: "7+", OC: "5" };
  const entry = {
    id: "direct-unit",
    name: "English Vehicle",
    type: "model",
    profiles: [{
      typeName: "Unit",
      characteristics: { M: "5", T: "5", Sv: "2+", W: "6", Ld: "7+", OC: "5" }
    }],
    selectionEntries: [],
    selectionEntryGroups: [],
    entryLinks: []
  };
  const pack = {
    rootCatalogue: {
      id: "root-cat",
      name: "Example Faction",
      entryLinks: [],
      selectionEntries: [entry],
      sharedSelectionEntries: []
    },
    catalogues: [],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
  const unit = makeUnit({
    name: "Véhicule traduit",
    sourceName: "Véhicule traduit",
    models: 1,
    modelBreakdown: [{ name: "Véhicule traduit", count: 1, stats }]
  });

  const result = resolveAlnCatalogueUnits({ units: [unit] }, pack);
  assert.equal(result.ready, true);
  assert.equal(result.reports[0].catalogueUnitName, "English Vehicle");
});


test("Space Marine chapter packs resolve shared units through importRootEntries catalogue links", () => {
  const stats = { M: "6", T: "4", SV: "3+", W: "2", LD: "6+", OC: "2" };
  const sharedRoot = {
    id: "space-marines-root",
    name: "Space Marines",
    entryLinks: [{
      id: "intercessor-link",
      name: "Intercessor Squad",
      targetId: "intercessor-entry"
    }]
  };
  const pack = {
    rootCatalogue: {
      id: "blood-angels-root",
      name: "Blood Angels",
      entryLinks: [],
      catalogueLinks: [{
        id: "space-catalogue-link",
        name: "Space Marines",
        targetId: "space-marines-root",
        importRootEntries: true
      }]
    },
    topLevelCatalogues: [
      { id: "blood-angels-root", name: "Blood Angels", entryLinks: [], catalogueLinks: [{
        id: "space-catalogue-link",
        name: "Space Marines",
        targetId: "space-marines-root",
        importRootEntries: true
      }] }
    ],
    catalogues: [sharedRoot, {
      sharedSelectionEntries: [{
        id: "intercessor-entry",
        name: "Intercessor Squad",
        type: "model",
        profiles: [{
          typeName: "Unit",
          characteristics: { M: "6", T: "4", Sv: "3+", W: "2", Ld: "6+", OC: "2" }
        }],
        selectionEntries: [],
        selectionEntryGroups: [],
        entryLinks: []
      }]
    }],
    gameSystem: { id: "sys-352e-adc2-7639-d610" }
  };
  const unit = makeUnit({
    name: "Intercessor Squad",
    sourceName: "Intercessor Squad",
    models: 5,
    modelBreakdown: [{ name: "Intercessor", count: 5, stats }]
  });
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const importedEntry = resolveTopLevelEntry(pack.rootCatalogue, pack.catalogues, "Intercessor Squad", unit);
  assert.equal(importedEntry.entryId, "space-catalogue-link::intercessor-link::intercessor-entry");

  const result = resolveAlnCatalogueUnits({ units: [unit] }, pack);
  assert.equal(result.ready, true);
  assert.equal(result.reports[0].catalogueUnitName, "Intercessor Squad");
});


test("multi-model ALN units without a reliable composition are not exported by guessing", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const result = resolveAlnModelLoadout([], {
    name: "Escouade mixte",
    models: 4,
    modelCompositionKnown: false
  });
  assert.equal(result.ready, false);
  assert.match(result.warnings[0], /will not be guessed/);
});


test("translated model names can resolve from a unique model-specific weapon profile without stats", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model = {
    id: "english-model",
    name: "English specialist",
    profiles: [],
    directOptions: [],
    selectionGroups: [{
      id: "specialist-wargear",
      name: "Wargear",
      constraints: [],
      options: [{
        name: "Boltgun",
        entryId: "boltgun-option",
        from: "group",
        entryGroupId: "specialist-wargear"
      }],
      selectionGroups: []
    }]
  };
  const result = resolveAlnModelLoadout([model], {
    name: "Unité française",
    models: 1,
    modelBreakdown: [{ name: "Spécialiste traduit", count: 1, stats: null }],
    modelEquipment: [{
      modelName: "Spécialiste traduit",
      items: [{ name: "Boltgun", count: 1 }]
    }],
    equipmentItems: [],
    weapons: []
  });
  assert.equal(result.ready, true, JSON.stringify({
    warnings: result.warnings,
    unresolvedModels: result.unresolvedModels,
    unmatchedEquipment: result.unmatchedEquipment,
    ambiguousEquipment: result.ambiguousEquipment
  }));
  assert.equal(result.models[0].model.name, "English specialist");
});

test("unit profile matching normalizes ALN invulnerable saves from 5++ to catalogue 5+", () => {
  const { unitProfileMatches } = require("../catalogue-resolver");
  const alnStats = {
    M:"10",
    T:"9",
    SV:"3+/5++",
    W:"10",
    LD:"6+",
    OC:"3",
    InvSv:"5++"
  };
  const catalogueProfiles = [{
    typeName:"Unit",
    characteristics:{
      M:'10"',
      T:"9",
      Sv:"3+",
      W:"10",
      Ld:"6+",
      OC:"3",
      InSv:"5+"
    }
  }];
  assert.equal(unitProfileMatches(alnStats,catalogueProfiles),true);
});

test("translated ALN unit without a Unit statline resolves only when all weapon profiles identify one catalogue unit", () => {
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const railProfile = {
    typeName:"Ranged Weapons",
    characteristics:{Range:'60"',A:"2",BS:"4+",S:"12",AP:"-4",D:"D6+1"}
  };
  const entry = {
    id:"broadside-unit",
    name:"Broadside Team",
    type:"unit",
    profiles:[],
    selectionEntries:[{
      id:"broadside-model",
      name:"Broadside Battlesuit",
      type:"model",
      profiles:[],
      selectionEntries:[{
        id:"heavy-rail-rifle",
        name:"Heavy rail rifle",
        profiles:[railProfile],
        selectionEntries:[],
        selectionEntryGroups:[],
        entryLinks:[]
      }],
      selectionEntryGroups:[],
      entryLinks:[]
    }],
    selectionEntryGroups:[],
    entryLinks:[]
  };
  const root = {
    id:"tau-root",
    name:"T'au Empire",
    entryLinks:[{id:"broadside-link",name:"Broadside Team",targetId:"broadside-unit"}]
  };
  const library = {sharedSelectionEntries:[entry]};
  const alnUnit = makeUnit({
    name:"Exo-armure Broadside",
    sourceName:"Exo-armure Broadside",
    models:1,
    stats:{},
    modelBreakdown:[{name:"Broadside",count:1,stats:null}],
    weapons:[{
      name:"Fusil-rail lourd",
      Range:"60",
      A:"2",
      BSWS:"4+",
      S:"12",
      AP:"-4",
      D:"D6+1"
    }]
  });
  const result = resolveTopLevelEntry(root,[library],alnUnit.name,alnUnit);
  assert.equal(result?.name,"Broadside Team");
  assert.equal(result?.entryId,"broadside-link::broadside-unit");
});


test("translated ALN unit without a Unit statline remains unresolved when weapon profiles are ambiguous", () => {
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const weapon = {
    typeName:"Ranged Weapons",
    characteristics:{Range:'24"',A:"2",BS:"3+",S:"5",AP:"-1",D:"2"}
  };
  const makeEntry = id => ({
    id,
    name:id,
    type:"unit",
    profiles:[],
    selectionEntries:[{
      id:id+"-model",
      name:id+" model",
      type:"model",
      profiles:[],
      selectionEntries:[{
        id:id+"-weapon",
        name:"Shared weapon",
        profiles:[weapon],
        selectionEntries:[],
        selectionEntryGroups:[],
        entryLinks:[]
      }],
      selectionEntryGroups:[],
      entryLinks:[]
    }],
    selectionEntryGroups:[],
    entryLinks:[]
  });
  const root = {
    id:"root",
    name:"Faction",
    entryLinks:[
      {id:"unit-a-link",name:"Unit A",targetId:"unit-a"},
      {id:"unit-b-link",name:"Unit B",targetId:"unit-b"}
    ]
  };
  const library = {sharedSelectionEntries:[makeEntry("unit-a"),makeEntry("unit-b")]};
  const alnUnit = makeUnit({
    name:"Unité française",
    stats:{},
    modelBreakdown:[{name:"Modèle français",count:1,stats:null}],
    weapons:[{
      name:"Arme française",
      Range:"24",
      A:"2",
      BSWS:"3+",
      S:"5",
      AP:"-1",
      D:"2"
    }]
  });
  assert.equal(resolveTopLevelEntry(root,[library],alnUnit.name,alnUnit),null);
});


test("translated ALN unit without a Unit statline is not accepted from only a partial weapon-profile match", () => {
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const weapon = {
    typeName:"Ranged Weapons",
    characteristics:{Range:'24"',A:"2",BS:"3+",S:"5",AP:"-1",D:"2"}
  };
  const entry = {
    id:"unit-partial",
    name:"Unit partial",
    type:"unit",
    profiles:[],
    selectionEntries:[{
      id:"model-partial",
      name:"Model partial",
      type:"model",
      profiles:[],
      selectionEntries:[{
        id:"weapon-option",
        name:"Shared weapon",
        profiles:[weapon],
        selectionEntries:[],
        selectionEntryGroups:[],
        entryLinks:[]
      }],
      selectionEntryGroups:[],
      entryLinks:[]
    }],
    selectionEntryGroups:[],
    entryLinks:[]
  };
  const root = {
    id:"root",
    name:"Faction",
    entryLinks:[{id:"unit-link",name:"Unit partial",targetId:"unit-partial"}]
  };
  const alnUnit = makeUnit({
    name:"Unité française",
    stats:{},
    modelBreakdown:[{name:"Modèle français",count:1,stats:null}],
    weapons:[
      {name:"Weapon one",Range:"24",A:"2",BSWS:"3+",S:"5",AP:"-1",D:"2"},
      {name:"Weapon two",Range:"36",A:"1",BSWS:"4+",S:"9",AP:"-3",D:"D6"}
    ]
  });
  assert.equal(resolveTopLevelEntry(root,[{sharedSelectionEntries:[entry]}],alnUnit.name,alnUnit),null);
});


test("catalogue-local linked wargear retains weapon profiles for ALN profile matching", () => {
  const root = {
    id:"root-cat",
    name:"Example Faction",
    entryLinks:[{
      id:"hero-link",
      name:"Example Hero",
      targetId:"hero-entry"
    }],
    sharedSelectionEntries:[{
      id:"root-bolter",
      name:"Catalogue Bolter",
      type:"upgrade",
      profiles:[{
        typeName:"Ranged Weapons",
        characteristics:{
          Range:'24"',A:"2",BS:"3+",S:"4",AP:"0",D:"1",Keywords:"Rapid Fire 1"
        }
      }]
    }]
  };
  const library = {
    id:"faction-library",
    name:"Example Faction Library",
    sharedSelectionEntries:[{
      id:"hero-entry",
      name:"Example Hero",
      type:"model",
      profiles:[{
        typeName:"Unit",
        characteristics:{M:"6",T:"4",Sv:"3+",W:"5",LD:"6+",OC:"1"}
      }],
      entryLinks:[{
        id:"bolter-link",
        name:"Catalogue Bolter",
        targetId:"root-bolter",
        type:"selectionEntry"
      }]
    }]
  };
  const pack = {
    rootCatalogue:root,
    catalogues:[library],
    gameSystem:{id:"sys-352e-adc2-7639-d610"}
  };
  const unit = makeUnit({
    weapons:[{
      name:"Fusil de l'exemple",
      Range:'24"',A:"2",BSWS:"3+",S:"4",AP:"0",D:"1"
    }],
    equipmentItems:[{name:"Fusil de l'exemple",count:1}]
  });

  const result = resolveAlnCatalogueUnits({units:[unit]},pack);
  assert.equal(result.ready,true,JSON.stringify(result.issues));
  const resolvedModel = result.resolvedUnits[0].loadout.models[0];
  assert.deepEqual(resolvedModel.model.directOptions[0].profiles[0].characteristics,{
    Range:'24"',A:"2",BS:"3+",S:"4",AP:"0",D:"1",Keywords:"Rapid Fire 1"
  });
  assert.deepEqual(resolvedModel.selectedOptionIds,[
    "hero-link::hero-entry::bolter-link::root-bolter"
  ]);
});


test("catalogue entry index preserves existing traversal precedence for nested and duplicate IDs", () => {
  const { buildCatalogueEntryIndex, findCatalogueEntry } = require("../catalogue-resolver");
  const firstCatalogue = {
    id:"first-catalogue",
    sharedSelectionEntries:[{
      id:"shared-entry",
      name:"First matching entry",
      selectionEntryGroups:[{
        id:"nested-group",
        selectionEntries:[{id:"nested-entry",name:"Nested entry"}]
      }]
    }]
  };
  const lastCatalogue = {
    id:"last-catalogue",
    sharedSelectionEntries:[{
      id:"shared-entry",
      name:"Last matching entry"
    }]
  };
  const catalogues = [firstCatalogue,lastCatalogue];
  const index = buildCatalogueEntryIndex(catalogues);

  assert.equal(index.get("nested-entry")?.name,"Nested entry");
  assert.equal(
    index.get("shared-entry"),
    findCatalogueEntry(catalogues,"shared-entry")
  );
  assert.equal(
    findCatalogueEntry(catalogues,"shared-entry",index),
    findCatalogueEntry(catalogues,"shared-entry")
  );
  assert.equal(findCatalogueEntry(catalogues,"missing-entry",index),null);
});

test("indexed catalogue resolver includes faction-root equipment targets", () => {
  const root = {
    id:"root-cat",
    name:"Example Faction",
    entryLinks:[{id:"hero-link",name:"Example Hero",targetId:"hero-entry"}],
    sharedSelectionEntries:[{
      id:"root-bolter",
      name:"Catalogue Bolter",
      type:"upgrade",
      profiles:[{typeName:"Ranged Weapons",characteristics:{
        Range:'24"',A:"2",BS:"3+",S:"4",AP:"0",D:"1",Keywords:"Rapid Fire 1"
      }}]
    }]
  };
  const library = {
    id:"faction-library",
    sharedSelectionEntries:[{
      id:"hero-entry",
      name:"Example Hero",
      type:"model",
      profiles:[{typeName:"Unit",characteristics:{
        M:"6",T:"4",SV:"3+",W:"5",LD:"6+",OC:"1"
      }}],
      entryLinks:[{id:"bolter-link",name:"Catalogue Bolter",targetId:"root-bolter"}]
    }]
  };
  const result = resolveAlnCatalogueUnits({
    units:[makeUnit({
      weapons:[{name:"Example bolter",Range:'24"',A:"2",BSWS:"3+",S:"4",AP:"0",D:"1"}],
      equipmentItems:[{name:"Example bolter",count:1}]
    })]
  },{
    rootCatalogue:root,
    catalogues:[library],
    gameSystem:{id:"sys-352e-adc2-7639-d610"}
  },{
    equipmentAliases:{"Example bolter":"Catalogue Bolter"}
  });
  assert.equal(result.ready,true,JSON.stringify(result.issues));
  assert.deepEqual(result.reports[0].models[0].equipment[0].name,"Catalogue Bolter");
});


test("translated ALN unit resolves a uniquely named catalogue model without a direct Unit profile", () => {
  const pack = {
    rootCatalogue: {
      id:"krieg-root",
      name:"Astra Militarum",
      entryLinks:[{
        id:"krieg-command-link",
        name:"Krieg Command Squad",
        targetId:"krieg-command-unit"
      }]
    },
    catalogues:[{
      id:"krieg-library",
      sharedSelectionEntries:[{
        id:"krieg-command-unit",
        name:"Krieg Command Squad",
        type:"unit",
        selectionEntries:[{
          id:"veteran-chainsword",
          name:"Veteran Guardsman (Chainsword)",
          type:"model",
          profiles:[],
          categoryLinks:[],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[]
        }],
        selectionEntryGroups:[],
        entryLinks:[]
      }]
    }],
    gameSystem:{id:"sys-352e-adc2-7639-d610"}
  };
  const unit = makeUnit({
    name:"Escouade de commandement Krieg",
    sourceName:"Escouade de commandement Krieg",
    models:1,
    modelBreakdown:[{
      name:"Veteran Guardsman (Chainsword)",
      count:1,
      stats:null
    }],
    weapons:[],
    equipmentItems:[],
    modelEquipment:[]
  });

  const result = resolveAlnCatalogueUnits({units:[unit]},pack);
  assert.equal(result.ready,true,JSON.stringify(result.issues));
  assert.equal(result.reports[0].catalogueUnitName,"Krieg Command Squad");
  assert.deepEqual(result.reports[0].models.map(model=>[model.name,model.count]),[
    ["Veteran Guardsman (Chainsword)",1]
  ]);
});

test("model-name fallback rejects contradictory statlines and translated names without Unit profiles", () => {
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const root = {
    id:"root",
    entryLinks:[{
      id:"unit-link",
      name:"English Catalogue Unit",
      targetId:"unit-entry"
    }]
  };
  const makePackWithModel = model => ({
    rootCatalogue:root,
    catalogues:[{
      sharedSelectionEntries:[{
        id:"unit-entry",
        name:"English Catalogue Unit",
        type:"unit",
        selectionEntries:[model],
        selectionEntryGroups:[],
        entryLinks:[]
      }]
    }]
  });
  const unitProfile={typeName:"Unit",characteristics:{
    M:"6",T:"4",Sv:"3+",W:"5",Ld:"6+",OC:"1"
  }};
  const profiledPack=makePackWithModel({
    id:"profiled-model",
    name:"Exact Model Name",
    type:"model",
    profiles:[unitProfile],
    selectionEntries:[],
    selectionEntryGroups:[],
    entryLinks:[]
  });
  const conflicting = {
    name:"Translated Unit",
    models:1,
    modelBreakdown:[{
      name:"Exact Model Name",
      count:1,
      stats:{M:"6",T:"8",SV:"3+",W:"5",LD:"6+",OC:"1"}
    }],
    weapons:[]
  };
  assert.equal(
    resolveTopLevelEntry(profiledPack.rootCatalogue,profiledPack.catalogues,"Translated Unit",conflicting),
    null
  );

  const unprofiledPack=makePackWithModel({
    id:"unprofiled-model",
    name:"Exact Model Name",
    type:"model",
    profiles:[],
    selectionEntries:[],
    selectionEntryGroups:[],
    entryLinks:[]
  });
  const translatedModel = {
    ...conflicting,
    modelBreakdown:[{
      name:"Nom de modèle traduit",
      count:1,
      stats:null
    }]
  };
  assert.equal(
    resolveTopLevelEntry(unprofiledPack.rootCatalogue,unprofiledPack.catalogues,"Translated Unit",translatedModel),
    null
  );
});


test("single-model catalogue entries reuse a parent Unit profile for ALN stat matching", () => {
  const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
  const unitProfile = {
    typeName:"Unit",
    characteristics:{M:'10"',T:"9",Sv:"3+",W:"10",Ld:"6+",OC:"3"}
  };
  const pack = {
    rootCatalogue:{
      id:"vehicle-root",
      name:"Example Faction",
      entryLinks:[{id:"vehicle-link",name:"English Vehicle",targetId:"vehicle-unit"}]
    },
    catalogues:[{
      sharedSelectionEntries:[{
        id:"vehicle-unit",
        name:"English Vehicle",
        type:"unit",
        profiles:[unitProfile],
        selectionEntries:[{
          id:"vehicle-model",
          name:"English Vehicle Model",
          type:"model",
          profiles:[],
          selectionEntries:[],
          selectionEntryGroups:[],
          entryLinks:[]
        }],
        selectionEntryGroups:[],
        entryLinks:[]
      }]
    }],
    gameSystem:{id:"sys-352e-adc2-7639-d610"}
  };
  const unit = makeUnit({
    name:"Véhicule traduit",
    sourceName:"Véhicule traduit",
    models:1,
    stats:{M:"10",T:"9",SV:"3+",W:"10",LD:"6+",OC:"3"},
    modelBreakdown:[{
      name:"Modèle traduit",
      count:1,
      stats:{M:"10",T:"9",SV:"3+",W:"10",LD:"6+",OC:"3"}
    }]
  });

  const result = resolveAlnCatalogueUnits({units:[unit]},pack);
  assert.equal(result.ready,true,JSON.stringify(result.issues));
  assert.equal(result.reports[0].catalogueUnitName,"English Vehicle");
  assert.deepEqual(result.reports[0].models.map(model=>[model.name,model.count]),[
    ["English Vehicle Model",1]
  ]);
});

test("translated model rows can identify a faction unit through model-specific equipment", () => {
  const pack = {
    rootCatalogue:{
      id:"faction-root",
      name:"Example Faction",
      entryLinks:[{id:"squad-link",name:"English Squad",targetId:"squad-unit"}]
    },
    catalogues:[{
      sharedSelectionEntries:[{
        id:"squad-unit",
        name:"English Squad",
        type:"unit",
        profiles:[],
        selectionEntries:[{
          id:"specialist-model",
          name:"English Specialist",
          type:"model",
          profiles:[],
          selectionEntries:[{
            id:"specialist-bolter",
            name:"Boltgun",
            type:"upgrade",
            profiles:[],
            constraints:[]
          }],
          selectionEntryGroups:[],
          entryLinks:[]
        }],
        selectionEntryGroups:[],
        entryLinks:[]
      }]
    }],
    gameSystem:{id:"sys-352e-adc2-7639-d610"}
  };
  const unit = makeUnit({
    name:"Escouade française",
    sourceName:"Escouade française",
    models:1,
    stats:{},
    modelBreakdown:[{name:"Spécialiste traduit",count:1,stats:null}],
    weapons:[],
    equipmentItems:[],
    modelEquipment:[{
      modelName:"Spécialiste traduit",
      items:[{name:"Boltgun",count:1}]
    }]
  });

  const result = resolveAlnCatalogueUnits({units:[unit]},pack);
  assert.equal(result.ready,true,JSON.stringify(result.issues));
  assert.equal(result.reports[0].catalogueUnitName,"English Squad");
  assert.deepEqual(result.reports[0].models.map(model=>[model.name,model.count]),[
    ["English Specialist",1]
  ]);
  assert.equal(result.reports[0].models[0].equipment[0].name,"Boltgun");
});


test("unit aliases normalize case, accents and punctuation", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ name: "Héros d'exemple", sourceName: "Héros d'exemple" })] },
    makePack(),
    { unitAliases: { "HÉROS D’EXEMPLE!": "Example Hero" } }
  );
  assert.equal(result.ready, true);
  assert.equal(result.reports[0].catalogueUnitName, "Example Hero");
});

test("model aliases normalize case, accents and punctuation", () => {
  const result = resolveAlnCatalogueUnits(
    { units: [makeUnit({ modelBreakdown: [{
      name: "Héros d'exemple",
      count: 1,
      stats: { M: "6", T: "4", SV: "3+", W: "5", LD: "6+", OC: "1" }
    }] })] },
    makePack(),
    { modelAliases: { "HÉROS D’EXEMPLE!": "Example Hero" } }
  );
  assert.equal(result.ready, true);
  assert.deepEqual(result.reports[0].models.map(model => model.name), ["Example Hero"]);
});

test("equipment aliases normalize case, accents and punctuation", () => {
  const model = {
    directOptions: [{ name: "Guardian spear", entryId: "guardian-spear" }],
    selectionGroups: []
  };
  const result = matchModelEquipmentOptions(
    model,
    [{ name: "LANCE DE GARDIEN", count: 1 }],
    { "Lance de Gardien": "Guardian spear" }
  );
  assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].option.entryId, "guardian-spear");
  assert.deepEqual(result.unmatched, []);
  assert.deepEqual(result.ambiguous, []);
});

test("normalized equipment alias collisions fail closed", () => {
  const model = {
    directOptions: [{ name: "Guardian spear", entryId: "guardian-spear" }],
    selectionGroups: []
  };
  assert.throws(() => matchModelEquipmentOptions(
    model,
    [{ name: "LANCE DE GARDIEN?", count: 1 }],
    {
      "Lance de gardien": "Guardian spear",
      "LANCE DE GARDIEN!": "Castellan axe"
    }
  ), /Conflicting configured aliases normalize to/);
});


test("explicit equipment profile aliases do not reject name matches when ALN supplies no weapon rows", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model = {
    name:"Myphitic Blight-hauler",
    profiles:[],
    directOptions:[{
      name:"Missile launcher",
      entryId:"missile-launcher",
      profiles:[{
        typeName:"Ranged Weapons",
        characteristics:{Range:"48",A:"1",BS:"3+",S:"9",AP:"-2",D:"D6"}
      }]
    }],
    selectionGroups:[],
    constraints:[]
  };
  const config = {
    equipmentAliases:{"Lance-missiles":"Missile launcher"},
    equipmentProfileAliases:{
      "Lance-missiles":["Lance-missiles - Frag","Lance-missiles - Krak"]
    }
  };
  const withoutProfile = resolveAlnModelLoadout([model],{
    name:"Myphitic Blight-hauler",
    models:1,
    modelBreakdown:[{name:"Myphitic Blight-hauler",count:1}],
    equipmentItems:[{name:"Lance-missiles",count:1}],
    weapons:[],
    modelEquipment:[]
  },config);
  assert.equal(withoutProfile.ready,true,JSON.stringify(withoutProfile,null,2));
  assert.deepEqual(withoutProfile.unmatchedEquipment,[]);
  assert.deepEqual(withoutProfile.models[0].selectedOptionIds,["missile-launcher"]);

  const partialProfile = resolveAlnModelLoadout([model],{
    name:"Myphitic Blight-hauler",
    models:1,
    modelBreakdown:[{name:"Myphitic Blight-hauler",count:1}],
    equipmentItems:[{name:"Lance-missiles",count:1}],
    weapons:[{
      name:"Lance-missiles - Frag",
      Range:"48",A:"1",BSWS:"3+",S:"9",AP:"-2",D:"D6"
    }],
    modelEquipment:[]
  },config);
  assert.equal(partialProfile.ready,false);
  assert.deepEqual(
    partialProfile.unmatchedEquipment.map(item => item.name),
    ["Lance-missiles"]
  );
});

test("one equipment-profile alias can map ranged and melee ALN rows to one catalogue weapon", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const ranged = {
    name: "Lance de gardien - Tir",
    Range: "24", A: "2", BSWS: "2+", S: "5", AP: "-1", D: "2"
  };
  const melee = {
    name: "Lance de gardien - Mêlée",
    Range: "Mêlée", A: "5", BSWS: "2+", S: "7", AP: "-2", D: "2"
  };
  const model = {
    name: "Custodian Guard",
    profiles: [],
    directOptions: [
      {
        name: "Guardian spear",
        entryId: "guardian-spear",
        profiles: [
          { typeName: "Ranged Weapons", characteristics: { Range: "24", A: "2", BS: "2+", S: "5", AP: "-1", D: "2" } },
          { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "5", WS: "2+", S: "7", AP: "-2", D: "2" } }
        ]
      },
      {
        name: "Alternate spear",
        entryId: "alternate-spear",
        profiles: [
          { typeName: "Ranged Weapons", characteristics: { Range: "24", A: "2", BS: "2+", S: "5", AP: "-1", D: "2" } }
        ]
      }
    ],
    selectionGroups: [],
    constraints: []
  };
  const result = resolveAlnModelLoadout([model], {
    name: "Custodian Guard",
    models: 1,
    modelBreakdown: [{ name: "Custodian Guard", count: 1 }],
    equipmentItems: [{ name: "Lance de gardien", count: 1 }],
    weapons: [ranged, melee],
    modelEquipment: []
  }, {
    equipmentAliases: {
      "Lance de gardien": "Guardian spear"
    },
    equipmentProfileAliases: {
      "Lance de gardien": ["Lance de gardien - Tir", "Lance de gardien - Mêlée"]
    }
  });
  assert.equal(result.ready, true);
  assert.deepEqual(result.unmatchedEquipment, []);
  assert.deepEqual(result.ambiguousEquipment, []);
  assert.deepEqual(result.models[0].selectedOptionIds, ["guardian-spear"]);

  const mismatchedModel = {
    ...model,
    directOptions: [{
      name: "Guardian spear",
      entryId: "mismatched-guardian-spear",
      profiles: [
        { typeName: "Ranged Weapons", characteristics: { Range: "24", A: "2", BS: "2+", S: "5", AP: "-1", D: "2" } }
      ]
    }]
  };
  const rejected = resolveAlnModelLoadout([mismatchedModel], {
    name: "Custodian Guard",
    models: 1,
    modelBreakdown: [{ name: "Custodian Guard", count: 1 }],
    equipmentItems: [{ name: "Lance de gardien", count: 1 }],
    weapons: [ranged, melee],
    modelEquipment: []
  }, {
    equipmentAliases: {
      "Lance de gardien": "Guardian spear"
    },
    equipmentProfileAliases: {
      "Lance de gardien": ["Lance de gardien - Tir", "Lance de gardien - Mêlée"]
    }
  });
  assert.equal(rejected.ready, false);
  assert.deepEqual(rejected.unmatchedEquipment.map(item => item.name), ["Lance de gardien"]);

  const incompleteProfiles = resolveAlnModelLoadout([model], {
    name: "Custodian Guard",
    models: 1,
    modelBreakdown: [{ name: "Custodian Guard", count: 1 }],
    equipmentItems: [{ name: "Lance de gardien", count: 1 }],
    weapons: [{ ...ranged, name:"Lance de gardien" }],
    modelEquipment: []
  }, {
    equipmentAliases: {
      "Lance de gardien": "Guardian spear"
    },
    equipmentProfileAliases: {
      "Lance de gardien": ["Lance de gardien - Tir", "Lance de gardien - Mêlée"]
    }
  });
  assert.equal(incompleteProfiles.ready, false);
  assert.deepEqual(incompleteProfiles.unmatchedEquipment.map(item => item.name), ["Lance de gardien"]);
});

test("non-applicable ALN hit values match catalogue N/A without relaxing other weapon stats", () => {
  const { matchModelEquipmentOptions } = require("../catalogue-resolver");
  const model = {
    name:"Witchseekers",
    directOptions:[{
      name:"Flamer",
      entryId:"flamer",
      profiles:[{
        typeName:"Ranged Weapons",
        characteristics:{
          Range:"12",
          A:"3",
          BS:"N/A",
          S:"4",
          AP:"-1",
          D:"1"
        }
      }]
    }],
    selectionGroups:[]
  };
  const weaponsByName = {
    "lance flammes":{
      name:"Lance-flammes",
      Range:"12",
      A:"3",
      BSWS:"-",
      S:"4",
      AP:"-1",
      D:"1"
    }
  };
  const matched = matchModelEquipmentOptions(
    model,
    [{name:"Lance-flammes",count:1}],
    {"Lance-flammes":"Flamer"},
    weaponsByName
  );
  assert.equal(matched.matches.length,1);
  assert.deepEqual(matched.unmatched,[]);
  assert.deepEqual(matched.ambiguous,[]);

  const changedDamage = matchModelEquipmentOptions(
    model,
    [{name:"Lance-flammes",count:1}],
    {"Lance-flammes":"Flamer"},
    {"lance flammes":{...weaponsByName["lance flammes"],D:"2"}}
  );
  assert.equal(changedDamage.matches.length,0);
  assert.deepEqual(changedDamage.unmatched,["Lance-flammes"]);
});

test("numeric ALN melee hit values match catalogue WS values with a plus sign", () => {
  const { matchModelEquipmentOptions } = require("../catalogue-resolver");
  const model = {
    name:"Chaos Spawn",
    directOptions:[{
      name:"Hideous mutations",
      entryId:"hideous-mutations",
      profiles:[{
        typeName:"Melee Weapons",
        characteristics:{A:"D6+2",WS:"4+",S:"5",AP:"-1",D:"2"}
      }]
    }],
    selectionGroups:[]
  };
  const matched = matchModelEquipmentOptions(
    model,
    [{name:"Hideuses Mutations",count:1}],
    {"Hideuses Mutations":"Hideous mutations"},
    {"hideuses mutations":{
      name:"Hideuses Mutations",
      Range:"Melee",
      A:"D6+2",
      BSWS:"4",
      S:"5",
      AP:"-1",
      D:"2"
    }}
  );
  assert.equal(matched.matches.length,1);
  assert.deepEqual(matched.unmatched,[]);
  const changedStrength = matchModelEquipmentOptions(
    model,
    [{name:"Hideuses Mutations",count:1}],
    {"Hideuses Mutations":"Hideous mutations"},
    {"hideuses mutations":{
      name:"Hideuses Mutations",
      Range:"Melee",
      A:"D6+2",
      BSWS:"4",
      S:"6",
      AP:"-1",
      D:"2"
    }}
  );
  assert.equal(changedStrength.matches.length,0);
  assert.deepEqual(changedStrength.unmatched,["Hideuses Mutations"]);
});

test("negative max selection sentinels do not invalidate otherwise legal equipment", () => {
  const {
    resolveAlnModelLoadout,
    validateResolvedModelEquipmentGroups
  } = require("../catalogue-resolver");

  const model = {
    name:"Example model",
    entryId:"example-model",
    directOptions:[{
      name:"Unlimited upgrade",
      entryId:"unlimited-upgrade",
      number:1,
      linkConstraints:[{
        field:"selections",
        scope:"unit",
        type:"max",
        value:-1
      }]
    }],
    selectionGroups:[{
      name:"Unlimited wargear",
      entryGroupId:"unlimited-wargear",
      constraints:[{
        field:"selections",
        scope:"parent",
        type:"max",
        value:-1
      }],
      options:[{
        name:"Unlimited group option",
        entryId:"unlimited-group-option",
        number:1
      }],
      selectionGroups:[]
    }],
    constraints:[]
  };

  const groupWarnings = validateResolvedModelEquipmentGroups({
    model,
    selectedOptionIds:["unlimited-group-option"],
    selectedOptionCounts:{"unlimited-group-option":1},
    selectedOptionConstraintCounts:{"unlimited-group-option":1}
  });
  assert.deepEqual(groupWarnings,[]);

  const loadout = resolveAlnModelLoadout([model],{
    name:"Example unit",
    models:1,
    modelBreakdown:[{name:"Example model",count:1}],
    equipmentItems:[{name:"Option française",count:1}]
  },{
    equipmentAliases:{"Option française":"Unlimited upgrade"}
  });
  assert.equal(loadout.ready,true,JSON.stringify(loadout,null,2));
  assert.deepEqual(loadout.unmatchedEquipment,[]);
  assert.deepEqual(loadout.warnings,[]);
});

test("additional-model aliases add Plasmacytes without reducing the Destroyer count", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const models = [
    { entryId: "ophydian", name: "Ophydian Destroyer", profiles: [], directOptions: [], selectionGroups: [], constraints: [] },
    { entryId: "plasmacyte", name: "Plasmacyte", profiles: [], directOptions: [], selectionGroups: [], constraints: [] }
  ];
  const result = resolveAlnModelLoadout(models, {
    name: "Destroyers Ophydiens",
    models: 3,
    modelCompositionKnown: true,
    modelBreakdown: [{ name: "Destroyers Ophydiens", count: 3, stats: null }],
    equipmentItems: [{ name: "Plasmacyte", count: 1 }],
    modelEquipment: [],
    weapons: []
  }, {
    modelAliases: { "Destroyers Ophydiens": "Ophydian Destroyer" },
    modelCompositionAliases: {
      "Plasmacyte": {
        sourceModelName: "Destroyers Ophydiens",
        modelName: "Plasmacyte",
        additional: true,
        skipEquipment: true
      }
    }
  });
  assert.equal(result.ready, true);
  assert.deepEqual(result.models.map(row => [row.model.name, row.number]), [
    ["Ophydian Destroyer", 3],
    ["Plasmacyte", 1]
  ]);

  const replacementModels = [
    { entryId: "generic-warrior", name: "Generic Warrior", profiles: [], directOptions: [], selectionGroups: [], constraints: [] },
    { entryId: "specialist-warrior", name: "Specialist Warrior", profiles: [], directOptions: [], selectionGroups: [], constraints: [] }
  ];
  const replacement = resolveAlnModelLoadout(replacementModels, {
    name: "Warriors",
    models: 3,
    modelBreakdown: [{ name: "Warriors", count: 3, stats: null }],
    equipmentItems: [{ name: "Specialist Warrior", count: 1 }],
    modelEquipment: [],
    weapons: []
  }, {
    modelAliases: { "Warriors": "Generic Warrior" },
    modelCompositionAliases: {
      "Specialist Warrior": {
        sourceModelName: "Warriors",
        modelName: "Specialist Warrior",
        skipEquipment: true
      }
    }
  });
  assert.equal(replacement.ready, true);
  assert.deepEqual(replacement.models.map(row => [row.model.name, row.number]), [
    ["Generic Warrior", 2],
    ["Specialist Warrior", 1]
  ]);
});

test("ordinary equipment matching ignores enhancement groups unless explicitly requested", () => {
  const model = {
    directOptions: [],
    selectionGroups: [
      {
        name: "Enhancements",
        entryGroupId: "enhancement-group",
        options: [{
          name: "Example Enhancement",
          entryId: "enhancement-option",
          entryGroupId: "enhancement-group",
          parentOptionName: "Example Enhancement",
          parentOptionId: "enhancement-option"
        }],
        selectionGroups: []
      },
      {
        name: "Wargear 1",
        entryGroupId: "wargear-group",
        options: [{
          name: "Bolt Pistol",
          entryId: "bolt-pistol",
          entryGroupId: "wargear-group",
          parentOptionName: "Bolt Pistol",
          parentOptionId: "bolt-pistol"
        }],
        selectionGroups: []
      }
    ]
  };

  const equipmentOnly = matchModelEquipmentOptions(
    model,
    [{ name: "Example Enhancement", count: 1 }]
  );
  assert.equal(equipmentOnly.matches.length, 0);
  assert.deepEqual(equipmentOnly.unmatched, ["Example Enhancement"]);
  assert.deepEqual(equipmentOnly.ambiguous, []);

  const explicitEnhancement = matchModelEquipmentOptions(
    model,
    [{ name: "Example Enhancement", count: 1 }],
    {},
    {},
    { includeEnhancements: true }
  );
  assert.equal(explicitEnhancement.matches.length, 1);
  assert.equal(explicitEnhancement.matches[0].option.entryId, "enhancement-option");
  assert.deepEqual(explicitEnhancement.unmatched, []);
  assert.deepEqual(explicitEnhancement.ambiguous, []);

  const ordinaryWeapon = matchModelEquipmentOptions(
    model,
    [{ name: "Bolt Pistol", count: 1 }]
  );
  assert.equal(ordinaryWeapon.matches.length, 1);
  assert.equal(ordinaryWeapon.matches[0].option.entryId, "bolt-pistol");
});


test("resolver matches a repeated named-model composite loadout across all model copies", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const child = (name, entryId, parentOptionId) => ({
    name,
    entryId,
    entryGroupId: "gravis-wargear",
    parentOptionName: parentOptionId,
    parentOptionId,
    linkConstraints: [
      { field: "selections", scope: "parent", type: "min", value: 1 },
      { field: "selections", scope: "parent", type: "max", value: 1 }
    ],
    number: 1,
    profiles: []
  });
  const model = {
    name: "Repeated Gravis",
    entryId: "repeated-gravis",
    profiles: [],
    constraints: [],
    directOptions: [],
    selectionGroups: [{
      name: "Wargear",
      entryGroupId: "gravis-wargear",
      constraints: [
        { field: "selections", scope: "parent", type: "min", value: 1 },
        { field: "selections", scope: "parent", type: "max", value: 1 }
      ],
      options: [
        child("Bolt pistol", "bundle-bolt", "Bolt pistol, Frag cannon, Knives and Fists"),
        child("Frag cannon", "bundle-frag", "Bolt pistol, Frag cannon, Knives and Fists"),
        child("Knives and Fists", "bundle-knives", "Bolt pistol, Frag cannon, Knives and Fists"),
        child("Bolt pistol", "other-bolt", "Bolt pistol, Hellstorm bolt rifle"),
        child("Hellstorm bolt rifle", "other-rifle", "Bolt pistol, Hellstorm bolt rifle")
      ],
      selectionGroups: []
    }]
  };
  const result = resolveAlnModelLoadout([model], {
    name: "Repeated Gravis unit",
    models: 2,
    modelBreakdown: [{ name: "Repeated Gravis", count: 2 }],
    modelEquipment: [{
      modelName: "Repeated Gravis",
      modelCount: 2,
      items: [
        { name: "Bolt pistol", count: 2 },
        { name: "Frag cannon", count: 2 },
        { name: "Knives and Fists", count: 2 }
      ]
    }],
    equipmentItems: [],
    weapons: []
  });
  assert.equal(result.ready, true, JSON.stringify(result));
  assert.deepEqual(result.models[0].selectedOptionCounts, {
    "bundle-bolt": 2,
    "bundle-frag": 2,
    "bundle-knives": 2
  });
  assert.deepEqual(result.models[0].selectedOptionConstraintCounts, {
    "bundle-bolt": 1,
    "bundle-frag": 1,
    "bundle-knives": 1
  });
});


test("unrequested global equipment profile aliases cannot overwrite a real ALN weapon profile with a normalized-key collision", () => {
  const {
    buildEquipmentProfilesByName,
    normalizeCatalogueName,
    matchModelEquipmentOptions
  } = require("../catalogue-resolver");
  const blasta = {
    name:"Lance-rokettes - Kiklat’",
    Range:"24",
    A:"2",
    BSWS:"5+",
    S:"4",
    AP:"0",
    D:"1",
    Keywords:"Blast 2"
  };
  const busta = {
    name:"Lance-rokettes - Kikass",
    Range:"24",
    A:"2",
    BSWS:"5+",
    S:"10",
    AP:"-2",
    D:"3",
    Keywords:""
  };
  const unit = {
    equipmentItems:[{name:"Lance-rokettes",count:1}],
    modelEquipment:[],
    weapons:[blasta,busta]
  };
  const profiles = buildEquipmentProfilesByName(unit,{
    // This unrelated faction-wide alias normalizes to the same key as the
    // source's genuine "Lance-rokettes - Kikass" weapon row.
    "Lance-rokettes Kikass":[
      "➤ Busta Rokkit Launcha - Standard",
      "➤ Busta Rokkit Launcha - Hunter"
    ],
    "Lance-rokettes":[
      "Lance-rokettes - Kiklat’",
      "Lance-rokettes - Kikass"
    ]
  });
  assert.equal(
    profiles[normalizeCatalogueName("Lance-rokettes - Kikass")],
    busta,
    "An alias for unselected equipment must not erase the raw ALN weapon profile."
  );
  assert.deepEqual(
    profiles[normalizeCatalogueName("Lance-rokettes")],
    [blasta,busta],
    "The selected Lance-rokettes option must still receive both explicit ALN firing modes."
  );

  const model = {
    name:"Trukk",
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 2",
      entryGroupId:"trukk-wargear-2",
      constraints:[{field:"selections",scope:"parent",type:"max",value:1}],
      options:[{
        name:"Rokkit launcha",
        entryId:"rokkit-launcha",
        entryGroupId:"trukk-wargear-2",
        parentOptionName:"Rokkit launcha",
        parentOptionId:"rokkit-launcha-parent",
        profiles:[
          {typeName:"Ranged Weapons",characteristics:{Range:"24",A:"2",BS:"5+",S:"4",AP:"0",D:"1",Keywords:"Blast 2"}},
          {typeName:"Ranged Weapons",characteristics:{Range:"24",A:"2",BS:"5+",S:"10",AP:"-2",D:"3",Keywords:""}}
        ]
      }],
      selectionGroups:[]
    }]
  };
  const matched = matchModelEquipmentOptions(
    model,
    unit.equipmentItems,
    {"Lance-rokettes":"Rokkit launcha"},
    profiles
  );
  assert.equal(matched.matches.length,1);
  assert.equal(matched.matches[0].option.entryId,"rokkit-launcha");
  assert.deepEqual(matched.unmatched,[]);
  assert.deepEqual(matched.ambiguous,[]);
});
