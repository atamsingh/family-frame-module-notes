// Run with: node --test
import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import start, { KEEP_DONE, KEEP_MS, LONGEST, MOST } from "./server.js";

let saved, refreshed, broken, family, server;
const rails = {
  store: {
    list: async () => [...saved].map(([key, value]) => ({ key, value: structuredClone(value) })),
    put: async (key, value) => {
      await new Promise((r) => setImmediate(r));
      if (broken) throw new Error("no database");
      saved.set(key, structuredClone(value));
    },
    delete: async (key) => void saved.delete(key),
  },
  people: async () => family,
  refresh: () => refreshed++,
};
const ask = async (path, body) => {
  const r = await server.fetch(new Request(`http://module/${path}`, body === undefined ? {} : { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { status: r.status, ...(await r.json()) };
};
const add = async (text, pinned) => (await ask("add", { text, pinned })).open.find((n) => n.text === text);
const texts = (notes) => notes.map((n) => n.text);
const look = async () => { const s = await ask("list"); return [texts(s.open), texts(s.done)]; };

beforeEach(async () => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date"], now: 1_800_000_000_000 });
  saved = new Map();
  refreshed = 0;
  broken = false;
  family = [{ id: "s", name: "Sam", color: "#b4552d" }, { id: "r", name: "Robin", color: "#2d6a4f" }];
  server = await start(rails);
});
const later = (ms = 1000) => mock.timers.tick(ms);

test("the newest is first, under the pinned ones", async () => {
  await add("one", true); later();
  await add("two"); later();
  const three = await add("three"); later();
  await add("four");
  assert.deepEqual(await look(), [["one", "four", "three", "two"], []]);
  await ask("pin", { id: three.id, pinned: true });
  assert.deepEqual((await look())[0], ["three", "one", "four", "two"]);
  await ask("pin", { id: three.id, pinned: false });
  assert.deepEqual((await look())[0], ["one", "four", "three", "two"]);
  assert.equal(refreshed, 6);
});

test("a ticked note goes to done, and comes back to where it was", async () => {
  const a = await add("a", true); later();
  const b = await add("b"); later();
  await add("c"); later();
  await ask("done", { id: a.id, done: true }); later();
  await ask("done", { id: b.id, done: true });
  assert.deepEqual(await look(), [["c"], ["b", "a"]]);
  await ask("done", { id: a.id, done: false });
  await ask("done", { id: b.id, done: false });
  assert.deepEqual(await look(), [["a", "c", "b"], []]);
});

test("done ones are forgotten after a week, and there are never many", async () => {
  await ask("done", { id: (await add("old")).id, done: true });
  later(KEEP_MS - 1);
  assert.deepEqual(await look(), [[], ["old"]]);
  later(1);
  assert.deepEqual(await look(), [[], []]);
  assert.equal(saved.size, 1); // looking doesn't write
  for (let i = 0; i < KEEP_DONE + 3; i++) { await ask("done", { id: (await add(`note ${i}`)).id, done: true }); later(); }
  const [, done] = await look();
  assert.deepEqual([done.length, done[0], saved.size], [KEEP_DONE, `note ${KEEP_DONE + 2}`, KEEP_DONE]);
});

test("everything is there after a restart, and answers still count as newer", async () => {
  await add("kept", true); later();
  await ask("done", { id: (await add("ticked")).id, done: true });
  const { rev } = await ask("list");
  later();
  server = await start(rails);
  assert.deepEqual(await look(), [["kept"], ["ticked"]]);
  assert.ok((await ask("list")).rev > rev);
});

test("text is tidied, and has to be there and be short", async () => {
  await ask("add", { text: "  call\n the   plumber " });
  assert.deepEqual((await look())[0], ["call the plumber"]);
  for (const text of ["", " \n ", null, 5, "x".repeat(LONGEST + 1)]) {
    const r = await ask("add", { text });
    assert.equal(r.status, 400);
    assert.ok(r.error);
  }
  assert.equal((await ask("add", { text: "x".repeat(LONGEST) })).status, 200);
});

test("the same note isn't added twice, but can be pinned that way", async () => {
  await add("Call the plumber");
  const { open } = await ask("add", { text: "call the PLUMBER", pinned: true });
  assert.deepEqual(open.map((n) => [n.text, n.pinned]), [["Call the plumber", true]]);
  // One that was dealt with before is new again.
  await ask("done", { id: open[0].id, done: true });
  await add("Call the plumber");
  assert.deepEqual(await look(), [["Call the plumber"], ["Call the plumber"]]);
});

test("there's a limit to open notes", async () => {
  for (let i = 0; i < MOST; i++) await add(`note ${i}`);
  assert.match((await ask("add", { text: "one more" })).error, /Tick some off/);
});

test("a fix doesn't wipe out someone else's unless they mean it", async () => {
  const { id } = await add("dentist froms");
  assert.equal((await ask("text", { id, was: "dentist froms", text: "dentist forms" })).status, 200);
  const late = await ask("text", { id, was: "dentist froms", text: "dentist forms!" });
  assert.equal(late.status, 400);
  assert.match(late.error, /“dentist forms”/);
  assert.deepEqual((await look())[0], ["dentist forms"]);
  await ask("text", { id, was: "dentist forms", text: "dentist forms!" });
  assert.deepEqual((await look())[0], ["dentist forms!"]);
  // Both fixed it the same way.
  assert.equal((await ask("text", { id, was: "dentist froms", text: "dentist forms!" })).status, 200);
});

test("two screens at once don't undo each other", async () => {
  const { id } = await add("a typo");
  await Promise.all([ask("pin", { id, pinned: true }), ask("text", { id, was: "a typo", text: "fixed" }), ask("done", { id, done: true }), ask("done", { id, done: true }), ask("add", { text: "new" })]);
  const { open, done } = await ask("list");
  assert.deepEqual([texts(open), done.map((n) => [n.text, n.pinned])], [["new"], [["fixed", true]]]);
});

test("a note is there before anyone says whose it is, and keeps its person through every change", async () => {
  const { added, open } = await ask("add", { text: "a", by: "s" });
  assert.deepEqual([open[0].id, open[0].by], [added, null]);
  await ask("by", { id: added, by: "s" });
  // Renamed or gone from the family, it's still that person's.
  family = [{ id: "r", name: "Robin", color: "#2d6a4f" }];
  await ask("text", { id: added, was: "a", text: "b" });
  await ask("pin", { id: added, pinned: true });
  await ask("done", { id: added, done: true });
  assert.equal((await ask("list")).done[0].by, "s");
  server = await start(rails);
  assert.equal((await ask("done", { id: added, done: false })).open[0].by, "s");
  assert.equal((await ask("by", { id: added, by: "r" })).open[0].by, "r");
  assert.equal((await ask("by", { id: added, by: null })).open[0].by, null);
});

test("only someone in the family can have added it", async () => {
  const { id } = await add("a");
  for (const by of ["gone", undefined, 5, {}]) assert.match((await ask("by", { id, by })).error, /in the family/);
  assert.equal((await ask("list")).open[0].by, null);
});

test("adding what's already there doesn't take it from whoever added it", async () => {
  const { added } = await ask("add", { text: "Call the plumber" });
  await ask("by", { id: added, by: "s" });
  const again = await ask("add", { text: "call the plumber" });
  assert.deepEqual([again.added, again.open[0].by], [undefined, "s"]);
});

test("notes from before there were faces still work", async () => {
  saved.set("note:old", { id: "old", text: "old", pinned: false, at: 1, done: null });
  assert.equal((await ask("text", { id: "old", was: "old", text: "older" })).open[0].text, "older");
  assert.equal((await ask("by", { id: "old", by: "r" })).open[0].by, "r");
});

test("only a ticked note can be deleted, and then it's gone everywhere", async () => {
  const { id } = await add("a secret present");
  assert.match((await ask("delete", { id })).error, /brought that note back/);
  await ask("done", { id, done: true });
  assert.equal((await ask("delete", { id })).status, 200);
  assert.equal((await ask("delete", { id })).status, 200); // on two screens
  assert.equal(saved.size, 0);
  for (const [path, body] of [["done", { done: false }], ["pin", { pinned: true }], ["text", { text: "x" }]]) assert.match((await ask(path, { id, ...body })).error, /deleted on another screen/);
});

test("when saving fails it says so, nothing changes, and the next one works", async (t) => {
  t.mock.method(console, "error", () => {});
  const { id } = await add("a");
  broken = true;
  assert.deepEqual(await ask("done", { id, done: true }), { status: 500, error: "Couldn't save that. Try again." });
  broken = false;
  assert.deepEqual(await look(), [["a"], []]);
  assert.equal((await ask("done", { id, done: true })).status, 200);
});

test("nonsense is refused", async () => {
  assert.equal((await ask("nowhere")).status, 404);
  assert.equal((await ask("toString", {})).status, 404);
  for (const body of ["not json", "null", "5", "[]"]) assert.equal((await ask("add", body)).status, 400);
});
