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

function resolveGroupOptions(parent, group, catalogues = []) {
  if (!Array.isArray(group?.selectionEntries)) return [];
  return group.selectionEntries.flatMap(option => {
    const links = option.entryLinks || [];
    if (links.length) {
      return links.map(link => ({
        name: link.name || option.name,
        entryId: linkedChildEntryPath(parent, { id: link.targetId, link }),
        entryGroupId: linkedGroupPath(parent, group),
        from: "group",
        group: group.name || "",
        number: link.defaultAmount ?? option.defaultAmount ?? 1,
        type: link.type || "upgrade",
        profiles: findCatalogueEntry(catalogues, link.targetId)?.profiles || link.profiles || option.profiles || []
      }));
    }
    return [{
      name: option.name,
      entryId: linkedChildEntryPath(parent, option),
      entryGroupId: linkedGroupPath(parent, group),
      from: "group",
      group: group.name || "",
      number: option.defaultAmount ?? 1,
      type: option.type || "upgrade",
      profiles: option.profiles || []
    }];
  });
}

function resolveNestedSelectionGroups(parent, groups, catalogues = []) {
  return (groups || []).map(group => {
    const groupPath = linkedGroupPath(parent, group);
    return {
      ...group,
      entryGroupId: groupPath,
      options: resolveGroupOptions(parent, group, catalogues),
      selectionGroups: resolveNestedSelectionGroups(groupPath, group.selectionEntryGroups || [], catalogues)
    };
  });
}

function resolveModelEntries(rootLink, unitEntry, catalogues = []) {
  const rootPath = parentPath(rootLink);
  const resolveModel = (entry, path, groupInfo = null) => ({
    name: entry.name,
    entryId: path,
    ...(groupInfo ? { entryGroupId: groupInfo.entryGroupId, from: "group", group: groupInfo.group } : { from: "entry" }),
    profiles: entry.profiles || [],
    selectionGroups: resolveNestedSelectionGroups(path, entry.selectionEntryGroups || [], catalogues),
    directOptions: [
      ...(entry.selectionEntries || []).map(option => ({
        name: option.name,
        entryId: linkedChildEntryPath(path, option),
        from: "entry",
        number: option.defaultAmount ?? 1,
        type: option.type || "upgrade",
        profiles: option.profiles || []
      })),
      ...(entry.entryLinks || []).map(link => ({
        name: link.name,
        entryId: linkedChildEntryPath(path, { id: link.targetId, link }),
        from: "entry",
        number: link.defaultAmount ?? 1,
        type: link.type || "upgrade",
        profiles: findCatalogueEntry(catalogues, link.targetId)?.profiles || link.profiles || []
      }))
    ]
  });

  const directModels = (unitEntry?.selectionEntries || [])
    .filter(entry => entry.type === "model")
    .map(entry => resolveModel(entry, linkedChildEntryPath(rootPath, entry)));

  // Catalogue compositions are not always one level deep. Walk every selection
  // group so models nested under role/weapon subgroups keep their complete
  // composite path and the immediate group required by the ROS selection.
  const groupedModels = [];
  function walkGroups(groups, parent, ancestors = []) {
    for (const group of groups || []) {
      const groupPath = linkedGroupPath(parent, group);
      const groupInfo = {
        entryGroupId: groupPath,
        group: group.name || ancestors[ancestors.length - 1]?.group || ""
      };
      for (const entry of group.selectionEntries || []) {
        if (entry.type === "model") {
          groupedModels.push(resolveModel(
            entry,
            linkedChildEntryPath(groupPath, entry),
            groupInfo
          ));
        }
      }
      walkGroups(group.selectionEntryGroups, groupPath, [...ancestors, groupInfo]);
    }
  }
  walkGroups(unitEntry?.selectionEntryGroups, rootPath);

  return [...directModels, ...groupedModels];
}


function normalizeCatalogueName(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Match ALN equipment names to options available on a single resolved model.
 * The caller supplies French/English aliases explicitly; fuzzy partial matches
 * are intentionally avoided because choosing the wrong wargear silently would
 * create an invalid roster.
 */
function matchModelEquipmentOptions(model, requestedItems, aliases = {}) {
  const available = [];
  function visitGroups(groups) {
    for (const group of groups || []) {
      available.push(...(group.options || []));
      visitGroups(group.selectionGroups || []);
    }
  }
  available.push(...(model?.directOptions || []));
  visitGroups(model?.selectionGroups || []);

  const result = {
    selectedOptionIds: [],
    selectedOptionCounts: {},
    matches: [],
    unmatched: [],
    ambiguous: []
  };
  for (const item of requestedItems || []) {
    const sourceName = String(item?.name || "").trim();
    if (!sourceName) continue;
    const alias = aliases[sourceName] || sourceName;
    const target = normalizeCatalogueName(alias);
    const candidates = available.filter(option =>
      normalizeCatalogueName(option.name) === target
    );
    if (candidates.length === 1) {
      const count = item.count === undefined ? 1 : Number(item.count);
      if (!Number.isInteger(count) || count < 1) {
        result.unmatched.push(sourceName);
        continue;
      }
      const entryId = candidates[0].entryId;
      result.matches.push({ sourceName, option:candidates[0], count });
      if (!result.selectedOptionIds.includes(entryId)) {
        result.selectedOptionIds.push(entryId);
      }
      result.selectedOptionCounts[entryId] = (result.selectedOptionCounts[entryId] || 0) + count;
    } else if (candidates.length > 1) {
      result.ambiguous.push({
        sourceName,
        candidateEntryIds: candidates.map(option => option.entryId)
      });
    } else {
      result.unmatched.push(sourceName);
    }
  }
  return result;
}

function findCatalogueEntry(catalogues, targetId) {
  if (!Array.isArray(catalogues) || !targetId) return null;
  const collectionKeys = [
    "sharedSelectionEntries",
    "selectionEntries",
    "entries",
    "sharedSelectionEntryGroups",
    "selectionEntryGroups"
  ];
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

function resolveTopLevelEntry(rootCatalogue, catalogues, name) {
  const link = (rootCatalogue?.entryLinks || []).find(entry =>
    String(entry.name || "").trim().toLowerCase() === String(name || "").trim().toLowerCase()
  );
  if (!link) return null;
  const target = findCatalogueEntry(catalogues, link.targetId) ||
    (rootCatalogue?.sharedSelectionEntries || []).find(entry => entry.id === link.targetId) ||
    (rootCatalogue?.selectionEntries || []).find(entry => entry.id === link.targetId);
  if (!target) return null;
  return {
    name: target.name || link.name,
    type: target.type,
    entryId: linkedEntryPath(link, target),
    link,
    target
  };
}

module.exports = {
  linkedEntryPath,
  linkedChildEntryPath,
  linkedGroupPath,
  parentPath,
  findCatalogueEntry,
  resolveTopLevelEntry,
  resolveGroupOptions,
  resolveModelEntries,
  normalizeCatalogueName,
  matchModelEquipmentOptions
};
