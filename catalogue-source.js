const crypto = require("node:crypto");
const { loadCataloguePackArchive, listCatalogueUnitNames } = require("./catalogue-pack-archive");

const SOURCE = Object.freeze({
  name: "40kdc-data",
  repository: "https://github.com/wn-mitch/40kdc-data",
  revision: "3020ada1eab676da822502293880cc0828835bc8",
  releaseTag: "bsdata-v1.6.2",
  archiveUrl: "https://github.com/wn-mitch/40kdc-data/releases/download/bsdata-v1.6.2/wh40k-11e-40kdc-1.6.2-battlescribe.zip",
  archiveSha256: "2660e3017264075c06aeb41cf7e1ba3e85b74dff8d96df0712df2502f2542e07",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  attribution: "Alpaca Software and 40kdc community contributors",
  maxArchiveBytes: 12 * 1024 * 1024,
  timeoutMs: 30000
});

const FACTION_CATALOGUES = Object.freeze([
  { id: "aeldari", name: "Aeldari", rootFile: "Aeldari - Craftworlds.cat", aliases: ["Aeldari", "Asuryani", "Craftworlds", "Eldar", "Harlequins", "Arlequins", "Ynnari"] },
  { id: "drukhari", name: "Drukhari", rootFile: "Aeldari - Drukhari.cat", aliases: ["Drukhari", "Dark Eldar", "Eldars Noirs"] },
  { id: "chaos-daemons", name: "Chaos Daemons", rootFile: "Chaos - Chaos Daemons.cat", aliases: ["Chaos Daemons", "Daemons", "Legiones Daemonica", "Démons du Chaos"] },
  { id: "chaos-knights", name: "Chaos Knights", rootFile: "Chaos - Chaos Knights.cat", aliases: ["Chaos Knights", "Chevaliers du Chaos"] },
  { id: "chaos-space-marines", name: "Chaos Space Marines", rootFile: "Chaos - Chaos Space Marines.cat", aliases: ["Chaos Space Marines", "Marines du Chaos", "Space Marines du Chaos", "Heretic Astartes", "Hereticus Astartes", "[Horus Heresy Legends] Heretic Astartes"] },
  { id: "death-guard", name: "Death Guard", rootFile: "Chaos - Death Guard.cat", aliases: ["Death Guard", "Garde de la Mort"] },
  { id: "emperors-children", name: "Emperor's Children", rootFile: "Chaos - Emperor's Children.cat", aliases: ["Emperor's Children", "Emperors Children", "Enfants de l'Empereur"] },
  { id: "thousand-sons", name: "Thousand Sons", rootFile: "Chaos - Thousand Sons.cat", aliases: ["Thousand Sons", "Mille Fils"] },
  { id: "chaos-titanicus", name: "Chaos Titanicus Traitoris", rootFile: "Chaos - Titanicus Traitoris.cat", aliases: ["Chaos Titanicus Traitoris", "Titanicus Traitoris", "Traitoris Titanicus", "Titans du Chaos", "[FW] Chaos Titan Legions"] },
  { id: "world-eaters", name: "World Eaters", rootFile: "Chaos - World Eaters.cat", aliases: ["World Eaters", "Dévoreurs de Mondes"] },
  { id: "genestealer-cults", name: "Genestealer Cults", rootFile: "Genestealer Cults.cat", aliases: ["Genestealer Cults", "Cultes Genestealers", "Cultes Genestealer"] },
  { id: "adepta-sororitas", name: "Adepta Sororitas", rootFile: "Imperium - Adepta Sororitas.cat", aliases: ["Adepta Sororitas", "Sisters of Battle", "Sœurs de Bataille"] },
  { id: "adeptus-custodes", name: "Adeptus Custodes", rootFile: "Imperium - Adeptus Custodes.cat", aliases: ["Adeptus Custodes", "Custodes"] },
  { id: "adeptus-mechanicus", name: "Adeptus Mechanicus", rootFile: "Imperium - Adeptus Mechanicus.cat", aliases: ["Adeptus Mechanicus", "Mechanicus"] },
  { id: "adeptus-titanicus", name: "Adeptus Titanicus", rootFile: "Imperium - Adeptus Titanicus.cat", aliases: ["Adeptus Titanicus", "Titan Legions", "[FW] Titan Legions"] },
  { id: "agents-of-the-imperium", name: "Agents of the Imperium", rootFile: "Imperium - Agents of the Imperium.cat", aliases: ["Agents of the Imperium", "Imperial Agents", "Agents impériaux", "Agents de l'Imperium"] },
  { id: "astra-militarum", name: "Astra Militarum", rootFile: "Imperium - Astra Militarum.cat", aliases: ["Astra Militarum", "Imperial Guard", "Garde Impériale"] },
  { id: "black-templars", name: "Black Templars", rootFile: "Imperium - Black Templars.cat", aliases: ["Black Templars", "Templiers Noirs"], chapter: true, family: "space-marines" },
  { id: "blood-angels", name: "Blood Angels", rootFile: "Imperium - Blood Angels.cat", aliases: ["Blood Angels", "Anges de Sang"], chapter: true, family: "space-marines" },
  { id: "dark-angels", name: "Dark Angels", rootFile: "Imperium - Dark Angels.cat", aliases: ["Dark Angels", "Anges des Ténèbres"], chapter: true, family: "space-marines" },
  { id: "deathwatch", name: "Deathwatch", rootFile: "Imperium - Deathwatch.cat", aliases: ["Deathwatch", "Watch", "Guet de la Mort"], chapter: true, family: "space-marines" },
  { id: "grey-knights", name: "Grey Knights", rootFile: "Imperium - Grey Knights.cat", aliases: ["Grey Knights", "Chevaliers Gris"] },
  { id: "imperial-fists", name: "Imperial Fists", rootFile: "Imperium - Imperial Fists.cat", aliases: ["Imperial Fists", "Poings Impériaux"], chapter: true, family: "space-marines" },
  { id: "imperial-knights", name: "Imperial Knights", rootFile: "Imperium - Imperial Knights.cat", aliases: ["Imperial Knights", "Chevaliers Impériaux"] },
  { id: "iron-hands", name: "Iron Hands", rootFile: "Imperium - Iron Hands.cat", aliases: ["Iron Hands", "Mains de Fer"], chapter: true, family: "space-marines" },
  { id: "raven-guard", name: "Raven Guard", rootFile: "Imperium - Raven Guard.cat", aliases: ["Raven Guard", "Garde Corbeau"], chapter: true, family: "space-marines" },
  { id: "salamanders", name: "Salamanders", rootFile: "Imperium - Salamanders.cat", aliases: ["Salamanders", "Salamandres"], chapter: true, family: "space-marines" },
  { id: "space-marines", name: "Space Marines", rootFile: "Imperium - Space Marines.cat", aliases: ["Space Marines", "Adeptus Astartes", "Astartes"], family: "space-marines" },
  { id: "space-wolves", name: "Space Wolves", rootFile: "Imperium - Space Wolves.cat", aliases: ["Space Wolves", "Loups de l'Espace"], chapter: true, family: "space-marines" },
  { id: "ultramarines", name: "Ultramarines", rootFile: "Imperium - Ultramarines.cat", aliases: ["Ultramarines"], chapter: true, family: "space-marines" },
  { id: "white-scars", name: "White Scars", rootFile: "Imperium - White Scars.cat", aliases: ["White Scars", "Scars Blancs"], chapter: true, family: "space-marines" },
  { id: "leagues-of-votann", name: "Leagues of Votann", rootFile: "Leagues of Votann.cat", aliases: ["Leagues of Votann", "Votann", "Ligues de Votann"] },
  { id: "necrons", name: "Necrons", rootFile: "Necrons.cat", aliases: ["Necrons", "Nécrons"] },
  { id: "orks", name: "Orks", rootFile: "Orks.cat", aliases: ["Orks", "Orks"] },
  { id: "tau-empire", name: "T'au Empire", rootFile: "T'au Empire.cat", aliases: ["T'au Empire", "Tau Empire", "T'au", "Tau", "Empire T'au"] },
  { id: "tyranids", name: "Tyranids", rootFile: "Tyranids.cat", aliases: ["Tyranids", "Tyranides"] },
  { id: "unaligned-forces", name: "Unaligned Forces", rootFile: "Unaligned Forces.cat", aliases: ["Unaligned Forces", "Forces non alignées", "Fortifications et Non Alignés", "Fortifications et Non Alignées", "[Legends] Fortifications et Non Alignés"] }
]);

function normalizeFactionName(value) {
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

const ALIAS_MAP = new Map();
for (const faction of FACTION_CATALOGUES) {
  for (const alias of [faction.name, ...faction.aliases]) {
    const key = normalizeFactionName(alias);
    const previous = ALIAS_MAP.get(key);
    if (previous && previous.id !== faction.id) {
      throw new Error("Duplicate faction alias in catalogue source registry: " + alias);
    }
    ALIAS_MAP.set(key, faction);
  }
}

function resolveFactionKeywordCandidates(value) {
  const key = normalizeFactionName(value);
  if (!key) return [];

  const exact = ALIAS_MAP.get(key);
  if (exact) return [exact];

  // Chapter aliases may be embedded after a generic faction label when ALN
  // flattens adjacent inline labels into one keyword string. Keep every
  // complete chapter identity visible so callers can fail closed on ambiguity.
  const chapterMatches = new Map([...ALIAS_MAP.entries()]
    .filter(([alias,faction]) =>
      faction.chapter && (" " + key + " ").includes(" " + alias + " ")
    )
    .map(([,faction]) => [faction.id,faction]));
  if (chapterMatches.size) return [...chapterMatches.values()];

  // Preserve the existing non-chapter rule: only a complete leading alias is
  // accepted, and only the single longest, unambiguous prefix is returned.
  const prefixes = [...ALIAS_MAP.entries()]
    .filter(([alias]) => key.startsWith(alias + " "))
    .sort((a,b) => b[0].length - a[0].length);
  if (!prefixes.length) return [];
  const longest = prefixes[0][0].length;
  const matches = new Map(prefixes
    .filter(([alias]) => alias.length === longest)
    .map(([,faction]) => [faction.id,faction]));
  return matches.size === 1 ? [...matches.values()] : [];
}

function resolveFactionKeyword(value) {
  const candidates = resolveFactionKeywordCandidates(value);
  return candidates.length === 1 ? candidates[0] : null;
}

/**
 * Resolve the catalogue that owns one ALN unit. Unlike roster-level faction
 * detection, this function intentionally considers one unit at a time so
 * mixed ALN lists can be split into separate BattleScribe forces.
 */
function resolveFactionForUnit(unit, defaultFaction = null, options = {}) {
  const context = defaultFaction && typeof defaultFaction === "object" &&
    (Object.prototype.hasOwnProperty.call(defaultFaction,"faction") ||
     Object.prototype.hasOwnProperty.call(defaultFaction,"chapterFallback") ||
     Object.prototype.hasOwnProperty.call(defaultFaction,"chapterCandidates"))
    ? defaultFaction
    : { faction: defaultFaction };
  const fallback = typeof context.faction === "string"
    ? resolveFactionKeyword(context.faction)
    : context.faction;
  const chapterFallback = context.chapterFallback?.chapter
    ? context.chapterFallback
    : (fallback?.chapter ? fallback : null);
  const chapterCandidates = Array.isArray(context.chapterCandidates)
    ? context.chapterCandidates.filter(item => item?.chapter)
    : [];
  if (options.force) {
    if (!fallback || fallback.id === "unaligned-forces") {
      return {
        faction: null,
        method: "invalid_forced_faction",
        candidates: fallback ? [fallback] : []
      };
    }
    return { faction: fallback, method: "explicit_override", candidates: [fallback] };
  }

  const keywordMatches = new Map();
  const chapterMatches = new Map();
  for (const rawKeyword of Array.isArray(unit?.factionKeywords) ? unit.factionKeywords : []) {
    for (const match of resolveFactionKeywordCandidates(rawKeyword)) {
      // Unaligned Forces is an ALN category/library, not a standalone root
      // capable of owning selections. Real unit keywords must identify a
      // concrete faction catalogue instead.
      if (!match || match.id === "unaligned-forces") continue;
      keywordMatches.set(match.id, match);
      if (match.chapter) chapterMatches.set(match.id, match);
    }
  }

  if (chapterMatches.size === 1) {
    const faction = [...chapterMatches.values()][0];
    return { faction, method: "chapter_keyword", candidates: [faction] };
  }
  if (chapterMatches.size > 1) {
    return {
      faction: null,
      method: "ambiguous_chapter_keywords",
      candidates: [...chapterMatches.values()]
    };
  }

  if (keywordMatches.size === 1) {
    const faction = [...keywordMatches.values()][0];
    // When multiple chapters occur in the same list, a generic Astartes
    // keyword cannot decide which chapter root owns this unit. Let the
    // cross-catalogue signature scan find a unique chapter-specific entry.
    if (faction.id === "space-marines" && chapterCandidates.length > 1) {
      return { faction: null, method: "unresolved", candidates: [] };
    }
    // Generic Astartes unit cards often omit the chapter keyword. A known
    // chapter-level roster context is more precise than the shared root.
    if (faction.id === "space-marines" && chapterFallback) {
      return {
        faction: chapterFallback,
        method: "chapter_roster_default",
        candidates: [chapterFallback]
      };
    }
    return { faction, method: "unit_keyword", candidates: [faction] };
  }
  if (keywordMatches.size > 1) {
    return {
      faction: null,
      method: "ambiguous_faction_keywords",
      candidates: [...keywordMatches.values()]
    };
  }

  if (fallback && fallback.id !== "unaligned-forces") {
    return { faction: fallback, method: "roster_default", candidates: [fallback] };
  }
  return { faction: null, method: "unresolved", candidates: [] };
}

function resolveFactionCatalogue(factionName, units = [], options = {}) {
  const direct = resolveFactionKeyword(factionName);
  if (options.force) {
    if (direct) return direct;
    throw new Error(
      'Explicit faction "' + (factionName || "unknown") + '" is not recognized. Supported catalogues: ' +
      FACTION_CATALOGUES.map(item => item.name).join(", ") + "."
    );
  }
  const keywordMatches = new Map();
  const chapterMatches = new Map();

  for (const unit of Array.isArray(units) ? units : []) {
    for (const keyword of Array.isArray(unit.factionKeywords) ? unit.factionKeywords : []) {
      for (const match of resolveFactionKeywordCandidates(keyword)) {
        keywordMatches.set(match.id, (keywordMatches.get(match.id) || 0) + 1);
        if (match.chapter) chapterMatches.set(match.id, match);
      }
    }
  }

  if (chapterMatches.size === 1) return [...chapterMatches.values()][0];
  if (chapterMatches.size > 1) {
    if (direct?.chapter && chapterMatches.has(direct.id)) return direct;
    throw new Error("Several Space Marine chapter catalogues were detected in this ALN list: " +
      [...chapterMatches.values()].map(item => item.name).join(", ") + ".");
  }

  if (keywordMatches.size === 1) {
    const id = keywordMatches.keys().next().value;
    return FACTION_CATALOGUES.find(item => item.id === id);
  }
  if (keywordMatches.size > 1) {
    const ranked = [...keywordMatches.entries()].sort((a, b) => b[1] - a[1]);
    if (ranked[0][1] > ranked[1][1]) {
      return FACTION_CATALOGUES.find(item => item.id === ranked[0][0]);
    }
    throw new Error("The ALN list contains several equally plausible faction keywords. Specify the faction explicitly.");
  }
  if (direct) return direct;

  throw new Error(
    'Faction "' + (factionName || "unknown") + '" is not recognized. Supported catalogues: ' +
    FACTION_CATALOGUES.map(item => item.name).join(", ") + "."
  );
}

let sourceArchivePromise = null;
let sourcePackPromise = null;
const factionPackPromises = new Map();

async function getSourceArchive() {
  if (!sourceArchivePromise) {
    sourceArchivePromise = (async () => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), SOURCE.timeoutMs);
      try {
        const response = await fetch(SOURCE.archiveUrl, {
          signal: controller.signal,
          headers: { "User-Agent": "ArmyBridge catalogue loader", "Accept": "application/zip, application/octet-stream" }
        });
        if (!response.ok) throw new Error("The community catalogue source returned HTTP " + response.status + ".");
        const declaredLength = Number(response.headers.get("content-length"));
        if (Number.isFinite(declaredLength) && declaredLength > SOURCE.maxArchiveBytes) {
          throw new Error("The community catalogue archive exceeds the configured download limit.");
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        if (!buffer.length || buffer.length > SOURCE.maxArchiveBytes) {
          throw new Error("The community catalogue archive is empty or exceeds the configured download limit.");
        }
        const digest = crypto.createHash("sha256").update(buffer).digest("hex");
        if (digest !== SOURCE.archiveSha256) {
          throw new Error("The community catalogue archive checksum does not match the pinned release.");
        }
        return buffer;
      } finally {
        clearTimeout(timer);
      }
    })().catch(error => {
      sourceArchivePromise = null;
      throw error;
    });
  }
  return sourceArchivePromise;
}

async function getSourcePack() {
  if (!sourcePackPromise) {
    sourcePackPromise = getSourceArchive().then(archive =>
      loadCataloguePackArchive(archive, {
        rootCatalogueFile: "Imperium - Space Marines.cat",
        allowSupplementalRoots: true
      })
    ).catch(error => {
      sourcePackPromise = null;
      throw error;
    });
  }
  return sourcePackPromise;
}

function createFactionPack(sourcePack, faction) {
  const allCatalogues = [
    sourcePack.pack.rootCatalogue,
    ...sourcePack.pack.catalogues
  ];
  const expectedFile = faction.rootFile.toLowerCase();
  const rootCatalogue = allCatalogues.find(catalogue =>
    String(catalogue.sourceFile || "").split("/").pop().toLowerCase() === expectedFile
  );
  if (!rootCatalogue) {
    throw new Error("The pinned 40kdc-data archive does not contain " + faction.rootFile + ".");
  }

  const dependencies = allCatalogues.filter(catalogue => catalogue !== rootCatalogue);
  const libraries = dependencies.filter(catalogue => catalogue.library);
  const supplementalCatalogues = dependencies.filter(catalogue => !catalogue.library);
  const topLevelCatalogues = [rootCatalogue];
  const pack = {
    ...sourcePack.pack,
    rootCatalogue,
    catalogues: dependencies,
    libraryCatalogues: libraries,
    supplementalCatalogues,
    topLevelCatalogues
  };
  const unitNames = listCatalogueUnitNames(rootCatalogue);
  const sourceFiles = [
    ...allCatalogues.map(catalogue => catalogue.sourceFile).filter(Boolean),
    sourcePack.pack.gameSystem?.sourceFile
  ].filter(Boolean);

  return {
    pack,
    summary: {
      ...sourcePack.summary,
      catalogue: {
        id: rootCatalogue.id,
        name: rootCatalogue.name,
        revision: rootCatalogue.revision
      },
      libraryCount: libraries.length,
      supplementalCatalogueCount: supplementalCatalogues.length,
      topLevelCatalogueCount: topLevelCatalogues.length,
      unitCount: unitNames.length,
      unitNames,
      sourceFiles
    }
  };
}

async function loadFactionCataloguePack(factionName, units = [], options = {}) {
  const faction = resolveFactionCatalogue(factionName, units, options);
  if (!factionPackPromises.has(faction.id)) {
    const promise = getSourcePack().then(sourcePack =>
      createFactionPack(sourcePack, faction)
    ).catch(error => {
      factionPackPromises.delete(faction.id);
      throw error;
    });
    factionPackPromises.set(faction.id, promise);
  }
  const imported = await factionPackPromises.get(faction.id);
  return {
    ...imported,
    faction,
    source: {
      name: SOURCE.name,
      repository: SOURCE.repository,
      revision: SOURCE.revision,
      license: SOURCE.license,
      licenseUrl: SOURCE.licenseUrl,
      attribution: SOURCE.attribution
    }
  };
}

function getSupportedFactions() {
  return FACTION_CATALOGUES.map(({ id, name, rootFile, chapter, family }) => ({
    id,
    name,
    rootFile,
    chapter: Boolean(chapter),
    family: family || null,
    standaloneForce: id !== "unaligned-forces"
  }));
}

function getCatalogueSourceInfo() {
  return {
    name: SOURCE.name,
    repository: SOURCE.repository,
    revision: SOURCE.revision,
    license: SOURCE.license,
    licenseUrl: SOURCE.licenseUrl,
    attribution: SOURCE.attribution
  };
}

module.exports = {
  SOURCE,
  FACTION_CATALOGUES,
  normalizeFactionName,
  resolveFactionKeyword,
  resolveFactionKeywordCandidates,
  resolveFactionCatalogue,
  resolveFactionForUnit,
  loadFactionCataloguePack,
  createFactionPack,
  getSupportedFactions,
  getCatalogueSourceInfo
};
