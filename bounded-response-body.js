const TOO_LARGE_MESSAGE = "La page ALN dépasse la taille maximale autorisée.";

/**
 * Read a Fetch Response body without buffering an unbounded response.
 * The size limit is applied to the decoded response bytes yielded by fetch,
 * so compressed responses are bounded after content decoding as well.
 */
async function readResponseTextLimited(response, maxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    throw new RangeError("maxBytes must be a positive safe integer.");
  }

  const body = response?.body;
  if (body == null) return "";
  if (typeof body.getReader !== "function") {
    throw new TypeError("Response body must be a WHATWG ReadableStream.");
  }

  const reader = body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) {
        throw new TypeError("Response stream chunks must be Uint8Array values.");
      }

      if (value.byteLength > maxBytes - totalBytes) {
        try {
          await reader.cancel();
        } catch {
          // Preserve the deterministic size-limit error if cancellation fails.
        }
        throw new Error(TOO_LARGE_MESSAGE);
      }

      totalBytes += value.byteLength;
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8").decode(bytes);
}

module.exports = { readResponseTextLimited };
