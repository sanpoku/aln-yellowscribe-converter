const JSZip = require("jszip");
const { StringDecoder } = require("node:string_decoder");
const {
  parseCatalogueXml,
  parseGameSystemXml,
  parseCataloguePack
} = require("./catalogue-xml");

const WARHAMMER_40K_11E_GAME_SYSTEM_ID = "sys-352e-adc2-7639-d610";
const DEFAULT_LIMITS = {
  maxArchiveBytes: 25 * 1024 * 1024,
  maxFiles: 250,
  maxXmlFileBytes: 20 * 1024 * 1024,
  maxTotalXmlBytes: 50 * 1024 * 1024
};

function listCatalogueUnitNames(rootCatalogue) {
  const names = [
    ...(rootCatalogue.entryLinks || []).map(entry => entry.name),
    ...(rootCatalogue.selectionEntries || []).map(entry => entry.name),
    ...(rootCatalogue.sharedSelectionEntries || []).map(entry => entry.name)
  ];
  return [...new Set(names.map(name => String(name || "").trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b));
}

async function loadCataloguePackArchive(buffer, options = {}) {
  const { rootCatalogueFile = null, allowSupplementalRoots = false, ...limitOptions } = options;
  const limits = { ...DEFAULT_LIMITS, ...limitOptions };
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error("Upload a non-empty ZIP archive containing the BattleScribe catalogue pack.");
  }
  if (buffer.length > limits.maxArchiveBytes) {
    throw new Error("Catalogue ZIP exceeds the 25 MB upload limit.");
  }

  let zip;
  try {
    // Do not request CRC verification for every archive entry here: that can
    // inflate unrelated files before our per-XML size checks run. The parser
    // reads only the bounded .cat/.gst entries required by the catalogue pack.
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw new Error("The uploaded catalogue file is not a valid ZIP archive.");
  }

  const files = Object.values(zip.files).filter(file => !file.dir);
  if (files.length > limits.maxFiles) {
    throw new Error("Catalogue ZIP contains too many files.");
  }

  const xmlFiles = files.filter(file => /\.(cat|gst)$/i.test(file.name));
  const catalogueFiles = xmlFiles.filter(file => /\.cat$/i.test(file.name));
  const gameSystemFiles = xmlFiles.filter(file => /\.gst$/i.test(file.name));
  if (catalogueFiles.length === 0) {
    throw new Error("No .cat catalogue file was found in the ZIP archive.");
  }
  if (gameSystemFiles.length === 0) {
    throw new Error("No .gst game-system file was found in the ZIP archive.");
  }

  let totalXmlBytes = 0;
  async function readXml(file) {
    const declaredSize = file._data?.uncompressedSize;
    if (Number.isFinite(declaredSize) && declaredSize > limits.maxXmlFileBytes) {
      throw new Error("Catalogue XML file is too large: " + file.name);
    }

    // Central-directory sizes are untrusted metadata. Read the actual
    // decompressed bytes through a bounded stream and stop immediately when
    // either the per-file or aggregate XML budget would be exceeded.
    const stream = file.nodeStream("nodebuffer");
    const decoder = new StringDecoder("utf8");
    const xmlParts = [];
    let fileBytes = 0;

    // JSZip's nodeStream adapter is a Streams3 Readable, but older JSZip
    // releases do not expose Symbol.asyncIterator on that adapter. Consume
    // its data events with pause/resume so each chunk is checked before the
    // next one is requested from the decompressor.
    await new Promise((resolve, reject) => {
      let settled = false;
      const fail = error => {
        if (settled) return;
        settled = true;
        stream.pause();
        // JSZip's Node adapter forwards its internal StreamHelper through
        // stream._helper. Pause it before destroying the outer Readable so
        // a queued decompression chunk cannot be pushed after EOF.
        stream._helper?.pause();
        stream.destroy();
        reject(error);
      };

      stream.on("data", chunk => {
        stream.pause();
        const nextFileBytes = fileBytes + chunk.length;
        if (nextFileBytes > limits.maxXmlFileBytes) {
          fail(new Error("Catalogue XML file is too large: " + file.name));
          return;
        }
        if (totalXmlBytes + nextFileBytes > limits.maxTotalXmlBytes) {
          fail(new Error("The uncompressed catalogue XML exceeds the 50 MB limit."));
          return;
        }

        fileBytes = nextFileBytes;
        const decoded = decoder.write(chunk);
        if (decoded) xmlParts.push(decoded);
        stream.resume();
      });

      stream.once("error", fail);
      stream.once("end", () => {
        if (settled) return;
        settled = true;
        const remaining = decoder.end();
        if (remaining) xmlParts.push(remaining);
        resolve();
      });
      stream.resume();
    });

    totalXmlBytes += fileBytes;
    return xmlParts.join("");
  }

  // Read entries sequentially so a ZIP containing many large XML files cannot
  // inflate all of them at once and create an avoidable memory spike.
  const catalogueXmls = [];
  for (const file of catalogueFiles) {
    catalogueXmls.push({ name: file.name, xml: await readXml(file) });
  }
  const gameSystemXmls = [];
  for (const file of gameSystemFiles) {
    gameSystemXmls.push({ name: file.name, xml: await readXml(file) });
  }

  const parsedCatalogues = catalogueXmls.map(file => {
    try {
      return { ...file, parsed: parseCatalogueXml(file.xml) };
    } catch (error) {
      throw new Error("Invalid catalogue file " + file.name + ": " + error.message);
    }
  });
  const roots = parsedCatalogues.filter(file => !file.parsed.library);
  let rootFile;
  if (rootCatalogueFile) {
    const requested = String(rootCatalogueFile).toLowerCase();
    const matches = roots.filter(file => {
      const fileName = file.name.toLowerCase();
      return fileName === requested || fileName.endsWith("/" + requested) ||
        file.parsed.name.toLowerCase() === requested;
    });
    if (matches.length !== 1) {
      throw new Error(
        matches.length === 0
          ? "The requested root faction catalogue was not found: " + rootCatalogueFile
          : "The requested root faction catalogue is ambiguous: " + rootCatalogueFile
      );
    }
    rootFile = matches[0];
    if (roots.length > 1 && !allowSupplementalRoots) {
      throw new Error("The ZIP archive contains additional root catalogues; supplemental roots were not enabled.");
    }
  } else {
    if (roots.length !== 1) {
      throw new Error(
        roots.length === 0
          ? "The ZIP archive does not contain a root faction catalogue (library=false)."
          : "The ZIP archive contains more than one root faction catalogue; upload one faction pack at a time."
      );
    }
    rootFile = roots[0];
  }
  const root = rootFile.parsed;

  const parsedGameSystems = gameSystemXmls.map(file => {
    try {
      return { ...file, parsed: parseGameSystemXml(file.xml) };
    } catch (error) {
      throw new Error("Invalid game-system file " + file.name + ": " + error.message);
    }
  });
  const matchingSystems = parsedGameSystems.filter(file => file.parsed.id === root.gameSystemId);
  if (matchingSystems.length !== 1) {
    throw new Error(
      matchingSystems.length === 0
        ? "The ZIP archive has no .gst file matching the root catalogue's game-system ID."
        : "The ZIP archive contains multiple matching .gst files; keep only one game-system file."
    );
  }
  if (root.gameSystemId !== WARHAMMER_40K_11E_GAME_SYSTEM_ID) {
    throw new Error("This catalogue pack does not target the supported Warhammer 40,000 11th Edition game system.");
  }

  const dependencies = parsedCatalogues.filter(file => file !== rootFile);
  const foreignDependencies = dependencies.filter(file =>
    file.parsed.gameSystemId !== root.gameSystemId
  );
  if (foreignDependencies.length) {
    throw new Error("The ZIP archive contains catalogues for a different game system.");
  }
  const libraries = dependencies.filter(file => file.parsed.library);
  const supplementalCatalogues = dependencies.filter(file => !file.parsed.library);
  if (supplementalCatalogues.length && !allowSupplementalRoots) {
    throw new Error("The ZIP archive contains additional root catalogues; upload one faction pack at a time.");
  }

  const pack = parseCataloguePack({
    rootXml: rootFile.xml,
    libraryXmls: libraries.map(file => file.xml),
    supplementalCatalogueXmls: supplementalCatalogues.map(file => file.xml),
    gameSystemXml: matchingSystems[0].xml
  });
  const sourceFileById = new Map(parsedCatalogues.map(file => [file.parsed.id, file.name]));
  pack.rootCatalogue.sourceFile = rootFile.name;
  for (const catalogue of pack.catalogues) {
    catalogue.sourceFile = sourceFileById.get(catalogue.id) || null;
  }
  pack.gameSystem.sourceFile = matchingSystems[0].name;

  return {
    pack,
    summary: {
      catalogue: {
        id: pack.rootCatalogue.id,
        name: pack.rootCatalogue.name,
        revision: pack.rootCatalogue.revision
      },
      gameSystem: {
        id: pack.gameSystem.id,
        name: pack.gameSystem.name,
        revision: pack.gameSystem.revision
      },
      libraryCount: libraries.length,
      supplementalCatalogueCount: supplementalCatalogues.length,
      unitCount: listCatalogueUnitNames(pack.rootCatalogue).length,
      unitNames: listCatalogueUnitNames(pack.rootCatalogue),
      forceEntries: pack.forceEntries.map(entry => ({ id: entry.id, name: entry.name })),
      costTypes: pack.costTypes.map(cost => ({ id: cost.id, name: cost.name })),
      sourceFiles: [
        rootFile.name,
        ...libraries.map(file => file.name),
        ...supplementalCatalogues.map(file => file.name),
        matchingSystems[0].name
      ]
    }
  };
}

module.exports = {
  WARHAMMER_40K_11E_GAME_SYSTEM_ID,
  listCatalogueUnitNames,
  loadCataloguePackArchive
};
