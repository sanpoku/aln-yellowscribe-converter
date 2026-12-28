const DEFAULT_LIMITS = Object.freeze({
  maxElements: 10_000,
  maxDepth: 128
});

const VOID_ELEMENTS = new Set([
  "area","base","br","col","embed","hr","img","input","link",
  "meta","param","source","track","wbr"
]);

function lastIndexOfAny(stack, names) {
  let index = -1;
  for (const name of names) {
    index = Math.max(index, stack.lastIndexOf(name));
  }
  return index;
}

function isForeignContent(stack) {
  const svgIndex = stack.lastIndexOf("svg");
  const svgHtmlIntegrationIndex = lastIndexOfAny(stack, [
    "foreignobject", "desc", "title"
  ]);
  if (svgIndex > svgHtmlIntegrationIndex) return true;

  const mathIndex = stack.lastIndexOf("math");
  const mathHtmlIntegrationIndex = lastIndexOfAny(stack, [
    "annotation-xml", "mi", "mo", "mn", "ms", "mtext"
  ]);
  return mathIndex > mathHtmlIntegrationIndex;
}

/**
 * Reject pathological untrusted ALN markup before it reaches Cheerio.
 *
 * The scanner is deliberately linear and does not build a DOM. Comments and
 * raw-text elements are excluded so tag-like strings inside scripts/styles
 * are not counted as real markup. A small open-element stack prevents stray
 * closing tags from hiding real nesting. HTML ignores the self-closing slash
 * on non-void HTML elements, so it is honoured only inside foreign SVG/MathML
 * content. Every start element, including void elements, counts toward the
 * document-width limit.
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
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<(script|style|textarea|title)\b([^>]*)>[\s\S]*?<\/\1\s*>/gi,
      (_whole, tagName, attributes) => `<${tagName}${attributes}></${tagName}>`
    );

  const tagPattern = /<\s*(\/?)\s*([a-z][a-z0-9:-]*)\b[^>]*>/gi;
  const openElements = [];
  let elements = 0;
  let maximumDepth = 0;
  let match;

  while ((match = tagPattern.exec(scanSource)) !== null) {
    const closing = match[1] === "/";
    const tagName = match[2].toLowerCase();

    if (closing) {
      const matchingIndex = openElements.lastIndexOf(tagName);
      // An unmatched close is ignored by the HTML parser. It must not
      // decrement our depth counter or let hostile markup evade the limit.
      if (matchingIndex !== -1) {
        openElements.length = matchingIndex;
      }
      continue;
    }

    elements++;
    if (elements > maxElements) {
      throw new Error(
        "La page ALN contient trop d'éléments HTML pour être analysée en sécurité."
      );
    }

    if (VOID_ELEMENTS.has(tagName)) continue;

    const selfClosingSyntax = /\/\s*>$/.test(match[0]);
    if (selfClosingSyntax &&
        (tagName === "svg" || tagName === "math" || isForeignContent(openElements))) {
      continue;
    }

    // In HTML namespace, <div/> is still an open <div>. Treating it as
    // closed would allow an attacker to hide arbitrary nesting from this scan.
    openElements.push(tagName);
    maximumDepth = Math.max(maximumDepth, openElements.length);
    if (openElements.length > maxDepth) {
      throw new Error(
        "La structure HTML de la page ALN est trop profondément imbriquée."
      );
    }
  }

  return { elements, maximumDepth };
}

module.exports = {
  assertSafeAlnHtml,
  DEFAULT_LIMITS
};
