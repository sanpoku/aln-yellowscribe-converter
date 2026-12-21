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

function linkedChildEntryPath(rootLink, child) {
  if (!rootLink?.id || !child?.id) throw new Error("Root catalogue link and child entry must have IDs.");
  if (child.link) {
    if (!child.link.id || !child.link.targetId) throw new Error("Nested catalogue link must have an ID and targetId.");
    return `${rootLink.id}::${child.link.id}::${child.link.targetId}`;
  }
  return `${rootLink.id}::${child.id}`;
}

function linkedGroupPath(rootLink, group) {
  if (!rootLink?.id || !group?.id) throw new Error("Root catalogue link and selection group must have IDs.");
  return `${rootLink.id}::${group.id}`;
}

function resolveGroupOptions(rootLink, group) {
  if (!Array.isArray(group?.selectionEntries)) return [];
  return group.selectionEntries.flatMap(option => {
    const links = option.entryLinks || [];
    if (links.length) {
      return links.map(link => ({
        name: link.name || option.name,
        entryId: linkedChildEntryPath(rootLink, { id: link.targetId, link }),
        entryGroupId: linkedGroupPath(rootLink, group),
        from: "group",
        group: group.name || "",
        number: link.defaultAmount ?? option.defaultAmount ?? 1,
        type: link.type || "upgrade"
      }));
    }
    return [{
      name: option.name,
      entryId: linkedChildEntryPath(rootLink, option),
      entryGroupId: linkedGroupPath(rootLink, group),
      from: "group",
      group: group.name || "",
      number: option.defaultAmount ?? 1,
      type: option.type || "upgrade"
    }];
  });
}

function resolveModelEntries(rootLink, unitEntry) {
  return (unitEntry?.selectionEntryGroups || []).flatMap(group =>
    (group.selectionEntries || [])
      .filter(entry => entry.type === "model")
      .map(entry => ({
        name: entry.name,
        entryId: linkedChildEntryPath(rootLink, entry),
        entryGroupId: linkedGroupPath(rootLink, group),
        from: "group",
        group: group.name || "",
        profiles: entry.profiles || [],
        selectionGroups: entry.selectionEntryGroups || []
      }))
  );
}

function findCatalogueEntry(catalogues, targetId) {
  if (!Array.isArray(catalogues) || !targetId) return null;
  for (const catalogue of catalogues) {
    const collections = [
      catalogue?.sharedSelectionEntries,
      catalogue?.selectionEntries,
      catalogue?.entries
    ];
    for (const collection of collections) {
      const found = (collection || []).find(entry => entry.id === targetId);
      if (found) return found;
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
  findCatalogueEntry,
  resolveTopLevelEntry,
  resolveGroupOptions,
  resolveModelEntries
};
