(() => {
  "use strict";

  const { budget, bestPlan, dayKey, evaluate, puzzleFor, puzzles } = window.TestShift;
  const journal = window.TestShiftJournal;
  const element = id => document.getElementById(id);
  const storage = () => localStorage;
  const dateFormat = new Intl.DateTimeFormat("en", {
    timeZone: "UTC", month: "short", day: "numeric", year: "numeric",
  });
  const mode = element("mode");
  const cases = element("cases");
  const results = element("results");
  const run = element("run");
  const restart = element("restart");
  const inspect = element("inspect");
  const archive = element("archive");
  const archiveList = element("archive-list");
  const shareCopy = element("share-copy");
  const shareStatus = element("share-status");
  const puzzleLink = element("puzzle-link");
  const puzzleStatus = element("puzzle-status");
  const selection = new Set();

  let puzzle;
  let date;
  let completed = false;
  let archiveDay;
  let archiveCount;
  let activeDay;
  let dailyRolledOver = false;
  let midnightTimer;
  let viewRevision = 0;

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

  function callWith(args, includeName = true) {
    const name = includeName ? puzzle.signature.slice(0, puzzle.signature.indexOf("(")) : "";
    return name + "(" + args.map(formatValue).join(", ") + ")";
  }

  function challengeKey(item, day) {
    return (day || "practice") + ":" + item.id;
  }

  function readDaily(day) {
    const item = puzzleFor(day);
    return journal.read(storage, challengeKey(item, day), item.bugs.length);
  }

  function currentRecord() {
    return journal.read(storage, challengeKey(puzzle, date), puzzle.bugs.length);
  }

  function testsLabel(count) {
    return count + (count === 1 ? " test" : " tests");
  }

  function updateRecord(best = currentRecord()) {
    let text = "";
    if (best) {
      text = "Best " + best.caught + "/" + puzzle.bugs.length + " in " + testsLabel(best.tests);
      if (best.first) text += " · First run " + best.first.caught + "/" + puzzle.bugs.length;
    }
    const notice = dailyRolledOver ? "A new puzzle is ready. Select Daily to play it." : "";
    element("daily-status").textContent = [notice, text].filter(Boolean).join(" ");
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
    element("budget").textContent = selection.size + " / " + budget + " selected";
    [...element("budget-marks").children].forEach((mark, index) => {
      mark.classList.toggle("filled", index < selection.size);
    });
    cases.querySelectorAll("button").forEach(button => {
      const selected = selection.has(Number(button.dataset.index));
      button.setAttribute("aria-pressed", String(selected));
      button.disabled = completed || (!selected && selection.size === budget);
    });
    run.hidden = completed;
    run.disabled = selection.size === 0;
    restart.hidden = !completed;
    inspect.hidden = !completed;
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
      button.setAttribute("aria-label", callWith(args));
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
    viewRevision++;
    selection.clear();
    completed = false;
    results.hidden = true;
    shareCopy.hidden = true;
    shareStatus.textContent = "";
    puzzleLink.hidden = true;
    puzzleStatus.textContent = "";
    element("solution").open = false;
    element("review").open = false;
    updateSelection();
    if (focus) cases.querySelector("button").focus();
  }

  function updatePuzzleMode(today) {
    const isDaily = date === today;
    const kind = date ? isDaily ? "Daily puzzle" : "Archive puzzle" : "Practice puzzle";
    element("shift").textContent = date ? kind + " · " + labelDate(date) : kind;
    element("daily").setAttribute("aria-pressed", String(isDaily));
    element("practice").setAttribute("aria-pressed", String(!date));
    element("archive-toggle").classList.toggle("view-current", Boolean(date && !isDaily));
  }

  function refreshDay(now = new Date()) {
    const today = dayKey(now);
    if (activeDay === today) return today;
    const wasDaily = date === activeDay;
    activeDay = today;
    if (wasDaily) {
      dailyRolledOver = true;
      updatePuzzleMode(today);
      updateRecord();
      if (location.protocol !== "file:") {
        const url = new URL(location.href);
        url.searchParams.set("date", date);
        history.replaceState(null, "", url);
      }
    }
    return today;
  }

  function watchMidnight() {
    const now = new Date();
    const today = refreshDay(now);
    // Midnight in Dubai is 20:00 UTC on the preceding Dubai date.
    const nextMidnight = Date.parse(today + "T20:00:00Z");
    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(watchMidnight, nextMidnight - now.getTime());
  }

  function showPuzzle(item, day, { sync = true, focus = false } = {}) {
    const sameChallenge = puzzle && challengeKey(puzzle, date) === challengeKey(item, day);
    if (sameChallenge) {
      refreshDay();
    } else {
      puzzle = item;
      date = day;
      activeDay = dayKey();
      dailyRolledOver = false;
      updatePuzzleMode(activeDay);
      element("practice-control").hidden = Boolean(date);
      element("puzzle-title").textContent = puzzle.title;
      element("signature").textContent = puzzle.signature;
      element("rules").replaceChildren(...puzzle.rules.map(rule => make("li", rule)));
      renderCases();
      reset({ focus });
    }
    updateRecord();
    if (sync && location.protocol !== "file:") {
      const url = shareURL();
      if (date === activeDay) url.search = "";
      history.replaceState(null, "", url);
    }
  }

  function openDaily(focus = false) {
    const today = dayKey();
    showPuzzle(puzzleFor(today), today, { focus });
  }

  function openPractice(focus = false) {
    showPuzzle(puzzles.find(item => mode.value === item.id) || puzzles[0], null, { focus });
  }

  function showArchivePage(length) {
    for (let offset = archiveCount; offset < archiveCount + length; offset++) {
      const day = journal.offsetDay(archiveDay, -offset);
      const item = puzzleFor(day);
      const record = journal.read(storage, challengeKey(item, day), item.bugs.length);
      const row = make("li");
      const button = make("button", undefined, "archive-choice");
      button.type = "button";
      button.append(make("span", day === archiveDay ? "Today" : labelDate(day), "archive-date"),
        make("span", item.title, "archive-puzzle"));
      if (record) button.append(make("span", record.caught + "/" + item.bugs.length, "archive-score"));
      button.addEventListener("click", () => {
        archive.close();
        showPuzzle(item, day, { focus: true });
      });
      row.append(button);
      archiveList.append(row);
    }
    archiveCount += length;
  }

  function openArchive() {
    archiveDay = dayKey();
    archiveCount = 0;
    archiveList.replaceChildren();
    const streak = journal.streak(archiveDay, readDaily);
    element("archive-streak").textContent = streak
      ? streak + "-day streak of full clears" : "Streaks count full clears on the day each puzzle opens.";
    showArchivePage(7);
    archive.showModal();
  }

  function submit() {
    if (completed || selection.size === 0) return;
    const runDay = refreshDay();
    const ordered = [...selection].sort((a, b) => a - b);
    const { caught, findings } = evaluate(puzzle, ordered);
    const target = bestPlan(puzzle);
    const score = { caught, tests: ordered.length };
    const best = journal.save(storage, challengeKey(puzzle, date), score, findings.length, date === runDay);
    element("score").textContent = caught + " of " + findings.length + " bugs caught";
    element("record").textContent = caught === target.caught && ordered.length === target.tests
      ? "You found every bug with the minimum number of tests."
      : "All " + target.caught + " bugs can be caught in " + testsLabel(target.tests) + ".";
    window.TestShiftReport.render(element("coverage"), element("findings"), findings, callWith, formatValue);
    window.TestShiftDebrief.render(puzzle, ordered, plan => {
      reset();
      for (const index of plan) selection.add(index);
      updateSelection();
      run.focus();
    });
    element("solution-description").textContent = "This set catches all " + target.caught
      + " bugs in " + testsLabel(target.tests) + ".";
    element("solution-cases").replaceChildren(...target.plan.map(index => {
      const line = make("li");
      line.append(make("code", callWith(puzzle.inputs[index])));
      return line;
    }));
    const day = date ? labelDate(date) : puzzle.title + " practice";
    const strip = "■".repeat(caught) + "□".repeat(findings.length - caught);
    shareCopy.value = ["Test Shift · " + day, strip,
      caught + "/" + findings.length + " bugs caught in " + testsLabel(ordered.length),
      String(shareURL())].join("\n");
    completed = true;
    results.hidden = false;
    updateRecord(best);
    updateSelection();
    results.focus();
  }

  async function copy(value, fallback, status, success) {
    const requestView = viewRevision;
    try {
      await navigator.clipboard.writeText(value);
      if (requestView !== viewRevision) return;
      fallback.hidden = true;
      status.textContent = success;
    } catch {
      if (requestView !== viewRevision) return;
      fallback.value = value;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      status.textContent = "Copy the selected text.";
    }
  }

  const groups = {
    start: make("optgroup"),
    more: make("optgroup"),
    workshop: make("optgroup"),
  };
  groups.start.label = "Start with these";
  groups.more.label = "More puzzles";
  groups.workshop.label = "Practice workshop";
  for (const [index, item] of puzzles.entries()) {
    const group = window.TestShiftWorkshop.includes(item) ? groups.workshop : index < 7 ? groups.start : groups.more;
    group.append(new Option(item.title, item.id));
  }
  mode.append(groups.start, groups.more, groups.workshop);
  const query = new URLSearchParams(location.search);
  const requested = query.get("date");
  const requestedPractice = puzzles.find(item => item.id === query.get("practice"));
  const today = dayKey();
  if (requestedPractice) {
    mode.value = requestedPractice.id;
    showPuzzle(requestedPractice, null, { sync: false });
  } else {
    const startDay = journal.validDay(requested) && requested <= today ? requested : today;
    showPuzzle(puzzleFor(startDay), startDay, { sync: false });
  }

  mode.addEventListener("change", () => openPractice());
  element("daily").addEventListener("click", () => openDaily(true));
  element("practice").addEventListener("click", () => openPractice(true));
  element("archive-toggle").addEventListener("click", openArchive);
  element("older").addEventListener("click", () => {
    const firstNew = archiveCount;
    showArchivePage(7);
    archiveList.children[firstNew].querySelector("button").focus();
  });
  run.addEventListener("click", submit);
  restart.addEventListener("click", () => reset({ focus: true }));
  inspect.addEventListener("click", () => results.focus());
  element("share").addEventListener("click", () => copy(shareCopy.value, shareCopy, shareStatus, "Result copied."));
  element("copy-puzzle").addEventListener("click", () => copy(String(shareURL()), puzzleLink, puzzleStatus, "Puzzle link copied."));
  window.addEventListener("pageshow", watchMidnight);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) watchMidnight();
  });
  watchMidnight();
})();
