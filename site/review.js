(function makeReview(scope) {
  "use strict";
  const { evaluate, budget } = typeof module === "object" && module.exports
    ? require("./engine.js") : scope.TestShift;

  function review(puzzle, selected) {
    const { findings, caught } = evaluate(puzzle, selected);
    const contributions = selected.map(index => {
      const hits = findings.filter(f => f.comparisons.some(c => c.index === index && c.failed));
      const unique = hits.filter(f => f.comparisons.every(c => c.index === index || !c.failed));
      return { index, hits: hits.length, unique: unique.map(f => f.name) };
    });

    // Keep every existing witness covered. A net increase alone can hide
    // losing a boundary case, so compare the actual sets of bugs.
    let suggestion = null;
    function consider(plan, remove, add) {
      if (!plan.length || plan.length > budget) return;
      const result = evaluate(puzzle, plan);
      if (findings.some((f, i) => f.witness && !result.findings[i].witness)) return;
      if (result.caught === caught && plan.length >= selected.length) return;
      if (suggestion && (result.caught < suggestion.caught ||
          result.caught === suggestion.caught && plan.length >= suggestion.plan.length)) return;
      suggestion = { plan, remove, add, caught: result.caught };
    }
    for (const remove of [null, ...selected]) {
      const retained = selected.filter(i => i !== remove);
      if (remove !== null) consider(retained, remove, null);
      for (let add = 0; add < puzzle.inputs.length; add++) {
        if (!selected.includes(add)) consider([...retained, add].sort((a, b) => a - b), remove, add);
      }
    }
    return { contributions, suggestion };
  }

  if (typeof module === "object" && module.exports) module.exports = { review };
  else scope.TestShiftReview = { review };
})(typeof window === "object" ? window : undefined);
