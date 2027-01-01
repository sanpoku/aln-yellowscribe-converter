/**
 * Helpers for building BattleScribe/NewRecruit composite IDs from catalogue data.
 *
 * NewRecruit's .ros/.rosz serializer does not use a target entry ID by itself
 * when that entry is reached through a catalogue link. It serializes the link
 * ID and target ID as a composite path. See the NewRecruit export internals
 * specification referenced in README.
 */
function linkedEntryPath(link, target) {
  if (!link?.id || !target?.id) throw new Error("Catalogue link and target entry must have IDs.");
  return `${link.id}::${target.id}`;
}

function parentPath(value) {
  if (typeof value === "string" && value.trim()) return value;
  if (value?.path) return value.path;
  if (value?.id) return value.id;
  throw new Error("Parent catalogue path must be provided.");
}

function linkedChildEntryPath(parent, child) {
  const prefix = parentPath(parent);
  if (!child?.id) throw new Error("Child entry must have an ID.");
  if (child.link) {
    if (!child.link.id || !child.link.targetId) throw new Error("Nested catalogue link must have an ID and targetId.");
    return `${prefix}::${child.link.id}::${child.link.targetId}`;
  }
  return `${prefix}::${child.id}`;
}

function linkedGroupPath(parent, group) {
  const prefix = parentPath(parent);
  if (!group?.id) throw new Error("Selection group must have an ID.");
  return `${prefix}::${group.id}`;
}

function resolveGroupOptions(parent, group, catalogues = [], parentGroupNames = [], entryIndex = null) {
  const groupPath = linkedGroupPath(parent,group);
  const groupNamePath = [...parentGroupNames,group.name || ""].filter(Boolean).join("::");
  const options = [];
  for (const option of group.selectionEntries || []) {
    const links = option.entryLinks || [];
    if (links.length) {
      options.push(...links.map(link => {
        const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
        return {
        name:link.name || option.name,
        entryId:linkedChildEntryPath(parent,{id:link.targetId,link}),
        entryGroupId:groupPath,
        from:"group",
        group:groupNamePath,
        parentOptionName:option.name,
        parentOptionId:option.id,
        targetEntryId:link.targetId,
        parentSelectionConstraints:option.constraints || [],
        parentSelectionModifiers:option.modifiers || [],
        targetConstraints:target?.constraints || [],
        targetModifiers:target?.modifiers || [],
        linkConstraints:link.constraints || [],
        linkModifiers:link.modifiers || [],
        number:link.defaultAmount ?? option.defaultAmount ?? 1,
        type:target?.type || option.type || "upgrade",
        profiles:target?.profiles || link.profiles || option.profiles || [],
        constraints:[...(option.constraints || []), ...(target?.constraints || [])]
      };
      }));
    } else {
      options.push({
        name:option.name,
        entryId:linkedChildEntryPath(parent,option),
        entryGroupId:groupPath,
        from:"group",
        group:groupNamePath,
        parentOptionName:option.name,
        parentOptionId:option.id,
        targetEntryId:option.id,
        parentSelectionConstraints:option.constraints || [],
        parentSelectionModifiers:option.modifiers || [],
        targetConstraints:[],
        targetModifiers:[],
        number:option.defaultAmount ?? 1,
        type:option.type || "upgrade",
        profiles:option.profiles || [],
        constraints:option.constraints || []
      });
    }
  }
  for (const link of group.entryLinks || []) {
    if (link.type === "selectionEntryGroup") continue;
    const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
    options.push({
      name:link.name,
      entryId:linkedChildEntryPath(parent,{id:link.targetId,link}),
      entryGroupId:groupPath,
      from:"group",
      group:groupNamePath,
      parentOptionName:link.name,
      parentOptionId:link.id,
      targetEntryId:link.targetId,
      parentSelectionConstraints:link.constraints || [],
      parentSelectionModifiers:link.modifiers || [],
      targetConstraints:target?.constraints || [],
      targetModifiers:target?.modifiers || [],
      linkConstraints:link.constraints || [],
      linkModifiers:link.modifiers || [],
      number:link.defaultAmount ?? 1,
      type:target?.type || "upgrade",
      profiles:target?.profiles || link.profiles || [],
      constraints:target?.constraints || []
    });
  }
  return options;
}

function isModelSelectionGroup(group,catalogues = [],entryIndex = null) {
  if ((group?.selectionEntries || []).some(entry => entry?.type === "model")) {
    return true;
  }
  return (group?.entryLinks || []).some(link => {
    if (!link?.targetId) return false;
    const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
    return target?.type === "model";
  });
}

function resolveLinkedSelectionGroups(
  parent,
  links,
  catalogues = [],
  parentGroupNames = [],
  entryIndex = null,
  ancestorGroupIds = new Set(),
  excludeModelGroups = false
) {
  const resolved = [];
  for (const link of links || []) {
    if (link.type !== "selectionEntryGroup" || !link.id || !link.targetId) continue;
    const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
    if (!target?.id || ancestorGroupIds.has(target.id)) continue;

    const linkedParent = parentPath(parent) + "::" + link.id;
    const group = {
      ...target,
      name:link.name || target.name || "",
      constraints:[...(target.constraints || []),...(link.constraints || [])],
      defaultSelectionEntryId:link.defaultSelectionEntryId || target.defaultSelectionEntryId
    };
    const groupPath = linkedGroupPath(linkedParent,group);
    const options = resolveGroupOptions(linkedParent,group,catalogues,parentGroupNames,entryIndex);
    // Detect model groups from their raw entries before expanding child links.
    // A model entry may itself link to equipment; expanding first would make
    // that equipment look like a unit-level option and create false ambiguity.
    if (excludeModelGroups &&
        (isModelSelectionGroup(group,catalogues,entryIndex) ||
         options.some(option => option.type === "model"))) continue;

    const nextAncestors = new Set(ancestorGroupIds);
    nextAncestors.add(target.id);
    const groupNames = [...parentGroupNames,group.name || ""].filter(Boolean);
    resolved.push({
      ...group,
      entryGroupId:groupPath,
      options,
      selectionGroups:[
        ...resolveNestedSelectionGroups(
          groupPath,
          target.selectionEntryGroups || [],
          catalogues,
          groupNames,
          entryIndex,
          nextAncestors,
          excludeModelGroups
        ),
        ...resolveLinkedSelectionGroups(
          groupPath,
          target.entryLinks || [],
          catalogues,
          groupNames,
          entryIndex,
          nextAncestors,
          excludeModelGroups
        )
      ]
    });
  }
  return resolved;
}

function resolveNestedSelectionGroups(
  parent,
  groups,
  catalogues = [],
  parentGroupNames = [],
  entryIndex = null,
  ancestorGroupIds = new Set(),
  excludeModelGroups = false
) {
  const resolved = [];
  for (const group of groups || []) {
    if (!group?.id || ancestorGroupIds.has(group.id)) continue;
    const groupPath = linkedGroupPath(parent,group);
    const groupNames = [...parentGroupNames,group.name || ""].filter(Boolean);
    const options = resolveGroupOptions(parent,group,catalogues,parentGroupNames,entryIndex);
    if (excludeModelGroups && options.some(option => option.type === "model")) continue;

    const nextAncestors = new Set(ancestorGroupIds);
    nextAncestors.add(group.id);
    resolved.push({
      ...group,
      entryGroupId:groupPath,
      options,
      selectionGroups:[
        ...resolveNestedSelectionGroups(
          groupPath,
          group.selectionEntryGroups || [],
          catalogues,
          groupNames,
          entryIndex,
          nextAncestors,
          excludeModelGroups
        ),
        ...resolveLinkedSelectionGroups(
          groupPath,
          group.entryLinks || [],
          catalogues,
          groupNames,
          entryIndex,
          nextAncestors,
          excludeModelGroups
        )
      ]
    });
  }
  return resolved;
}

function resolveModelEntries(rootLink, unitEntry, catalogues = [], entryIndex = null) {
  const rootPath = parentPath(rootLink);
  const resolveModel = (entry,path,groupInfo = null,linkConstraints = []) => ({
    name: entry.name,
    entryId: path,
    targetEntryId:entry.id,
    catalogueUnitEntryId:unitEntry?.id || "",
    modifiers:entry.modifiers || [],
    ...(groupInfo ? {
      entryGroupId:groupInfo.entryGroupId,
      from:"group",
      group:groupInfo.group,
      entryGroupConstraints:groupInfo.constraints || [],
      entryGroupAncestors:groupInfo.ancestors || [{
        entryGroupId:groupInfo.entryGroupId,
        group:groupInfo.group,
        constraints:groupInfo.constraints || []
      }]
    } : { from:"entry" }),
    profiles: entry.profiles || [],
    categoryLinks: entry.categoryLinks || [],
    constraints:[...(entry.constraints || []),...linkConstraints],
    selectionGroups: [
      ...resolveNestedSelectionGroups(
        path,
        entry.selectionEntryGroups || [],
        catalogues,
        [],
        entryIndex,
        new Set(entry.id ? [entry.id] : [])
      ),
      ...resolveLinkedSelectionGroups(
        path,
        entry.entryLinks || [],
        catalogues,
        [],
        entryIndex,
        new Set(entry.id ? [entry.id] : [])
      )
    ],
    directOptions: [
      ...(entry.selectionEntries || []).map(option => ({
        name: option.name,
        entryId: linkedChildEntryPath(path, option),
        from: "entry",
        parentOptionName:option.name,
        parentOptionId:option.id,
        targetEntryId:option.id,
        parentSelectionConstraints:option.constraints || [],
        parentSelectionModifiers:option.modifiers || [],
        targetConstraints:[],
        targetModifiers:[],
        number: option.defaultAmount ?? 1,
        type: option.type || "upgrade",
        profiles: option.profiles || [],
        constraints:option.constraints || []
      })),
      ...(entry.entryLinks || [])
        .filter(link => link.type !== "selectionEntryGroup")
        .map(link => {
          const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
          return {
            name: link.name,
            entryId: linkedChildEntryPath(path, { id: link.targetId, link }),
            from: "entry",
            parentOptionName:link.name,
            parentOptionId:link.id,
            targetEntryId:link.targetId,
            parentSelectionConstraints:link.constraints || [],
            parentSelectionModifiers:link.modifiers || [],
            targetConstraints:target?.constraints || [],
            targetModifiers:target?.modifiers || [],
            linkConstraints:link.constraints || [],
            linkModifiers:link.modifiers || [],
            number: link.defaultAmount ?? 1,
            type: target?.type || "upgrade",
            profiles: target?.profiles || link.profiles || [],
            constraints:target?.constraints || []
          };
        })
    ]
  });

  if (unitEntry?.type === "model") {
    return [resolveModel(unitEntry,rootPath)];
  }

  const directModels = [
    ...(unitEntry?.selectionEntries || [])
      .filter(entry => entry.type === "model")
      .map(entry => resolveModel(entry,linkedChildEntryPath(rootPath,entry))),
    ...(unitEntry?.entryLinks || []).flatMap(link => {
      if (!link?.id || !link.targetId || link.type === "selectionEntryGroup") return [];
      const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
      if (target?.type !== "model") return [];
      return [resolveModel(
        target,
        linkedChildEntryPath(rootPath,{id:target.id,link}),
        null,
        link.constraints || []
      )];
    })
  ];

  // Catalogue compositions are not always one level deep. Walk every selection
  // group so models nested under role/weapon subgroups keep their complete
  // composite path and the immediate group required by the ROS selection.
  const groupedModels = [];
  function addModelsFromGroup(group,groupPath,groupInfo) {
    for (const entry of group.selectionEntries || []) {
      if (entry.type === "model") {
        groupedModels.push(resolveModel(
          entry,
          linkedChildEntryPath(groupPath,entry),
          groupInfo
        ));
      }
    }
    for (const link of group.entryLinks || []) {
      if (!link?.id || !link.targetId || link.type === "selectionEntryGroup") continue;
      const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
      if (target?.type !== "model") continue;
      groupedModels.push(resolveModel(
        target,
        linkedChildEntryPath(groupPath,{id:target.id,link}),
        groupInfo,
        link.constraints || []
      ));
    }
  }

  function walkLinkedGroups(links,parent,ancestors = [],ancestorIds = new Set(),parentGroupInfos = []) {
    for (const link of links || []) {
      if (link?.type !== "selectionEntryGroup" || !link.id || !link.targetId) continue;
      const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
      if (!target?.id || ancestorIds.has(target.id)) continue;

      const groupName = link.name || target.name || "";
      const linkedParent = parentPath(parent) + "::" + link.id;
      const groupPath = linkedGroupPath(linkedParent,target);
      const currentGroupInfo = {
        entryGroupId:groupPath,
        group:[...ancestors,groupName].filter(Boolean).join("::"),
        constraints:[...(target.constraints || []),...(link.constraints || [])]
      };
      const groupInfo = {
        ...currentGroupInfo,
        ancestors:[...parentGroupInfos,currentGroupInfo]
      };
      addModelsFromGroup(target,groupPath,groupInfo);

      const nextAncestors = new Set(ancestorIds);
      nextAncestors.add(target.id);
      const nextNames = [...ancestors,groupName];
      walkGroups(target.selectionEntryGroups,groupPath,nextNames,nextAncestors,groupInfo.ancestors);
      walkLinkedGroups(target.entryLinks,groupPath,nextNames,nextAncestors,groupInfo.ancestors);
    }
  }

  function walkGroups(groups,parent,ancestors = [],ancestorIds = new Set(),parentGroupInfos = []) {
    for (const group of groups || []) {
      if (!group?.id || ancestorIds.has(group.id)) continue;
      const groupPath = linkedGroupPath(parent,group);
      const currentGroupInfo = {
        entryGroupId:groupPath,
        group:[...ancestors,group.name || ""].filter(Boolean).join("::"),
        constraints:group.constraints || []
      };
      const groupInfo = {
        ...currentGroupInfo,
        ancestors:[...parentGroupInfos,currentGroupInfo]
      };
      addModelsFromGroup(group,groupPath,groupInfo);

      const nextAncestors = new Set(ancestorIds);
      nextAncestors.add(group.id);
      const nextNames = [...ancestors,group.name || ""];
      walkGroups(group.selectionEntryGroups,groupPath,nextNames,nextAncestors,groupInfo.ancestors);
      walkLinkedGroups(group.entryLinks,groupPath,nextNames,nextAncestors,groupInfo.ancestors);
    }
  }
  const modelGroupAncestors = new Set(unitEntry?.id ? [unitEntry.id] : []);
  walkGroups(unitEntry?.selectionEntryGroups,rootPath,[],modelGroupAncestors,[]);
  walkLinkedGroups(unitEntry?.entryLinks,rootPath,[],modelGroupAncestors,[]);

  const resolvedModels = [...directModels, ...groupedModels];

  // Some single-model catalogue entries store the only Unit profile on the
  // parent unit rather than on the child model. Reuse that profile strictly
  // for one-model compositions; copying a squad-level profile onto several
  // different model types would create false matches.
  for (const model of resolvedModels) {
    model.matchingProfiles = model.profiles || [];
  }
  if (resolvedModels.length === 1) {
    const model = resolvedModels[0];
    const hasUnitProfile = (model.profiles || []).some(profile =>
      normalizeCatalogueName(profile.typeName) === "unit"
    );
    const parentUnitProfiles = (unitEntry?.profiles || []).filter(profile =>
      normalizeCatalogueName(profile.typeName) === "unit"
    );
    if (!hasUnitProfile && parentUnitProfiles.length === 1) {
      model.matchingProfiles = [...(model.profiles || []), ...parentUnitProfiles];
    }
  }

  return resolvedModels;
}


/**
 * Resolve options attached directly to a unit entry, separately from model
 * selections. A unit's Models group is deliberately excluded: those model
 * entries are handled by resolveModelEntries and must not be serialized twice.
 */
function resolveUnitSelectionOptions(unitPath, unitEntry, catalogues = [], entryIndex = null) {
  if (unitEntry?.type !== "unit") return null;
  const rootPath = parentPath(unitPath);
  const directOptions = [
    ...(unitEntry.selectionEntries || [])
      .filter(option => option.type !== "model")
      .map(option => ({
        name:option.name,
        entryId:linkedChildEntryPath(rootPath,option),
        from:"entry",
        parentOptionName:option.name,
        parentOptionId:option.id,
        targetEntryId:option.id,
        parentSelectionConstraints:option.constraints || [],
        parentSelectionModifiers:option.modifiers || [],
        targetConstraints:[],
        targetModifiers:[],
        number:option.defaultAmount ?? 1,
        type:option.type || "upgrade",
        profiles:option.profiles || [],
        constraints:option.constraints || []
      })),
    ...(unitEntry.entryLinks || []).flatMap(link => {
      const target = findCatalogueEntry(catalogues,link.targetId,entryIndex);
      if (target?.type === "model" || link.type === "selectionEntryGroup") return [];
      return [{
        name:link.name || target?.name || "",
        entryId:linkedChildEntryPath(rootPath,{id:link.targetId,link}),
        from:"entry",
        parentOptionName:link.name || target?.name || "",
        parentOptionId:link.id,
        targetEntryId:link.targetId,
        parentSelectionConstraints:link.constraints || [],
        parentSelectionModifiers:link.modifiers || [],
        targetConstraints:target?.constraints || [],
        targetModifiers:target?.modifiers || [],
        linkConstraints:link.constraints || [],
        linkModifiers:link.modifiers || [],
        number:link.defaultAmount ?? 1,
        type:target?.type || "upgrade",
        profiles:target?.profiles || link.profiles || [],
        constraints:[...(link.constraints || []),...(target?.constraints || [])]
      }];
    })
  ];

  function resolveUnitGroups(groups,parent,ancestors = [],ancestorGroupIds = new Set()) {
    const resolved = [];
    for (const group of groups || []) {
      if (!group?.id || ancestorGroupIds.has(group.id)) continue;
      // Do not expand equipment links nested inside model entries when
      // building the unit-level selection tree.
      if (isModelSelectionGroup(group,catalogues,entryIndex)) continue;
      const groupOptions = resolveGroupOptions(parent,group,catalogues,ancestors,entryIndex);
      if (groupOptions.some(option => option.type === "model")) continue;
      const groupPath = linkedGroupPath(parent,group);
      const groupNamePath = [...ancestors,group.name || ""].filter(Boolean);
      const nextAncestors = new Set(ancestorGroupIds);
      nextAncestors.add(group.id);
      const selectionGroups = [
        ...resolveUnitGroups(
          group.selectionEntryGroups || [],
          groupPath,
          groupNamePath,
          nextAncestors
        ),
        ...resolveLinkedSelectionGroups(
          groupPath,
          group.entryLinks || [],
          catalogues,
          groupNamePath,
          entryIndex,
          nextAncestors,
          true
        )
      ];
      const hasRequiredSelection = (group.constraints || []).some(constraint =>
        constraint.field === "selections" &&
        constraint.scope === "parent" &&
        constraint.type === "min" &&
        Number(constraint.value) > 0
      );
      const hasDefaultSelection = Boolean(group.defaultSelectionEntryId);
      // An empty optional group carries no unit-level selection data, but an
      // empty required/defaulted group is still a catalogue contract. Preserve
      // it so the loadout validator can block an impossible or broken selection.
      if (!groupOptions.length && !selectionGroups.length &&
          !hasRequiredSelection && !hasDefaultSelection) continue;
      resolved.push({
        ...group,
        entryGroupId:groupPath,
        options:groupOptions,
        selectionGroups
      });
    }
    return resolved;
  }

  return {
    name:unitEntry.name || "Unit selections",
    entryId:rootPath,
    from:"entry",
    profiles:[],
    categoryLinks:[],
    constraints:unitEntry.constraints || [],
    directOptions,
    selectionGroups:[
      ...resolveUnitGroups(
        unitEntry.selectionEntryGroups || [],
        rootPath,
        [],
        new Set(unitEntry.id ? [unitEntry.id] : [])
      ),
      ...resolveLinkedSelectionGroups(
        rootPath,
        unitEntry.entryLinks || [],
        catalogues,
        [],
        entryIndex,
        new Set(unitEntry.id ? [unitEntry.id] : []),
        true
      )
    ]
  };
}

function normalizeCatalogueName(value) {
  return String(value || "")
    .replace(/[œŒ]/g, "oe")
    .replace(/[æÆ]/g, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Read an explicit mapping without making its key dependent on the exact
 * casing, accents, apostrophes, or punctuation used by the ALN parser.
 * If several normalized keys point to different values, fail closed instead
 * of allowing object insertion order to decide which mapping is used.
 */
function getConfiguredAlias(aliases, sourceName) {
  if (!aliases || typeof aliases !== "object" || Array.isArray(aliases)) return undefined;
  const source = String(sourceName ?? "").trim();
  if (!source) return undefined;
  const normalized = normalizeCatalogueName(source);
  if (!normalized) return undefined;
  const matches = Object.entries(aliases).filter(([key]) =>
    normalizeCatalogueName(key) === normalized
  );
  if (!matches.length) return undefined;

  const signatures = new Set(matches.map(([,value]) => {
    if (typeof value === "string") return "string:" + normalizeCatalogueName(value);
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }));
  if (signatures.size > 1) {
    throw new Error(
      'Conflicting configured aliases normalize to "' + normalized + '": ' +
      matches.map(([key]) => JSON.stringify(key)).join(", ") + "."
    );
  }

  // Exact spelling is preferred only after all normalized collisions have
  // been checked. An exact key must not hide a contradictory accented or
  // punctuated key that collapses to the same ALN label.
  const exact = matches.find(([key]) => key === source);
  return exact ? exact[1] : matches[0][1];
}

/**
 * Match ALN equipment names to options available on a single resolved model.
 * The caller supplies French/English aliases explicitly; fuzzy partial matches
 * are intentionally avoided because choosing the wrong wargear silently would
 * create an invalid roster.
 */
function normalizeWeaponValue(value) {
  return String(value ?? "")
    .replace(/[’‘]/g,"'")
    .replace(/m[éeê]l[ée]e/gi,"melee")
    .replace(/["”]/g,"")
    .replace(/\s+/g,"")
    .toLowerCase();
}

function normalizeWeaponHitValue(value) {
  const normalized = normalizeWeaponValue(value);
  // ALN's French weapon tables commonly omit the trailing "+" for a melee
  // hit value (for example 4), while the same BattleScribe WS characteristic
  // is encoded as 4+. Limit this normalization to BS/WS only.
  if (/^\d+$/.test(normalized)) return `${normalized}+`;
  // ALN exports "-" for weapons that do not roll a hit test, while
  // BattleScribe catalogues encode the same non-applicable characteristic as
  // "N/A". This equivalence is limited to BS/WS and never masks stat changes.
  if (/^[-–—]$/.test(normalized) || ["na","n/a","notapplicable"].includes(normalized)) {
    return "notapplicable";
  }
  return normalized;
}

function weaponProfileMatches(alnWeapon, catalogueProfile) {
  if (!alnWeapon || !catalogueProfile?.characteristics) return false;
  const range = alnWeapon.Range || "";
  const melee = /m[éeê]l[ée]e/i.test(range);
  const expectedType = melee ? "Melee Weapons" : "Ranged Weapons";
  if (catalogueProfile.typeName && catalogueProfile.typeName !== expectedType) return false;
  const actual = catalogueProfile.characteristics;
  const comparisonKeys = melee
    ? ["A","WS","WS/BS","WS/CT","S","AP","D"]
    : ["Range","A","BS","BS/WS","CT/WS","S","AP","D"];
  const hasCatalogueWeaponData = comparisonKeys.some(key =>
    actual[key] != null && String(actual[key]).trim() !== ""
  );
  // Some BSData entries are valid named wargear options with intentionally
  // empty characteristics. An empty profile is unknown evidence, not a
  // contradictory statline; the caller may still accept an exact name match.
  if (!hasCatalogueWeaponData) return null;
  const hit = melee
    ? (actual.WS || actual["WS/BS"] || actual["WS/CT"])
    : (actual.BS || actual["BS/WS"] || actual["CT/WS"]);
  const expected = [
    ...(melee ? [] : [[range,actual.Range]]),
    [alnWeapon.A,actual.A],
    [alnWeapon.BSWS,hit],
    [alnWeapon.S,actual.S],
    [alnWeapon.AP,actual.AP],
    [alnWeapon.D,actual.D]
  ];
  const hitIndex = melee ? 1 : 2;
  return expected.every(([left,right],index) =>
    left !== undefined && left !== null && right !== undefined && right !== null &&
    (index === hitIndex
      ? normalizeWeaponHitValue(left) === normalizeWeaponHitValue(right)
      : normalizeWeaponValue(left) === normalizeWeaponValue(right))
  );
}

function buildEquipmentProfilesByName(alnUnit, equipmentProfileAliases = {}) {
  const equipmentProfilesByName = Object.create(null);
  const requestedEquipmentNames = new Set([
    ...(alnUnit?.equipmentItems || []).map(item => item?.name),
    ...(alnUnit?.modelEquipment || []).flatMap(line =>
      Array.isArray(line?.items) ? line.items.map(item => item?.name) : []
    )
  ].map(normalizeCatalogueName).filter(Boolean));
  for (const weapon of alnUnit?.weapons || []) {
    const key = normalizeCatalogueName(weapon.name);
    if (!key) continue;
    if (equipmentProfilesByName[key] &&
        JSON.stringify(equipmentProfilesByName[key]) !== JSON.stringify(weapon)) {
      equipmentProfilesByName[key] = null;
    } else if (!(key in equipmentProfilesByName)) {
      equipmentProfilesByName[key] = weapon;
    }
  }
  for (const sourceEquipmentName of Object.keys(equipmentProfileAliases || {})) {
    const equipmentKey = normalizeCatalogueName(sourceEquipmentName);
    // Faction-wide aliases can belong to a different roster and may normalize
    // to the same key as a real weapon profile in this ALN source. In that case,
    // an unrequested alias must not overwrite the source weapon row. Keep other
    // alias entries available for pipeline paths that route named-model or
    // normalized selections later in the resolution process.
    if (!requestedEquipmentNames.has(equipmentKey) &&
        equipmentProfilesByName[equipmentKey] !== undefined) continue;
    const configuredNames = getConfiguredAlias(equipmentProfileAliases,sourceEquipmentName);
    const profileNames = Array.isArray(configuredNames)
      ? configuredNames
      : [configuredNames];
    if (!profileNames.length || profileNames.some(name => typeof name !== "string" || !name.trim())) continue;
    const sourceProfiles = profileNames.map(name =>
      equipmentProfilesByName[normalizeCatalogueName(name)]
    );
    // No ALN weapon rows at all means there is no profile evidence to compare,
    // so the explicit equipment-name alias remains usable. But a raw row using
    // the equipment label itself is not a substitute for an explicitly
    // configured multi-row profile (for example ranged + melee): it may
    // describe only one mode and must not silently bypass that requirement.
    const anyConfiguredProfilePresent = sourceProfiles.some(profile => profile !== undefined);
    if (!anyConfiguredProfilePresent) {
      if (equipmentProfilesByName[equipmentKey] !== undefined) {
        equipmentProfilesByName[equipmentKey] = null;
      }
      continue;
    }
    if (sourceProfiles.every(profile => profile && !Array.isArray(profile))) {
      equipmentProfilesByName[equipmentKey] = sourceProfiles;
    } else {
      equipmentProfilesByName[equipmentKey] = null;
    }
  }
  return equipmentProfilesByName;
}

function matchModelEquipmentOptions(
  model,
  requestedItems,
  aliases = {},
  equipmentProfilesByName = {},
  searchOptions = {}
) {
  const available = [];
  const groupsById = new Map();
  const includeEnhancements = searchOptions.includeEnhancements === true;
  function visitGroups(groups) {
    for (const group of groups || []) {
      // Enhancements are army-level character upgrades, not ordinary wargear.
      // Keep them out of equipment matching unless the caller is explicitly
      // resolving an ALN enhancement row.
      if (
        !includeEnhancements &&
        normalizeCatalogueName(group?.name) === "enhancements"
      ) {
        continue;
      }
      if (group?.entryGroupId) groupsById.set(group.entryGroupId, group);
      available.push(...(group.options || []));
      visitGroups(group.selectionGroups || []);
    }
  }
  available.push(...(model?.directOptions || []));
  visitGroups(model?.selectionGroups || []);

  const result = {
    selectedOptionIds: [],
    selectedOptionCounts: {},
    selectedOptionConstraintCounts: {},
    matches: [],
    unmatched: [],
    ambiguous: [],
    profileMismatches: []
  };

  // Several ALN labels can describe the same catalogue item (for example a
  // gauntlet plus an "additional gauntlet"). Aggregate their quantities before
  // resolving a catalogue choice, but retain each source line for the report.
  const requestedByTarget = new Map();
  for (const item of requestedItems || []) {
    const sourceName = String(item?.name || "").trim();
    if (!sourceName) continue;
    const alias = getConfiguredAlias(aliases, sourceName) ?? sourceName;
    const target = normalizeCatalogueName(alias);
    const count = item.count === undefined ? 1 : Number(item.count);
    const constraintCount = item.constraintCount === undefined
      ? count
      : Number(item.constraintCount);
    if (!Number.isInteger(count) || count < 1 ||
        !Number.isInteger(constraintCount) || constraintCount < 1) {
      result.unmatched.push(sourceName);
      continue;
    }
    const current = requestedByTarget.get(target) || {
      target,
      count: 0,
      constraintCount: 0,
      items: [],
      candidates: []
    };
    current.count += count;
    current.constraintCount += constraintCount;
    current.items.push({ item, sourceName });
    requestedByTarget.set(target,current);
  }

  for (const request of requestedByTarget.values()) {
    const namedCandidates = available.filter(option =>
      normalizeCatalogueName(option.name) === request.target
    );
    let candidates = namedCandidates;

    const profileKeys = request.items.map(({sourceName}) =>
      normalizeCatalogueName(sourceName)
    );
    const unresolvedProfileAlias = profileKeys.some(key =>
      Object.prototype.hasOwnProperty.call(equipmentProfilesByName,key) &&
      equipmentProfilesByName[key] === null
    );
    const alnWeapons = profileKeys.flatMap(key => {
      const mapped = equipmentProfilesByName[key] ?? equipmentProfilesByName[key.trim()];
      if (Array.isArray(mapped)) return mapped;
      return mapped ? [mapped] : [];
    });
    if (unresolvedProfileAlias) {
      candidates = [];
    } else if (alnWeapons.length) {
      // An equipment alias may represent several ALN profile rows (for
      // example a spear's ranged and melee profiles). A catalogue option
      // must account for every supplied row, even when its name already
      // resolves uniquely. A name match that contradicts the ALN profiles
      // is not safe to export.
      const profileResultsByOption = new Map();
      const profileCandidates = available.filter(option => {
        const optionProfiles = option.profiles || [];
        const comparisons = alnWeapons.map(weapon =>
          optionProfiles.map(profile => weaponProfileMatches(weapon,profile))
        );
        profileResultsByOption.set(option,comparisons);
        return comparisons.every(matches =>
          matches.some(match => namedCandidates.includes(option) ? match !== false : match === true)
        );
      });
      if (namedCandidates.length) {
        const profileCandidateSet = new Set(profileCandidates);
        for (const option of namedCandidates) {
          if (profileCandidateSet.has(option)) continue;
          const comparisons = profileResultsByOption.get(option) || [];
          const explicitConflict = comparisons.length === alnWeapons.length &&
            comparisons.every(matches =>
              matches.length > 0 && matches.every(match => match === false)
            );
          if (!explicitConflict) continue;
          for (const {sourceName} of request.items) {
            result.profileMismatches.push({
              sourceName,
              candidateOptionNames:[option.name],
              reason:"ALN weapon profile conflicts with the named catalogue option"
            });
          }
        }
        candidates = namedCandidates.filter(option => profileCandidateSet.has(option));
      } else {
        candidates = profileCandidates;
      }
    }
    request.candidates = candidates;
  }

  function optionAcceptsQuantity(option,count) {
    const constraints = (option.linkConstraints || []).filter(constraint =>
      constraint.field === "selections" &&
      constraint.scope === "parent" &&
      ["min","max"].includes(constraint.type) &&
      Number.isFinite(constraint.value) && Number(constraint.value) >= 0
    );
    return constraints.length === 0 || constraints.every(constraint =>
      constraint.type === "min"
        ? count >= constraint.value
        : count <= constraint.value
    );
  }

  // A composite parent is the only safe choice when several separately named
  // ALN items jointly describe one catalogue option. Intersect the parent
  // choices that satisfy each requested item's linked min/max quantity. This
  // resolves bundles such as two Combi-bolters plus one Havoc launcher without
  // mistaking them for two mutually exclusive Wargear 2 choices.
  const bundleParentLocks = new Map();
  const groupIds = [...new Set(available.map(option=>option.entryGroupId).filter(Boolean))];
  for (const groupId of groupIds) {
    const groupRequests = [...requestedByTarget.values()].map(request => {
      const options = request.candidates.filter(option =>
        option.entryGroupId === groupId &&
        option.parentOptionId &&
        optionAcceptsQuantity(option,request.constraintCount)
      );
      return { request, options };
    }).filter(item => item.options.length > 0);
    if (groupRequests.length < 2) continue;

    const parentSets = groupRequests.map(item => new Set(
      item.options.map(option=>option.parentOptionId)
    ));
    const commonParents = [...parentSets[0]].filter(parentId =>
      parentSets.every(set=>set.has(parentId))
    );
    if (commonParents.length === 1) {
      bundleParentLocks.set(groupId,commonParents[0]);
    } else if (searchOptions.allowExactDefaultParentBundle === true && commonParents.length > 1) {
      // A few catalogues offer two composite choices where one is an exact
      // inventory match for the complete ALN equipment list and another adds
      // an optional extra item. Only use the declared default parent when:
      //   - every source equipment item belongs exclusively to this group;
      //   - the default bundle contains exactly one option per source item;
      //   - every name and quantity matches that option; and
      //   - the default parent is among the common legal parent choices.
      // This remains opt-in because it relies on ALN's equipment line being a
      // complete inventory, not merely a partial list of selected options.
      const group = groupsById.get(groupId);
      const defaultParentId = group?.defaultSelectionEntryId;
      if (defaultParentId && commonParents.includes(defaultParentId)) {
        const requestsForGroup = [...requestedByTarget.values()].filter(request =>
          request.candidates.length > 0 &&
          request.candidates.every(option => option.entryGroupId === groupId)
        );
        const defaultParentOptions = available.filter(option =>
          option.entryGroupId === groupId &&
          option.parentOptionId === defaultParentId
        );
        const exactDefaultInventory =
          requestsForGroup.length === requestedByTarget.size &&
          defaultParentOptions.length === requestsForGroup.length &&
          requestsForGroup.every(request => {
            const matches = defaultParentOptions.filter(option =>
              normalizeCatalogueName(option.name) === request.target
            );
            return matches.length === 1 &&
              optionAcceptsQuantity(matches[0],request.constraintCount);
          });
        if (exactDefaultInventory) bundleParentLocks.set(groupId,defaultParentId);
      }
    }
  }

  for (const request of requestedByTarget.values()) {
    for (const [groupId,parentId] of bundleParentLocks) {
      const hasGroupCandidate = request.candidates.some(option=>option.entryGroupId===groupId);
      if (hasGroupCandidate) {
        request.candidates = request.candidates.filter(option =>
          option.entryGroupId !== groupId || option.parentOptionId === parentId
        );
      }
    }

    // Prefer a standalone option only after the combined requested quantities
    // have had the opportunity to identify a matching composite parent.
    if (request.candidates.length > 1) {
      const exactParentCandidates = request.candidates.filter(option =>
        normalizeCatalogueName(option.parentOptionName) === request.target
      );
      if (exactParentCandidates.length === 1) request.candidates = exactParentCandidates;
    }

    // When the item alone distinguishes one linked choice (e.g. one vs. two
    // gauntlets), use its min/max constraints. Otherwise retain ambiguity.
    let quantityDisambiguated = false;
    if (request.candidates.length > 1) {
      const quantityMatches = request.candidates.filter(option =>
        optionAcceptsQuantity(option,request.constraintCount)
      );
      if (quantityMatches.length === 1) {
        request.candidates = quantityMatches;
        quantityDisambiguated = true;
      }
    }
    request.quantityDisambiguated = quantityDisambiguated;
  }

  // Once a quantity uniquely identifies a composite parent option in a group,
  // use the same parent for its companion linked selections (e.g. Manreaper
  // alongside the double Plaguespurt gauntlet).
  const parentLocks = new Map();
  for (const request of requestedByTarget.values()) {
    if (!request.quantityDisambiguated || request.candidates.length !== 1) continue;
    const option = request.candidates[0];
    if (!option.entryGroupId || !option.parentOptionId) continue;
    const existing = parentLocks.get(option.entryGroupId);
    if (!existing) parentLocks.set(option.entryGroupId,option.parentOptionId);
  }

  for (const request of requestedByTarget.values()) {
    if (request.candidates.length > 1) {
      request.candidates = request.candidates.filter(option => {
        const lockedParent = parentLocks.get(option.entryGroupId);
        return !lockedParent || option.parentOptionId === lockedParent;
      });
    }
  }

  // A repeated composite choice can appear in separate mandatory catalogue
  // groups with identical child names and profiles. If ALN supplies exactly one
  // copy per distinct group, and each group independently requires exactly one
  // selection, distribute the aggregate quantity across those groups. The
  // parent bundle identity must also match; otherwise the duplicate paths stay
  // ambiguous.
  for (const request of requestedByTarget.values()) {
    if (request.candidates.length < 2 || request.items.length !== 1) continue;
    const candidateGroups = new Set(request.candidates.map(option => option.entryGroupId));
    if (candidateGroups.size !== request.candidates.length) continue;
    if (request.count !== request.candidates.length ||
        request.constraintCount !== request.candidates.length) continue;

    const singleParentName = new Set(request.candidates.map(option =>
      normalizeCatalogueName(option.parentOptionName || "")
    ));
    if (singleParentName.size !== 1 || !singleParentName.has(
      normalizeCatalogueName(request.candidates[0].parentOptionName || "")
    )) continue;

    const everyGroupRequiresOne = [...candidateGroups].every(groupId => {
      const group = groupsById.get(groupId);
      if (!group) return false;
      const constraints = (group.constraints || []).filter(constraint =>
        constraint.field === "selections" &&
        constraint.scope === "parent" &&
        ["min","max"].includes(constraint.type)
      );
      const minimums = [...new Set(constraints
        .filter(constraint => constraint.type === "min")
        .map(constraint => Number(constraint.value)))];
      const maximums = [...new Set(constraints
        .filter(constraint => constraint.type === "max")
        .map(constraint => Number(constraint.value)))];
      return minimums.length === 1 && maximums.length === 1 &&
        minimums[0] === 1 && maximums[0] === 1;
    });
    if (!everyGroupRequiresOne) continue;

    const item = request.items[0].item;
    const itemCount = item.count === undefined ? 1 : Number(item.count);
    const itemConstraintCount = item.constraintCount === undefined
      ? itemCount
      : Number(item.constraintCount);
    if (itemCount !== request.candidates.length ||
        itemConstraintCount !== request.candidates.length) continue;

    request.groupAllocations = request.candidates.map(option => ({
      option,
      count: 1,
      constraintCount: 1,
      sourceName: request.items[0].sourceName
    }));
  }

  for (const request of requestedByTarget.values()) {
    if (Array.isArray(request.groupAllocations)) {
      for (const allocation of request.groupAllocations) {
        const { option, count, constraintCount, sourceName } = allocation;
        result.matches.push({ sourceName, option, count });
        if (!result.selectedOptionIds.includes(option.entryId)) {
          result.selectedOptionIds.push(option.entryId);
        }
        result.selectedOptionCounts[option.entryId] =
          (result.selectedOptionCounts[option.entryId] || 0) + count;
        result.selectedOptionConstraintCounts[option.entryId] =
          (result.selectedOptionConstraintCounts[option.entryId] || 0) + constraintCount;
      }
    } else if (request.candidates.length === 1) {
      const option = request.candidates[0];
      for (const {item,sourceName} of request.items) {
        const count = item.count === undefined ? 1 : Number(item.count);
        const constraintCount = item.constraintCount === undefined
          ? count
          : Number(item.constraintCount);
        result.matches.push({ sourceName, option, count });
        if (!result.selectedOptionIds.includes(option.entryId)) {
          result.selectedOptionIds.push(option.entryId);
        }
        result.selectedOptionCounts[option.entryId] =
          (result.selectedOptionCounts[option.entryId] || 0) + count;
        result.selectedOptionConstraintCounts[option.entryId] =
          (result.selectedOptionConstraintCounts[option.entryId] || 0) + constraintCount;
      }
    } else if (request.candidates.length > 1) {
      for (const {sourceName} of request.items) {
        result.ambiguous.push({
          sourceName,
          candidateEntryIds: request.candidates.map(option => option.entryId)
        });
      }
    } else {
      for (const {sourceName} of request.items) result.unmatched.push(sourceName);
    }
  }

  // Selecting one child of a composite catalogue option selects the parent
  // choice. Preserve every sibling link whose own parent-scoped constraints
  // require one exact quantity; do not infer optional or variable links.
  function requiredLinkedOptionAmount(option) {
    const constraints = (option.linkConstraints || []).filter(constraint =>
      constraint.field === "selections" &&
      constraint.scope === "parent" &&
      ["min","max"].includes(constraint.type) &&
      Number.isFinite(constraint.value) && Number(constraint.value) >= 0
    );
    const minimums = [...new Set(constraints.filter(item => item.type === "min").map(item => item.value))];
    const maximums = [...new Set(constraints.filter(item => item.type === "max").map(item => item.value))];
    if (minimums.length !== 1 || maximums.length !== 1 ||
        minimums[0] <= 0 || minimums[0] !== maximums[0]) return null;
    return minimums[0];
  }

  const expandedParentKeys = new Set();
  for (const selectedId of [...result.selectedOptionIds]) {
    const selectedOption = available.find(option => option.entryId === selectedId);
    if (!selectedOption?.entryGroupId || !selectedOption.parentOptionId) continue;
    const parentKey = selectedOption.entryGroupId + "::" + selectedOption.parentOptionId;
    if (expandedParentKeys.has(parentKey)) continue;

    const selectedAmount = requiredLinkedOptionAmount(selectedOption);
    if (selectedAmount === null) continue;
    expandedParentKeys.add(parentKey);

    const selectedTotal = Number(result.selectedOptionCounts[selectedId] || 0);
    const selectedConstraintTotal = Number(result.selectedOptionConstraintCounts[selectedId] || 0);
    if (selectedTotal < 1 || selectedConstraintTotal < 1 ||
        selectedTotal % selectedAmount !== 0 ||
        selectedConstraintTotal % selectedAmount !== 0) {
      result.ambiguous.push({
        sourceName:selectedOption.name,
        candidateEntryIds:[selectedId],
        reason:"the selected composite child quantity cannot determine an exact parent-selection count"
      });
      continue;
    }

    const parentCopies = selectedTotal / selectedAmount;
    const parentConstraintCopies = selectedConstraintTotal / selectedAmount;
    const siblings = available.filter(option =>
      option.entryGroupId === selectedOption.entryGroupId &&
      option.parentOptionId === selectedOption.parentOptionId &&
      option.entryId !== selectedId
    );
    for (const sibling of siblings) {
      const siblingAmount = requiredLinkedOptionAmount(sibling);
      if (siblingAmount === null) continue;
      const expectedTotal = parentCopies * siblingAmount;
      const expectedConstraintTotal = parentConstraintCopies * siblingAmount;
      const alreadySelected = result.selectedOptionIds.includes(sibling.entryId);
      if (alreadySelected) {
        const actualTotal = Number(result.selectedOptionCounts[sibling.entryId] || 0);
        const actualConstraintTotal = Number(result.selectedOptionConstraintCounts[sibling.entryId] || 0);
        if (actualTotal !== expectedTotal || actualConstraintTotal !== expectedConstraintTotal) {
          result.ambiguous.push({
            sourceName:sibling.name,
            candidateEntryIds:[selectedId,sibling.entryId],
            reason:"explicit child quantity conflicts with a required sibling in the selected composite parent"
          });
        }
        continue;
      }
      result.selectedOptionIds.push(sibling.entryId);
      result.selectedOptionCounts[sibling.entryId] = expectedTotal;
      result.selectedOptionConstraintCounts[sibling.entryId] = expectedConstraintTotal;
      result.matches.push({
        sourceName:sibling.name,
        option:sibling,
        count:expectedTotal,
        inferredFromCompositeParent:true
      });
    }
  }

  return result;
}


/**
 * Resolve a complete set of squad-level wargear counts against one exclusive
 * composite catalogue group. This is needed when several model variants share
 * one model entry but ALN reports their aggregate equipment counts, as with
 * Blightlord Terminators. The solver accepts only a unique integer partition
 * of the model count across composite parents; incomplete or ambiguous data
 * is left to the regular matcher, which fails closed.
 */
function exactParentSelectionAmount(option) {
  const constraints = (option.linkConstraints || []).filter(constraint =>
    constraint.field === "selections" &&
    constraint.scope === "parent" &&
    ["min","max"].includes(constraint.type) &&
    Number.isFinite(constraint.value) && Number(constraint.value) >= 0
  );
  if (constraints.length) {
    const minimums = [...new Set(constraints.filter(item => item.type === "min").map(item => item.value))];
    const maximums = [...new Set(constraints.filter(item => item.type === "max").map(item => item.value))];
    if (minimums.length !== 1 || maximums.length !== 1 || minimums[0] !== maximums[0]) {
      return null;
    }
    return minimums[0];
  }
  const amount = Number(option.number ?? 1);
  return Number.isInteger(amount) && amount > 0 ? amount : null;
}

function validateResolvedModelEquipmentGroups(modelRecord) {
  const selectedIds = new Set(modelRecord.selectedOptionIds || []);
  const messages = [];
  function check(group) {
    // Repeated copies of one option still occupy multiple catalogue
    // selections. Linked children of one composite parent count only once.
    const directCountsByParent = new Map();
    const inconsistentParentCounts = new Set();
    for (const option of group.options || []) {
      if (!selectedIds.has(option.entryId)) continue;
      const parentId = option.parentOptionId || option.entryId;
      const rawCount = modelRecord.selectedOptionConstraintCounts?.[option.entryId] ?? option.number ?? 1;
      const itemCountPerModel = Number(rawCount);
      const itemAmountPerParent = exactParentSelectionAmount(option);
      const validCount = Number.isInteger(itemCountPerModel) && itemCountPerModel > 0;
      const validAmount = Number.isInteger(itemAmountPerParent) && itemAmountPerParent > 0;
      if (!validCount || !validAmount || itemCountPerModel % itemAmountPerParent !== 0) {
        messages.push(
          "Catalogue equipment constraint quantity for " + option.name +
          " cannot be distributed across its linked parent selection."
        );
        continue;
      }
      const parentSelectionCount = itemCountPerModel / itemAmountPerParent;
      const previousParentCount = directCountsByParent.get(parentId);
      if (previousParentCount !== undefined &&
          previousParentCount !== parentSelectionCount &&
          !inconsistentParentCounts.has(parentId)) {
        messages.push(
          "Catalogue equipment constraint quantities are inconsistent across linked items in " +
          (option.parentOptionName || option.name) +
          "; the parent choice count cannot be verified."
        );
        inconsistentParentCounts.add(parentId);
      }
      directCountsByParent.set(
        parentId,
        Math.max(previousParentCount || 0,parentSelectionCount)
      );
    }
    const directSelected = [...directCountsByParent.values()]
      .reduce((sum,count)=>sum+count,0);
    const childResults = (group.selectionGroups || []).map(check);
    const selectedCount = directSelected + childResults.reduce((sum,item)=>sum+item.selectedCount,0);
    for (const constraint of group.constraints || []) {
      if (constraint.field !== "selections" || constraint.scope !== "parent" ||
          !["min","max"].includes(constraint.type) || !Number.isFinite(constraint.value) || Number(constraint.value) < 0) continue;
      const failed = constraint.type === "min"
        ? selectedCount < constraint.value
        : selectedCount > constraint.value;
      if (failed) {
        messages.push(
          "Catalogue equipment constraint " + constraint.type + " " + constraint.value +
          " failed for " + (group.name || group.entryGroupId || "equipment group") +
          ": " + selectedCount + " selections."
        );
      }
    }
    return { selectedCount };
  }
  for (const group of modelRecord.model?.selectionGroups || []) check(group);
  return messages;
}

function validateUnitScopedEquipmentConstraints(modelRecords) {
  const buckets = new Map();
  const messages = [];
  const totalModelCount = (modelRecords || []).reduce(
    (sum,record) => sum + Math.max(0,Number(record.number) || 0),
    0
  );

  function evaluateSelectionCondition(condition,unitEntryId) {
    if (condition?.field !== "selections" ||
        condition.childId !== "model" ||
        (condition.scope && condition.scope !== unitEntryId)) return false;
    const expected = Number(condition.value);
    if (!Number.isFinite(expected)) return false;
    switch (condition.type) {
      case "atLeast": return totalModelCount >= expected;
      case "atMost": return totalModelCount <= expected;
      case "greaterThan": return totalModelCount > expected;
      case "lessThan": return totalModelCount < expected;
      case "equalTo": return totalModelCount === expected;
      case "notEqualTo": return totalModelCount !== expected;
      default: return false;
    }
  }

  function evaluateConditionGroup(group,unitEntryId) {
    const results = [
      ...(group.conditions || []).map(condition =>
        evaluateSelectionCondition(condition,unitEntryId)
      ),
      ...(group.conditionGroups || []).map(child =>
        evaluateConditionGroup(child,unitEntryId)
      )
    ];
    if (!results.length) return false;
    if (group.type === "or") return results.some(Boolean);
    if (group.type === "and" || !group.type) return results.every(Boolean);
    return false;
  }

  function modifierApplies(modifier,unitEntryId) {
    if (modifier.type !== "set" || !modifier.field) return false;
    const results = [
      ...(modifier.conditions || []).map(condition =>
        evaluateSelectionCondition(condition,unitEntryId)
      ),
      ...(modifier.conditionGroups || []).map(group =>
        evaluateConditionGroup(group,unitEntryId)
      )
    ];
    // Unconditional "set" modifiers are valid catalogue data too.
    return results.length === 0 || results.every(Boolean);
  }

  function applySelectionModifiers(constraints,modifiers,unitEntryId) {
    return (constraints || []).map(constraint => {
      let effective = constraint;
      for (const modifier of modifiers || []) {
        if (modifier.field !== constraint.id || !modifierApplies(modifier,unitEntryId)) continue;
        const value = Number(modifier.value);
        if (!Number.isFinite(value)) continue;
        effective = { ...effective, value };
      }
      return effective;
    });
  }

  function collectOptions(model) {
    const options = [...(model?.directOptions || [])];
    function visit(groups) {
      for (const group of groups || []) {
        options.push(...(group.options || []));
        visit(group.selectionGroups || []);
      }
    }
    visit(model?.selectionGroups || []);
    return options;
  }

  function register(record, recordIndex, option, constraints, kind, modifiers = []) {
    const effectiveConstraints = applySelectionModifiers(
      constraints,
      modifiers,
      record.model?.catalogueUnitEntryId || ""
    );
    for (const constraint of effectiveConstraints) {
      const value = Number(constraint.value);
      if (constraint.field !== "selections" || constraint.scope !== "unit" ||
          !["min","max"].includes(constraint.type) || !Number.isFinite(value) || value < 0) continue;

      const selected = (record.selectedOptionIds || []).includes(option.entryId);
      // A unit-scoped minimum on an option constrains that option once chosen;
      // it does not turn every available optional entry into a mandatory item.
      // Unit-scoped maxima are still checked when the option is absent (count 0).
      if (constraint.type === "min" && !selected) continue;

      const logicalTarget = kind === "target"
        ? String(option.targetEntryId || normalizeCatalogueName(option.name))
        : normalizeCatalogueName(option.parentOptionName || option.name);
      const signature = [
        constraint.field,
        constraint.scope,
        constraint.type,
        value,
        Boolean(constraint.includeChildSelections)
      ].join("|");
      const bucketKey = kind + "::" + logicalTarget + "::" + signature;
      const bucket = buckets.get(bucketKey) || {
        name:option.parentOptionName || option.name || logicalTarget,
        type:constraint.type,
        value,
        parentCounts:new Map()
      };
      let selectionCount = 0;
      if (selected) {
        const totalCount = Number(record.selectedOptionCounts?.[option.entryId] ?? 1);
        if (!Number.isInteger(totalCount) || totalCount < 1) {
          messages.push(
            "Catalogue equipment constraint quantity for " + option.name +
            " cannot be checked at unit scope."
          );
          continue;
        }
        if (kind === "parent") {
          const amount = exactParentSelectionAmount(option);
          if (amount === null || totalCount % amount !== 0) {
            messages.push(
              "Catalogue equipment constraint quantity for " + option.name +
              " cannot be distributed across an exact parent selection at unit scope."
            );
            continue;
          }
          selectionCount = totalCount / amount;
        } else {
          selectionCount = totalCount;
        }
      }

      // Multiple linked children can repeat the same parent-level unit
      // restriction. Count that parent once within one resolved model record,
      // then sum the distinct model records across the whole ALN unit.
      const localParentKey = [
        recordIndex,
        record.model?.entryId || record.model?.name || "",
        option.entryGroupId || "",
        option.parentOptionId || option.entryId
      ].join("::");
      const previous = bucket.parentCounts.get(localParentKey);
      if (previous !== undefined && previous !== selectionCount &&
          previous > 0 && selectionCount > 0) {
        messages.push(
          "Catalogue equipment constraint quantities are inconsistent across linked children for " +
          bucket.name + " at unit scope."
        );
      }
      bucket.parentCounts.set(localParentKey,Math.max(previous || 0,selectionCount));
      buckets.set(bucketKey,bucket);
    }
  }

  (modelRecords || []).forEach((record,recordIndex) => {
    const modelTarget = String(
      record.model?.targetEntryId ||
      normalizeCatalogueName(record.model?.name)
    );
    const modelConstraints = applySelectionModifiers(
      record.model?.constraints || [],
      record.model?.modifiers || [],
      record.model?.catalogueUnitEntryId || ""
    );
    for (const constraint of modelConstraints) {
      const value = Number(constraint.value);
      if (constraint.field !== "selections" || constraint.scope !== "unit" ||
          !["min","max"].includes(constraint.type) || !Number.isFinite(value) || value < 0) continue;
      const signature = [
        constraint.field,
        constraint.scope,
        constraint.type,
        value,
        Boolean(constraint.includeChildSelections)
      ].join("|");
      const bucketKey = "model::" + modelTarget + "::" + signature;
      const bucket = buckets.get(bucketKey) || {
        name:record.model?.name || modelTarget,
        type:constraint.type,
        value,
        parentCounts:new Map()
      };
      bucket.parentCounts.set(
        "model::" + recordIndex + "::" + (record.model?.entryId || modelTarget),
        Number(record.number || 0)
      );
      buckets.set(bucketKey,bucket);
    }

    for (const option of collectOptions(record.model)) {
      register(
        record,
        recordIndex,
        option,
        option.parentSelectionConstraints ?? option.constraints ?? [],
        "parent",
        option.parentSelectionModifiers || []
      );
      register(
        record,
        recordIndex,
        option,
        option.targetConstraints || [],
        "target",
        option.targetModifiers || []
      );
      register(
        record,
        recordIndex,
        option,
        option.linkConstraints || [],
        "target",
        option.linkModifiers || []
      );
    }
  });

  for (const bucket of buckets.values()) {
    const selectedCount = [...bucket.parentCounts.values()]
      .reduce((sum,count)=>sum+count,0);
    const failed = bucket.type === "min"
      ? selectedCount < bucket.value
      : selectedCount > bucket.value;
    if (failed) {
      messages.push(
        "Catalogue unit equipment constraint " + bucket.type + " " + bucket.value +
        " failed for " + bucket.name + ": " + selectedCount + " selections."
      );
    }
  }

  return messages;
}

function matchCountedCompositeModelGroup(model, requestedItems, modelCount, aliases = {}, equipmentProfilesByName = {}) {
  if (!Number.isInteger(modelCount) || modelCount < 1) return null;

  const requests = new Map();
  for (const item of requestedItems || []) {
    const sourceName = String(item?.name || "").trim();
    if (!sourceName) continue;
    const targetName = getConfiguredAlias(aliases,sourceName) ?? sourceName;
    const target = normalizeCatalogueName(targetName);
    const count = Number(item.count ?? 1);
    if (!target || !Number.isInteger(count) || count < 1) continue;
    const current = requests.get(target) || { target, count:0, items:[] };
    current.count += count;
    current.items.push({ item, sourceName });
    requests.set(target,current);
  }
  if (requests.size < 2) return null;

  const result = {
    selectedOptionIds:[],
    selectedOptionCounts:{},
    selectedOptionConstraintCounts:{},
    matches:[],
    unmatched:[],
    ambiguous:[],
    handledTargets:new Set()
  };

  function exactOptionAmount(option) {
    return exactParentSelectionAmount(option);
  }

  // Composite parent discovery may use names and quantities to determine one
  // unique bundle, but the selected child options must still agree with every
  // ALN weapon profile before the composite is accepted. Validate after the
  // unique bundle is solved so profile checks do not distort model allocation.
  function compositeOptionMatchesSourceProfiles(option) {
    const request = requests.get(normalizeCatalogueName(option.name));
    if (!request) return true;
    const profileKeys = request.items.map(({sourceName}) =>
      normalizeCatalogueName(sourceName)
    );
    const unresolvedProfileAlias = profileKeys.some(key =>
      Object.prototype.hasOwnProperty.call(equipmentProfilesByName,key) &&
      equipmentProfilesByName[key] === null
    );
    if (unresolvedProfileAlias) return false;
    const alnWeapons = profileKeys.flatMap(key => {
      const mapped = equipmentProfilesByName[key] ?? equipmentProfilesByName[key.trim()];
      if (Array.isArray(mapped)) return mapped;
      return mapped ? [mapped] : [];
    });
    return alnWeapons.every(weapon =>
      (option.profiles || []).some(profile =>
        weaponProfileMatches(weapon,profile) !== false
      )
    );
  }

  const groups = [];
  function collectGroups(items) {
    for (const group of items || []) {
      groups.push(group);
      collectGroups(group.selectionGroups || []);
    }
  }
  collectGroups(model?.selectionGroups || []);
  const validGroupSolutions = [];
  for (const group of groups) {
    const exclusive = (group.constraints || []).some(constraint =>
      constraint.field === "selections" &&
      constraint.scope === "parent" &&
      constraint.type === "max" &&
      Number(constraint.value) === 1
    );
    if (!exclusive || !(group.options || []).length) continue;

    const groupOptions = group.options || [];
    const targetOptions = new Map();
    for (const target of requests.keys()) {
      const matches = groupOptions.filter(option =>
        normalizeCatalogueName(option.name) === target
      );
      if (matches.length) targetOptions.set(target,matches);
    }
    if (targetOptions.size < 2) continue;
    // Resolve a complete parent bundle even when every requested child name
    // is individually unique. Separate name matches can still belong to
    // mutually exclusive catalogue parents; the integer solver below proves
    // whether one exact composite choice accounts for the complete model group.
    const targetNames = new Set(targetOptions.keys());
    const parentMap = new Map();
    for (const option of groupOptions) {
      const parentId = option.parentOptionId || option.entryId;
      const entries = parentMap.get(parentId) || [];
      entries.push(option);
      parentMap.set(parentId,entries);
    }

    const parents = [];
    for (const [parentId,parentOptions] of parentMap) {
      const coefficients = new Map();
      let completeParent = true;
      for (const option of parentOptions) {
        const target = normalizeCatalogueName(option.name);
        if (!targetNames.has(target)) {
          completeParent = false;
          break;
        }
        const amount = exactOptionAmount(option);
        if (amount === null) {
          completeParent = false;
          break;
        }
        coefficients.set(target,(coefficients.get(target) || 0) + amount);
      }
      if (completeParent) parents.push({ parentId, options:parentOptions, coefficients });
    }
    // A single complete parent is sufficient when the requested loadout is
    // fully explained by that bundle; the integer solver below still rejects
    // zero or multiple allocations. This matters for sergeants whose catalogue
    // group exposes one exact composite bundle alongside unrelated choices.
    if (parents.length < 1) continue;

    const targets = [...targetOptions.keys()];
    const wanted = targets.map(target => requests.get(target).count);
    const solutions = [];
    const selected = new Array(parents.length).fill(0);

    function search(index, remainingModels, remainingCounts) {
      if (solutions.length > 1) return;
      if (index === parents.length) {
        if (remainingModels === 0 && remainingCounts.every(count => count === 0)) {
          solutions.push([...selected]);
        }
        return;
      }

      const parent = parents[index];
      let maximum = remainingModels;
      for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
        const coefficient = parent.coefficients.get(targets[targetIndex]) || 0;
        if (coefficient > 0) {
          maximum = Math.min(maximum,Math.floor(remainingCounts[targetIndex] / coefficient));
        }
      }

      for (let count = 0; count <= maximum; count++) {
        const nextCounts = remainingCounts.map((remaining,targetIndex) =>
          remaining - count * (parent.coefficients.get(targets[targetIndex]) || 0)
        );
        if (nextCounts.some(value => value < 0)) continue;

        const modelsLeft = remainingModels - count;
        let feasible = true;
        for (let targetIndex = 0; targetIndex < targets.length; targetIndex++) {
          const maximumRemaining = parents.slice(index + 1).reduce((max,candidate) =>
            Math.max(max,candidate.coefficients.get(targets[targetIndex]) || 0),0
          );
          if (nextCounts[targetIndex] > modelsLeft * maximumRemaining) {
            feasible = false;
            break;
          }
        }
        if (!feasible) continue;
        selected[index] = count;
        search(index + 1,modelsLeft,nextCounts);
      }
      selected[index] = 0;
    }

    search(0,modelCount,wanted);
    if (solutions.length !== 1) continue;

    const solution = solutions[0];
    const profileEvidenceValid = parents.every((parent,index) =>
      solution[index] === 0 || parent.options.every(compositeOptionMatchesSourceProfiles)
    );
    if (!profileEvidenceValid) continue;

    validGroupSolutions.push({ targets, parents, solution });
  }

  // The same equipment name can legitimately occur in more than one imported
  // chapter/shared-catalogue entry. Such a duplicate must not disqualify an
  // otherwise complete composite group. Keep independently solved groups when
  // their request names are disjoint; overlapping successful groups would
  // represent two catalogue interpretations of the same ALN equipment row.
  const handledTargets = new Set();
  for (const { targets, parents, solution } of validGroupSolutions) {
    if (targets.some(target => handledTargets.has(target))) return null;
    for (let index = 0; index < parents.length; index++) {
      const modelCopies = solution[index];
      if (!modelCopies) continue;
      for (const option of parents[index].options) {
        const amount = exactOptionAmount(option) * modelCopies;
        if (!result.selectedOptionIds.includes(option.entryId)) {
          result.selectedOptionIds.push(option.entryId);
        }
        result.selectedOptionCounts[option.entryId] =
          (result.selectedOptionCounts[option.entryId] || 0) + amount;
        result.selectedOptionConstraintCounts[option.entryId] =
          (result.selectedOptionConstraintCounts[option.entryId] || 0) + exactOptionAmount(option);
        result.matches.push({ option, count:amount });
      }
    }
    for (const target of targets) {
      handledTargets.add(target);
      result.handledTargets.add(target);
    }
  }

  return result.handledTargets.size ? result : null;
}

/**
 * Resolve an extracted ALN unit loadout against already-resolved catalogue
 * model entries. This function deliberately fails closed: individual-model
 * equipment is matched to the named model; unit-level equipment is accepted
 * automatically only when exactly one model type exposes that option. Lists
 * with ambiguous allocations must supply unitEquipmentAssignments explicitly.
 */
function resolveAlnModelLoadout(models, alnUnit, options = {}) {
  const catalogueModels = Array.isArray(models) ? models : [];
  const modelAliases = options.modelAliases || {};
  const modelEntryAliases = options.modelEntryAliases || {};
  const equipmentAliases = options.equipmentAliases || {};
  const equipmentProfileAliases = options.equipmentProfileAliases || {};
  const unitEquipmentAssignments = { ...(options.unitEquipmentAssignments || {}) };
  const modelCompositionAliases = options.modelCompositionAliases || {};
  // This setting accepts true (subtract every matched named-model item) or
  // a list of ALN equipment labels to subtract selectively when source counts
  // include some, but not all, named-model equipment lines.
  const namedModelCountSetting = options.unitEquipmentCountsIncludeNamedModels;
  const namedModelCountNames = new Set(
    Array.isArray(namedModelCountSetting)
      ? namedModelCountSetting.map(normalizeCatalogueName).filter(Boolean)
      : []
  );
  const subtractNamedModelEquipmentCounts =
    namedModelCountSetting === true || namedModelCountNames.size > 0;
  function shouldSubtractNamedModelEquipmentCount(item) {
    if (namedModelCountSetting === true) return true;
    if (!namedModelCountNames.size) return false;
    const sourceName = normalizeCatalogueName(item?.name);
    const aliasName = getConfiguredAlias(equipmentAliases,item?.name) ?? item?.name;
    return namedModelCountNames.has(sourceName) ||
      namedModelCountNames.has(normalizeCatalogueName(aliasName));
  }
  const modelProfileConflicts = new Map();
  const result = {
    models: [],
    unresolvedModels: [],
    unmatchedEquipment: [],
    ambiguousEquipment: [],
    warnings: []
  };

  const equipmentProfilesByName = buildEquipmentProfilesByName(
    alnUnit,
    equipmentProfileAliases
  );
  if (alnUnit?.modelCompositionKnown === false && Number(alnUnit.models || 1) > 1) {
    const modelCount = Number(alnUnit.models);
    const sourceItems = Array.isArray(alnUnit.equipmentItems) ? alnUnit.equipmentItems : [];
    const hasNoModelBreakdown =
      !Array.isArray(alnUnit.modelBreakdown) || alnUnit.modelBreakdown.length === 0;
    const mayAcceptUniformSingleModelType =
      options.allowUniformSingleModelTypeLoadout === true &&
      hasNoModelBreakdown &&
      catalogueModels.length === 1 &&
      modelCount > 1 &&
      sourceItems.length === 1 &&
      (!Array.isArray(alnUnit.modelEquipment) || alnUnit.modelEquipment.length === 0) &&
      Number(sourceItems[0].count === undefined ? 1 : sourceItems[0].count) === modelCount;

    const uniformMatch = mayAcceptUniformSingleModelType
      ? matchModelEquipmentOptions(
          catalogueModels[0],
          sourceItems,
          equipmentAliases,
          equipmentProfilesByName
        )
      : null;
    const uniformLoadoutIsExact = Boolean(
      uniformMatch &&
      uniformMatch.matches.length === 1 &&
      uniformMatch.unmatched.length === 0 &&
      uniformMatch.ambiguous.length === 0
    );

    if (uniformLoadoutIsExact) {
      // The source has no named model rows, but it contains exactly one
      // equipment line whose quantity equals the entire unit size. This
      // narrowly-scoped opt-in is accepted only when the pinned catalogue
      // contains exactly one model type and that equipment line maps to one
      // unique model option. The synthesized row therefore means every model
      // carries that one verified choice; partial or mixed totals still fail
      // closed.
      alnUnit = {
        ...alnUnit,
        modelBreakdown:[{
          name:catalogueModels[0].name,
          count:modelCount,
          stats:null
        }],
        modelCompositionKnown:true
      };
    } else {
      result.warnings.push(
        "ALN did not provide a reliable per-model breakdown for this multi-model unit; model types and counts will not be guessed."
      );
      result.ready = false;
      return result;
    }
  }
  function matchOptions(model,itemList) {
    const blockedProfiles = [];
    const eligibleItems = [];
    for (const item of itemList || []) {
      const block = getConfiguredAlias(options.equipmentProfileBlocks || {},item.name);
      if (block) {
        const reason = typeof block === "string"
          ? block
          : block.reason || "ALN weapon profile is explicitly blocked from catalogue matching";
        blockedProfiles.push({
          sourceName:item.name,
          candidateOptionNames:Array.isArray(block.candidateOptionNames)
            ? block.candidateOptionNames
            : [],
          reason
        });
      } else {
        eligibleItems.push(item);
      }
    }
    const matched = matchModelEquipmentOptions(
      model,
      eligibleItems,
      equipmentAliases,
      equipmentProfilesByName,
      { allowExactDefaultParentBundle:options.allowExactDefaultParentBundle === true }
    );
    return {
      ...matched,
      unmatched:[...(matched.unmatched || []),...blockedProfiles.map(item=>item.sourceName)],
      profileMismatches:[...(matched.profileMismatches || []),...blockedProfiles]
    };
  }

  function buildUnmatchedEquipmentDetails(modelName, matchResult, fallbackReason) {
    return (matchResult.unmatched || []).map(name => {
      const mismatch = options.reportEquipmentProfileMismatches === true
        ? (matchResult.profileMismatches || []).find(item =>
            normalizeCatalogueName(item.sourceName) === normalizeCatalogueName(name)
          )
        : null;
      return {
        modelName,
        name,
        reason:mismatch?.reason || fallbackReason,
        ...(mismatch ? {candidateOptionNames:mismatch.candidateOptionNames} : {})
      };
    });
  }

  function resolveModelName(sourceName, stats = null, requestedItems = []) {
    const targetName = getConfiguredAlias(modelAliases, sourceName) ?? sourceName;
    const target = normalizeCatalogueName(targetName);
    const explicitEntryId = getConfiguredAlias(modelEntryAliases, sourceName);
    if (explicitEntryId) {
      // Some catalogues contain intentionally duplicated model entries with
      // identical names and loadout structures. A source-specific entry alias
      // is accepted only when its ID resolves uniquely and the configured
      // model-name alias agrees with the catalogue entry.
      const explicitCandidates = catalogueModels.filter(model =>
        (model.entryId === explicitEntryId ||
          String(model.entryId || "").endsWith("::" + explicitEntryId)) &&
        normalizeCatalogueName(model.name) === target
      );
      return explicitCandidates.length === 1 ? explicitCandidates[0] : null;
    }
    const exactCandidates = catalogueModels.filter(model =>
      normalizeCatalogueName(model.name) === target
    );
    if (exactCandidates.length === 1) {
      const exact = exactCandidates[0];
      const profiles = exact.matchingProfiles || exact.profiles || [];
      const hasUnitProfile = profiles.some(profile =>
        normalizeCatalogueName(profile.typeName) === "unit"
      );
      // Exact names are strong evidence, but must not override a contradictory
      // ALN statline when the catalogue exposes a comparable Unit profile.
      if (stats && hasUnitProfile && compareUnitProfile(stats,profiles,{
        requireInvulnerableSaveParity:options.requireInvulnerableSaveParity === true
      }) === false) {
        const catalogueProfile = profiles.find(profile =>
          normalizeCatalogueName(profile.typeName) === "unit"
        );
        modelProfileConflicts.set(normalizeCatalogueName(sourceName), {
          catalogueModel: exact.name,
          sourceStats: stats,
          catalogueStats: catalogueProfile?.characteristics || {}
        });
        return null;
      }
      return exact;
    }
    if (!target) return null;
    if (exactCandidates.length > 1 && !stats) return null;

    // ALN sometimes labels a single-model vehicle entry with the unit's
    // plural name (e.g. "Myphitic Blight-Haulers"), while the catalogue's
    // Models group contains the singular model name ("Myphitic Blight-hauler").
    // Only try this conservative final-word singular form after exact matching
    // fails, and only accept it when exactly one catalogue model matches.
    const words = target.split(" ");
    const finalWord = words[words.length - 1] || "";
    let singularFinalWord = finalWord;
    if (finalWord.length > 3 && finalWord.endsWith("ies")) {
      singularFinalWord = finalWord.slice(0,-3) + "y";
    } else if (finalWord.length > 2 && finalWord.endsWith("s") && !finalWord.endsWith("ss")) {
      singularFinalWord = finalWord.slice(0,-1);
    }
    if (singularFinalWord !== finalWord) {
      const singularTarget = [...words.slice(0,-1),singularFinalWord].join(" ");
      const singularCandidates = catalogueModels.filter(model =>
        normalizeCatalogueName(model.name) === singularTarget
      );
      if (singularCandidates.length === 1 &&
          (!stats || unitProfileMatches(
            stats,
            singularCandidates[0].matchingProfiles || singularCandidates[0].profiles,
            {requireInvulnerableSaveParity:options.requireInvulnerableSaveParity === true}
          ))) {
        return singularCandidates[0];
      }
    }

    // When ALN and BSData use different language labels, an exact Unit-profile
    // statline can identify the model without relying on a translated name.
    if (stats) {
      const statCandidates = catalogueModels.filter(model =>
        unitProfileMatches(
          stats,
          model.matchingProfiles || model.profiles,
          {requireInvulnerableSaveParity:options.requireInvulnerableSaveParity === true}
        )
      );
      if (statCandidates.length === 1) return statCandidates[0];
      if (statCandidates.length > 1 && requestedItems.length) {
        const equipmentCandidates = statCandidates.filter(model => {
          const match = matchOptions(model, requestedItems);
          return match.matches.length > 0 &&
            match.unmatched.length === 0 &&
            match.ambiguous.length === 0;
        });
        if (equipmentCandidates.length === 1) return equipmentCandidates[0];
      }
    } else if (requestedItems.length) {
      const equipmentCandidates = catalogueModels.filter(model => {
        const match = matchOptions(model, requestedItems);
        return match.matches.length > 0 &&
          match.unmatched.length === 0 &&
          match.ambiguous.length === 0;
      });
      if (equipmentCandidates.length === 1) return equipmentCandidates[0];
    }
    return null;
  }

  const modelCounts = new Map();
  const originalBreakdown = Array.isArray(alnUnit?.modelBreakdown) ? alnUnit.modelBreakdown : [];
  const breakdown = originalBreakdown.map(row => ({...row}));
  const specialComposition = new Map();

  // An ALN equipment count can identify a model type when an explicit
  // composition alias states which generic row it replaces. This is not
  // inferred from a weapon name: the caller must provide both catalogue
  // model and ALN source-row names.
  function registerModelCompositionAlias(item, source) {
    const mapping = getConfiguredAlias(modelCompositionAliases, item.name);
    if (!mapping || (mapping.modelEquipmentOnly === true) !== (source === "modelEquipment")) return;
    const sourceModelName = typeof mapping === "object" ? mapping.sourceModelName : null;
    const targetModelName = typeof mapping === "object"
      ? (mapping.modelName || mapping.targetModelName)
      : null;
    const count = Number(item.count);
    const additional = mapping.additional === true;
    const skipEquipment = mapping.skipEquipment === true;
    if (!sourceModelName || !targetModelName || !Number.isInteger(count) || count < 1) {
      result.unresolvedModels.push({
        sourceName:item.name,
        count:item.count,
        reason:"model composition aliases must specify sourceModelName, modelName and a positive equipment count"
      });
      return;
    }
    const key = normalizeCatalogueName(sourceModelName) + "::" + normalizeCatalogueName(targetModelName);
    const existing = specialComposition.get(key);
    if (existing && (
      existing.count !== count ||
      existing.additional !== additional ||
      existing.skipEquipment !== skipEquipment
    )) {
      result.unresolvedModels.push({
        sourceName:item.name,
        count,
        reason:"conflicting counts or flags were provided for the same catalogue model composition alias"
      });
      return;
    }
    const compositionEquipmentNames = [
      ...(existing?.equipmentNames || (existing?.equipmentName ? [existing.equipmentName] : [])),
      item.name
    ].filter((name,index,names) => names.findIndex(candidate =>
      normalizeCatalogueName(candidate) === normalizeCatalogueName(name)
    ) === index);
    specialComposition.set(key,{
      sourceModelName,
      modelName:targetModelName,
      count,
      additional,
      skipEquipment,
      equipmentNames:compositionEquipmentNames
    });
    if (source !== "modelEquipment" && !skipEquipment &&
        !getConfiguredAlias(unitEquipmentAssignments, item.name)) {
      unitEquipmentAssignments[item.name] = targetModelName;
    }
  }

  for (const item of alnUnit?.equipmentItems || []) {
    registerModelCompositionAlias(item, "unitEquipment");
  }
  // An explicitly named model-equipment block can prove the presence of a
  // specialist model even when ALN merges its Unit-profile row with a generic
  // model row (for example Proctor-Subductor/Subductor). Only opt in through
  // modelEquipmentOnly so existing count-based composition aliases retain
  // their original semantics and cannot be consumed twice.
  for (const line of alnUnit?.modelEquipment || []) {
    for (const item of line.items || []) {
      registerModelCompositionAlias(item, "modelEquipment");
    }
  }

  for (const mapping of specialComposition.values()) {
    const sourceRows = breakdown.filter(row =>
      normalizeCatalogueName(row.name) === normalizeCatalogueName(mapping.sourceModelName)
    );
    const targetModel = resolveModelName(mapping.modelName);
    if (sourceRows.length !== 1 || !targetModel) {
      result.unresolvedModels.push({
        sourceName:mapping.sourceModelName,
        count:mapping.count,
        reason:sourceRows.length !== 1
          ? "composition source row does not match exactly one ALN model row"
          : "specialized catalogue model does not resolve uniquely"
      });
      continue;
    }
    const sourceRow = sourceRows[0];
    if (!Number.isInteger(sourceRow.count) || sourceRow.count < 1 ||
        (!mapping.additional && mapping.count > sourceRow.count)) {
      result.unresolvedModels.push({
        sourceName:mapping.sourceModelName,
        count:mapping.count,
        reason:"specialized model count exceeds the remaining ALN source-row count or the source row is invalid"
      });
      continue;
    }
    if (!mapping.additional) sourceRow.count -= mapping.count;
    breakdown.push({
      name:mapping.modelName,
      count:mapping.count,
      stats:sourceRow.stats || null,
      compositionSource:mapping.sourceModelName
    });
  }

  const additionalCompositionCount = [...specialComposition.values()]
    .filter(mapping => mapping.additional)
    .reduce((sum,mapping) => sum + mapping.count,0);
  const skippedCompositionEquipment = new Set(
    [...specialComposition.values()]
      .filter(mapping => mapping.skipEquipment)
      .flatMap(mapping => mapping.equipmentNames || [mapping.equipmentName])
      .map(normalizeCatalogueName)
  );

  function inferUniqueModelComposition(modelEntries, modelCount, stats) {
    if (!Number.isInteger(modelCount) || modelCount < 2 || modelEntries.length < 2) return null;
    const groupId = modelEntries[0].entryGroupId;
    if (!groupId || modelEntries.some(model => model.entryGroupId !== groupId)) return null;

    const sharedGroupConstraints = modelEntries[0].entryGroupConstraints || [];
    const groupSignature = JSON.stringify(sharedGroupConstraints);
    if (modelEntries.some(model =>
      JSON.stringify(model.entryGroupConstraints || []) !== groupSignature
    )) return null;

    function bounds(constraints, maximum) {
      let minimumCount = 0;
      let maximumCount = maximum;
      for (const constraint of constraints || []) {
        if (constraint.field !== "selections" || constraint.scope !== "parent" ||
            !["min","max"].includes(constraint.type)) continue;
        const value = Number(constraint.value);
        if (!Number.isInteger(value) || value < 0) return null;
        if (constraint.type === "min") minimumCount = Math.max(minimumCount,value);
        else maximumCount = Math.min(maximumCount,value);
      }
      if (minimumCount > maximumCount) return null;
      return { minimum:minimumCount, maximum:maximumCount };
    }

    const groupBounds = bounds(sharedGroupConstraints,modelCount);
    if (!groupBounds || modelCount < groupBounds.minimum || modelCount > groupBounds.maximum) return null;

    const modelBounds = modelEntries.map(model => {
      const compatibility = stats
        ? compareUnitProfile(stats,model.matchingProfiles || model.profiles)
        : null;
      if (compatibility === false) return { minimum:0, maximum:0 };
      return bounds(model.constraints,modelCount);
    });
    if (modelBounds.some(item => item === null)) return null;

    const suffixMinimum = new Array(modelBounds.length + 1).fill(0);
    const suffixMaximum = new Array(modelBounds.length + 1).fill(0);
    for (let index = modelBounds.length - 1; index >= 0; index--) {
      suffixMinimum[index] = suffixMinimum[index + 1] + modelBounds[index].minimum;
      suffixMaximum[index] = suffixMaximum[index + 1] + modelBounds[index].maximum;
    }
    const solutions = [];
    const selected = new Array(modelBounds.length).fill(0);
    function search(index,remaining) {
      if (solutions.length > 1) return;
      if (index === modelBounds.length) {
        if (remaining === 0) solutions.push([...selected]);
        return;
      }
      const current = modelBounds[index];
      const minimum = Math.max(current.minimum,remaining - suffixMaximum[index + 1]);
      const maximum = Math.min(current.maximum,remaining - suffixMinimum[index + 1]);
      for (let count = minimum; count <= maximum; count++) {
        selected[index] = count;
        search(index + 1,remaining - count);
        if (solutions.length > 1) return;
      }
      selected[index] = 0;
    }
    search(0,modelCount);
    if (solutions.length !== 1) return null;
    return modelEntries.map((model,index)=>({
      model,
      count:solutions[0][index]
    })).filter(item=>item.count>0);
  }

  let effectiveBreakdown = breakdown.filter(row => row.count > 0);
  // Some ALN cards expose only one aggregate model row even when the pinned
  // catalogue requires a fixed mixed composition. Infer that split only when
  // all candidate models share one catalogue group and its min/max constraints
  // admit exactly one integer solution for the ALN total.
  if (originalBreakdown.length === 1 && effectiveBreakdown.length === 1 &&
      Number.isInteger(alnUnit?.models) && effectiveBreakdown[0].count === alnUnit.models &&
      catalogueModels.length > 1) {
    const sourceRow = effectiveBreakdown[0];
    const sourceEquipment = (alnUnit?.modelEquipment || [])
      .filter(line => normalizeCatalogueName(line.modelName) === normalizeCatalogueName(sourceRow.name))
      .flatMap(line => Array.isArray(line.items) ? line.items : []);
    const exactModelNameMatch = catalogueModels.some(model =>
      normalizeCatalogueName(model.name) === normalizeCatalogueName(sourceRow.name)
    );
    // An exact model label is direct composition evidence. A singularized
    // fallback is weaker: when the ALN row is an aggregate plural label, do
    // not let "Hellions" collapse to "Hellion" before checking whether the
    // catalogue imposes one unique mixed composition such as Helliarch + 4.
    if (!exactModelNameMatch) {
      const inferred = inferUniqueModelComposition(catalogueModels,alnUnit.models,sourceRow.stats);
      if (inferred) {
        effectiveBreakdown = inferred.map(({model,count})=>({
          name:model.name,
          count,
          stats:sourceRow.stats || null,
          inferredFromCatalogueConstraints:true
        }));
      }
    }
  }

  if (effectiveBreakdown.length) {
    for (const row of effectiveBreakdown) {
      const namedEquipmentLines = (alnUnit?.modelEquipment || [])
        .filter(line => normalizeCatalogueName(line.modelName) === normalizeCatalogueName(row.name));
      // One ALN Unit-profile row can represent several catalogue model
      // variants when the .figs section names each physical model separately
      // but repeats the same generic label. Split only if there is exactly
      // one single-model equipment block per source model, every block has
      // equipment, each block resolves to one unique catalogue model through
      // that exact loadout, and all resulting Unit profiles agree with ALN.
      // This is useful for source labels such as "E-COG", whose three
      // explicitly listed loadouts correspond to three distinct catalogue
      // entries. Partial blocks, grouped counts, duplicate targets or a
      // profile mismatch fall back to the original conservative resolver.
      const canTryNamedModelVariants =
        Number.isInteger(row.count) &&
        row.count > 1 &&
        namedEquipmentLines.length === row.count &&
        namedEquipmentLines.every(line =>
          (line.modelCount === undefined || Number(line.modelCount) === 1) &&
          Array.isArray(line.items) &&
          line.items.length > 0
        );
      if (canTryNamedModelVariants) {
        const variants = namedEquipmentLines.map(line => ({
          line,
          model:resolveModelName(row.name,row.stats,line.items)
        }));
        const targetIds = variants.map(variant => variant.model?.entryId).filter(Boolean);
        const exactVariantRoster =
          variants.every(variant => Boolean(variant.model)) &&
          new Set(targetIds).size === variants.length &&
          variants.every(({model}) => {
            const existing = modelCounts.get(model.entryId);
            return !(existing?.stats && row.stats &&
              unitStatProfilesConflict(existing.stats,row.stats));
          });
        if (exactVariantRoster) {
          for (const {model} of variants) {
            const existing = modelCounts.get(model.entryId);
            modelCounts.set(model.entryId,{
              model,
              count:(existing?.count || 0) + 1,
              stats:existing?.stats || row.stats || null
            });
          }
          continue;
        }
      }

      const modelEquipmentItems = namedEquipmentLines
        .flatMap(line => Array.isArray(line.items) ? line.items : []);
      const model = resolveModelName(row.name, row.stats, modelEquipmentItems);
      if (!model || !Number.isInteger(row.count) || row.count < 1) {
        result.unresolvedModels.push({
          sourceName:row.name || "",
          count:row.count,
          reason:!model
            ? (modelProfileConflicts.has(normalizeCatalogueName(row.name))
              ? "ALN model profile conflicts with the exact catalogue model profile"
              : "no unique catalogue model match")
            : "invalid model count",
          ...(modelProfileConflicts.get(normalizeCatalogueName(row.name)) || {})
        });
        continue;
      }
      const existing = modelCounts.get(model.entryId);
      if (existing?.stats && row.stats && unitStatProfilesConflict(existing.stats,row.stats)) {
        result.unresolvedModels.push({
          sourceName:row.name,
          count:row.count,
          reason:"conflicting ALN stat profiles were assigned to the same catalogue model"
        });
        continue;
      }
      modelCounts.set(model.entryId, {
        model,
        count:(existing?.count || 0) + row.count,
        stats:existing?.stats || row.stats || null
      });
    }
  } else if (catalogueModels.length === 1 && Number.isInteger(alnUnit?.models) && alnUnit.models > 0) {
    modelCounts.set(catalogueModels[0].entryId, {
      model:catalogueModels[0],
      count:alnUnit.models,
      stats:alnUnit.stats || null
    });
  } else {
    result.unresolvedModels.push({
      sourceName:alnUnit?.name || "",
      count:alnUnit?.models,
      reason:"ALN does not identify a unique model composition"
    });
  }

  const totalResolved = [...modelCounts.values()].reduce((sum, item) => sum + item.count, 0);
  const expectedResolvedTotal = Number.isInteger(alnUnit?.models)
    ? alnUnit.models + additionalCompositionCount
    : null;
  if (expectedResolvedTotal !== null && totalResolved !== expectedResolvedTotal) {
    result.warnings.push("The resolved catalogue model counts do not equal the ALN unit total plus explicitly additional models.");
  }

  const perModel = new Map();
  for (const {model,count,stats} of modelCounts.values()) {
    perModel.set(model.entryId, {
      model,
      number:count,
      stats:stats || null,
      selectedOptionIds:[],
      selectedOptionCounts:{},
      selectedOptionConstraintCounts:{},
      defaultSelectedOptionIds:[]
    });
  }

  function addMatches(targetRecord, matchResult, options = {}) {
    for (const entryId of matchResult.selectedOptionIds) {
      if (!targetRecord.selectedOptionIds.includes(entryId)) targetRecord.selectedOptionIds.push(entryId);
    }
    for (const [entryId,count] of Object.entries(matchResult.selectedOptionCounts || {})) {
      targetRecord.selectedOptionCounts[entryId] =
        (targetRecord.selectedOptionCounts[entryId] || 0) + count;
    }
    for (const [entryId,count] of Object.entries(matchResult.selectedOptionConstraintCounts || {})) {
      const current = targetRecord.selectedOptionConstraintCounts[entryId] || 0;
      if (options.constraintCountMode === "max" && current > 0 && current !== count) {
        result.warnings.push(
          "Inconsistent per-model equipment constraint quantities were provided for " +
          (matchResult.matches.find(match => match.option.entryId === entryId)?.option.name || entryId) +
          "; the loadout cannot be safely represented."
        );
      }
      targetRecord.selectedOptionConstraintCounts[entryId] =
        options.constraintCountMode === "max"
          ? Math.max(current,count)
          : current + count;
    }
  }

  const namedModelEquipmentCounts = new Map();
  for (const line of alnUnit?.modelEquipment || []) {
    const modelRow = effectiveBreakdown.find(row =>
      normalizeCatalogueName(row.name) === normalizeCatalogueName(line.modelName)
    );
    const model = resolveModelName(
      line.modelName,
      modelRow?.stats || null,
      Array.isArray(line.items) ? line.items : []
    );
    if (!model || !perModel.has(model.entryId)) {
      result.unmatchedEquipment.push({
        modelName:line.modelName || "",
        equipment:line.equipment || "",
        reason:"model-specific ALN equipment has no unique catalogue model match"
      });
      continue;
    }
    const items = Array.isArray(line.items) ? line.items : [];
    const composite = matchCountedCompositeModelGroup(
      model,
      items,
      Number.isInteger(line.modelCount) && line.modelCount > 0 ? line.modelCount : 1,
      equipmentAliases,
      equipmentProfilesByName
    );
    if (composite) addMatches(perModel.get(model.entryId),composite);
    const remainingItems = composite
      ? items.filter(item => {
          const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
          return !composite.handledTargets.has(normalizeCatalogueName(aliasName));
        })
      : items;
    const matched = matchOptions(model,remainingItems);
    // Some ALN equipment totals include the pieces already broken out in
    // named .figs model loadouts. When a faction/unit explicitly opts in,
    // subtract only those named pieces that were matched successfully before
    // assigning the remaining aggregate quantity to other models.
    if (subtractNamedModelEquipmentCounts) {
      const unmatchedNames = new Set((matched.unmatched || []).map(normalizeCatalogueName));
      const ambiguousNames = new Set((matched.ambiguous || []).map(item =>
        normalizeCatalogueName(item.sourceName || item.name)
      ));
      for (const item of items) {
        const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
        const targetName = normalizeCatalogueName(aliasName);
        const sourceName = normalizeCatalogueName(item.name);
        const handledByComposite = Boolean(composite?.handledTargets?.has(targetName));
        if (handledByComposite ||
            (!unmatchedNames.has(sourceName) && !ambiguousNames.has(sourceName))) {
          const count = Number(item.count || 1) * Number(line.modelCount || 1);
          namedModelEquipmentCounts.set(
            targetName,
            (namedModelEquipmentCounts.get(targetName) || 0) + count
          );
        }
      }
    }
    // Each named model-equipment block describes one physical model
    // instance. Preserve total copies for export, but do not sum the same
    // per-model constraint quantity across repeated instances.
    addMatches(perModel.get(model.entryId), matched, { constraintCountMode:"max" });
    if (matched.unmatched.length) {
      result.unmatchedEquipment.push(...buildUnmatchedEquipmentDetails(
        model.name,
        matched,
        "no matching catalogue equipment option"
      ));
    }
    if (matched.ambiguous.length) {
      result.ambiguousEquipment.push(...matched.ambiguous.map(item => ({
        modelName:model.name,
        ...item
      })));
    }
  }

  if (subtractNamedModelEquipmentCounts) {
    for (const record of perModel.values()) {
      const defaultIds = new Set(record.defaultSelectedOptionIds || []);
      if (!defaultIds.size) continue;
      const optionsById = new Map();
      for (const option of record.model.directOptions || []) optionsById.set(option.entryId,option);
      function collectDefaultOptions(groups) {
        for (const group of groups || []) {
          for (const option of group.options || []) optionsById.set(option.entryId,option);
          collectDefaultOptions(group.selectionGroups || []);
        }
      }
      collectDefaultOptions(record.model.selectionGroups || []);
      for (const entryId of defaultIds) {
        const option = optionsById.get(entryId);
        if (!option?.name) continue;
        const name = normalizeCatalogueName(option.name);
        const count = Math.max(1,Number(record.selectedOptionCounts?.[entryId] || 1)) *
          Number(record.number || 1);
        namedModelEquipmentCounts.set(
          name,
          (namedModelEquipmentCounts.get(name) || 0) + count
        );
      }
    }
  }

  const unitEquipmentItems = (Array.isArray(alnUnit?.equipmentItems)
    ? alnUnit.equipmentItems
    : [])
    .filter(item => !skippedCompositionEquipment.has(
      normalizeCatalogueName(item?.name)
    ))
    .map(item => {
      const count = Number(item.count || 1);
      if (!shouldSubtractNamedModelEquipmentCount(item)) {
        return { ...item, count };
      }
      const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
      const namedCount = namedModelEquipmentCounts.get(normalizeCatalogueName(aliasName)) || 0;
      return { ...item, count:Math.max(0,count - namedCount) };
    })
    .filter(item => item.count > 0);

  // Some ALN equipment labels describe an item as an addition to mandatory
  // baseline wargear. A unit-scoped minimum prevents an "additional" line
  // from being mistaken for the only copy when ALN omits the baseline line.
  // Aggregate by catalogue target first so an explicitly listed baseline
  // plus its additional copy is not counted twice.
  const equipmentCountMinimums = options.equipmentCountMinimums || {};
  if (Object.keys(equipmentCountMinimums).length && unitEquipmentItems.length) {
    const equipmentTotals = new Map();
    for (let index = 0; index < unitEquipmentItems.length; index++) {
      const item = unitEquipmentItems[index];
      const sourceName = String(item?.name || "").trim();
      const aliasName = getConfiguredAlias(equipmentAliases,sourceName) ?? sourceName;
      const target = normalizeCatalogueName(aliasName);
      if (!target) continue;
      const bucket = equipmentTotals.get(target) || {
        total:0,
        minimum:0,
        ruleIndexes:[]
      };
      bucket.total += Number(item.count || 1);
      const rule = Object.entries(equipmentCountMinimums).find(([name]) =>
        normalizeCatalogueName(name) === normalizeCatalogueName(sourceName)
      );
      const minimum = Number(rule?.[1]);
      if (Number.isInteger(minimum) && minimum > 0) {
        bucket.minimum = Math.max(bucket.minimum,minimum);
        bucket.ruleIndexes.push(index);
      }
      equipmentTotals.set(target,bucket);
    }
    for (const bucket of equipmentTotals.values()) {
      const deficit = bucket.minimum - bucket.total;
      if (deficit <= 0 || !bucket.ruleIndexes.length) continue;
      const index = bucket.ruleIndexes[0];
      unitEquipmentItems[index].count += deficit;
    }
  }

  function perModelConstraintCount(totalCount,modelCount) {
    if (!Number.isInteger(totalCount) || totalCount < 1 ||
        !Number.isInteger(modelCount) || modelCount < 1) return null;
    // A total below the size of the model group describes a subset with one
    // item per selected model (the later exclusive-wargear splitter assigns
    // those models their own loadout row). A total at/above the group size is
    // distributed evenly when possible, preserving true per-model multiples
    // such as two gauntlets per Deathshroud or two bolters per Rhino.
    if (totalCount < modelCount) return 1;
    return totalCount % modelCount === 0 ? totalCount / modelCount : null;
  }

  if (perModel.size === 1) {
    // All unit-level equipment lines belong to the same catalogue model type.
    // The ALN count is the total across the model group, whereas linked
    // min/max constraints apply to one copy of that model. Keep both quantities:
    // total count for ROSZ serialization, per-model count for bundle matching.
    const [record] = perModel.values();
    const requestedItems = [];
    for (const item of unitEquipmentItems) {
      const probe = matchOptions(record.model,[item]);
      if (probe.selectedOptionIds.some(id => record.selectedOptionIds.includes(id))) continue;
      const totalCount = Number(item.count || 1);
      const perModelCount = perModelConstraintCount(totalCount,record.number);
      if (perModelCount === null) {
        result.ambiguousEquipment.push({
          name:item.name,
          count:item.count,
          modelName:record.model.name,
          modelCount:record.number,
          reason:"equipment quantity cannot be distributed evenly across the resolved model group"
        });
        continue;
      }
      requestedItems.push({
        ...item,
        count:totalCount,
        constraintCount:perModelCount
      });
    }
    if (requestedItems.length) {
      // A single catalogue model type can still have several mutually
      // exclusive composite wargear bundles. Solve the aggregate quantities
      // across the squad before the ordinary option matcher sees each child
      // independently. This is required for lists such as three Allarus:
      // two launcher+spear loadouts and one launcher+spear+Vexilla loadout.
      const composite = matchCountedCompositeModelGroup(
        record.model,
        requestedItems,
        record.number,
        equipmentAliases,
        equipmentProfilesByName
      );
      if (composite) addMatches(record,composite);
      const remainingItems = composite
        ? requestedItems.filter(item => {
            const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
            return !composite.handledTargets.has(normalizeCatalogueName(aliasName));
          })
        : requestedItems;
      const matched = matchOptions(record.model,remainingItems);
      addMatches(record,matched);
      if (matched.unmatched.length) {
        result.unmatchedEquipment.push(...buildUnmatchedEquipmentDetails(
          record.model.name,
          matched,
          "no matching catalogue equipment option"
        ));
      }
      if (matched.ambiguous.length) {
        result.ambiguousEquipment.push(...matched.ambiguous.map(item => ({
          modelName:record.model.name,
          ...item
        })));
      }
    }
  } else {
    // First allocate each squad-level equipment row to its model type. A
    // candidate remains eligible when a single item is ambiguous across
    // several composite parents: the other ALN equipment rows may identify
    // the unique bundle when they are matched together below.
    const requestedByModel = new Map();
    function modelAlreadyHasNamedEquipment(modelRecord,item) {
      const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
      const wantedName = normalizeCatalogueName(aliasName);
      if (!wantedName) return false;
      const options = [...(modelRecord.model.directOptions || [])];
      function collect(groups) {
        for (const group of groups || []) {
          options.push(...(group.options || []));
          collect(group.selectionGroups || []);
        }
      }
      collect(modelRecord.model.selectionGroups || []);
      return options.some(option =>
        modelRecord.selectedOptionIds.includes(option.entryId) &&
        normalizeCatalogueName(option.name) === wantedName
      );
    }
    for (const item of unitEquipmentItems) {
      const forcedModelName = getConfiguredAlias(unitEquipmentAssignments, item.name);
      let candidates = [];
      if (forcedModelName) {
        const forced = resolveModelName(forcedModelName);
        if (forced && perModel.has(forced.entryId)) candidates = [forced];
        else {
          result.unmatchedEquipment.push({
            name:item.name,
            count:item.count,
            reason:"configured model assignment does not match a resolved catalogue model"
          });
          continue;
        }
      } else {
        candidates = catalogueModels.filter(model => {
          if (!perModel.has(model.entryId)) return false;
          const target = perModel.get(model.entryId);
          if (modelAlreadyHasNamedEquipment(target,item)) return false;
          const probe = matchOptions(model,[item]);
          const hasCandidate = probe.matches.length > 0 || probe.ambiguous.length > 0;
          return hasCandidate;
        });
      }

      let allocations = [];
      if (candidates.length === 1) {
        allocations = [{ model:candidates[0], count:Number(item.count || 1) }];
      } else if (candidates.length > 1) {
        // A quantity that happens to equal one candidate model group's size
        // does not prove that the equipment belongs to that group: the same
        // option may also be carried by a subset of another eligible group.
        // Only accept the aggregate when it accounts for every eligible model;
        // otherwise require an explicit unitEquipmentAssignments mapping.
        const candidateTotal = candidates.reduce((sum,model) =>
          sum + perModel.get(model.entryId).number,0
        );
        if (candidateTotal === Number(item.count)) {
          allocations = candidates.map(model => ({
            model,
            count:perModel.get(model.entryId).number
          }));
        }
        if (!allocations.length) {
          result.ambiguousEquipment.push({
            name:item.name,
            count:item.count,
            candidateModelNames:candidates.map(model=>model.name)
          });
          continue;
        }
      } else {
        result.unmatchedEquipment.push({
          name:item.name,
          count:item.count,
          reason:"no matching catalogue model equipment option"
        });
        continue;
      }

      for (const allocation of allocations) {
        const target = perModel.get(allocation.model.entryId);
        const perModelCount = perModelConstraintCount(allocation.count,target.number);
        if (perModelCount === null) {
          result.ambiguousEquipment.push({
            name:item.name,
            count:allocation.count,
            modelName:allocation.model.name,
            modelCount:target.number,
            reason:"equipment quantity cannot be distributed evenly across the resolved model group"
          });
          continue;
        }
        const items = requestedByModel.get(allocation.model.entryId) || [];
        items.push({
          ...item,
          count:allocation.count,
          constraintCount:perModelCount
        });
        requestedByModel.set(allocation.model.entryId,items);
      }
    }

    // Resolve every model type's allocated equipment as one bundle. This is
    // essential for a two-model Blightlord group: Bubotic blade alone matches
    // several parent choices, but together with Combi-bolter uniquely selects
    // the "Bubotic blade, Combi-bolter" composite option.
    for (const [modelEntryId,requestedItems] of requestedByModel) {
      const target = perModel.get(modelEntryId);
      const composite = matchCountedCompositeModelGroup(
        target.model,
        requestedItems,
        target.number,
        equipmentAliases,
        equipmentProfilesByName
      );
      if (composite) addMatches(target,composite);
      const remainingItems = composite
        ? requestedItems.filter(item => {
            const aliasName = getConfiguredAlias(equipmentAliases,item.name) ?? item.name;
            return !composite.handledTargets.has(normalizeCatalogueName(aliasName));
          })
        : requestedItems;
      const matched = matchOptions(target.model,remainingItems);
      addMatches(target,matched);
      if (matched.unmatched.length) {
        result.unmatchedEquipment.push(...buildUnmatchedEquipmentDetails(
          target.model.name,
          matched,
          "no matching catalogue equipment option"
        ));
      }
      if (matched.ambiguous.length) {
        result.ambiguousEquipment.push(...matched.ambiguous.map(item => ({
          modelName:target.model.name,
          ...item
        })));
      }
    }
  }

  // ALN reports squad-level equipment as quantities, while catalogue models
  // often express that same choice as one mutually exclusive option per model.
  // If those quantities fully partition a model group (for example 3 Boltgun
  // + 1 Blight launcher across four Plague Marines), serialize separate model
  // selections so each selection satisfies its own max-1 wargear group.
  function selectedOptionsInGroup(group, selectedIds) {
    const direct = (group.options || []).filter(option => selectedIds.has(option.entryId));
    return direct.concat((group.selectionGroups || []).flatMap(child =>
      selectedOptionsInGroup(child,selectedIds)
    ));
  }

  function findExclusiveConflicts(modelRecord) {
    const selectedIds = new Set(modelRecord.selectedOptionIds);
    const conflicts = [];
    function visit(group) {
      const maxOne = (group.constraints || []).some(constraint =>
        constraint.field === "selections" &&
        constraint.scope === "parent" &&
        constraint.type === "max" &&
        Number(constraint.value) === 1
      );
      if (maxOne) {
        const selected = selectedOptionsInGroup(group,selectedIds);
        const byParent = new Map();
        for (const option of selected) {
          const key = option.parentOptionId || option.entryId;
          const values = byParent.get(key) || [];
          values.push(option);
          byParent.set(key,values);
        }
        // A composite catalogue option can contain multiple linked equipment
        // entries but still occupies just one mutually-exclusive wargear slot.
        if (byParent.size > 1) {
          conflicts.push({
            group,
            selectedGroups:[...byParent.entries()].map(([parentOptionId,options])=>({
              parentOptionId,
              options
            }))
          });
        }
      }
      for (const child of group.selectionGroups || []) visit(child);
    }
    for (const group of modelRecord.model.selectionGroups || []) visit(group);
    return conflicts;
  }

  function expandExclusiveModelRecord(modelRecord) {
    const conflicts = findExclusiveConflicts(modelRecord);
    if (!conflicts.length) return [modelRecord];
    if (conflicts.length !== 1) {
      const conflictSummaries = conflicts.map(conflict => {
        const choices = conflict.selectedGroups.map(group => {
          const perModelCounts = group.options.map(option => {
            const totalCount = Number(modelRecord.selectedOptionCounts[option.entryId] ?? 1);
            const constraintCount = Number(modelRecord.selectedOptionConstraintCounts[option.entryId] ?? 1);
            if (
              !Number.isInteger(totalCount) || totalCount < 1 ||
              !Number.isInteger(constraintCount) || constraintCount < 1 ||
              totalCount % constraintCount !== 0
            ) return null;
            return totalCount / constraintCount;
          });
          const copies = perModelCounts.length && perModelCounts.every(count =>
            Number.isInteger(count) && count === perModelCounts[0]
          ) ? perModelCounts[0] : null;
          const label = group.options[0]?.parentOptionName || group.options[0]?.name || "unknown option";
          return label + " x" + (copies === null ? "?" : copies);
        });
        return (conflict.group.name || "Wargear group") + ": " + choices.join(", ");
      });
      result.warnings.push(
        "Cannot safely split " + modelRecord.model.name +
        ": multiple mutually exclusive equipment groups contain mixed choices. " +
        "Group details: " + conflictSummaries.join("; ") +
        ". A cross-group bearer allocation is not stated by the source and has not been inferred."
      );
      return [modelRecord];
    }

    const conflict = conflicts[0];
    const variants = conflict.selectedGroups.map(group => {
      const optionIds = group.options.map(option => option.entryId);
      // A composite parent can contain different item quantities (e.g. one
      // Manreaper and two gauntlets) while still representing one model choice.
      // Divide the squad total by each item's per-model quantity before
      // deriving how many models use this parent option.
      const counts = group.options.map(option =>
        Number(modelRecord.selectedOptionCounts[option.entryId] ?? 1)
      );
      const constraintCounts = group.options.map(option =>
        Number(modelRecord.selectedOptionConstraintCounts[option.entryId] ?? 1)
      );
      const modelCopies = counts.map((count,index) =>
        count / constraintCounts[index]
      );
      return {
        optionIds,
        counts,
        constraintCounts,
        count:modelCopies.length ? Math.min(...modelCopies) : 0
      };
    });
    if (variants.some(variant =>
      !Number.isInteger(variant.count) || variant.count < 1 ||
      variant.counts.some(count => !Number.isInteger(count) || count < 1) ||
      variant.constraintCounts.some(count => !Number.isInteger(count) || count < 1) ||
      variant.counts.some((count,index) => count / variant.constraintCounts[index] !== variant.count)
    ) || variants.reduce((sum,variant)=>sum+variant.count,0) !== modelRecord.number) {
      result.warnings.push(
        "Cannot safely split " + modelRecord.model.name + " in " +
        (conflict.group.name || "an equipment group") +
        ": selected option quantities do not exactly account for all " +
        modelRecord.number + " models."
      );
      return [modelRecord];
    }

    const conflictingIds = new Set(variants.flatMap(variant=>variant.optionIds));
    const sharedOptionIds = modelRecord.selectedOptionIds.filter(id => !conflictingIds.has(id));
    const invalidShared = sharedOptionIds.find(id => {
      const totalCount = Number(modelRecord.selectedOptionCounts[id] ?? 1);
      const perModelCount = Number(modelRecord.selectedOptionConstraintCounts[id] ?? 1);
      return !Number.isInteger(totalCount) || !Number.isInteger(perModelCount) ||
        totalCount !== modelRecord.number * perModelCount;
    });
    if (invalidShared) {
      result.warnings.push(
        "Cannot safely split " + modelRecord.model.name +
        ": another selected equipment option is not assigned to every model."
      );
      return [modelRecord];
    }

    return variants.map(({optionIds,counts,constraintCounts,count}) => {
      const selectedOptionIds = [...optionIds,...sharedOptionIds];
      const selectedOptionCounts = {};
      const selectedOptionConstraintCounts = {};
      optionIds.forEach((id,index)=>{
        selectedOptionCounts[id]=counts[index];
        selectedOptionConstraintCounts[id]=constraintCounts[index];
      });
      for (const id of sharedOptionIds) {
        const perModelCount = Number(modelRecord.selectedOptionConstraintCounts[id] ?? 1);
        selectedOptionCounts[id] = perModelCount * count;
        selectedOptionConstraintCounts[id] = perModelCount;
      }
      return {
        ...modelRecord,
        number:count,
        selectedOptionIds,
        selectedOptionCounts,
        selectedOptionConstraintCounts,
        defaultSelectedOptionIds:(modelRecord.defaultSelectedOptionIds || [])
          .filter(id => selectedOptionIds.includes(id))
      };
    });
  }

  // BattleScribe catalogues can define a required default option (often
  // "None") for a wargear slot. When ALN does not explicitly choose anything
  // in that slot, preserve the catalogue's declared default rather than
  // leaving a required min-1 group empty.
  function optionAmountPerParentSelection(option) {
    return exactParentSelectionAmount(option);
  }

  function applyDefaultSelections(modelRecord) {
    const selectedIds = new Set(modelRecord.selectedOptionIds);
    function visit(groups) {
      for (const group of groups || []) {
        const groupMinimum = Math.max(0,...(group.constraints || [])
          .filter(constraint => constraint.field === "selections" &&
            constraint.scope === "parent" && constraint.type === "min" &&
            Number.isFinite(constraint.value))
          .map(constraint => Number(constraint.value)));
        const maxOne = (group.constraints || []).some(constraint =>
          constraint.field === "selections" &&
          constraint.scope === "parent" &&
          constraint.type === "max" &&
          Number(constraint.value) === 1
        );
        const selected = selectedOptionsInGroup(group,selectedIds);
        const selectedParents = new Map();
        let selectionEvidenceValid = true;
        for (const option of selected) {
          const amountPerParent = optionAmountPerParentSelection(option);
          const totalCount = Number(
            modelRecord.selectedOptionCounts[option.entryId] ?? option.number ?? 1
          );
          const constraintCount = Number(
            modelRecord.selectedOptionConstraintCounts[option.entryId] ?? amountPerParent
          );
          if (amountPerParent === null ||
              !Number.isInteger(totalCount) || totalCount < 1 ||
              !Number.isInteger(constraintCount) || constraintCount < 1 ||
              constraintCount % amountPerParent !== 0 ||
              totalCount % constraintCount !== 0) {
            result.warnings.push(
              "Catalogue equipment constraint quantities cannot determine how many models carry " +
              option.name + " in " + (group.name || "an equipment group") + "."
            );
            selectionEvidenceValid = false;
            continue;
          }
          const parentId = option.parentOptionId || option.entryId;
          const copies = totalCount / constraintCount;
          const selectionsPerModel = constraintCount / amountPerParent;
          const current = selectedParents.get(parentId);
          if (current && (
            current.copies !== copies ||
            current.selectionsPerModel !== selectionsPerModel
          )) {
            result.warnings.push(
              "Catalogue equipment constraint quantities disagree across linked items in " +
              (option.parentOptionName || option.name) +
              "; the parent choice count cannot be verified."
            );
            selectionEvidenceValid = false;
            continue;
          }
          selectedParents.set(parentId,{ copies,selectionsPerModel });
        }

        let selectedModelCopies = 0;
        let selectedSelectionsPerModel = 0;
        if (selectionEvidenceValid && selectedParents.size) {
          if (maxOne) {
            // Different parent choices in a max-one group must belong to
            // different model instances. The exclusive-group splitter below
            // will preserve them as separate model records.
            selectedModelCopies = [...selectedParents.values()]
              .reduce((sum,item) => sum + item.copies,0);
          } else if ([...selectedParents.values()].every(item =>
            item.copies === modelRecord.number
          )) {
            selectedModelCopies = modelRecord.number;
            selectedSelectionsPerModel = [...selectedParents.values()]
              .reduce((sum,item) => sum + item.selectionsPerModel,0);
          } else {
            result.warnings.push(
              "Catalogue equipment constraint allocation across models is ambiguous in " +
              (group.name || "an equipment group") + "."
            );
            selectionEvidenceValid = false;
          }
        }

        const missingModelCopies = modelRecord.number - selectedModelCopies;
        if (missingModelCopies < 0) {
          result.warnings.push(
            "Catalogue equipment constraint selections exceed the " +
            modelRecord.number + " models in " + (group.name || "an equipment group") + "."
          );
          selectionEvidenceValid = false;
        }

        // A group can require more than one selection per model. If ALN has
        // explicitly selected only part of those slots for every model, fill
        // the remaining slots with the catalogue's declared default, rather
        // than treating the presence of one explicit choice as a full group.
        const missingSelectionsPerModel = !maxOne &&
          selectedModelCopies === modelRecord.number
          ? Math.max(0,groupMinimum - selectedSelectionsPerModel)
          : 0;
        const defaultSelectionCount =
          missingModelCopies * Math.max(1,groupMinimum) +
          missingSelectionsPerModel * modelRecord.number;

        if (groupMinimum > 0 && !group.defaultSelectionEntryId &&
            defaultSelectionCount > 0 && selectionEvidenceValid) {
          if (missingModelCopies > 0) {
            result.warnings.push(
              "Catalogue equipment constraint selections do not account for all " +
              modelRecord.number + " models in " + (group.name || "an equipment group") +
              " and no default option is available."
            );
          } else {
            result.warnings.push(
              "Catalogue equipment constraint selections do not account for all required slots in " +
              (group.name || "an equipment group") +
              " and no default option is available."
            );
          }
        }

        const defaultId = group.defaultSelectionEntryId;
        if (defaultId && defaultSelectionCount > 0 && selectionEvidenceValid) {
          const defaults = (group.options || []).filter(option =>
            option.parentOptionId === defaultId
          );
          if (!defaults.length) {
            result.warnings.push(
              "Catalogue equipment constraint default selection " + defaultId +
              " has no resolvable linked options."
            );
          }
          for (const option of defaults) {
            const amountPerParent = optionAmountPerParentSelection(option);
            if (amountPerParent === null) {
              result.warnings.push(
                "Catalogue equipment constraint quantity for default " + option.name +
                " cannot be inferred safely."
              );
              continue;
            }
            if (!selectedIds.has(option.entryId)) {
              modelRecord.selectedOptionIds.push(option.entryId);
              selectedIds.add(option.entryId);
            }
            if (!modelRecord.defaultSelectedOptionIds.includes(option.entryId)) {
              modelRecord.defaultSelectedOptionIds.push(option.entryId);
            }
            const existingConstraintCount = Number(
              modelRecord.selectedOptionConstraintCounts[option.entryId] || 0
            );
            const defaultSelectionsForEachModel = missingModelCopies > 0
              ? Math.max(1,groupMinimum)
              : missingSelectionsPerModel;
            const defaultConstraintCount =
              defaultSelectionsForEachModel * amountPerParent;
            modelRecord.selectedOptionCounts[option.entryId] =
              (modelRecord.selectedOptionCounts[option.entryId] || 0) +
              defaultSelectionCount * amountPerParent;
            modelRecord.selectedOptionConstraintCounts[option.entryId] =
              Math.max(existingConstraintCount,defaultConstraintCount);
          }
        }
        visit(group.selectionGroups || []);
      }
    }
    visit(modelRecord.model.selectionGroups || []);
  }

  for (const record of perModel.values()) applyDefaultSelections(record);

  const resolvedModelRecords = [...perModel.values()].flatMap(expandExclusiveModelRecord);
  for (const record of resolvedModelRecords) {
    result.warnings.push(...validateResolvedModelEquipmentGroups(record));
  }
  result.warnings.push(...validateUnitScopedEquipmentConstraints(resolvedModelRecords));

  // Constraints attached directly to a model/unit entry govern how many
  // copies of that entry are selected by its parent. Aggregate split loadout
  // variants that share the same composite entry path before checking them.
  const modelSelectionCounts = new Map();
  for (const record of resolvedModelRecords) {
    const current = modelSelectionCounts.get(record.model.entryId) || {
      count:0,
      name:record.model.name,
      constraints:record.model.constraints || []
    };
    current.count += record.number;
    modelSelectionCounts.set(record.model.entryId,current);
  }

  let compositionConstraintsValid = true;
  for (const [entryId,entry] of modelSelectionCounts) {
    for (const constraint of entry.constraints) {
      if (constraint.field !== "selections" || constraint.scope !== "parent" ||
          !["min","max"].includes(constraint.type) || !Number.isFinite(constraint.value) || Number(constraint.value) < 0) continue;
      const failed = constraint.type === "min"
        ? entry.count < constraint.value
        : entry.count > constraint.value;
      if (failed) {
        compositionConstraintsValid = false;
        result.warnings.push(
          "Catalogue model selection constraint " + constraint.type + " " + constraint.value +
          " failed for " + entry.name + " (" + entryId + "): " + entry.count + " models."
        );
      }
    }
  }

  const groupCounts = new Map();
  for (const record of resolvedModelRecords) {
    const ancestors = Array.isArray(record.model.entryGroupAncestors) &&
      record.model.entryGroupAncestors.length
      ? record.model.entryGroupAncestors
      : record.model.entryGroupId
        ? [{
            entryGroupId:record.model.entryGroupId,
            group:record.model.group,
            constraints:record.model.entryGroupConstraints || []
          }]
        : [];
    for (const ancestor of ancestors) {
      if (!ancestor.entryGroupId) continue;
      const current = groupCounts.get(ancestor.entryGroupId) || {
        count:0,
        name:ancestor.group || ancestor.entryGroupId,
        constraints:ancestor.constraints || []
      };
      current.count += record.number;
      groupCounts.set(ancestor.entryGroupId,current);
    }
  }
  for (const [groupId,group] of groupCounts) {
    for (const constraint of group.constraints) {
      if (constraint.field !== "selections" || !["min","max"].includes(constraint.type) ||
          !Number.isFinite(constraint.value) || Number(constraint.value) < 0) continue;
      const failed = constraint.type === "min"
        ? group.count < constraint.value
        : group.count > constraint.value;
      if (failed) {
        compositionConstraintsValid = false;
        result.warnings.push(
          "Catalogue composition constraint " + constraint.type + " " + constraint.value +
          " failed for group " + group.name + " (" + groupId + "): " + group.count + " models."
        );
      }
    }
  }

  result.models = resolvedModelRecords;
  result.ready = result.unresolvedModels.length === 0 &&
    result.unmatchedEquipment.length === 0 &&
    result.ambiguousEquipment.length === 0 &&
    compositionConstraintsValid &&
    !result.warnings.some(warning => warning.includes("do not equal") || warning.includes("equipment constraint"));
  return result;
}

const CATALOGUE_ENTRY_COLLECTION_KEYS = [
  "sharedSelectionEntries",
  "selectionEntries",
  "entries",
  "sharedSelectionEntryGroups",
  "selectionEntryGroups"
];

function buildCatalogueEntryIndex(catalogues) {
  const index = new Map();
  const pending = [...(catalogues || [])];
  const visited = new Set();

  // Match findCatalogueEntry's existing stack traversal, so duplicate IDs
  // retain exactly the same precedence as before the index was introduced.
  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== "object" || visited.has(current)) continue;
    visited.add(current);

    if (Array.isArray(current)) {
      pending.push(...current);
      continue;
    }

    if (current.id && !index.has(current.id)) index.set(current.id,current);
    for (const key of CATALOGUE_ENTRY_COLLECTION_KEYS) {
      if (Array.isArray(current[key])) pending.push(...current[key]);
    }
  }
  return index;
}

function findCatalogueEntry(catalogues, targetId, entryIndex = null) {
  if (!targetId) return null;
  if (entryIndex instanceof Map) return entryIndex.get(targetId) || null;
  if (!Array.isArray(catalogues)) return null;
  const collectionKeys = CATALOGUE_ENTRY_COLLECTION_KEYS;
  const pending = [...catalogues];
  const visited = new Set();
  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== "object") continue;
    if (visited.has(current)) continue;
    visited.add(current);
    if (!Array.isArray(current) && current.id === targetId) return current;
    if (Array.isArray(current)) {
      for (const item of current) pending.push(item);
      continue;
    }
    for (const key of collectionKeys) {
      if (Array.isArray(current[key])) pending.push(...current[key]);
    }
  }
  return null;
}

function normalizeStatValue(value, key) {
  let normalized = String(value ?? "").replace(/\s+/g, "").replace(/"/g, "").toLowerCase();
  if (key === "SV" && normalized.includes("/")) normalized = normalized.split("/")[0];
  if (key === "InvSv") normalized = normalized.replace(/\+{2}$/, "+");
  return normalized;
}

function unitStatProfilesConflict(left, right) {
  if (!left || !right || typeof left !== "object" || typeof right !== "object") return false;
  const rightValues = new Map(Object.entries(right).map(([name,value]) => [
    normalizeCatalogueName(name),
    { name, value }
  ]));
  for (const [name,value] of Object.entries(left)) {
    const match = rightValues.get(normalizeCatalogueName(name));
    if (!match || value == null || value === "" || match.value == null || match.value === "") continue;
    if (normalizeStatValue(value,name) !== normalizeStatValue(match.value,name)) return true;
  }
  return false;
}

function compareUnitProfile(stats, profiles = [], options = {}) {
  if (!stats || typeof stats !== "object") return null;
  const aliases = {
    m: "M", movement: "M",
    t: "T", toughness: "T",
    sv: "SV", save: "SV", armoursave: "SV",
    w: "W", wounds: "W",
    ld: "LD", leadership: "LD",
    oc: "OC", objectivecontrol: "OC",
    invsv: "InvSv", invulnerablesave: "InvSv"
  };
  const profile = (profiles || []).find(item =>
    normalizeCatalogueName(item.typeName) === "unit"
  );
  if (!profile?.characteristics) return null;

  const characteristics = new Map();
  for (const [name, value] of Object.entries(profile.characteristics)) {
    const key = normalizeCatalogueName(name).replace(/\s+/g, "");
    const canonical = key === "insv"
      ? options.requireInvulnerableSaveParity === true ? "InvSv" : null
      : aliases[key];
    if (canonical) characteristics.set(canonical, value);
  }

  let compared = 0;
  for (const [name, value] of Object.entries(stats)) {
    const key = aliases[normalizeCatalogueName(name).replace(/\s+/g, "")];
    if (!key || value == null || value === "") continue;
    const actual = characteristics.get(key);
    if (options.requireInvulnerableSaveParity === true &&
        key === "InvSv" && value != null && value !== "" &&
        (actual == null || actual === "")) {
      // Some source lists publish a conditional invulnerable save that the
      // pinned Unit profile does not expose. Require parity only for units
      // whose faction-specific mapping explicitly opts into this safeguard.
      return false;
    }
    if (actual == null || actual === "") continue;
    compared++;
    if (normalizeStatValue(value, key) !== normalizeStatValue(actual, key)) return false;
  }
  return compared >= 4 ? true : null;
}

function unitProfileMatches(stats, profiles = [], options = {}) {
  return compareUnitProfile(stats,profiles,options) === true;
}


function modelRowMatchesCatalogueModel(row, model) {
  if (!row || !model) return null;
  const rowName = normalizeCatalogueName(row.name);
  const modelName = normalizeCatalogueName(model.name);
  const exactNameMatch = Boolean(rowName && modelName && rowName === modelName);
  const profiles = model.matchingProfiles || model.profiles || [];
  const hasCatalogueUnitProfile = profiles.some(profile =>
    normalizeCatalogueName(profile.typeName) === "unit"
  );
  const hasAlnStats = row.stats && Object.keys(row.stats).length > 0;

  // If both sides have Unit characteristics, those characteristics remain
  // authoritative. An exact label must never override contradictory stats.
  if (hasCatalogueUnitProfile && hasAlnStats) {
    const profileMatch = compareUnitProfile(row.stats,profiles);
    if (profileMatch !== null) return profileMatch;
  }

  // Exact normalized model names can identify catalogue entries when the
  // source omits Unit profiles or the ALN statline is too incomplete to
  // compare safely. A contradictory complete profile still rejects the row.
  if (exactNameMatch) return true;
  return null;
}
function targetForCatalogueLink(rootCatalogue, catalogues, link, entryIndex = null) {
  return findCatalogueEntry(catalogues, link.targetId, entryIndex) ||
    (rootCatalogue?.sharedSelectionEntries || []).find(entry => entry.id === link.targetId) ||
    (rootCatalogue?.selectionEntries || []).find(entry => entry.id === link.targetId) ||
    (rootCatalogue?.sharedSelectionEntryGroups || []).find(entry => entry.id === link.targetId) ||
    (rootCatalogue?.selectionEntryGroups || []).find(entry => entry.id === link.targetId);
}

function collectModelWeaponProfiles(models) {
  const profiles = [];
  function visitGroups(groups) {
    for (const group of groups || []) {
      for (const option of group.options || []) profiles.push(...(option.profiles || []));
      visitGroups(group.selectionGroups || []);
    }
  }
  for (const model of models || []) {
    for (const option of model.directOptions || []) profiles.push(...(option.profiles || []));
    visitGroups(model.selectionGroups || []);
  }
  return profiles;
}

function collectCatalogueRootLinks(rootCatalogue, catalogues = []) {
  const records = [];
  function visit(sourceCatalogue, prefixParts = [], ancestors = new Set()) {
    if (!sourceCatalogue) return;
    const catalogueKey = sourceCatalogue.id || sourceCatalogue.name || sourceCatalogue;
    if (ancestors.has(catalogueKey)) return;
    const nextAncestors = new Set(ancestors);
    nextAncestors.add(catalogueKey);

    const linkedEntries = sourceCatalogue.entryLinks || [];
    const directEntries = [
      ...(sourceCatalogue.selectionEntries || []),
      ...(sourceCatalogue.sharedSelectionEntries || [])
    ].map(entry => ({
      id: entry.id,
      name: entry.name,
      targetId: entry.id,
      type: "selectionEntry"
    }));

    for (const link of linkedEntries) {
      if (!link.id) continue;
      records.push({
        sourceCatalogue,
        direct: false,
        link: {
          ...link,
          id: [...prefixParts, link.id].filter(Boolean).join("::")
        }
      });
    }
    for (const entry of directEntries) {
      if (!entry.id) continue;
      records.push({
        sourceCatalogue,
        direct: true,
        link: {
          ...entry,
          id: [...prefixParts, entry.id].filter(Boolean).join("::")
        }
      });
    }

    for (const catalogueLink of sourceCatalogue.catalogueLinks || []) {
      if (!catalogueLink.importRootEntries || !catalogueLink.targetId || !catalogueLink.id) continue;
      const linkedCatalogue = catalogues.find(item => item.id === catalogueLink.targetId);
      if (!linkedCatalogue) continue;
      visit(linkedCatalogue, [...prefixParts, catalogueLink.id], nextAncestors);
    }
  }

  visit(rootCatalogue);
  return records;
}

function resolveTopLevelEntry(rootCatalogue, catalogues, name, alnUnit = null, topLevelCatalogues = null, entryIndex = null, options = {}) {
  const normalizedName = normalizeCatalogueName(name);
  if (!normalizedName) return null;
  const roots = Array.isArray(topLevelCatalogues) && topLevelCatalogues.length
    ? topLevelCatalogues
    : [rootCatalogue];
  const allLinks = roots.flatMap(root =>
    collectCatalogueRootLinks(root, catalogues)
  );

  const matches = allLinks.filter(record =>
    normalizeCatalogueName(record.link.name) === normalizedName
  );

  // A configured faction alias is an explicit routing decision. If its target
  // is absent from the pinned catalogue, do not silently substitute a
  // different unit just because its model characteristics look similar.
  if (options.strictAliasName === true && matches.length === 0) return null;

  // A chapter catalogue may import the shared Space Marines roster while also
  // exposing a chapter-specific variant under the same display name (for
  // example an Impulsor or Repulsor Executioner with chapter keywords). When
  // the owning root catalogue explicitly links that name, prefer that target
  // over same-named entries imported from its shared dependency.
  const owningRootMatches = matches.filter(record =>
    record.sourceCatalogue === rootCatalogue && !record.direct
  );
  const owningRootTargetIds = new Set(owningRootMatches.map(record =>
    record.link.targetId || record.link.id
  ));
  if (owningRootMatches.length === 1 ||
      (owningRootMatches.length > 1 && owningRootTargetIds.size === 1)) {
    const { sourceCatalogue, link } = owningRootMatches[0];
    const target = targetForCatalogueLink(sourceCatalogue, catalogues, link, entryIndex);
    if (target) {
      return {
        name:target.name || link.name,
        type:target.type,
        entryId:linkedEntryPath(link,target),
        link,
        target
      };
    }
  }

  const matchingTargetIds = new Set(matches.map(record =>
    record.link.targetId || record.link.id
  ));
  if (matches.length === 1 || (matches.length > 1 && matchingTargetIds.size === 1)) {
    const { sourceCatalogue, link } = matches[0];
    const target = targetForCatalogueLink(sourceCatalogue, catalogues, link, entryIndex);
    if (!target) return null;
    return {
      name: target.name || link.name,
      type: target.type,
      entryId: matches[0].direct ? link.id : linkedEntryPath(link, target),
      link,
      target
    };
  }

  const seenTargets = new Set();
  const links = allLinks.filter(record => {
    const key = record.link.targetId || record.link.id;
    if (!key || seenTargets.has(key)) return false;
    seenTargets.add(key);
    return true;
  });

  // French ALN unit names often differ from the English BSData catalogue.
  // Use exact model stat profiles as a conservative fallback, then use weapon
  // profiles to distinguish otherwise identical unit compositions.
  const rows = (Array.isArray(alnUnit?.modelBreakdown) ? alnUnit.modelBreakdown : [])
    .filter(row =>
      row &&
      (normalizeCatalogueName(row.name) ||
       (row.stats && Object.keys(row.stats).length))
    );
  if (!rows.length && alnUnit?.stats && Object.keys(alnUnit.stats).length) {
    rows.push({ name: alnUnit.name, count: alnUnit.models || 1, stats: alnUnit.stats });
  }
  const weapons = Array.isArray(alnUnit?.weapons) ? alnUnit.weapons : [];
  const equipmentProfilesByName = Object.create(null);
  for (const weapon of weapons) {
    const key = normalizeCatalogueName(weapon.name);
    if (!key) continue;
    if (equipmentProfilesByName[key] &&
        JSON.stringify(equipmentProfilesByName[key]) !== JSON.stringify(weapon)) {
      equipmentProfilesByName[key] = null;
    } else if (!(key in equipmentProfilesByName)) {
      equipmentProfilesByName[key] = weapon;
    }
  }
  // Some ALN unit cards omit their Unit characteristic table entirely while
  // still listing complete weapon profiles. A translated unit can be resolved
  // from weapon profiles only when every ALN weapon row matches a catalogue
  // profile and exactly one catalogue candidate survives.
  if (!rows.length && !weapons.length) return null;

  const candidates = [];
  for (const record of links) {
    const { sourceCatalogue, link } = record;
    const target = targetForCatalogueLink(sourceCatalogue, catalogues, link, entryIndex);
    if (!target) continue;
    const models = resolveModelEntries(link, target, catalogues, entryIndex);
    if (!models.length) continue;
    const rowResults = rows.map(row => {
      let results = models.map(model => modelRowMatchesCatalogueModel(row,model));
      if (results.every(result => result === false)) return results;

      // If ALN gives a model-specific equipment block but no unique Unit
      // statline or exact model label, use its equipment choices as separate
      // evidence. Weapon profiles can reconcile translated equipment names.
      const positiveCount = results.filter(result => result === true).length;
      const unresolved = positiveCount !== 1 || results.some(result => result === null);
      if (unresolved) {
        const requestedItems = (alnUnit?.modelEquipment || [])
          .filter(line => normalizeCatalogueName(line.modelName) === normalizeCatalogueName(row.name))
          .flatMap(line => Array.isArray(line.items) ? line.items : []);
        if (requestedItems.length) {
          const equipmentResults = models.map(model => {
            const match = matchModelEquipmentOptions(model,requestedItems,{},equipmentProfilesByName);
            if (match.matches.length > 0 &&
                match.unmatched.length === 0 &&
                match.ambiguous.length === 0) return true;
            // An unmatched translated label is not a contradiction here:
            // faction/unit aliases are applied later by the loadout resolver.
            return null;
          });
          results = results.map((result,index) => {
            if (result === false || equipmentResults[index] === false) return false;
            if (result === true || equipmentResults[index] === true) return true;
            return null;
          });
        }
      }
      return results;
    });
    if (rowResults.some(results =>
      results.length > 0 && results.every(result => result === false)
    )) continue;
    const rowsRequireWeaponEvidence = rowResults.some(results =>
      results.filter(result => result === true).length !== 1 ||
      results.some(result => result === null)
    );

    const weaponProfiles = collectModelWeaponProfiles(models);
    const weaponMatches = weapons.filter(weapon =>
      weaponProfiles.some(profile => weaponProfileMatches(weapon, profile))
    ).length;
    const completeWeaponMatch = weapons.length > 0 && weaponMatches === weapons.length;

    // Unidentified or ambiguous model rows require complete weapon-profile
    // confirmation. Unknown model labels alone are never treated as a match.
    if ((rowsRequireWeaponEvidence || !rows.length) && !completeWeaponMatch) continue;
    candidates.push({
      link,
      target,
      entryId: record.direct ? link.id : linkedEntryPath(link, target),
      weaponMatches,
      weaponCount: weapons.length
    });
  }

  if (candidates.length === 1) {
    const { link, target, entryId } = candidates[0];
    return { name: target.name || link.name, type: target.type, entryId, link, target };
  }
  if (candidates.length > 1) {
    // Partial weapon overlap is not enough to distinguish translated unit
    // names: a single shared weapon could otherwise make one unrelated unit
    // outrank another. Accept a tie-break only when every ALN weapon profile
    // exists in exactly one candidate's catalogue model options.
    const completeCandidates = candidates.filter(candidate =>
      candidate.weaponCount > 0 &&
      candidate.weaponMatches === candidate.weaponCount
    );
    if (completeCandidates.length === 1) {
      const { link, target, entryId } = completeCandidates[0];
      return {
        name: target.name || link.name,
        type: target.type,
        entryId,
        link,
        target
      };
    }
  }
  return null;
}

module.exports = {
  linkedEntryPath,
  linkedChildEntryPath,
  linkedGroupPath,
  parentPath,
  findCatalogueEntry,
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveGroupOptions,
  resolveModelEntries,
  resolveUnitSelectionOptions,
  buildEquipmentProfilesByName,
  normalizeCatalogueName,
  unitProfileMatches,
  modelRowMatchesCatalogueModel,
  matchModelEquipmentOptions,
  validateResolvedModelEquipmentGroups,
  resolveAlnModelLoadout,
  getConfiguredAlias
};
