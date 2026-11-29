# Contributing

Play the affected puzzle before submitting a change and include the browser
and screen size for UI fixes. Run `node --test` for changes to game logic or
puzzle data.

## Authoring a puzzle

The puzzle list lives in `site/engine.js`. A puzzle has a stable ID, a
function signature, plain-language rules, a reference function, seven input
tuples, and five faulty functions. Name each bug after an actual mistake and
explain the rule it breaks. Faulty functions use the reference signature.

Include ordinary cases and edge cases. At least one answer must catch all
five bugs in two or three tests. `ideal` searches every legal combination,
and `node --test` checks that every puzzle meets that condition. Add a
specific assertion for any new language or numeric edge case.

Practice links use the puzzle ID. The first release schedules the seven
puzzles in a repeating order. If you add to the daily rotation, preserve
previous dates by adding a new schedule with an effective date.
