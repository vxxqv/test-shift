(function makeWorkshop(scope) {
  "use strict";
  const clip = (text, width) => [...text.trim()].slice(0, width).join("");
  const charge = seconds => seconds <= 30 ? 0 : Math.min(900, Math.ceil((seconds - 30) / 60) * 125);
  const podium = (scores, score) => score < 0 ? 0 : 1 + new Set(scores.filter(value => value > score)).size;

  const workshop = [
    {
      id: "clip", title: "Emoji ticker", signature: "clip(text, width)",
      rules: [
        "Trim whitespace from both ends. Keep the first width Unicode code points, counting each rocket once.",
        "Preserve internal spaces. A width of zero returns an empty string.",
      ],
      solve: clip,
      inputs: [["abc", 3], [" 🚀go ", 2], ["x y", 3], ["   ", 1], ["go", 0], ["a ", 4], ["🚀", 1]],
      bugs: [
        ["Cut a rocket in half", (s, n) => s.trim().slice(0, n),
          "A rocket uses two UTF-16 code units but counts as one code point."],
        ["Trimmed after slicing", (s, n) => [...s].slice(0, n).join("").trim(),
          "Leading spaces should never consume the character budget."],
        ["Removed internal spaces", (s, n) => clip(s.replaceAll(" ", ""), n),
          "Internal spaces belong to the result."],
        ["Treated zero as unlimited", (s, n) => clip(s, n || Infinity),
          "Zero means no characters fit."],
        ["Stopped one character early", (s, n) => clip(s, Math.max(0, n - 1)),
          "The last space in the budget is still available."],
      ],
    },
    {
      id: "meter", title: "Arcade timer", signature: "charge(seconds)",
      rules: [
        "The first 30 seconds are free. Each started minute after that costs 125 cents.",
        "A session costs at most 900 cents. Durations are nonnegative whole seconds.",
      ],
      solve: charge,
      inputs: [[0], [30], [31], [89], [90], [91], [601]],
      bugs: [
        ["Charged at the cutoff", s => s === 30 ? 125 : charge(s),
          "The free period includes the thirtieth second."],
        ["Rounded down", s => Math.min(900, Math.floor(Math.max(0, s - 30) / 60) * 125),
          "An incomplete minute still counts."],
        ["Billed the free period", s => Math.min(900, Math.ceil(s / 60) * 125),
          "Subtract the free seconds before counting minutes."],
        ["No cap", s => Math.ceil(Math.max(0, s - 30) / 60) * 125,
          "Apply the maximum after computing the bill."],
        ["Capped at seven minutes", s => Math.min(875, charge(s)),
          "The cap is in cents and need not buy a whole minute."],
      ],
    },
    {
      id: "podium", title: "Tournament podium", signature: "rank(scores, player)",
      rules: [
        "A player's rank is one plus the number of distinct scores strictly above theirs. Scores can arrive in any order.",
        "Negative player scores are disqualified and return zero. A new high score ranks first.",
      ],
      solve: podium,
      inputs: [[[8, 6], 7], [[3, 8, 8, 5], 5], [[10], 0], [[], 2], [[4, 2], -1], [[3], 7], [[9, 7, 6], 7]],
      bugs: [
        ["Double-counted ties", (a, x) => x < 0 ? 0 : 1 + a.filter(s => s > x).length,
          "Equal scores share a rank."],
        ["Included equal scores", (a, x) => x < 0 ? 0 : 1 + new Set(a.filter(s => s >= x)).size,
          "Only higher scores come before the player."],
        ["Assumed sorted scores", (a, x) => a.length && a[0] < x ? 1 : podium(a, x),
          "The first score need not be the highest."],
        ["Ranked a disqualified player", (a, x) => 1 + new Set(a.filter(s => s > x)).size,
          "A negative score is outside the competition."],
        ["Left the first entrant unranked", (a, x) => a.length ? podium(a, x) : 0,
          "The first eligible entrant leads an empty board."],
      ],
    },
  ];

  if (typeof module === "object" && module.exports) module.exports = workshop;
  else scope.TestShiftWorkshop = workshop;
})(typeof window === "object" ? window : undefined);
