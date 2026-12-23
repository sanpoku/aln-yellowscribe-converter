const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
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
  for (const [name, content] of Object.entries(files)) zip.file(name, content);
  return zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
}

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
