# Contributing

Play the affected puzzle before submitting a change and include the browser
and screen size for UI fixes. Run `node --test` for changes to game logic or
puzzle data.

## Authoring a puzzle

The daily puzzle banks live in `site/engine.js` and `site/puzzles.js`. Add practice-only boards to `site/workshop.js` and include independent expected outputs in `test/workshop.test.cjs`. A puzzle has a stable ID, a
function signature, plain-language rules, a reference function, seven input
tuples, and five faulty functions. Name each bug after an actual mistake and
explain the rule it breaks. Faulty functions use the reference signature.

Include ordinary cases and edge cases. At least one answer must catch all
five bugs in two or three tests. `ideal` searches every legal combination,
and `node --test` checks that every puzzle meets that condition. Add a
specific assertion for any new language or numeric edge case.

Practice links use the puzzle ID. The first seven-puzzle schedule applies
through November 29, 2026. The 21-puzzle rotation starts on November 30.
New rotations need their own effective dates so earlier links and saved
scores continue to identify the same puzzles.

Run `python test/browser_check.py` for practice menu and review changes. The review test exercises every legal nonempty selection. Each suggested edit must preserve all covered bugs and either catch more or use fewer inputs.
