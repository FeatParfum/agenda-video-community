import { test } from "node:test";
import assert from "node:assert/strict";
import { safeHttpUrl, csvCell } from "../src/lib/input-safety.ts";

test("only HTTP(S) links are accepted", () => {
  assert.equal(safeHttpUrl("https://example.org/script"), "https://example.org/script");
  assert.equal(safeHttpUrl("javascript:alert(1)"), undefined);
  assert.equal(safeHttpUrl("data:text/html,test"), undefined);
  assert.equal(safeHttpUrl("https://user:pass@example.org/"), undefined);
  assert.equal(safeHttpUrl("/local"), undefined);
});

test("CSV formula-like strings are neutralized and delimiters escaped", () => {
  assert.equal(csvCell("=1+1"), "'=1+1");
  assert.equal(csvCell("  @SUM(A1)"), "'  @SUM(A1)");
  assert.equal(csvCell('a;b"c'), '"a;b""c"');
  assert.equal(csvCell(42), "42");
});

