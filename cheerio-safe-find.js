const MAX_CHEERIO_FIND_CONTEXTS = 1024;

function safeCheerioFind(selection, selector) {
  if (!selection || typeof selection.find !== "function" ||
      typeof selection.children !== "function" ||
      !Number.isInteger(selection.length) || selection.length < 0) {
    throw new TypeError("Expected a Cheerio selection.");
  }
  if (selection.length > 1) {
    throw new Error(
      "Cheerio .find() requires a single root to avoid multi-root DOM traversal."
    );
  }

  // Cheerio 1.2.0 expands a normal .find() search into this.children().toArray()
  // before calling cheerio-select. A single parent can therefore still produce
  // a huge context array. Bound that second expansion as well as root count.
  const directChildCount = selection.children().length;
  if (directChildCount > MAX_CHEERIO_FIND_CONTEXTS) {
    throw new Error(
      `Cheerio .find() is limited to ${MAX_CHEERIO_FIND_CONTEXTS} direct child nodes per root.`
    );
  }

  return selection.find(selector);
}

module.exports = {
  MAX_CHEERIO_FIND_CONTEXTS,
  safeCheerioFind
};
