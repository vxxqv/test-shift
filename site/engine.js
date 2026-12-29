(function makeEngine(scope) {
  const invoice = (units, cents, member) => {
    const total = units >= 5 ? Math.floor(units * cents * 80 / 100) : units * cents;
    return Math.max(0, total - (member ? 50 : 0));
  };
  const countWindow = (times, end, width) => times.filter(t => t >= end - width && t < end).length;
  const backoff = (attempt) => attempt < 0 ? 0 : Math.min(900, 100 * 2 ** attempt);
  const pageSize = (total, size, page) => page < 0 ? 0 : Math.max(0, Math.min(size, total - page * size));
  const remaining = (limit, spent, refund) => Math.max(0, Math.min(limit, limit - spent + refund));
  const slug = (label, max) => label.trim().toLowerCase().replace(/ +/g, "-").slice(0, max).replace(/-$/, "");
  const rises = (readings, delta) => readings.filter((n, i) => i > 0 && n - readings[i - 1] >= delta).length;

  const originalPuzzles = [
    {
      id: "invoice", title: "Invoice cents", signature: "invoice(units, priceInCents, member)",
      rules: [
        "Five or more units get 20% off the subtotal. Round down to a whole cent.",
        "Members then get another 50 cents off. The total cannot go below zero.",
      ],
      solve: invoice,
      inputs: [
        [1, 125, false], [4, 120, true], [5, 101, false],
        [6, 101, true], [1, 20, true], [0, 100, true], [5, 100, true],
      ],
      bugs: [
        ["Missed quantity boundary", (n, p, m) => n === 5 ? Math.max(0, n * p - (m ? 50 : 0)) : invoice(n, p, m),
          "The bulk discount starts at five items, including exactly five."],
        ["Rounded to nearest", (n, p, m) => Math.max(0, (n >= 5 ? Math.round(n * p * 80 / 100) : n * p) - (m ? 50 : 0)),
          "Subtotals that land between cents must round down."],
        ["Reversed discounts", (n, p, m) => {
          const total = Math.max(0, n * p - (m ? 50 : 0));
          return n >= 5 ? Math.floor(total * 80 / 100) : total;
        }, "The 50-cent member discount applies after the percentage discount."],
        ["Negative invoice", (n, p, m) => (n >= 5 ? Math.floor(n * p * 80 / 100) : n * p) - (m ? 50 : 0),
          "A member's small or empty order still bottoms out at zero."],
        ["Empty-cart surcharge", (n, p, m) => n === 0 ? 1 : invoice(n, p, m),
          "An empty cart owes zero."],
      ],
    },
    {
      id: "window", title: "Event window", signature: "countWindow(timestamps, end, width)",
      rules: [
        "Count timestamps from end minus width, inclusive, to end, exclusive.",
        "Repeated timestamps count as separate events. A width of zero counts none.",
      ],
      solve: countWindow,
      inputs: [
        [[2, 3, 5], 6, 5], [[4, 5], 8, 4], [[2, 4, 6], 6, 2],
        [[5, 5, 7], 8, 4], [[10, 10], 10, 0], [[1, 2, 11], 10, 8], [[], 5, 5],
      ],
      bugs: [
        ["Excluded lower edge", (a, end, w) => a.filter(t => t > end - w && t < end).length,
          "An event exactly at the lower limit belongs to the window."],
        ["Included upper edge", (a, end, w) => a.filter(t => t >= end - w && t <= end).length,
          "An event exactly at end belongs to the next window."],
        ["Collapsed duplicate events", (a, end, w) => countWindow([...new Set(a)], end, w),
          "Two events with the same timestamp are still two events."],
        ["Included future events", (a, end, w) => a.filter(t => t >= end - w).length,
          "The upper cutoff excludes timestamps at or after end."],
        ["Special-cased zero width", (a, end, w) => w === 0 ? a.length : countWindow(a, end, w),
          "A zero-width window contains no timestamps."],
      ],
    },
    {
      id: "backoff", title: "Retry backoff", signature: "delay(attempt)",
      rules: [
        "Attempt zero waits 100 ms. Each subsequent attempt doubles the delay up to a 900 ms cap.",
        "A negative attempt returns zero.",
      ],
      solve: backoff,
      inputs: [[-1], [0], [1], [2], [3], [4], [7]],
      bugs: [
        ["Started one attempt late", n => n < 0 ? 0 : Math.min(900, 100 * 2 ** (n + 1)),
          "Attempt zero uses 100 ms. The exponent starts at zero."],
        ["Linear growth", n => n < 0 ? 0 : Math.min(900, 100 * (n + 1)),
          "After the first two values, repeated doubling grows faster than a fixed increment."],
        ["Missing cap", n => n < 0 ? 0 : 100 * 2 ** n,
          "A large attempt still waits at most 900 ms."],
        ["Wrong cap", n => n < 0 ? 0 : Math.min(800, 100 * 2 ** n),
          "The maximum delay is 900 ms."],
        ["Negative retry allowed", n => Math.min(900, 100 * 2 ** n),
          "A negative number of attempts has a delay of zero."],
      ],
    },
    {
      id: "pagination", title: "Page length", signature: "pageSize(totalItems, size, page)",
      rules: [
        "Pages use zero-based indexes. Page zero starts at the first item.",
        "Return the number of items on the requested page, up to size. A negative or out-of-range page returns zero.",
      ],
      solve: pageSize,
      inputs: [[20, 4, 0], [12, 4, 1], [11, 4, 2], [8, 4, 2], [8, 4, -1], [0, 3, 0], [3, 4, 0]],
      bugs: [
        ["One-based page index", (n, s, p) => pageSize(n, s, Math.max(0, p - 1)),
          "The third page has index two and starts after two full pages."],
        ["Padded partial page", (n, s, p) => pageSize(n, s, p) > 0 ? s : 0,
          "The last page contains only the items that actually exist."],
        ["Invented out-of-range items", (n, s, p) => p >= 0 && p * s >= n ? s : pageSize(n, s, p),
          "A page starting at or beyond the total has zero items."],
        ["Accepted a negative page", (n, s, p) => pageSize(n, s, Math.abs(p)),
          "A negative page is invalid, even if its absolute value is in range."],
        ["Dropped the last item", (n, s, p) => pageSize(n - 1, s, p),
          "The final item is part of its page."],
      ],
    },
    {
      id: "quota", title: "Refunded quota", signature: "remaining(limit, spent, refund)",
      rules: [
        "Subtract spent units from the limit and add refunded units.",
        "Then clamp the result to the range from zero to the original limit.",
      ],
      solve: remaining,
      inputs: [[10, 3, 0], [10, 3, 2], [10, 13, 2], [10, 1, 5], [10, 10, 0], [4, 12, 9], [0, 0, 2]],
      bugs: [
        ["Subtracted the refund", (n, s, r) => remaining(n, s, -r),
          "A refund restores units."],
        ["Ignored the refund", (n, s) => remaining(n, s, 0),
          "Refunded units count when calculating the remaining quota."],
        ["Allowed a negative quota", (n, s, r) => Math.min(n, n - s + r),
          "Even after overspending, the remaining quota cannot fall below zero."],
        ["Allowed more than the limit", (n, s, r) => Math.max(0, n - s + r),
          "Refunds cannot take the remaining quota above the original limit."],
        ["Clamped before applying the refund", (n, s, r) => Math.min(n, Math.max(0, n - s) + r),
          "Only the final result is clamped. Refunds first repay any overspend."],
      ],
    },
    {
      id: "slug", title: "Short labels", signature: "slug(label, maxLength)",
      rules: [
        "Trim surrounding spaces, make letters lowercase, and replace each run of spaces with one hyphen.",
        "Keep at most maxLength characters from that result. Remove a trailing hyphen if truncation leaves one.",
      ],
      solve: slug,
      inputs: [["RED", 8], ["  Red  Blue  ", 12], ["A   B C", 8], ["Go Home", 3], ["  abc def", 4], [" ABC ", 0], ["a b", 9]],
      bugs: [
        ["Left capitals in place", (s, n) => s.trim().replace(/ +/g, "-").slice(0, n).replace(/-$/, ""),
          "All letters are lowercase, including letters at the beginning of each word."],
        ["Skipped trimming", (s, n) => s.toLowerCase().replace(/ +/g, "-").slice(0, n).replace(/-$/, ""),
          "Leading and trailing spaces never become separators."],
        ["Added a hyphen for every space", (s, n) => s.trim().toLowerCase().replace(/ /g, "-").slice(0, n).replace(/-$/, ""),
          "Several consecutive spaces become one hyphen."],
        ["Truncated the original string", (s, n) => slug(s.slice(0, n), n),
          "The character limit applies after trimming and normalizing."],
        ["Kept a trailing hyphen", (s, n) => s.trim().toLowerCase().replace(/ +/g, "-").slice(0, n),
          "If the last retained character is a separator, remove it."],
      ],
    },
    {
      id: "rises", title: "Meter jumps", signature: "rises(readings, delta)",
      rules: [
        "Count each reading that rises by at least delta compared with the immediately previous reading.",
        "The first reading establishes the starting point and cannot count as a rise.",
      ],
      solve: rises,
      inputs: [[[1, 2], 3], [[4, 7, 4, 7], 3], [[4, 7, 8], 3], [[1, 5, 10], 4], [[7], 3], [[7, 1, 7], 3], [[], 2]],
      bugs: [
        ["Counted falls too", (a, d) => a.filter((n, i) => i > 0 && Math.abs(n - a[i - 1]) >= d).length,
          "A large drop is still a drop."],
        ["Ignored the exact threshold", (a, d) => a.filter((n, i) => i > 0 && n - a[i - 1] > d).length,
          "A rise of exactly delta qualifies."],
        ["Compared with the first reading", (a, d) => a.filter((n, i) => i > 0 && n - a[0] >= d).length,
          "Each comparison uses the reading directly before it."],
        ["Stopped at the first rise", (a, d) => rises(a, d) > 0 ? 1 : 0,
          "Count every qualifying rise."],
        ["Started from zero", (a, d) => rises([0, ...a], d),
          "There is no measurement before the first reading."],
      ],
    },
  ];
  const addedPuzzles = typeof module === "object" && module.exports ? require("./puzzles.js") : scope.TestShiftExtra;
  const workshop = typeof module === "object" && module.exports ? require("./workshop.js") : scope.TestShiftWorkshop;
  const puzzles = [...originalPuzzles, ...addedPuzzles, ...workshop];
  const expandedRotation = [...addedPuzzles, ...originalPuzzles];
  const cutoverDay = Date.parse("2026-11-30T00:00:00Z") / 86_400_000;
  const budget = 3;
  const calendar = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit",
  });

  function dayKey(now = new Date()) {
    const parts = Object.fromEntries(calendar.formatToParts(now).map(({ type, value }) => [type, value]));
    return [parts.year, parts.month, parts.day].join("-");
  }

  function puzzleFor(day) {
    const index = Math.floor(Date.parse(day + "T00:00:00Z") / 86_400_000);
    if (index >= cutoverDay) return expandedRotation[(index - cutoverDay) % expandedRotation.length];
    // Retain the published answers for all v0.1 daily links.
    return originalPuzzles[((index % originalPuzzles.length) + originalPuzzles.length) % originalPuzzles.length];
  }

  function evaluate(puzzle, chosen) {
    if (chosen.length > budget || new Set(chosen).size !== chosen.length
      || chosen.some(index => !Number.isInteger(index) || !puzzle.inputs[index])) {
      throw new RangeError("Choose up to three different test inputs.");
    }
    const cases = chosen.map(index => {
      const args = puzzle.inputs[index];
      return { index, args, expected: puzzle.solve(...args) };
    });
    const findings = puzzle.bugs.map(([name, faulty, explanation]) => {
      const comparisons = cases.map(entry => {
        const actual = faulty(...entry.args);
        return { ...entry, actual, failed: actual !== entry.expected };
      });
      const first = comparisons.find(entry => entry.failed);
      const witness = first && { index: first.index, args: first.args, expected: first.expected };
      return { name, explanation, witness, actual: first ? first.actual : null, comparisons };
    });
    return { caught: findings.filter(bug => bug.witness).length, findings };
  }

  function bestPlan(puzzle) {
    let caught = 0;
    let plan = [];
    function search(first, chosen) {
      const next = evaluate(puzzle, chosen).caught;
      if (next > caught || next === caught && chosen.length < plan.length) {
        caught = next;
        plan = chosen;
      }
      if (chosen.length === budget) return;
      for (let i = first; i < puzzle.inputs.length; i++) search(i + 1, [...chosen, i]);
    }
    search(0, []);
    return { caught, tests: plan.length, plan };
  }

  function ideal(puzzle) {
    const { caught, tests } = bestPlan(puzzle);
    return { caught, tests };
  }

  const api = { puzzles, budget, dayKey, puzzleFor, evaluate, ideal, bestPlan };
  if (typeof module === "object" && module.exports) module.exports = api;
  else scope.TestShift = api;
})(typeof window === "object" ? window : undefined);
