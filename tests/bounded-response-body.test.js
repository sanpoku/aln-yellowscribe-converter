const test = require("node:test");
const assert = require("node:assert/strict");
const { readResponseTextLimited } = require("../bounded-response-body");

function responseWithChunks(chunks, onCancel = () => {}) {
  const encoded = chunks.map(chunk =>
    typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk
  );
  let cursor = 0;
  return {
    body: new ReadableStream({
      pull(controller) {
        if (cursor >= encoded.length) {
          controller.close();
          return;
        }
        controller.enqueue(encoded[cursor++]);
      },
      cancel(reason) {
        onCancel(reason);
      }
    })
  };
}

test("bounded response reader decodes split UTF-8 text within the byte limit", async () => {
  const bytes = new TextEncoder().encode("Escouade Éradicator 🛡️");
  const chunks = [bytes.slice(0, 10), bytes.slice(10, 17), bytes.slice(17)];
  const result = await readResponseTextLimited(responseWithChunks(chunks), bytes.byteLength);

  assert.equal(result, "Escouade Éradicator 🛡️");
});

test("bounded response reader accepts an empty response body", async () => {
  assert.equal(await readResponseTextLimited({ body: null }, 10), "");
});

test("bounded response reader rejects a body as soon as the cumulative byte limit is exceeded", async () => {
  let cancelled = false;
  const response = responseWithChunks([
    new Uint8Array(4),
    new Uint8Array(4),
    new Uint8Array(4)
  ], () => { cancelled = true; });

  await assert.rejects(
    () => readResponseTextLimited(response, 5),
    /dépasse la taille maximale autorisée/
  );
  assert.equal(cancelled, true);
});

test("bounded response reader rejects invalid byte limits", async () => {
  await assert.rejects(
    () => readResponseTextLimited({ body: null }, 0),
    /positive safe integer/
  );
  await assert.rejects(
    () => readResponseTextLimited({ body: null }, 1.5),
    /positive safe integer/
  );
});

test("bounded response reader refuses a non-readable body", async () => {
  await assert.rejects(
    () => readResponseTextLimited({ body: {} }, 100),
    /ReadableStream/
  );
});


test("ALN network input is size-limited while streaming and before Cheerio parsing", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const server = fs.readFileSync(
    path.join(__dirname, "..", "server.js"),
    "utf8"
  );
  const boundedRead = server.indexOf(
    "const html = await readResponseTextLimited(response, 3_000_000);"
  );
  const safetyCheck = server.indexOf("assertSafeAlnHtml(html);", boundedRead);
  const parserLoad = server.indexOf("cheerio.load(html);", safetyCheck);

  assert.ok(boundedRead >= 0, "server must use the streamed byte-limited reader");
  assert.ok(safetyCheck > boundedRead, "HTML safety scan must follow bounded reading");
  assert.ok(parserLoad > safetyCheck, "Cheerio must parse only after the safety scan");
  assert.doesNotMatch(server, /await\\s+response\\.text\\s*\\(/);
});
