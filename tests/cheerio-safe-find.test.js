const test = require("node:test");
const assert = require("node:assert/strict");
const { safeCheerioFind } = require("../cheerio-safe-find");

test("safeCheerioFind delegates searches from a single root", () => {
  const expected = { length: 1 };
  let receivedSelector = null;
  const selection = {
    length: 1,
    find(selector) {
      receivedSelector = selector;
      return expected;
    }
  };

  assert.equal(safeCheerioFind(selection, ".nom"), expected);
  assert.equal(receivedSelector, ".nom");
});

test("safeCheerioFind accepts empty selections without widening the search context", () => {
  const expected = { length: 0 };
  const selection = {
    length: 0,
    find() {
      return expected;
    }
  };

  assert.equal(safeCheerioFind(selection, ".nom"), expected);
});

test("safeCheerioFind rejects multi-root selections before reaching domutils", () => {
  let called = false;
  const selection = {
    length: 2,
    find() {
      called = true;
      return { length: 0 };
    }
  };

  assert.throws(
    () => safeCheerioFind(selection, ".nom"),
    /single root/
  );
  assert.equal(called, false);
});

test("safeCheerioFind rejects objects that are not Cheerio selections", () => {
  assert.throws(() => safeCheerioFind(null, ".nom"), /Cheerio selection/);
  assert.throws(() => safeCheerioFind({ length: 1 }, ".nom"), /Cheerio selection/);
});
