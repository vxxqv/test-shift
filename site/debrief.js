(() => {
  "use strict";

  const label = i => "Test " + String(i + 1).padStart(2, "0");

  function describe({ remove, add }) {
    if (remove === null) return "Add " + label(add);
    if (add === null) return "Drop " + label(remove);
    return "Swap " + label(remove) + " for " + label(add);
  }

  function render(puzzle, selected, edit) {
    const { contributions, suggestion } = window.TestShiftReview.review(puzzle, selected);
    const list = document.getElementById("contributions");
    list.replaceChildren(...contributions.map(({ index, hits, unique }) => {
      const row = document.createElement("li");
      const heading = document.createElement("strong");
      heading.textContent = label(index) + " · " + hits + " caught · " + unique.length + " unique";
      const detail = document.createElement("span");
      detail.textContent = unique.length ? unique.join(" · ") : "Can be removed without losing coverage.";
      row.append(heading, detail);
      return row;
    }));
    const button = document.getElementById("apply-edit");
    button.hidden = !suggestion;
    button.onclick = suggestion ? () => edit(suggestion.plan) : null;
    document.getElementById("suggestion").textContent = suggestion
      ? describe(suggestion) + " to " + (suggestion.add === null
        ? "keep every catch with one fewer test." : "catch " + suggestion.caught + (suggestion.caught === 1 ? " bug" : " bugs") + " in total, keeping every current catch.")
      : "No single addition, removal or swap improves this set while keeping every catch.";
  }

  window.TestShiftDebrief = { render };
})();
