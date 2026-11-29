(() => {
  "use strict";

  const { budget, dayKey, evaluate, ideal, puzzleFor, puzzles } = window.TestShift;
  const element = id => document.getElementById(id);
  const storageKey = "test-shift:v1:";
  const today = dayKey();
  const number = new Intl.NumberFormat("en-US");
  const dateFormat = new Intl.DateTimeFormat("en", {
    timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
  });
  const mode = element("mode");
  const cases = element("cases");
  const results = element("results");
  const run = element("run");
  const restart = element("restart");
  const shareCopy = element("share-copy");
  const shareStatus = element("share-status");
  const practicePrefix = "practice:";

  const query = new URLSearchParams(location.search);
  const requestedDay = query.get("date");
  const practice = puzzles.find(puzzle => puzzle.id === query.get("practice"));
  const archiveDay = validDay(requestedDay) && requestedDay !== today && requestedDay < today
    ? requestedDay : null;

  let puzzle;
  let date;
  let completed = false;
  const selection = new Set();

  function validDay(day) {
    if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const parsed = new Date(day + "T00:00:00Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
  }

  function labelDate(day) {
    return dateFormat.format(new Date(day + "T00:00:00Z"));
  }

  function make(tag, content, className) {
    const node = document.createElement(tag);
    if (content !== undefined) node.textContent = content;
    if (className) node.className = className;
    return node;
  }

  function formatValue(value) {
    return Array.isArray(value) ? "[" + value.map(formatValue).join(", ") + "]" : JSON.stringify(value);
  }

  function callWith(args, includeName) {
    const name = includeName ? puzzle.signature.slice(0, puzzle.signature.indexOf("(")) : "";
    return name + "(" + args.map(formatValue).join(", ") + ")";
  }

  function challengeKey() {
    return date ? date + ":" + puzzle.id : practicePrefix + puzzle.id;
  }

  function readBest() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey + challengeKey()));
      if (saved && Number.isInteger(saved.caught) && saved.caught >= 0
        && saved.caught <= puzzle.bugs.length && Number.isInteger(saved.tests)
        && saved.tests >= 1 && saved.tests <= budget) return saved;
    } catch {
      // The game can still run when storage is unavailable.
    }
    return null;
  }

  function updateBest(caught) {
    const best = readBest();
    const tests = selection.size;
    if (best && (caught < best.caught || (caught === best.caught && tests >= best.tests))) return best;
    const next = { caught, tests };
    try {
      localStorage.setItem(storageKey + challengeKey(), JSON.stringify(next));
    } catch {
      // Keep the result available for this run.
    }
    return next;
  }

  function shareURL() {
    const url = location.protocol === "file:"
      ? new URL("https://vxxqv.github.io/test-shift/")
      : new URL(location.pathname, location.origin);
    if (date) url.searchParams.set("date", date);
    else url.searchParams.set("practice", puzzle.id);
    return url;
  }

  function updateSelection() {
    const available = budget - selection.size;
    element("budget").textContent = selection.size + " / " + budget + " selected";
    cases.querySelectorAll("button").forEach(button => {
      const selected = selection.has(Number(button.dataset.index));
      button.setAttribute("aria-pressed", String(selected));
      button.disabled = completed || (!selected && available === 0);
    });
    run.hidden = completed;
    run.disabled = selection.size === 0;
    restart.hidden = !completed;
  }

  function renderCases() {
    cases.replaceChildren(...puzzle.inputs.map((args, index) => {
      const button = make("button", undefined, "case");
      button.type = "button";
      button.dataset.index = index;
      const indexLabel = make("span", String(index + 1).padStart(2, "0"), "case-index");
      const indicator = make("span", "+", "case-indicator");
      indexLabel.setAttribute("aria-hidden", "true");
      indicator.setAttribute("aria-hidden", "true");
      button.setAttribute("aria-label", callWith(args, true));
      button.append(indexLabel, make("code", callWith(args, false)), indicator);
      button.addEventListener("click", () => {
        if (selection.has(index)) selection.delete(index);
        else if (selection.size < budget) selection.add(index);
        updateSelection();
      });
      return button;
    }));
  }

  function reset({ focus = false } = {}) {
    selection.clear();
    completed = false;
    results.hidden = true;
    shareCopy.hidden = true;
    shareStatus.textContent = "";
    updateSelection();
    if (focus) cases.querySelector("button").focus();
  }

  function loadPuzzle(writeURL = false) {
    date = mode.value === "today" ? today : mode.value === "archive" ? archiveDay : null;
    puzzle = date ? puzzleFor(date) : puzzles.find(item => mode.value === practicePrefix + item.id);
    if (!puzzle) return;
    element("shift").textContent = date ? "Daily puzzle · " + labelDate(date) : "Practice puzzle";
    element("puzzle-title").textContent = puzzle.title;
    element("signature").textContent = puzzle.signature;
    element("rules").replaceChildren(...puzzle.rules.map(rule => make("li", rule)));
    renderCases();
    reset();
    if (writeURL && location.protocol !== "file:") {
      const url = shareURL();
      if (mode.value === "today") url.search = "";
      history.replaceState(null, "", url);
    }
  }

  function submit() {
    if (completed || selection.size === 0) return;
    const { caught, findings } = evaluate(puzzle, [...selection]);
    const target = ideal(puzzle);
    const best = updateBest(caught);
    const minTests = number.format(target.tests) + (target.tests === 1 ? " test" : " tests");
    element("score").textContent = caught + " of " + findings.length + " bugs caught";
    element("record").textContent = "Best possible: " + target.caught + " in " + minTests
      + ". Your best: " + best.caught + " in " + best.tests
      + (best.tests === 1 ? " test." : " tests.");
    element("findings").replaceChildren(...findings.map(({ name, explanation, witness, actual }) => {
      const entry = make("li", undefined, witness ? "finding caught" : "finding missed");
      const heading = make("div", undefined, "finding-head");
      heading.append(make("h3", name), make("span", witness ? "Caught" : "Missed", "outcome"));
      entry.append(heading, make("p", explanation));
      if (witness) {
        const detail = make("div", undefined, "witness");
        detail.append(make("code", callWith(witness.args, true)),
          make("span", "Expected " + JSON.stringify(witness.expected) + " · Got " + JSON.stringify(actual)));
        entry.append(detail);
      }
      return entry;
    }));
    const day = date ? labelDate(date) : puzzle.title + " practice";
    const tests = selection.size + (selection.size === 1 ? " test" : " tests");
    shareCopy.value = ["Test Shift · " + day,
      caught + "/" + findings.length + " bugs caught in " + tests,
      String(shareURL())].join("\n");
    completed = true;
    results.hidden = false;
    updateSelection();
    results.focus();
  }

  async function copyResult() {
    try {
      await navigator.clipboard.writeText(shareCopy.value);
      shareStatus.textContent = "Result copied.";
    } catch {
      shareCopy.hidden = false;
      shareCopy.focus();
      shareCopy.select();
      shareStatus.textContent = "Copy the selected result.";
    }
  }

  mode.append(new Option("Today", "today"));
  if (archiveDay) mode.append(new Option("Daily · " + labelDate(archiveDay), "archive"));
  const group = make("optgroup");
  group.label = "Practice";
  group.append(...puzzles.map(item => new Option(item.title, practicePrefix + item.id)));
  mode.append(group);
  mode.value = practice ? practicePrefix + practice.id : archiveDay ? "archive" : "today";
  mode.addEventListener("change", () => loadPuzzle(true));
  run.addEventListener("click", submit);
  restart.addEventListener("click", () => reset({ focus: true }));
  element("share").addEventListener("click", copyResult);
  loadPuzzle();
})();
