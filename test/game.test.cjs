const assert = require("node:assert/strict");
const test = require("node:test");
const { budget, dayKey, puzzles, puzzleFor, evaluate, ideal } = require("../site/engine.js");

test("Dubai's date advances at 20:00 UTC", () => {
  assert.equal(dayKey(new Date("2026-11-29T19:59:59Z")), "2026-11-29");
  assert.equal(dayKey(new Date("2026-11-29T20:00:00Z")), "2026-11-30");
});

test("all seven daily puzzles run once in a week", () => {
  const dates = Array.from({ length: 7 }, (_, offset) => "2026-11-" + (20 + offset));
  assert.equal(new Set(dates.map(day => puzzleFor(day).id)).size, puzzles.length);
  assert.equal(puzzleFor("2026-11-20").id, puzzleFor("2026-11-27").id);
});

test("every puzzle can catch all five bugs within the test budget", () => {
  for (const puzzle of puzzles) {
    const target = ideal(puzzle);
    assert.equal(puzzle.inputs.length, 7, puzzle.id);
    assert.equal(puzzle.bugs.length, 5, puzzle.id);
    assert.equal(target.caught, 5, puzzle.id);
    assert.ok(target.tests >= 2 && target.tests <= budget, puzzle.id);
    assert.equal(evaluate(puzzle, []).caught, 0, puzzle.id);
  }
});

test("over-budget, repeated, invalid or fractional test indexes are rejected", () => {
  const [puzzle] = puzzles;
  for (const tests of [[0, 1, 2, 3], [1, 1], [7], [-1], [1.5], ["1"]]) {
    assert.throws(() => evaluate(puzzle, tests), RangeError);
  }
});

test("the witness identifies a specific boundary failure", () => {
  const [invoice] = puzzles;
  const findings = evaluate(invoice, [2]).findings;
  const boundary = findings.find(finding => finding.name === "Missed quantity boundary");
  assert.deepEqual(boundary.witness, { index: 2, args: [5, 101, false], expected: 404 });
  assert.equal(boundary.actual, 505);
  assert.equal(findings.find(finding => finding.name === "Empty-cart surcharge").witness, undefined);
});

test("an empty string is a valid expected output", () => {
  const text = puzzles.find(puzzle => puzzle.id === "slug");
  assert.equal(text.solve(" ABC ", 0), "");
  const finding = evaluate(text, [3]).findings.find(entry => entry.name === "Kept a trailing hyphen");
  assert.equal(finding.witness.expected, "go");
  assert.equal(finding.actual, "go-");
});
