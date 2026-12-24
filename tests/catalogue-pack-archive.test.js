const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const zlib = require("node:zlib");
const { loadCataloguePackArchive } = require("../catalogue-pack-archive");
const { parseCatalogueXml } = require("../catalogue-xml");

const SYSTEM_ID = "sys-352e-adc2-7639-d610";

function xmlPack(systemId = SYSTEM_ID) {
  return {
    root: `<?xml version="1.0"?><catalogue id="root-cat" name="Example Faction" revision="4" gameSystemId="${systemId}" library="false"><categoryEntries><categoryEntry id="faction-category" name="Faction Support" hidden="false"/></categoryEntries><entryLinks><entryLink id="unit-link" name="Example Unit" targetId="unit-entry" type="selectionEntry"/></entryLinks></catalogue>`,
    library: `<?xml version="1.0"?><catalogue id="faction-lib" name="Example Library" revision="4" gameSystemId="${systemId}" library="true"><categoryEntries><categoryEntry id="library-category" name="Infantry" hidden="false"/></categoryEntries><sharedSelectionEntries><selectionEntry id="unit-entry" name="Example Unit" type="unit"><categoryLinks><categoryLink id="unit-category-link" name="Infantry" targetId="library-category"/></categoryLinks></selectionEntry></sharedSelectionEntries></catalogue>`,
    gameSystem: `<?xml version="1.0"?><gameSystem id="${systemId}" name="Warhammer 40,000 11th Edition" revision="31"><categoryEntries><categoryEntry id="system-category" name="Character" hidden="false"/></categoryEntries><costTypes><costType id="pts-id" name="pts"/></costTypes><forceEntries><forceEntry id="matched-play" name="Matched Play"/></forceEntries></gameSystem>`
  };
}

async function makeZip(files) {
  const zip = new JSZip();
  for (const [name, content] of Object.entries(files)) zip.file(name, content, { compression: "DEFLATE" });
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}


function underReportUncompressedSizes(archive, entryNames, declaredSize = 1) {
  const targets = new Set(entryNames);
  const localHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
  const centralHeader = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
  const patchedLocal = new Set();
  const patchedCentral = new Set();

  let offset = archive.indexOf(localHeader);
  while (offset !== -1) {
    const nameLength = archive.readUInt16LE(offset + 26);
    const extraLength = archive.readUInt16LE(offset + 28);
    const name = archive.toString("utf8", offset + 30, offset + 30 + nameLength);
    if (targets.has(name)) {
      archive.writeUInt32LE(declaredSize, offset + 22);
      patchedLocal.add(name);
    }
    offset = archive.indexOf(localHeader, offset + 30 + nameLength + extraLength);
  }

  offset = archive.indexOf(centralHeader);
  while (offset !== -1) {
    const nameLength = archive.readUInt16LE(offset + 28);
    const extraLength = archive.readUInt16LE(offset + 30);
    const commentLength = archive.readUInt16LE(offset + 32);
    const name = archive.toString("utf8", offset + 46, offset + 46 + nameLength);
    if (targets.has(name)) {
      archive.writeUInt32LE(declaredSize, offset + 24);
      patchedCentral.add(name);
    }
    offset = archive.indexOf(
      centralHeader,
      offset + 46 + nameLength + extraLength + commentLength
    );
  }

  assert.deepEqual([...patchedLocal].sort(), [...targets].sort());
  assert.deepEqual([...patchedCentral].sort(), [...targets].sort());
  return archive;
}

function addLargeXmlComment(xml, marker, bytes) {
  const comment = "<!--" + marker.repeat(bytes) + "-->";
  assert.match(xml, /<\/catalogue>$/);
  return xml.replace("</catalogue>", comment + "</catalogue>");
}

async function withObservedEntryStreams(entryNames, action) {
  const originalLoadAsync = JSZip.loadAsync;
  const originalCreateInflateRaw = zlib.createInflateRaw;
  const observations = { inflates: [], entries: new Map() };

  JSZip.loadAsync = async function (...args) {
    const zip = await originalLoadAsync.apply(this, args);
    for (const name of entryNames) {
      const file = zip.files[name];
      if (!file) continue;
      observations.entries.set(name, {
        compressionMagic: file._data?.compression?.magic,
        compressedBytes: file._data?.compressedContent?.length,
        declaredBytes: file._data?.uncompressedSize
      });
    }
    return zip;
  };

  zlib.createInflateRaw = function (...args) {
    const stream = originalCreateInflateRaw.apply(this, args);
    const observation = { stream, bytesProduced: 0 };
    const originalPush = stream.push;
    stream.push = function (chunk, ...pushArgs) {
      if (chunk !== null && chunk !== undefined) observation.bytesProduced += chunk.length;
      return originalPush.call(this, chunk, ...pushArgs);
    };
    observations.inflates.push(observation);
    return stream;
  };

  try {
    return await action(observations);
  } finally {
    JSZip.loadAsync = originalLoadAsync;
    zlib.createInflateRaw = originalCreateInflateRaw;
  }
}


test("catalogue ZIP loader stops a single XML entry when actual decompressed size exceeds its limit", async () => {
  const files = xmlPack();
  const rootXml = addLargeXmlComment(files.root, "x", 256 * 1024);
  const archive = underReportUncompressedSizes(await makeZip({
    "root.cat": rootXml,
    "library.cat": files.library,
    "game-system.gst": files.gameSystem
  }), ["root.cat"]);

  await withObservedEntryStreams(["root.cat"], async observed => {
    await assert.rejects(
      loadCataloguePackArchive(archive, {
        maxXmlFileBytes: 64 * 1024,
        maxTotalXmlBytes: 512 * 1024
      }),
      /Catalogue XML file is too large: root\.cat|uncompressed data size mismatch/
    );
    const entry = observed.inflates[0];
    assert.ok(entry, "the loader must consume the entry through Node zlib; metadata=" + JSON.stringify(observed.entries.get("root.cat")));
    assert.equal(entry.stream.destroyed, true);
    assert.ok(entry.bytesProduced < Buffer.byteLength(rootXml));
  });
});

test("catalogue ZIP loader stops an XML entry when actual aggregate decompressed size exceeds its limit", async () => {
  const files = xmlPack();
  const rootXml = addLargeXmlComment(files.root, "r", 40 * 1024);
  const libraryXml = addLargeXmlComment(files.library, "l", 256 * 1024);
  const archive = underReportUncompressedSizes(await makeZip({
    "root.cat": rootXml,
    "library.cat": libraryXml,
    "game-system.gst": files.gameSystem
  }), ["library.cat"]);

  await withObservedEntryStreams(["library.cat"], async observed => {
    await assert.rejects(
      loadCataloguePackArchive(archive, {
        maxXmlFileBytes: 300 * 1024,
        maxTotalXmlBytes: 100 * 1024
      }),
      /uncompressed catalogue XML exceeds|uncompressed data size mismatch/
    );
    const libraryEntry = observed.inflates[1];
    assert.ok(libraryEntry, "the oversized second catalogue must be read through Node zlib; metadata=" + JSON.stringify(observed.entries.get("library.cat")));
    assert.equal(libraryEntry.stream.destroyed, true);
    assert.ok(libraryEntry.bytesProduced < Buffer.byteLength(libraryXml));
  });
});

test("catalogue ZIP loader imports one root, its library and the matching 11th-edition game system", async () => {
  const files = xmlPack();
  const archive = await makeZip({
    "Faction/root.cat": files.root,
    "Faction/library.cat": files.library,
    "Warhammer 40,000.gst": files.gameSystem,
    "readme.txt": "ignored metadata"
  });

  const result = await loadCataloguePackArchive(archive);
  assert.equal(result.pack.rootCatalogue.id, "root-cat");
  assert.equal(result.pack.catalogues.length, 1);
  assert.equal(result.pack.gameSystem.id, SYSTEM_ID);
  assert.deepEqual(result.pack.rootCatalogue.categoryEntries.map(item => item.id), ["faction-category"]);
  assert.deepEqual(result.pack.libraryCatalogues[0].categoryEntries.map(item => item.id), ["library-category"]);
  assert.deepEqual(
    result.pack.categoryEntries.map(item => item.id).sort(),
    ["faction-category", "library-category", "system-category"]
  );
  assert.deepEqual(result.summary.unitNames, ["Example Unit"]);
  assert.deepEqual(result.summary.forceEntries, [{ id: "matched-play", name: "Matched Play" }]);
  assert.deepEqual(result.summary.costTypes, [{ id: "pts-id", name: "pts" }]);
  assert.equal(result.summary.sourceFiles.length, 3);
});

test("catalogue ZIP loader rejects archives without a game-system file", async () => {
  const files = xmlPack();
  const archive = await makeZip({
    "root.cat": files.root,
    "library.cat": files.library
  });
  await assert.rejects(
    loadCataloguePackArchive(archive),
    /No \.gst game-system file/
  );
});

test("catalogue ZIP loader rejects a pack for a different game system", async () => {
  const files = xmlPack("not-warhammer-40k-11e");
  const archive = await makeZip({
    "root.cat": files.root,
    "library.cat": files.library,
    "game-system.gst": files.gameSystem
  });
  await assert.rejects(
    loadCataloguePackArchive(archive),
    /does not target the supported Warhammer 40,000 11th Edition/
  );
});

test("catalogue ZIP loader rejects archives containing multiple root catalogues", async () => {
  const files = xmlPack();
  const secondRoot = files.root.replace('id="root-cat"', 'id="second-root"');
  const archive = await makeZip({
    "root-a.cat": files.root,
    "root-b.cat": secondRoot,
    "library.cat": files.library,
    "game-system.gst": files.gameSystem
  });
  await assert.rejects(
    loadCataloguePackArchive(archive),
    /more than one root faction catalogue/
  );
});


test("catalogue ZIP loader selects one root and retains other faction roots as linked dependencies", async () => {
  const systemId = SYSTEM_ID;
  const root = `<?xml version="1.0"?><catalogue id="selected-root" name="Selected Faction" revision="4" gameSystemId="${systemId}" library="false"><entryLinks><entryLink id="unit-link" name="Shared Unit" targetId="shared-unit" type="selectionEntry"/></entryLinks></catalogue>`;
  const dependency = `<?xml version="1.0"?><catalogue id="shared-root" name="Shared Catalogue" revision="4" gameSystemId="${systemId}" library="false"><selectionEntries><selectionEntry id="shared-unit" name="Shared Unit" type="unit"/></selectionEntries></catalogue>`;
  const gameSystem = xmlPack().gameSystem;
  const archive = await makeZip({
    "Faction/selected.cat": root,
    "Faction/shared.cat": dependency,
    "Warhammer 40,000.gst": gameSystem
  });

  const result = await loadCataloguePackArchive(archive, {
    rootCatalogueFile: "selected.cat",
    allowSupplementalRoots: true
  });
  assert.equal(result.pack.rootCatalogue.id, "selected-root");
  assert.equal(result.pack.catalogues.length, 1);
  assert.equal(result.pack.supplementalCatalogues.length, 1);
  assert.equal(result.summary.supplementalCatalogueCount, 1);

  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const resolved = resolveTopLevelEntry(
    result.pack.rootCatalogue,
    result.pack.catalogues,
    "Shared Unit"
  );
  assert.equal(resolved.target.id, "shared-unit");
});


test("catalogue XML parser retains importRootEntries catalogue dependencies", () => {
  const xml = `<?xml version="1.0"?><catalogue id="chapter-root" name="Chapter" revision="4" gameSystemId="${SYSTEM_ID}" library="false"><catalogueLinks><catalogueLink id="shared-root-link" name="Space Marines" targetId="space-marines-root" type="catalogue" importRootEntries="true" importChildEntries="false"/></catalogueLinks></catalogue>`;
  const parsed = parseCatalogueXml(xml);
  assert.deepEqual(parsed.catalogueLinks, [{
    id: "shared-root-link",
    name: "Space Marines",
    targetId: "space-marines-root",
    type: "catalogue",
    importRootEntries: true,
    importChildEntries: false
  }]);
});
