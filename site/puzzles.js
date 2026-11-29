(function extendedPuzzles(scope) {
  function loot(total, players, seat) {
    if (players < 1 || seat < 0 || seat >= players) return 0;
    return Math.floor(total / players) + (seat < total % players ? 1 : 0);
  }

  function quiet(hour, start, end) {
    if (start <= end) return hour >= start && hour < end;
    return hour >= start || hour < end;
  }

  function track(size, position, skip) {
    if (size === 0) return -1;
    return ((position + skip) % size + size) % size;
  }

  function priority(a, b) {
    if (a[0] !== b[0]) return a[0] > b[0] ? "A" : "B";
    if (a[1] !== b[1]) return a[1] < b[1] ? "A" : "B";
    return a[2] <= b[2] ? "A" : "B";
  }

  function checksum(digits) {
    const weighted = digits.reduce((sum, digit, index) => sum + digit * (index % 2 === 0 ? 3 : 1), 0);
    return (10 - weighted % 10) % 10;
  }

  function trail(startA, endA, startB, endB) {
    const overlap = Math.max(0, Math.min(endA, endB) - Math.max(startA, startB));
    return endA - startA + endB - startB - overlap;
  }

  function boxes(weights, capacity) {
    let count = weights.length ? 1 : 0;
    let load = 0;
    for (const weight of weights) {
      if (load + weight > capacity) {
        count++;
        load = 0;
      }
      load += weight;
    }
    return count;
  }

  function averageMiddle(sorted) {
    if (sorted.length === 0) return null;
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
  }

  const median = readings => averageMiddle([...readings].sort((a, b) => a - b));

  function longest(text, symbol) {
    let best = 0;
    let run = 0;
    for (const character of text) {
      run = character === symbol ? run + 1 : 0;
      best = Math.max(best, run);
    }
    return best;
  }

  function panel(row, start, width) {
    return [...row].map((lamp, index) =>
      index < start || index >= start + width ? lamp : lamp === "#" ? "." : "#").join("");
  }

  function firstUnique(labels) {
    const counts = new Map();
    for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
    return labels.findIndex(label => counts.get(label) === 1);
  }

  function seat(width, height, index) {
    if (index < 0 || index >= width * height) return null;
    const row = Math.floor(index / width);
    const offset = index % width;
    return row + "," + (row % 2 === 0 ? offset : width - 1 - offset);
  }

  function workdays(start, duration) {
    let days = 0;
    for (let i = 0; i < duration; i++) if ((start + i) % 7 < 5) days++;
    return days;
  }

  function change(cents) {
    return Math.floor(cents / 10) + Math.floor(cents % 10 / 5) + cents % 5;
  }

  const extras = [
    {
      id: "loot", title: "Goblin loot split", signature: "loot(total, players, seat)",
      rules: [
        "Split a pile of coins as evenly as possible. Give each leftover coin to a different player, starting at seat zero.",
        "Return the coins for one seat. With no players or an invalid seat, return zero.",
      ],
      solve: loot,
      inputs: [[11, 3, 0], [11, 3, 2], [8, 3, 1], [4, 4, 0], [7, 3, -1], [7, 0, 0], [2, 5, 4]],
      bugs: [
        ["Rounded every share up", (t, p, s) => p < 1 || s < 0 || s >= p ? 0 : Math.ceil(t / p),
          "Only the seats receiving leftover coins can round up."],
        ["Only seat zero received an extra", (t, p, s) => s > 0 && s < t % p ? loot(t, p, s) - 1 : loot(t, p, s),
          "There can be several leftover coins, each going to a different seat."],
        ["Handed out extra coins from the end", (t, p, s) => loot(t, p, p - 1 - s),
          "The lowest seat numbers get the extras first."],
        ["Accepted a negative seat", (t, p, s) => loot(t, p, Math.abs(s)),
          "A seat index below zero is invalid."],
        ["Distributed one extra coin too many", (t, p, s) => loot(t, p, s) + (p > 0 && s === t % p ? 1 : 0),
          "When the remainder is two, only seats zero and one get an extra."],
      ],
    },
    {
      id: "quiet", title: "Quiet hours", signature: "quiet(hour, start, end)",
      rules: [
        "Quiet hours include the start hour and exclude the end hour. A start later than the end wraps past midnight.",
        "When the start and end are the same, the window is empty.",
      ],
      solve: quiet,
      inputs: [[22, 22, 6], [0, 22, 6], [6, 22, 6], [4, 4, 4], [5, 3, 8], [14, 22, 6], [3, 3, 8]],
      bugs: [
        ["Excluded the opening hour", (h, s, e) => h !== s && quiet(h, s, e),
          "The first hour belongs to the quiet window."],
        ["Included the closing hour", (h, s, e) => h === e || quiet(h, s, e),
          "The closing hour is already outside the quiet window."],
        ["Refused overnight windows", (h, s, e) => s <= e && quiet(h, s, e),
          "An overnight window has hours on both sides of midnight."],
        ["Ignored hours after midnight", (h, s, e) => s > e ? h >= s : quiet(h, s, e),
          "The next morning can still be inside the quiet window."],
        ["Treated equal bounds as all day", (h, s, e) => s === e || quiet(h, s, e),
          "Identical start and end hours represent an empty window."],
      ],
    },
    {
      id: "playlist", title: "Infinite playlist", signature: "track(size, position, skip)",
      rules: [
        "Move from the current track by skip positions. A negative skip moves backward.",
        "Track indexes start at zero and wrap around as often as needed. An empty playlist returns -1.",
      ],
      solve: track,
      inputs: [[5, 4, 2], [5, 1, -3], [1, 0, 14], [0, 0, 1], [7, 2, 0], [5, 3, 17], [5, 2, -10]],
      bugs: [
        ["Stopped at the end of the list", (n, p, k) => n ? Math.min(n - 1, Math.max(0, p + k)) : -1,
          "Skipping continues around the loop."],
        ["Returned a negative track index", (n, p, k) => n ? (p + k) % n : -1,
          "A backward skip must still return a valid track index."],
        ["Wrapped at most once", (n, p, k) => {
          if (!n) return -1;
          const raw = p + k;
          if (raw < 0) return raw + n;
          if (raw >= n) return raw - n;
          return raw;
        }, "Several complete turns can be part of a single skip."],
        ["Found a track in an empty list", (n, p, k) => n ? track(n, p, k) : 0,
          "Track zero exists only in a nonempty playlist."],
        ["Started every skip at track zero", (n, _p, k) => track(n, 0, k),
          "The skip starts from the current track."],
      ],
    },
    {
      id: "priority", title: "Ticket triage", signature: "priority(A, B)",
      rules: [
        "Each ticket is [urgency, arrival, ID]. Return A or B. Higher urgency wins, then earlier arrival.",
        "If both tie, choose the alphabetically earlier ID. Completely identical tickets return A.",
      ],
      solve: priority,
      inputs: [[[2, 1, "a"], [3, 10, "z"]], [[4, 10, "a"], [4, 7, "z"]], [[4, 7, "z"], [4, 7, "a"]],
        [[9, 10, "p"], [2, 1, "q"]], [[1, 10, "x"], [1, 10, "x"]], [[3, 1, "b"], [3, 2, "a"]],
        [[2, 1, "x"], [3, 1, "x"]]],
      bugs: [
        ["Preferred lower urgency", (a, b) => a[0] === b[0] ? priority(a, b) : a[0] < b[0] ? "A" : "B",
          "Urgency is ordered from highest to lowest."],
        ["Looked at arrival before urgency", (a, b) => a[1] === b[1] ? priority(a, b) : a[1] < b[1] ? "A" : "B",
          "Arrival only matters after a tie in urgency."],
        ["Preferred the newest ticket", (a, b) => a[0] === b[0] && a[1] !== b[1]
          ? a[1] > b[1] ? "A" : "B" : priority(a, b),
          "Earlier arrivals win the second comparison."],
        ["Sorted IDs backward", (a, b) => a[0] === b[0] && a[1] === b[1] ? a[2] >= b[2] ? "A" : "B" : priority(a, b),
          "Use the alphabetically earlier ID to resolve the last tie."],
        ["Picked A whenever urgency tied", (a, b) => a[0] === b[0] ? "A" : priority(a, b),
          "Two more comparisons can still decide the winner."],
      ],
    },
    {
      id: "barcode", title: "Scanner check digit", signature: "checksum(digits)",
      rules: [
        "Multiply digits by alternating weights of 3 and 1, starting with 3 from the left. Add the results.",
        "Return how much you must add to reach a multiple of 10. An exact multiple needs zero.",
      ],
      solve: checksum,
      inputs: [[[4, 0, 2]], [[0]], [[1]], [[9, 9, 9]], [[3, 1]], [[8, 2, 3, 1]], [[5, 5]]],
      bugs: [
        ["Started with weight one", digits => checksum([0, ...digits]),
          "The first position uses weight three."],
        ["Ignored position weights", digits => (10 - digits.reduce((sum, n) => sum + n, 0) % 10) % 10,
          "Every other digit contributes three times its value."],
        ["Returned ten for a perfect multiple", digits => checksum(digits) || 10,
          "A check digit is zero through nine."],
        ["Returned the remainder", digits => (10 - checksum(digits)) % 10,
          "The amount missing from the next multiple is the complement of the remainder."],
        ["Dropped the first digit", digits => checksum(digits.slice(1)),
          "All digits participate in the weighted sum."],
      ],
    },
    {
      id: "trail", title: "Trail repair", signature: "trail(startA, endA, startB, endB)",
      rules: [
        "Two crews cover segments along the same trail. Each segment includes its start and excludes its end.",
        "Return the combined length. Count overlapping distance once and leave gaps out.",
      ],
      solve: trail,
      inputs: [[4, 9, 1, 7], [1, 4, 7, 9], [0, 2, 2, 5], [0, 8, 2, 3], [1, 4, 1, 4], [2, 2, 3, 5], [0, 8, 1, 9]],
      bugs: [
        ["Counted shared distance twice", (a, b, c, d) => b - a + d - c,
          "The overlap belongs to both crews but counts once."],
        ["Repaired gaps between the crews", (a, b, c, d) => Math.max(b, d) - Math.min(a, c),
          "Uncovered distance between two separate segments is outside the total."],
        ["Included both endpoints", (a, b, c, d) => trail(a, b + 1, c, d + 1),
          "End positions are already excluded from the measured length."],
        ["Assumed A always begins first", (a, b, c, d) => b - a + d - c - Math.max(0, Math.min(b, d) - c),
          "An overlap begins at whichever start position is later."],
        ["Dropped all of the second segment", (a, b, c, d) => Math.min(b, d) > Math.max(a, c) ? b - a : trail(a, b, c, d),
          "Partial overlaps still leave new distance for the second crew."],
      ],
    },
    {
      id: "boxes", title: "Packing robot", signature: "boxes(weights, capacity)",
      rules: [
        "Pack the items in order. Fill the current box until the next item would exceed its capacity, then start a new one.",
        "Each item fits in one box. Return the boxes used. With no items, return zero.",
      ],
      solve: boxes,
      inputs: [[[2, 3, 5], 5], [[4, 4, 2, 2], 6], [[5, 5, 1, 1, 3], 6], [[7, 3, 3, 7], 10],
        [[], 5], [[4, 4, 4], 6], [[1, 6, 1, 1, 6, 1], 8]],
      bugs: [
        ["Rejected exact fits", (w, cap) => {
          let used = w.length ? 1 : 0;
          let load = 0;
          for (const n of w) {
            if (load && load + n >= cap) {
              used++;
              load = 0;
            }
            load += n;
          }
          return used;
        }, "An item that makes the box exactly full can go in it."],
        ["Forgot the first item in each new box", (w, cap) => {
          let used = w.length ? 1 : 0;
          let load = 0;
          for (const n of w) {
            if (load + n > cap) {
              used++;
              load = 0;
            } else {
              load += n;
            }
          }
          return used;
        }, "The item that triggers a new box belongs inside it."],
        ["Reordered the shipment", (w, cap) => boxes([...w].sort((a, b) => a - b), cap),
          "The items stay in their original order."],
        ["Divided the total weight by capacity", (w, cap) => Math.ceil(w.reduce((a, b) => a + b, 0) / cap),
          "Unfilled space in separate boxes cannot be combined."],
        ["Opened a box for no items", (w, cap) => Math.max(1, boxes(w, cap)),
          "An empty shipment does not need a box."],
      ],
    },
    {
      id: "median", title: "Median meter", signature: "median(readings)",
      rules: [
        "Sort readings by numeric value. Return the middle value if there are an odd number of readings.",
        "For an even number, average the two middle values without rounding. With no readings, return null.",
      ],
      solve: median,
      inputs: [[[12, 2, 9, 4]], [[7]], [[]], [[9, 12, 3]], [[-4, 20]], [[10, 3, 3, 9]], [[-1, -2, -3]]],
      bugs: [
        ["Sorted numbers as text", r => averageMiddle([...r].sort()),
          "As numbers, 2 comes before 12."],
        ["Kept the original order", r => averageMiddle(r),
          "A reading's arrival position makes no difference to the median."],
        ["Used only the lower middle", r => r.length ? [...r].sort((a, b) => a - b)[Math.floor((r.length - 1) / 2)] : null,
          "With an even number of readings, both middle values count."],
        ["Rounded the result", r => r.length ? Math.round(median(r)) : null,
          "A median can have a fractional part."],
        ["Used zero for missing data", r => median(r) ?? 0,
          "An absent reading is represented by null."],
      ],
    },
    {
      id: "run", title: "Long signal", signature: "longest(text, symbol)",
      rules: [
        "Return the length of the longest consecutive run of symbol in text.",
        "Any other character breaks a run. If there are no matches, return zero.",
      ],
      solve: longest,
      inputs: [["aaabaaaa", "a"], ["bbbba", "a"], ["x", "a"], ["aba", "a"], ["qqqq", "q"], ["", "x"], ["aabbbaa", "b"]],
      bugs: [
        ["Counted all matching symbols", (t, s) => [...t].filter(c => c === s).length,
          "Only adjacent symbols belong to the same run."],
        ["Accepted any repeating character", t => Math.max(0, ...(t.match(/(.)\1*/g) ?? []).map(run => run.length)),
          "A repeated character other than the target is irrelevant."],
        ["Ignored the final run", (t, s) => {
          let end = t.length;
          while (end > 0 && t[end - 1] === s) end--;
          return longest(t.slice(0, end), s);
        }, "A trailing run counts just like a run in the middle."],
        ["Stopped after the first run", (t, s) => {
          const start = t.indexOf(s);
          if (start < 0) return 0;
          let end = start;
          while (t[end] === s) end++;
          return end - start;
        }, "The longest run may come later."],
        ["Required at least two matches", (t, s) => longest(t, s) === 1 ? 0 : longest(t, s),
          "A single matching symbol is a run of length one."],
      ],
    },
    {
      id: "lights", title: "Backstage light strip", signature: "panel(row, start, width)",
      rules: [
        "Flip every lamp in the zero-based interval from start to start + width, excluding the end.",
        "Use # for a lit lamp and a period for an unlit lamp. Ignore positions outside the row and keep its length.",
      ],
      solve: panel,
      inputs: [[".#..#", -2, 4], ["..#.", 1, 2], ["#..#", 3, 5], ["#..#", 0, 0], ["....", 0, 4], ["###", 1, 1], ["", 0, 3]],
      bugs: [
        ["Included the end lamp", (r, s, n) => panel(r, s, n + 1),
          "The first lamp after the selected interval is untouched."],
        ["Set every selected lamp on", (r, s, n) => [...r].map((lamp, i) => i >= s && i < s + n ? "#" : lamp).join(""),
          "Switching a lit lamp should turn it off."],
        ["Shifted negative starts to zero", (r, s, n) => panel(r, Math.max(0, s), n),
          "Clip the interval to the row without moving its end."],
        ["Skipped the first selected lamp", (r, s, n) => panel(r, s + 1, Math.max(0, n - 1)),
          "The start position belongs to the interval."],
        ["Left the final lamp untouched", (r, s, n) => r ? panel(r, s, n).slice(0, -1) + r.at(-1) : "",
          "The final lamp can be selected like any other lamp."],
      ],
    },
    {
      id: "unique", title: "Lost property tags", signature: "firstUnique(labels)",
      rules: [
        "Return the zero-based index of the first label that appears exactly once anywhere in the list.",
        "Labels are case-sensitive. Return -1 if all labels repeat or the list is empty.",
      ],
      solve: firstUnique,
      inputs: [[["a", "A", "b", "b", "c", "a"]], [["a", "b", "b"]], [["x", "x"]],
        [["A", "a"]], [["u"]], [[]], [["b", "a", "b", "c"]]],
      bugs: [
        ["Skipped the first label", a => {
          const winner = firstUnique(a);
          return winner === 0 ? 1 : winner;
        }, "Index zero is a valid answer."],
        ["Returned the last unique label", a => {
          const winner = firstUnique([...a].reverse());
          return winner < 0 ? -1 : a.length - 1 - winner;
        }, "If several labels are unique, the one with the smallest index wins."],
        ["Ignored letter case", a => firstUnique(a.map(s => s.toLowerCase())),
          "An uppercase label is distinct from a lowercase one."],
        ["Only checked adjacent duplicates", a => a.findIndex((label, i) => a[i - 1] !== label && a[i + 1] !== label),
          "Two copies can be far apart and still count as duplicates."],
        ["Defaulted to index zero", a => Math.max(0, firstUnique(a)),
          "Use -1 when there is no unique label."],
      ],
    },
    {
      id: "seat", title: "Zigzag seat map", signature: "seat(width, height, index)",
      rules: [
        "Number seats by row. Even rows go left to right, odd rows go right to left. Row and column numbers start at zero.",
        "Return the location as row,column. Return null if the index is outside the grid.",
      ],
      solve: seat,
      inputs: [[4, 3, 4], [4, 3, 12], [3, 4, 0], [3, 2, -1], [3, 3, 5], [1, 5, 4], [5, 3, 13]],
      bugs: [
        ["Numbered all rows left to right", (w, h, n) => seat(w, h, n) === null ? null : Math.floor(n / w) + "," + n % w,
          "Odd rows reverse direction."],
        ["Reversed even rows", (w, h, n) => {
          if (seat(w, h, n) === null) return null;
          const row = Math.floor(n / w);
          return row + "," + (row % 2 === 0 ? w - 1 - n % w : n % w);
        }, "Row zero starts at the left edge."],
        ["Used the height as row width", (w, h, n) => seat(h, w, n),
          "The width determines how many seats there are per row."],
        ["Reversed one column too far", (w, h, n) => {
          const row = Math.floor(n / w);
          return row % 2 === 0 || seat(w, h, n) === null ? seat(w, h, n) : row + "," + (w - n % w);
        }, "The last column is width minus one."],
        ["Generated a seat outside the grid", (w, h, n) => seat(w, Math.max(h, Math.floor(n / w) + 1), n),
          "The bounds come from the grid, not from the requested index."],
      ],
    },
    {
      id: "workdays", title: "Weekday roster", signature: "workdays(start, duration)",
      rules: [
        "Count Monday through Friday in a run of duration consecutive days, including the start day.",
        "Start is numbered zero for Monday through six for Sunday. Wrap into later weeks when needed.",
      ],
      solve: workdays,
      inputs: [[6, 3], [5, 1], [0, 0], [0, 7], [4, 9], [2, 2], [1, 14]],
      bugs: [
        ["Missed the last day", (s, n) => workdays(s, n - 1),
          "A three-day span includes a third day."],
        ["Started on the following day", (s, n) => workdays((s + 1) % 7, n),
          "The start day is part of the span."],
        ["Counted every day", (_s, n) => n,
          "Saturday and Sunday do not contribute."],
        ["Stopped at the end of the week", (s, n) => Math.max(0, Math.min(s + n, 5) - s),
          "The weekdays after a weekend are still inside a long span."],
        ["Included Saturday", (s, n) => n - Array.from({ length: n }, (_, i) => (s + i) % 7).filter(day => day === 6).length,
          "Saturday is also a weekend day."],
      ],
    },
    {
      id: "coins", title: "Exact change", signature: "change(cents)",
      rules: [
        "Pay exactly cents using any number of 10-, 5- and 1-cent coins.",
        "Return the fewest coins needed. Zero cents needs zero coins.",
      ],
      solve: change,
      inputs: [[26], [4], [0], [10], [15], [9], [21]],
      bugs: [
        ["Ran out of dimes after one", n => n >= 10 ? 1 + Math.floor((n - 10) / 5) + n % 5 : change(n),
          "Use more than one 10-cent coin when possible."],
        ["Skipped nickels", n => Math.floor(n / 10) + n % 10,
          "A 5-cent coin can replace five pennies."],
        ["Paid without using pennies", n => Math.floor(n / 10) + Math.floor(n % 10 / 5),
          "Exact change still needs the leftover pennies."],
        ["Rounded up to a dime", n => Math.ceil(n / 10),
          "Paying more than the price is outside the contract."],
        ["Returned one coin for zero", n => Math.max(1, change(n)),
          "No coins are needed to pay nothing."],
      ],
    },
  ];

  if (typeof module === "object" && module.exports) module.exports = extras;
  else scope.TestShiftExtra = extras;
})(typeof window === "object" ? window : undefined);
