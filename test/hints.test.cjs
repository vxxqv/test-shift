const assert = require("node:assert/strict");
const test = require("node:test");
const { evaluate, puzzles, budget } = require("../site/engine.js");
const { review } = require("../site/review.js");

// Independent oracle. Generate whole legal suites first, then compare
// adjacent suites by bitmask rather than enumerating edits.
const bits = n => n.toString(2).replaceAll("0", "").length;

test("the hint is optimal among all legal neighbours, or absent at a local optimum", () => {
  for (const puzzle of puzzles) {
    const suites = [];
    for (let mask = 1; mask < 2 ** puzzle.inputs.length; mask++) {
      if (bits(mask) > budget) continue;
      const plan = puzzle.inputs.map((_, i) => i).filter(i => mask & (1 << i));
      const hits = evaluate(puzzle, plan).findings.reduce((n, f, i) => n | (f.witness ? 1 << i : 0), 0);
      suites.push({ mask, plan, hits, score: bits(hits) * (budget + 1) - plan.length });
    }
    for (const current of suites) {
      const available = suites.filter(other =>
        bits(current.mask & ~other.mask) <= 1 && bits(other.mask & ~current.mask) <= 1 &&
        (current.hits & other.hits) === current.hits);
      const best = Math.max(...available.map(suite => suite.score));
      const hint = review(puzzle, current.plan).suggestion;
      const score = hint ? hint.caught * (budget + 1) - hint.plan.length : current.score;
      assert.equal(score, best, puzzle.id);
      assert.equal(Boolean(hint), best > current.score, puzzle.id);
    }
  }
});
