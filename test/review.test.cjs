const test = require("node:test");
const assert = require("node:assert/strict");
const { review } = require("../site/review.js");
const { puzzles, evaluate, budget } = require("../site/engine.js");

test("each unique catch really disappears without its input", () => {
  const invoice = puzzles[0];
  const { contributions, suggestion } = review(invoice, [0, 2, 6]);
  assert.equal(contributions[0].hits, 0);
  assert.deepEqual(contributions[1].unique, []);
  assert.deepEqual(contributions[2].unique, ["Reversed discounts"]);
  assert.ok(suggestion.caught > 2);
  assert.throws(() => review(invoice, [2, 2]), RangeError);
});

test("every recommended one-step edit preserves covered bugs and improves the run", () => {
  const edits = new Set();
  for (const puzzle of puzzles) {
    for (let mask = 1; mask < 1 << puzzle.inputs.length; mask++) {
      const chosen = puzzle.inputs.map((_, i) => i).filter(i => mask & (1 << i));
      if (chosen.length > budget) continue;
      const before = evaluate(puzzle, chosen);
      const { contributions, suggestion } = review(puzzle, chosen);
      for (const item of contributions) {
        const without = evaluate(puzzle, chosen.filter(i => i !== item.index));
        assert.equal(item.unique.length, before.caught - without.caught);
      }
      if (!suggestion) continue;
      const { plan, remove, add } = suggestion;
      edits.add(remove === null ? "add" : add === null ? "drop" : "swap");
      assert.deepEqual(plan.filter(i => !chosen.includes(i)), add === null ? [] : [add]);
      assert.deepEqual(chosen.filter(i => !plan.includes(i)), remove === null ? [] : [remove]);
      const after = evaluate(puzzle, plan);
      assert.equal(after.caught, suggestion.caught);
      assert.ok(after.caught > before.caught || plan.length < chosen.length);
      before.findings.forEach((f, i) => { if (f.witness) assert.ok(after.findings[i].witness); });
    }
  }
  assert.deepEqual(edits, new Set(["add", "drop", "swap"]));
});
