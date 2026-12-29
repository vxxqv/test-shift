# How to read a test review

Try [Tournament podium](https://test-shift-pi.vercel.app/?practice=podium).
Run **Test 02** alone. The player has a score of 5, and 8 appears twice
in the list. The correct rank is 2. That one input exposes three errors
in counting distinct, strictly higher scores from an unsorted list.

Open **Review my tests**. With only one input, all three catches are
unique to it. Try the proposed addition, then run again. The new test
catches a fourth bug without losing the first three.

## Why a test can have catches but no unique catches

In [Invoice cents](https://test-shift-pi.vercel.app/?practice=invoice),
run **Test 03** with **Test 07**. Both catch the missed discount
boundary. Only Test 07 catches the reversed discounts. You can remove
Test 03 without losing either catch. Recheck after each removal because
two tests can cover each other.

## How the hint works

The game tries adding one unused input, dropping one input or swapping
one input for another. It discards changes that exceed the budget, lose a
previously caught bug or leave an empty selection. It prefers more catches
and breaks ties with fewer tests. Equally good edits use the first one
encountered. A hint can therefore suggest an addition even when there are
other ways to solve the puzzle.

**Try this edit** prepares the next selection. You can change it before
running. Only **Run tests** records a score. Some full solutions require
a larger change. Open **Reveal an optimal test set** to see a minimum
solution when a single edit cannot improve your set.
