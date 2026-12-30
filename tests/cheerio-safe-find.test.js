const test = require("node:test");
const assert = require("node:assert/strict");
const { MAX_CHEERIO_FIND_CONTEXTS, safeCheerioFind } = require("../cheerio-safe-find");

test("safeCheerioFind delegates searches from a single root", () => {
  const expected = { length: 1 };
  let receivedSelector = null;
  const selection = {
    length: 1,
    children() {
      return { length: 3 };
    },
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
    children() {
      return { length: 0 };
    },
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
    children() {
      return { length: 0 };
    },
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


test("converter does not call Cheerio .find() without the single-root guard", () => {
  const fs = require("node:fs");
  const path = require("node:path");
  const source = fs.readFileSync(
    path.join(__dirname, "..", "converter.js"),
    "utf8"
  );

  assert.doesNotMatch(source, /\$[A-Za-z_$][\w$]*\s*\.\s*find\s*\(/);
  assert.doesNotMatch(source, /\$\s*\([^)]*\)\s*\.\s*find\s*\(/);
});


test("safeCheerioFind rejects a single root with too many direct children", () => {
  let called = false;
  const selection = {
    length: 1,
    children() {
      return { length: MAX_CHEERIO_FIND_CONTEXTS + 1 };
    },
    find() {
      called = true;
      return { length: 0 };
    }
  };

  assert.throws(
    () => safeCheerioFind(selection, ".nom"),
    /direct child nodes/
  );
  assert.equal(called, false);
});

test("safeCheerioFind permits bounded direct-child contexts", () => {
  const expected = { length: 1 };
  const selection = {
    length: 1,
    children() {
      return { length: MAX_CHEERIO_FIND_CONTEXTS };
    },
    find() {
      return expected;
    }
  };

  assert.equal(safeCheerioFind(selection, ".nom"), expected);
});


test("safeCheerioFind works with an actual Cheerio single-root selection", () => {
  const cheerio = require("cheerio");
  const $ = cheerio.load(
    "<main><article class='unit'><span class='name'>Warhound</span></article></main>"
  );
  const result = safeCheerioFind($("article.unit"), ".name");

  assert.equal(result.length, 1);
  assert.equal(result.text(), "Warhound");
});

test("safeCheerioFind rejects an actual multi-root Cheerio selection", () => {
  const cheerio = require("cheerio");
  const $ = cheerio.load("<main><article></article><article></article></main>");

  assert.throws(
    () => safeCheerioFind($("article"), ".name"),
    /single root/
  );
});

test("safeCheerioFind accepts an actual Cheerio root with exactly 1,024 direct children", () => {
  const cheerio = require("cheerio");
  const children = Array.from(
    {length:MAX_CHEERIO_FIND_CONTEXTS},
    (_,index)=>`<li class="unit">${index}</li>`
  ).join("");
  const $ = cheerio.load("<ul>" + children + "</ul>");

  const result = safeCheerioFind($("ul"),".unit");
  assert.equal(result.length,MAX_CHEERIO_FIND_CONTEXTS);
  assert.equal(result.first().text(),"0");
  assert.equal(result.last().text(),String(MAX_CHEERIO_FIND_CONTEXTS-1));
});

test("safeCheerioFind rejects an actual root with more than 1,024 direct children", () => {
  const cheerio = require("cheerio");
  const children = "<li class='unit'></li>".repeat(1025);
  const $ = cheerio.load("<ul>" + children + "</ul>");

  assert.throws(
    () => safeCheerioFind($("ul"), ".unit"),
    /direct child nodes/
  );
});

test("safeCheerioFind rejects the 2,200-root nested selector stress shape before domutils", () => {
  const cheerio = require("cheerio");
  const roots = "<i><span></span></i>".repeat(2_200);
  const $ = cheerio.load("<main>" + roots + "</main>");
  const selection = $("i");

  assert.equal(selection.length, 2_200);
  assert.throws(
    () => safeCheerioFind(selection, "span"),
    /single root/
  );
});
