(function extendedPuzzles(scope) {
  function loot(total, players, seat) {
    if (players < 1 || seat < 0 || seat >= players) return 0;
    return Math.floor(total / players) + (seat < total % players ? 1 : 0);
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
  ];

  if (typeof module === "object" && module.exports) module.exports = extras;
  else scope.TestShiftExtra = extras;
})(typeof window === "object" ? window : undefined);
