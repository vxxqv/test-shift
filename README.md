# Test Shift

Three test cases. Five faulty implementations. Pick the inputs that make the
bugs visible.

**[Play today's puzzle](https://test-shift-pi.vercel.app/)** · [GitHub Pages mirror](https://vxxqv.github.io/test-shift/)

[![Test Shift shows the invoice rules next to seven candidate test inputs](docs/preview.png)](https://test-shift-pi.vercel.app/)

## How to play

1. Read the specification and choose up to three test inputs.
2. Run the tests. A bug is caught when the faulty implementation returns a
   different result from the reference implementation.
3. Use the coverage table to see which input caught each bug. Open a bug
   to compare its actual output with the expected result. Reveal one
   optimal set if you want to see the fewest inputs that could work.

4. Open **Review my tests** to see which bugs only one input caught.
   Try a suggested edit, adjust the selection, then run it yourself.
   [Walk through an example](docs/review.md).

There are 24 practice puzzles, including a goblin loot split, an overnight
curfew, a packing robot, and a zigzag seat map. The practice workshop adds
[Emoji ticker](https://test-shift-pi.vercel.app/?practice=clip),
[Arcade timer](https://test-shift-pi.vercel.app/?practice=meter) and
[Tournament podium](https://test-shift-pi.vercel.app/?practice=podium).

The 21-puzzle daily rotation changes at
midnight in Dubai. Open **Archive** to play an earlier date, or copy a puzzle
link before playing so a friend gets the same inputs.

Your first daily run and best score are stored in your browser. A streak
counts consecutive daily puzzles fully cleared on their opening days.
Archive replays can improve your best score for that date.

## Run locally

Open `site/index.html` in a browser, or serve the `site` folder with any
static web server. The game works offline from a local copy.

Node.js 24 runs the dependency-free tests.

```sh
node --test
```

The browser regression check uses Python and Google Chrome. It exercises
keyboard input, suggested edits, the coverage report, result sharing, archived dates, saved
scores, and the mobile layout.

```sh
python -m pip install playwright==1.65.2
python test/browser_check.py
```

## Add a puzzle

See [the puzzle authoring guide](CONTRIBUTING.md) for the data format and the
coverage test each puzzle must pass.

See the [changelog](CHANGELOG.md) for game and site updates.

## License

[MIT](LICENSE)
