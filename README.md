# Test Shift

Three test cases. Five faulty implementations. Pick the inputs that make the
bugs visible.

**[Play today's puzzle](https://test-shift-pi.vercel.app/)** · [GitHub Pages mirror](https://vxxqv.github.io/test-shift/)

[![Test Shift shows the invoice rules next to seven candidate test inputs](docs/preview.png)](https://test-shift-pi.vercel.app/)

## How to play

1. Read the specification and choose up to three test inputs.
2. Run the tests. A bug is caught when the faulty implementation returns a
   different result from the reference implementation.
3. Check the expected and actual values for each caught bug. Try again with
   fewer inputs or copy a result with a link to that day's puzzle.

The seven puzzles cover invoice rounding, time windows, retries, pagination,
quota refunds, label formatting and adjacent readings. The daily puzzle
changes at midnight in Dubai. You can open any of the puzzles in practice
mode. Your best score for each challenge is stored in your browser.

## Run locally

Open `site/index.html` in a browser, or serve the `site` folder with any
static web server. The game works offline from a local copy.

Node.js 24 runs the dependency-free tests.

```sh
node --test
```

## Add a puzzle

See [the puzzle authoring guide](CONTRIBUTING.md) for the data format and the
coverage test each puzzle must pass.

## License

[MIT](LICENSE)
