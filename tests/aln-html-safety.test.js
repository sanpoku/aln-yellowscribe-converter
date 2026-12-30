const test = require("node:test");
const assert = require("node:assert/strict");
const { assertSafeAlnHtml } = require("../aln-html-safety");

test("ALN HTML safety accepts ordinary markup and void elements", () => {
  const result = assertSafeAlnHtml(
    '<html><body><h1>List</h1><img src="x"><br><div><span>Unit</span></div></body></html>'
  );
  assert.equal(result.maximumDepth,4);
  assert.ok(result.elements > 0);
});

test("ALN HTML safety ignores comments and raw-text tag-like strings", () => {
  const result = assertSafeAlnHtml(
    '<html><!-- <div><div> --><script>const text = "<b>".repeat(5000);</script>' +
    '<style>.x::after { content: "<i>"; }</style><body><p>safe</p></body></html>'
  );
  assert.equal(result.maximumDepth,3);
});

test("ALN HTML safety accepts exactly 128 nested elements", () => {
  const html = "<div>".repeat(128) + "x" + "</div>".repeat(128);
  const result = assertSafeAlnHtml(html);
  assert.equal(result.elements,128);
  assert.equal(result.maximumDepth,128);
});

test("ALN HTML safety rejects excessive nesting before Cheerio traversal", () => {
  const html = "<div>".repeat(129) + "x" + "</div>".repeat(129);
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop profondément imbriquée/
  );
});

test("ALN HTML safety accepts exactly 10,000 elements", () => {
  const html = "<span></span>".repeat(10_000);
  const result = assertSafeAlnHtml(html);
  assert.equal(result.elements,10_000);
  assert.equal(result.maximumDepth,1);
});

test("ALN HTML safety rejects excessively wide documents before Cheerio traversal", () => {
  const html = "<span></span>".repeat(10_001);
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop d'éléments HTML/
  );
});

test("ALN HTML safety allows callers to supply stricter bounds", () => {
  assert.throws(
    () => assertSafeAlnHtml("<div><span></span></div>",{maxDepth:1}),
    /trop profondément imbriquée/
  );
  assert.throws(
    () => assertSafeAlnHtml("<div></div><div></div>",{maxElements:1}),
    /trop d'éléments HTML/
  );
});


test("ALN HTML safety ignores unmatched closing tags when enforcing the nesting limit", () => {
  const html = "<div></not-a-div>".repeat(129) + "</div>".repeat(129);
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop profondément imbriquée/
  );
});

test("ALN HTML safety does not treat the HTML self-closing slash as closing a non-void element", () => {
  const html = "<div/>".repeat(129) + "</div>".repeat(129);
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop profondément imbriquée/
  );
});


test("ALN HTML safety counts void elements toward the document width limit", () => {
  const html = "<img>".repeat(10_001);
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop d'éléments HTML/
  );
});

test("ALN HTML safety respects self-closing foreign SVG elements", () => {
  const html = '<svg><path d="M0 0"/><path d="M1 1"/></svg><div>safe</div>';
  const result = assertSafeAlnHtml(html);
  assert.equal(result.maximumDepth, 1);
});


test("ALN HTML safety recognizes a self-closing SVG root", () => {
  const result = assertSafeAlnHtml("<svg/>".repeat(129));
  assert.equal(result.elements, 129);
  assert.equal(result.maximumDepth, 0);
});


test("ALN HTML safety counts raw-text elements but ignores tag-like text inside them", () => {
  const html = "<script>" + "<img>".repeat(10_001) + "</script>";
  const result = assertSafeAlnHtml(html);
  assert.equal(result.elements, 1);
  assert.equal(result.maximumDepth, 1);
});

test("ALN HTML safety rejects documents containing too many raw-text elements", () => {
  const html = "<script>safe</script>".repeat(10_001);
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop d'éléments HTML/
  );
});

test("ALN HTML safety rejects the 5,000-level nested DOM stress shape before Cheerio parsing", () => {
  const html = "<div>".repeat(5_000) + "x" + "</div>".repeat(5_000);
  assert.ok(html.length < 3_000_000, "the stress input remains below the streaming byte limit");
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop profondément imbriquée/
  );
});

test("ALN HTML safety rejects the 40,000-sibling DOM stress shape before Cheerio parsing", () => {
  const html = "<span></span>".repeat(40_000);
  assert.ok(html.length < 3_000_000, "the stress input remains below the streaming byte limit");
  assert.throws(
    () => assertSafeAlnHtml(html),
    /trop d'éléments HTML/
  );
});
