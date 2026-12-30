// How the tile decides what fits. Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { alike, choose, looksFor, zoomFor } from "./views.js";

/** A stand-in for measuring: rows as high as their letters, in columns of 10 wide. */
const room = (high, wide, rowWide = 0) => (look, columns, shown, strict) =>
  Math.ceil(shown / columns) * look.size * (look.lines ? Math.min(look.lines, lines) : lines) <= high && (!strict || (rowWide * look.size <= wide / columns));
let lines = 1;

test("letters are as large as everything fits, in as few columns as that takes", () => {
  const looks = [{ size: 3 }, { size: 2 }, { size: 1 }, { size: 1, last: true }];
  assert.deepEqual(choose(3, looks, 4, room(9, 40)), { look: looks[0], columns: 1, strict: true, shown: 3 });
  assert.deepEqual(choose(6, looks, 4, room(9, 40)), { look: looks[0], columns: 2, strict: true, shown: 6 });
  // Two columns are too narrow for its words.
  assert.deepEqual(choose(6, looks, 4, room(9, 40, 12)), { look: looks[2], columns: 1, strict: true, shown: 6 });
});

test("a word is only broken in two when even one column is too narrow for it", () => {
  const looks = [{ size: 2 }, { size: 1 }, { size: 1, last: true }];
  const { columns, strict, shown } = choose(3, looks, 4, room(9, 40, 50));
  assert.deepEqual({ columns, strict, shown }, { columns: 1, strict: false, shown: 3 });
});

test("what doesn't fit is left out, as little as possible", () => {
  const looks = [{ size: 2 }, { size: 1 }, { size: 1, last: true }];
  const some = choose(50, looks, 3, room(8, 40));
  assert.deepEqual([some.shown, some.columns, some.look.last], [24, 3, true]);
  assert.equal(choose(50, looks, 3, room(8, 40, 15)).shown, 16); // three would break a word
  assert.equal(choose(50, looks, 3, () => false).shown, 1); // never nothing
});

test("one short note is larger than several, at every size", () => {
  for (let cols = 3; cols <= 12; cols++) for (let rows = 2; rows <= 12; rows++) {
    const [one, few, many] = [1, 3, 20].map((count) => looksFor({ cols, rows }, count));
    assert.ok(one[0].size > many[0].size && one[0].size >= few[0].size && few[0].size >= many[0].size);
    for (const looks of [one, few, many]) assert.ok(looks.every((look) => look.size >= 1 && look.size <= 5) && looks.at(-1).last);
  }
});

test("of several, a long note is cut before the letters get small; one by itself only when it has to be", () => {
  const cutAt = (count) => { const looks = looksFor({ cols: 6, rows: 4 }, count); return looks.findIndex((look) => look.lines) - looks.findIndex((look) => look.size < 1.3); };
  assert.ok(cutAt(4) < 0);
  assert.ok(cutAt(1) > 0);
});

test("someone's text size is followed exactly when it's smaller, and as far as it fits when it's larger", () => {
  const upTo = (most) => (zoom) => zoom <= most;
  assert.equal(zoomFor(0.6, () => false), 0.6);
  assert.equal(zoomFor(1.3, upTo(2)), 1.3);
  assert.equal(zoomFor(1.6, upTo(1.27)), 1.25);
  assert.equal(zoomFor(1.6, () => false), 1);
  for (const most of [1, 1.12, 1.33, 1.6]) {
    const all = [60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160].map((percent) => zoomFor(percent / 100, upTo(most)));
    assert.deepEqual(all, all.toSorted((a, b) => a - b));
  }
});

test("at another text size the letters stay in proportion, and only how much of the notes is shown changes", () => {
  const looks = looksFor({ cols: 6, rows: 4 }, 4);
  // Notes that were whole at 100 percent aren't cut to make them larger. When some were cut already, they may be.
  for (const [look, lines] of [[looks[0], undefined], [{ size: 1 }, undefined], [{ size: 1, lines: 4 }, 2]]) {
    const others = alike(looks, look);
    assert.ok(others.every((l) => l.size === look.size && (lines || !l.lines)));
    assert.ok(!others[0].last && others.at(-1).last && others.at(-1).lines === lines);
  }
  // Where 1em is as small as it gets, larger letters shrink down to that and no further.
  assert.deepEqual([3, 1].map((size) => alike([], { size }, 0.5)[0].size), [1.5, 1]);
});
