function safeCheerioFind(selection, selector) {
  if (!selection || typeof selection.find !== "function" ||
      !Number.isInteger(selection.length) || selection.length < 0) {
    throw new TypeError("Expected a Cheerio selection.");
  }
  if (selection.length > 1) {
    throw new Error(
      "Cheerio .find() requires a single root to avoid multi-root DOM traversal."
    );
  }
  return selection.find(selector);
}

module.exports = { safeCheerioFind };
