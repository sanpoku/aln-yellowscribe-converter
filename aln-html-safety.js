const DEFAULT_LIMITS = Object.freeze({
  maxElements: 10_000,
  maxDepth: 128
});

const VOID_ELEMENTS = new Set([
  "area","base","br","col","embed","hr","img","input","link",
  "meta","param","source","track","wbr"
]);

/**
 * Reject pathological untrusted ALN markup before it reaches Cheerio.
 *
 * The scanner is deliberately linear and does not build a DOM. Comments and
 * raw-text elements are excluded so tag-like strings inside scripts/styles
 * are not counted as real markup.
 */
function assertSafeAlnHtml(html, options = {}) {
  if (typeof html !== "string") {
    throw new TypeError("ALN HTML must be a string.");
  }

  const maxElements = Number.isInteger(options.maxElements) && options.maxElements > 0
    ? options.maxElements
    : DEFAULT_LIMITS.maxElements;
  const maxDepth = Number.isInteger(options.maxDepth) && options.maxDepth > 0
    ? options.maxDepth
    : DEFAULT_LIMITS.maxDepth;

  const scanSource = html
    .replace(/<!--[\\s\\S]*?-->/g, "")
    .replace(/<(script|style|textarea|title)\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>/gi, "");

  const tagPattern = /<\\s*(\\/?)\\s*([a-z][a-z0-9:-]*)\\b[^>]*>/gi;
  let elements = 0;
  let depth = 0;
  let maximumDepth = 0;
  let match;

  while ((match = tagPattern.exec(scanSource)) !== null) {
    const closing = match[1] === "/";
    const tagName = match[2].toLowerCase();
    if (VOID_ELEMENTS.has(tagName)) continue;

    if (closing) {
      if (depth > 0) depth--;
      continue;
    }

    elements++;
    if (elements > maxElements) {
      throw new Error(
        "La page ALN contient trop d'éléments HTML pour être analysée en sécurité."
      );
    }

    if (!/\\/\\s*>$/.test(match[0])) {
      depth++;
      maximumDepth = Math.max(maximumDepth,depth);
      if (depth > maxDepth) {
        throw new Error(
          "La structure HTML de la page ALN est trop profondément imbriquée."
        );
      }
    }
  }

  return { elements, maximumDepth };
}

module.exports = {
  assertSafeAlnHtml,
  DEFAULT_LIMITS
};
