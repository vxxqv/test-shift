const test = require("node:test");
const assert = require("node:assert/strict");
const workshop = require("../site/workshop.js");
const { puzzles, puzzleFor } = require("../site/engine.js");

test("practice workshop preserves existing daily IDs and independent expected outputs", () => {
  const expected = {
    clip: ["abc", "🚀g", "x y", "", "", "a", "🚀"],
    meter: [0, 0, 125, 125, 125, 250, 900],
    podium: [2, 2, 2, 1, 0, 1, 2],
  };
  assert.equal(new Set(puzzles.map(p => p.id)).size, 24);
  for (const puzzle of workshop) {
    assert.deepEqual(puzzle.inputs.map(args => puzzle.solve(...args)), expected[puzzle.id]);
  }
  for (let i = 1; i <= 21; i++) {
    const day = "2026-12-" + String(i).padStart(2, "0");
    assert.ok(!workshop.includes(puzzleFor(day)));
  }
});
