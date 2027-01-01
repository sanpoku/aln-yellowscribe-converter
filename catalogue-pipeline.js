const {
  resolveTopLevelEntry,
  resolveModelEntries,
  resolveUnitSelectionOptions,
  buildEquipmentProfilesByName,
  resolveAlnModelLoadout,
  matchModelEquipmentOptions,
  validateResolvedModelEquipmentGroups,
  buildCatalogueEntryIndex,
  normalizeCatalogueName,
  getConfiguredAlias
} = require("./catalogue-resolver");
const { getDefaultFactionAliases } = require("./faction-aliases");

function plainRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function mergeRecords(...values) {
  return Object.assign({}, ...values.map(plainRecord));
}

function countNamedItems(items) {
  const counts = new Map();
  for (const item of items || []) {
    const key = normalizeCatalogueName(item?.name);
    if (!key) continue;
    counts.set(key,(counts.get(key) || 0) + Number(item?.count || 1));
  }
  return counts;
}

function namedCountsMatch(actualItems,expectedCounts) {
  const actual = countNamedItems(actualItems);
  const expected = new Map(
    Object.entries(plainRecord(expectedCounts))
      .map(([name,count]) => [normalizeCatalogueName(name),Number(count)])
      .filter(([name,count]) => name && Number.isFinite(count))
  );
  if (!expected.size || actual.size !== expected.size) return false;
  for (const [name,count] of expected) {
    if (actual.get(name) !== count) return false;
  }
  return true;
}


/**
 * Resolve roster-specific unit aliases only when the complete declared roster
 * fingerprint matches. The title, expanded ALN card count and model total are
 * checked together so a common French unit label cannot alter unrelated lists.
 */
function matchesRosterFingerprint(data,when) {
  const conditions = plainRecord(when);
  if (typeof conditions.listTitle !== "string" ||
      data?.title !== conditions.listTitle) return false;
  if (conditions.unitSelections !== undefined &&
      Number(data.units.length) !== Number(conditions.unitSelections)) return false;
  const modelCount = (data?.units || []).reduce(
    (sum,unit) => sum + Number(unit?.models || 1),0
  );
  if (conditions.modelCount !== undefined &&
      modelCount !== Number(conditions.modelCount)) return false;
  return true;
}

/**
 * Resolve roster-specific unit aliases only when the complete declared roster
 * fingerprint matches. The title, expanded ALN card count and model total are
 * checked together so a common French unit label cannot alter unrelated lists.
 */
function resolveConditionalUnitAlias(data,sourceName,unitName,rulesByUnit) {
  const configuredRules =
    getConfiguredAlias(rulesByUnit,sourceName) ??
    getConfiguredAlias(rulesByUnit,unitName);
  if (!configuredRules) return null;
  const rules = Array.isArray(configuredRules) ? configuredRules : [configuredRules];
  for (const configuredRule of rules) {
    const rule = plainRecord(configuredRule);
    if (typeof rule.catalogueUnitName !== "string" ||
        !rule.catalogueUnitName.trim() ||
        !matchesRosterFingerprint(data,rule.when)) continue;
    return rule.catalogueUnitName.trim();
  }
  return null;
}

/**
 * Apply roster-specific resolver safeguards without changing other ALN lists
 * that happen to contain the same unit label.
 */
function resolveConditionalUnitSettings(scoped,data) {
  const resolved = { ...plainRecord(scoped) };
  const rules = plainRecord(scoped).conditionalSettings;
  const configuredRules = Array.isArray(rules) ? rules : (rules ? [rules] : []);
  for (const configuredRule of configuredRules) {
    const rule = plainRecord(configuredRule);
    if (!matchesRosterFingerprint(data,rule.when)) continue;
    Object.assign(resolved,plainRecord(rule.settings));
  }
  delete resolved.conditionalSettings;
  return resolved;
}

/**
 * Apply only explicitly declared equipment assignments whose complete ALN
 * composition guard matches. These rules are intentionally stricter than the
 * normal unitEquipmentAssignments map: they require a unit model total, an
 * exact aggregate equipment count, an exact model breakdown and the complete
 * named-model equipment blocks. This lets one roster prove an allocation
 * without changing another roster that happens to use the same weapon label.
 */
function resolveConditionalUnitEquipmentAssignments(scoped,alnUnit) {
  const assignments = { ...plainRecord(scoped.unitEquipmentAssignments) };
  const rulesByEquipment = plainRecord(scoped.conditionalUnitEquipmentAssignments);
  for (const [sourceEquipmentName,configuredRules] of Object.entries(rulesByEquipment)) {
    if (getConfiguredAlias(assignments,sourceEquipmentName)) continue;
    const sourceItems = (alnUnit?.equipmentItems || []).filter(item =>
      normalizeCatalogueName(item?.name) === normalizeCatalogueName(sourceEquipmentName)
    );
    if (sourceItems.length !== 1) continue;

    const rules = Array.isArray(configuredRules) ? configuredRules : [configuredRules];
    for (const configuredRule of rules) {
      const rule = plainRecord(configuredRule);
      const when = plainRecord(rule.when);
      const expectedModelBreakdown = plainRecord(when.modelBreakdown);
      const expectedNamedEquipment = plainRecord(when.namedModelEquipment);
      if (typeof rule.model !== "string" || !rule.model.trim() ||
          !Number.isFinite(Number(when.unitModels)) ||
          !Number.isFinite(Number(when.equipmentCount)) ||
          !Object.keys(expectedModelBreakdown).length ||
          !Object.keys(expectedNamedEquipment).length) continue;
      if (Number(alnUnit?.models || 1) !== Number(when.unitModels) ||
          Number(sourceItems[0].count || 1) !== Number(when.equipmentCount)) continue;

      const actualModels = countNamedItems(
        (alnUnit?.modelBreakdown || []).map(model => ({
          name:model.name,
          count:model.count
        }))
      );
      const expectedModels = new Map(
        Object.entries(expectedModelBreakdown)
          .map(([name,count]) => [normalizeCatalogueName(name),Number(count)])
          .filter(([name,count]) => name && Number.isFinite(count))
      );
      if (!expectedModels.size || actualModels.size !== expectedModels.size ||
          [...expectedModels].some(([name,count]) => actualModels.get(name) !== count)) continue;

      const expectedNamedRows = Object.entries(expectedNamedEquipment);
      const actualNamedRows = Array.isArray(alnUnit?.modelEquipment) ? alnUnit.modelEquipment : [];
      if (actualNamedRows.length !== expectedNamedRows.length) continue;
      const namedRowsMatch = expectedNamedRows.every(([modelName,equipment]) => {
        const matchingRows = actualNamedRows.filter(line =>
          normalizeCatalogueName(line?.modelName) === normalizeCatalogueName(modelName)
        );
        return matchingRows.length === 1 &&
          namedCountsMatch(matchingRows[0].items,equipment);
      });
      if (!namedRowsMatch) continue;

      assignments[sourceEquipmentName] = rule.model.trim();
      break;
    }
  }
  return assignments;
}

function collectOptionNames(model) {
  const names = new Map();
  for (const option of model?.directOptions || []) names.set(option.entryId, option.name);
  function visit(groups) {
    for (const group of groups || []) {
      for (const option of group.options || []) names.set(option.entryId, option.name);
      visit(group.selectionGroups || []);
    }
  }
  visit(model?.selectionGroups || []);
  return names;
}

function removeAutomaticDefaultForOption(record, selectedOption) {
  if (!record || !selectedOption?.entryGroupId) return [];
  const automaticDefaults = new Set(record.defaultSelectedOptionIds || []);
  if (!automaticDefaults.size) return [];

  const removed = [];
  function visit(groups) {
    for (const group of groups || []) {
      if (group.entryGroupId === selectedOption.entryGroupId &&
          group.defaultSelectionEntryId) {
        const defaultParentId = group.defaultSelectionEntryId;
        for (const option of group.options || []) {
          if (option.parentOptionId !== defaultParentId ||
              !automaticDefaults.has(option.entryId)) continue;
          removed.push(option.entryId);
        }
      }
      visit(group.selectionGroups || []);
    }
  }
  visit(record.model?.selectionGroups || []);

  if (removed.length) {
    const removedIds = new Set(removed);
    record.selectedOptionIds = record.selectedOptionIds.filter(id => !removedIds.has(id));
    for (const id of removed) {
      delete record.selectedOptionCounts[id];
      delete record.selectedOptionConstraintCounts[id];
    }
    record.defaultSelectedOptionIds = (record.defaultSelectedOptionIds || [])
      .filter(id => !removedIds.has(id));
  }
  return removed;
}

function resolveAlnCatalogueUnits(data, pack, config = {}) {
  if (!data || !Array.isArray(data.units) || data.units.length === 0) {
    throw new Error("The ALN list does not contain any units to resolve.");
  }
  if (!pack?.rootCatalogue || !Array.isArray(pack.catalogues) || !pack?.gameSystem) {
    throw new Error("A complete imported catalogue pack is required.");
  }

  const suppliedSettings = plainRecord(config);
  const defaults = plainRecord(getDefaultFactionAliases(pack.rootCatalogue.name));
  // Built-in faction aliases provide verified French ALN vocabulary while
  // explicit caller configuration takes precedence over every default.
  const settings = {
    ...defaults,
    ...suppliedSettings,
    unitAliases: mergeRecords(defaults.unitAliases, suppliedSettings.unitAliases),
    conditionalUnitAliases: mergeRecords(defaults.conditionalUnitAliases, suppliedSettings.conditionalUnitAliases),
    modelAliases: mergeRecords(defaults.modelAliases, suppliedSettings.modelAliases),
    modelEntryAliases: mergeRecords(defaults.modelEntryAliases, suppliedSettings.modelEntryAliases),
    equipmentAliases: mergeRecords(defaults.equipmentAliases, suppliedSettings.equipmentAliases),
    equipmentProfileAliases: mergeRecords(defaults.equipmentProfileAliases, suppliedSettings.equipmentProfileAliases),
    enhancementAliases: mergeRecords(defaults.enhancementAliases, suppliedSettings.enhancementAliases),
    units: mergeRecords(defaults.units, suppliedSettings.units)
  };
  // Nested model/wargear links may target entries owned by the selected root
  // faction catalogue itself, so every resolver receives the complete pack.
  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue => catalogue.id !== pack.rootCatalogue.id)
  ];
  const catalogueEntryIndex = buildCatalogueEntryIndex(catalogueContext);
  const unitAliases = plainRecord(settings.unitAliases);
  const scopedUnits = plainRecord(settings.units);
  const resolvedUnits = [];
  const reports = [];
  const issues = [];

  for (const alnUnit of data.units) {
    const sourceName = String(alnUnit.sourceName || alnUnit.name || "").trim();
    const unitName = String(alnUnit.name || sourceName).trim();
    const configuredUnitAlias =
      getConfiguredAlias(unitAliases, sourceName) ??
      getConfiguredAlias(unitAliases, unitName) ??
      resolveConditionalUnitAlias(
        data,
        sourceName,
        unitName,
        settings.conditionalUnitAliases
      );
    const catalogueUnitName = String(configuredUnitAlias ?? unitName).trim();
    const baseScoped = plainRecord(
      getConfiguredAlias(scopedUnits, sourceName) ??
      getConfiguredAlias(scopedUnits, unitName)
    );
    const scoped = resolveConditionalUnitSettings(baseScoped,data);
    const unitEquipmentAssignments = resolveConditionalUnitEquipmentAssignments(scoped,alnUnit);
    const resolvedEntry = resolveTopLevelEntry(
      pack.rootCatalogue,
      catalogueContext,
      catalogueUnitName,
      alnUnit,
      pack.topLevelCatalogues,
      catalogueEntryIndex,
      { strictAliasName: Boolean(configuredUnitAlias) }
    );
    if (!resolvedEntry) {
      const issue = {
        code: "unit_not_found",
        unit: unitName,
        catalogueUnitName,
        message: "No unique top-level catalogue entry matches this ALN unit."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName, matched: false, issues: [issue] });
      continue;
    }

    const matchedCatalogueUnitName = resolvedEntry.name || catalogueUnitName;
    const models = resolveModelEntries(
      resolvedEntry.entryId,
      resolvedEntry.target,
      catalogueContext,
      catalogueEntryIndex
    );
    if (!models.length) {
      const issue = {
        code: "models_not_found",
        unit: unitName,
        catalogueUnitName: matchedCatalogueUnitName,
        message: "The catalogue entry contains no resolvable model selections."
      };
      issues.push(issue);
      reports.push({ unit: unitName, catalogueUnitName: matchedCatalogueUnitName, matched: true, ready: false, issues: [issue] });
      continue;
    }

    const modelAliases = mergeRecords(settings.modelAliases, scoped.modelAliases);
    const modelEntryAliases = mergeRecords(settings.modelEntryAliases, scoped.modelEntryAliases);
    const equipmentAliases = mergeRecords(settings.equipmentAliases, scoped.equipmentAliases);
    const equipmentProfileAliases = mergeRecords(
      settings.equipmentProfileAliases,
      scoped.equipmentProfileAliases
    );
    const equipmentProfilesByName = buildEquipmentProfilesByName(
      alnUnit,
      equipmentProfileAliases
    );
    const unitSelectionModel = resolvedEntry.target.type === "unit"
      ? resolveUnitSelectionOptions(
          resolvedEntry.entryId,
          resolvedEntry.target,
          catalogueContext,
          catalogueEntryIndex
        )
      : null;
    const representedAbilityAliases = mergeRecords(
      settings.representedAbilityAliases,
      scoped.representedAbilityAliases
    );
    const catalogueAbilityProfiles = [
      ...(resolvedEntry.target.profiles || []),
      ...models.flatMap(model => model.profiles || [])
    ].filter(profile => /abilities/i.test(String(profile.typeName || "")));
    const representedAbilityItems = [];
    const ordinaryEquipmentItems = [];
    for (const item of alnUnit.equipmentItems || []) {
      const expectedAbilityName = getConfiguredAlias(representedAbilityAliases,item.name);
      const representedProfile = expectedAbilityName
        ? catalogueAbilityProfiles.find(profile =>
            normalizeCatalogueName(profile.name) === normalizeCatalogueName(expectedAbilityName)
          )
        : null;
      if (representedProfile) {
        representedAbilityItems.push({
          sourceName:item.name,
          catalogueProfileName:representedProfile.name,
          count:Number(item.count || 1)
        });
      } else {
        ordinaryEquipmentItems.push(item);
      }
    }

    const unitEquipmentItems = [];
    const unitAssignmentIssues = [];
    const modelEquipmentItems = [];
    for (const item of ordinaryEquipmentItems) {
      if (!unitSelectionModel) {
        modelEquipmentItems.push(item);
        continue;
      }

      // An explicit unit-scoped assignment is stronger than the heuristic
      // distinction between a unit-level option and one or more model-level
      // options. Route it directly to the model loadout resolver, which will
      // still validate the exact weapon profile and the catalogue parent
      // constraints. This avoids dropping a proven model assignment before
      // resolveAlnModelLoadout can apply unitEquipmentAssignments.
      const explicitModelAssignment = getConfiguredAlias(
        unitEquipmentAssignments,
        item.name
      );
      if (
        typeof explicitModelAssignment === "string" &&
        explicitModelAssignment.trim()
      ) {
        const explicitTargetModel = models.find(model =>
          normalizeCatalogueName(model.name) ===
          normalizeCatalogueName(explicitModelAssignment)
        );
        if (explicitTargetModel) {
          modelEquipmentItems.push(item);
        } else {
          unitAssignmentIssues.push({
            name:item.name,
            candidateModels:[],
            message:"Explicit unitEquipmentAssignments target does not resolve to a model in the selected catalogue unit."
          });
        }
        continue;
      }

      const unitMatch = matchModelEquipmentOptions(
        unitSelectionModel,
        [item],
        equipmentAliases,
        equipmentProfilesByName
      );
      const modelCandidates = models.filter(model => {
        const match = matchModelEquipmentOptions(
          model,
          [item],
          equipmentAliases,
          equipmentProfilesByName
        );
        return match.matches.length > 0 || match.ambiguous.length > 0;
      });
      const hasUnitCandidate = unitMatch.matches.length > 0 || unitMatch.ambiguous.length > 0;
      if (hasUnitCandidate && modelCandidates.length) {
        unitAssignmentIssues.push({
          name:item.name,
          candidateModels:modelCandidates.map(model => model.name),
          message:"This ALN equipment label matches both a unit-level catalogue option and one or more model-level options; its ownership cannot be inferred safely."
        });
      } else if (hasUnitCandidate) {
        unitEquipmentItems.push(item);
      } else {
        modelEquipmentItems.push(item);
      }
    }

    const unitEquipmentSelectionCounts = plainRecord(scoped.unitEquipmentSelectionCounts);
    const modelEquipmentQuantityAssignments = plainRecord(scoped.modelEquipmentQuantityAssignments);
    const equipmentRoutingEvidence = [];
    const unitEquipmentSelectionEvidence = [];
    const preparedModelEquipment = [];

    function normalizedModelRowName(name) {
      return normalizeCatalogueName(getConfiguredAlias(modelAliases,name) ?? name);
    }

    for (const line of alnUnit.modelEquipment || []) {
      const sourceRows = (alnUnit.modelBreakdown || []).filter(row =>
        normalizedModelRowName(row.name) === normalizedModelRowName(line.modelName)
      );
      const sourceRow = sourceRows.length === 1 ? sourceRows[0] : null;
      const keptItems = [];

      for (const item of Array.isArray(line.items) ? line.items : []) {
        const quantityRule = getConfiguredAlias(modelEquipmentQuantityAssignments,item.name);
        if (
          quantityRule &&
          typeof quantityRule === "object" &&
          sourceRow &&
          normalizeCatalogueName(line.modelName) === normalizeCatalogueName(quantityRule.sourceModelName)
        ) {
          const itemCount = Number(item.count === undefined ? 1 : item.count);
          const targetRows = (alnUnit.modelBreakdown || []).filter(row =>
            normalizedModelRowName(row.name) === normalizedModelRowName(quantityRule.targetModelName) &&
            Number(row.count) === itemCount &&
            normalizedModelRowName(row.name) !== normalizedModelRowName(sourceRow.name)
          );
          const targetModel = targetRows.length === 1
            ? models.find(model =>
                normalizeCatalogueName(model.name) === normalizedModelRowName(targetRows[0].name)
              )
            : null;
          const targetMatch = targetModel
            ? matchModelEquipmentOptions(targetModel,[item],equipmentAliases,equipmentProfilesByName)
            : null;
          if (
            targetRows.length === 1 &&
            Number(sourceRow.count) !== itemCount &&
            targetModel &&
            targetMatch &&
            !targetMatch.unmatched.length &&
            (targetMatch.matches.length > 0 || targetMatch.ambiguous.length > 0)
          ) {
            const targetName = targetRows[0].name;
            const sourceAlias = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
            const matchingRosterItem = (alnUnit.equipmentItems || []).find(candidate => {
              const candidateAlias = getConfiguredAlias(equipmentAliases,candidate.name) ?? candidate.name;
              return normalizeCatalogueName(candidateAlias) === normalizeCatalogueName(sourceAlias) &&
                Number(candidate.count === undefined ? 1 : candidate.count) === itemCount;
            });
            if (matchingRosterItem) {
              // This .figs row is headed by the sergeant, but its parenthetical
              // count exactly equals the ordinary model row and the same count
              // is already present in the roster-wide equipment inventory.
              // Keep the roster-wide inventory as the source of truth; retaining
              // this copy on the sergeant would duplicate the composite bundle.
              equipmentRoutingEvidence.push({
                sourceModelName:line.modelName,
                targetModelName:targetName,
                equipment:item.name,
                itemCount,
                targetModelCount:Number(targetRows[0].count),
                action:"deduplicated_against_roster_equipment_row"
              });
              continue;
            }
          }
        }

        const unitSelectionRule = getConfiguredAlias(unitEquipmentSelectionCounts,item.name);
        if (unitSelectionRule && typeof unitSelectionRule === "object" && unitSelectionModel) {
          const unitMatch = matchModelEquipmentOptions(
            unitSelectionModel,[item],equipmentAliases,equipmentProfilesByName
          );
          const modelCandidates = models.filter(model => {
            const match = matchModelEquipmentOptions(
              model,[item],equipmentAliases,equipmentProfilesByName
            );
            return match.matches.length > 0 || match.ambiguous.length > 0;
          });
          if (
            unitMatch.matches.length === 1 &&
            !unitMatch.unmatched.length &&
            !unitMatch.ambiguous.length &&
            modelCandidates.length === 0
          ) {
            unitEquipmentItems.push({
              ...item,
              sourceModelName:line.modelName,
              sourceModelEquipment:true
            });
            equipmentRoutingEvidence.push({
              sourceModelName:line.modelName,
              targetModelName:"Unit selection",
              equipment:item.name,
              itemCount:Number(item.count || 1)
            });
            continue;
          }
        }

        keptItems.push(item);
      }

      if (keptItems.length) preparedModelEquipment.push({...line,items:keptItems});
    }

    const normalizedUnitEquipmentItems = [];
    const consumedUnitEquipmentIndexes = new Set();
    for (let index = 0; index < unitEquipmentItems.length; index++) {
      if (consumedUnitEquipmentIndexes.has(index)) continue;
      const item = unitEquipmentItems[index];
      const rule = getConfiguredAlias(unitEquipmentSelectionCounts,item.name);
      if (!rule || typeof rule !== "object") {
        normalizedUnitEquipmentItems.push(item);
        continue;
      }

      const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
      const targetName = normalizeCatalogueName(aliasName);
      const related = unitEquipmentItems
        .map((candidate,candidateIndex) => ({candidate,candidateIndex}))
        .filter(({candidate,candidateIndex}) => {
          if (consumedUnitEquipmentIndexes.has(candidateIndex)) return false;
          const candidateRule = getConfiguredAlias(unitEquipmentSelectionCounts,candidate.name);
          const candidateAlias = getConfiguredAlias(equipmentAliases,candidate.name) ?? candidate.name;
          return Boolean(candidateRule) &&
            normalizeCatalogueName(candidateAlias) === targetName;
        });
      const sourceCount = related.reduce((sum,{candidate}) =>
        sum + Number(candidate.count === undefined ? 1 : candidate.count),0
      );
      for (const {candidateIndex} of related) consumedUnitEquipmentIndexes.add(candidateIndex);
      const selectionCount = Number(rule.selectionCount);
      const requireAllModels = rule.requireAllModels === true;
      const completeCoverage = requireAllModels
        ? sourceCount === Number(alnUnit.models)
        : true;
      const canNormalize = Number.isInteger(selectionCount) &&
        selectionCount > 0 &&
        completeCoverage;
      normalizedUnitEquipmentItems.push({
        ...item,
        count:canNormalize ? selectionCount : sourceCount,
        sourceCount
      });
      unitEquipmentSelectionEvidence.push({
        sourceName:item.name,
        catalogueOptionName:aliasName,
        sourceModelCount:sourceCount,
        unitModelCount:Number(alnUnit.models),
        selectionCount:canNormalize ? selectionCount : null,
        completeCoverage,
        normalized:canNormalize
      });
    }

    const modelAlnUnit = {
      ...alnUnit,
      equipmentItems:modelEquipmentItems,
      modelEquipment:preparedModelEquipment
    };
    if (unitName === "Kamion") {
      console.log("[Pipeline Kamion pre-loadout]",JSON.stringify({
        sourceName,
        unitName,
        configuredUnitAlias,
        catalogueUnitName,
        resolvedEntry:{name:resolvedEntry.name,type:resolvedEntry.target.type,entryId:resolvedEntry.entryId,targetId:resolvedEntry.target.id},
        modelCount:models.length,
        models:models.map(model=>({name:model.name,entryId:model.entryId,targetEntryId:model.targetEntryId,from:model.from,unitProfiles:(model.profiles||[]).filter(profile=>/unit/i.test(profile.typeName||""))})),
        unitSelectionModel:Boolean(unitSelectionModel),
        scopedKeys:Object.keys(scoped),
        baseScopedKeys:Object.keys(baseScoped),
        equipmentAliases,
        equipmentProfileAliases,
        unitEquipmentAssignments,
        equipmentItems:modelAlnUnit.equipmentItems,
        sourceModelEquipment:alnUnit.modelEquipment,
        preparedModelEquipment
      }));
    }
    const loadout = resolveAlnModelLoadout(models, modelAlnUnit, {
      modelAliases,
      modelEntryAliases,
      equipmentAliases,
      equipmentProfileAliases,
      equipmentProfileBlocks: plainRecord(scoped.equipmentProfileBlocks),
      equipmentCountMinimums: plainRecord(scoped.equipmentCountMinimums),
      unitEquipmentAssignments: plainRecord(unitEquipmentAssignments),
      modelCompositionAliases: plainRecord(scoped.modelCompositionAliases),
      unitEquipmentCountsIncludeNamedModels:
        scoped.unitEquipmentCountsIncludeNamedModels === true ||
        Array.isArray(scoped.unitEquipmentCountsIncludeNamedModels)
          ? scoped.unitEquipmentCountsIncludeNamedModels
          : false,
      allowUniformSingleModelTypeLoadout: scoped.allowUniformSingleModelTypeLoadout === true,
      allowExactDefaultParentBundle: scoped.allowExactDefaultParentBundle === true,
      reportEquipmentProfileMismatches: scoped.reportEquipmentProfileMismatches === true,
      requireInvulnerableSaveParity: scoped.requireInvulnerableSaveParity === true
    });

    if (unitName === "Kamion") {
      console.log("[Pipeline Kamion loadout]",JSON.stringify({
        ready:loadout.ready,
        models:loadout.models.map(record=>({model:record.model.name,number:record.number,selectedOptionIds:record.selectedOptionIds,selectedOptionCounts:record.selectedOptionCounts})),
        unresolvedModels:loadout.unresolvedModels,
        unmatchedEquipment:loadout.unmatchedEquipment,
        ambiguousEquipment:loadout.ambiguousEquipment,
        warnings:loadout.warnings
      }));
    }
    let unitSelectionLoadout = null;
    if (unitSelectionModel &&
        ((unitSelectionModel.directOptions || []).length ||
         (unitSelectionModel.selectionGroups || []).length)) {
      unitSelectionLoadout = resolveAlnModelLoadout([unitSelectionModel],{
        name:unitSelectionModel.name,
        models:1,
        modelBreakdown:[{name:unitSelectionModel.name,count:1,stats:null}],
        equipmentItems:normalizedUnitEquipmentItems,
        modelEquipment:[],
        weapons:[]
      },{
        equipmentAliases,
        equipmentProfileAliases
      });
    }

    // Enhancements may be linked from either a child model or the unit
    // entry. Resolve them across both scopes so a shared unit-level group is
    // not silently treated as an unmatched model enhancement.
    const enhancementAliases = mergeRecords(settings.enhancementAliases, scoped.enhancementAliases);
    const enhancementWarnings = [];
    const unresolvedEnhancements = [];
    const changedModelRecords = new Set();
    const changedUnitRecords = new Set();
    const enhancementTargets = [
      ...loadout.models.map(record => ({ record, scope:"model" })),
      ...(unitSelectionLoadout?.models || []).map(record => ({ record, scope:"unit" }))
    ];
    for (const rawEnhancement of alnUnit.enhancements || []) {
      const enhancementName = String(rawEnhancement || "").trim();
      if (!enhancementName) continue;

      const matchedModels = [];
      const ambiguousModels = [];
      for (const target of enhancementTargets) {
        const match = matchModelEquipmentOptions(
          target.record.model,
          [{ name:enhancementName, count:1 }],
          enhancementAliases,
          {},
          { includeEnhancements:true }
        );
        const physicalOwnerUnknown =
          target.scope === "model" && Number(target.record.number) > 1;
        if (
          !physicalOwnerUnknown &&
          match.matches.length === 1 &&
          !match.unmatched.length &&
          !match.ambiguous.length
        ) {
          matchedModels.push({ ...target, option:match.matches[0].option });
        } else if (match.ambiguous.length || physicalOwnerUnknown) {
          const label = target.scope === "unit"
            ? "Unit selection: " + target.record.model.name
            : target.record.model.name;
          ambiguousModels.push(
            target.scope === "model" && Number(target.record.number) > 1
              ? label + " (x" + target.record.number + ", physical owner not identified)"
              : label
          );
        }
      }

      if (matchedModels.length === 1 && ambiguousModels.length === 0) {
        const { record, option, scope } = matchedModels[0];
        if (!record.selectedOptionIds.includes(option.entryId)) {
          // A catalogue default (often "None") is only a placeholder for an
          // unspecified slot. A real ALN enhancement in that same group
          // replaces the automatically inserted default selection.
          removeAutomaticDefaultForOption(record,option);
          record.selectedOptionIds.push(option.entryId);
          record.selectedOptionCounts[option.entryId] =
            (record.selectedOptionCounts[option.entryId] || 0) + 1;
          record.selectedOptionConstraintCounts[option.entryId] =
            (record.selectedOptionConstraintCounts[option.entryId] || 0) + 1;
          (scope === "unit" ? changedUnitRecords : changedModelRecords).add(record);
        } else {
          enhancementWarnings.push({
            code:"duplicate_enhancement",
            unit:unitName,
            enhancement:enhancementName,
            model:scope === "unit" ? "Unit selection: " + record.model.name : record.model.name,
            message:"The enhancement is already selected through another ALN equipment field."
          });
        }
      } else if (matchedModels.length > 1 || ambiguousModels.length > 0) {
        unresolvedEnhancements.push(enhancementName);
        enhancementWarnings.push({
          code:"ambiguous_enhancement",
          unit:unitName,
          enhancement:enhancementName,
          candidateModels:[
            ...matchedModels.map(item =>
              item.scope === "unit"
                ? "Unit selection: " + item.record.model.name
                : item.record.model.name
            ),
            ...ambiguousModels
          ],
          message:"The enhancement matches more than one possible model or catalogue option."
        });
      } else {
        unresolvedEnhancements.push(enhancementName);
        enhancementWarnings.push({
          code:"unmatched_enhancement",
          unit:unitName,
          enhancement:enhancementName,
          message:"No model or unit-level catalogue selection exposes a matching enhancement option."
        });
      }
    }

    for (const record of changedModelRecords) {
      const warnings = validateResolvedModelEquipmentGroups(record);
      for (const warning of warnings) {
        if (!loadout.warnings.includes(warning)) loadout.warnings.push(warning);
      }
      if (warnings.length) loadout.ready = false;
    }
    for (const record of changedUnitRecords) {
      const warnings = validateResolvedModelEquipmentGroups(record);
      for (const warning of warnings) {
        if (!unitSelectionLoadout.warnings.includes(warning)) unitSelectionLoadout.warnings.push(warning);
      }
      if (warnings.length) unitSelectionLoadout.ready = false;
    }

    loadout.unresolvedEnhancements = [...new Set(unresolvedEnhancements)];
    loadout.enhancementWarnings = enhancementWarnings;
    const unitIssues = [];
    const displayIssues = [...enhancementWarnings];
    if (unitAssignmentIssues.length) {
      unitIssues.push({
        code:"ambiguous_unit_equipment_assignment",
        unit:unitName,
        details:unitAssignmentIssues
      });
    }
    if (!loadout.ready) {
      if (loadout.unresolvedModels.length) {
        unitIssues.push({
          code: "unresolved_models",
          unit: unitName,
          details: loadout.unresolvedModels
        });
      }
      if (loadout.unmatchedEquipment.length) {
        unitIssues.push({
          code: "unmatched_equipment",
          unit: unitName,
          details: loadout.unmatchedEquipment
        });
      }
      if (loadout.ambiguousEquipment.length) {
        unitIssues.push({
          code: "ambiguous_equipment",
          unit: unitName,
          details: loadout.ambiguousEquipment
        });
      }
      if (loadout.warnings.length) {
        unitIssues.push({
          code: "catalogue_constraints_or_warnings",
          unit: unitName,
          details: loadout.warnings
        });
      }
      if (!unitIssues.length) {
        unitIssues.push({
          code: "loadout_not_ready",
          unit: unitName,
          message: "The catalogue resolver did not mark this loadout as safe to export."
        });
      }
    }

    if (unitSelectionLoadout && !unitSelectionLoadout.ready) {
      unitIssues.push({
        code:"unit_level_catalogue_constraints_or_warnings",
        unit:unitName,
        details:[
          ...(unitSelectionLoadout.unresolvedModels || []),
          ...(unitSelectionLoadout.unmatchedEquipment || []),
          ...(unitSelectionLoadout.ambiguousEquipment || []),
          ...(unitSelectionLoadout.warnings || [])
        ]
      });
    }

    const optionNames = new Map();
    for (const model of models) {
      for (const [id, name] of collectOptionNames(model)) optionNames.set(id, name);
    }
    const unitOptionNames = unitSelectionModel
      ? collectOptionNames(unitSelectionModel)
      : new Map();
    const unitEquipmentReport = unitSelectionLoadout?.models?.[0]
      ? unitSelectionLoadout.models[0].selectedOptionIds.map(id => ({
          entryId:id,
          name:unitOptionNames.get(id) || id,
          count:unitSelectionLoadout.models[0].selectedOptionCounts[id] || 1
        }))
      : [];
    const modelReport = loadout.models.map(record => ({
      name: record.model.name,
      count: record.number,
      equipment: record.selectedOptionIds.map(id => ({
        entryId: id,
        name: optionNames.get(id) || id,
        count: record.selectedOptionCounts[id] || 1
      }))
    }));

    const ready = unitIssues.length === 0 &&
      loadout.ready &&
      (!unitSelectionLoadout || unitSelectionLoadout.ready);
    reports.push({
      unit: unitName,
      catalogueUnitName: matchedCatalogueUnitName,
      matched: true,
      ready,
      models: modelReport,
      unitEquipment:unitEquipmentReport,
      ...(Array.isArray(alnUnit.modelComponents) && alnUnit.modelComponents.length
        ? {
            modelComponents: alnUnit.modelComponents,
            listedPhysicalParts: alnUnit.listedPhysicalParts
          }
        : {}),
      enhancements: {
        importedAsCatalogueSelections: (alnUnit.enhancements || []).length - loadout.unresolvedEnhancements.length,
        preservedAsNotes: loadout.unresolvedEnhancements
      },
      representedAbilities:representedAbilityItems,
      equipmentRoutingEvidence,
      unitEquipmentSelectionEvidence,
      warnings: enhancementWarnings,
      issues: [...displayIssues, ...unitIssues]
    });

    if (ready) {
      resolvedUnits.push({
        alnUnit,
        resolvedEntry,
        loadout,
        ...(unitSelectionLoadout ? {unitSelectionLoadout} : {})
      });
    } else {
      issues.push(...unitIssues);
    }
  }

  return {
    ready: issues.length === 0 && resolvedUnits.length === data.units.length,
    resolvedUnits,
    reports,
    issues
  };
}

module.exports = { resolveAlnCatalogueUnits };
