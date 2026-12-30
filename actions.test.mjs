// What assistants can do. Run with: node --test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, mock, test } from "node:test";
import start, { KEEP_MS } from "./server.js";

const MANIFEST = JSON.parse(readFileSync(new URL("./module.json", import.meta.url)));
const SAM = { person: "s", name: "Claude" };
let saved, refreshed, broken, family, server;
const rails = {
  store: {
    list: async () => [...saved].map(([key, value]) => ({ key, value: structuredClone(value) })),
    put: async (key, value) => {
      await new Promise((r) => setImmediate(r));
      if (broken) throw new Error("password=secret");
      saved.set(key, structuredClone(value));
    },
    delete: async (key) => void saved.delete(key),
  },
  people: async () => family,
  timezone: async () => "America/New_York",
  refresh: () => refreshed++,
};
const view = async (path, body) => (await server.fetch(new Request(`http://module/${path}`, body && { method: "POST", body: JSON.stringify(body) }))).json();
const act = (id, input = {}, by = SAM) => server.actions[id](input, by);
const add = async (text, more) => (await act("add", { text, ...more })).note.id;
const wall = async () => { const s = await view("list"); return [s.open.map((n) => n.text), s.done.map((n) => n.text)]; };

beforeEach(async () => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2027-01-12T15:00:00Z") });
  [saved, refreshed, broken] = [new Map(), 0, false];
  family = [{ id: "s", name: "Sam", color: "#b4552d" }, { id: "m", name: "Maya", color: "#2d6a4f" }];
  server = await start(rails);
});

test("there's a function for every action, and nothing else", () => {
  assert.deepEqual(Object.keys(server.actions).sort(), MANIFEST.actions.map((a) => a.id).sort());
});

test("a note is from the person it helps, and the wall sees the same", async () => {
  const { note, already_there } = await act("add", { text: " Swim bag\nis packed", pinned: true });
  assert.deepEqual([note, already_there], [{ id: note.id, text: "Swim bag is packed", pinned: true, added: "2027-01-12T10:00", added_by: "Sam", done: undefined }, false]);
  const [seen] = (await view("list")).open;
  assert.deepEqual([seen.id, seen.by, seen.pinned, refreshed], [note.id, "s", true, 1]);
  assert.deepEqual(await act("list"), { notes: [note] });
});

test("someone who isn't in the family, or nobody, leaves no name", async () => {
  for (const by of [{ person: "gone", name: "Claude" }, { name: "Claude" }, undefined]) {
    const { note } = await server.actions.add({ text: `from ${by?.person}` }, by);
    assert.equal(note.added_by, undefined);
  }
  assert.ok((await view("list")).open.every((n) => n.by === null));
});

test("adding again is harmless, keeps whose it was, and can pin it", async () => {
  const id = await add("Call the plumber");
  const again = await act("add", { text: "call the PLUMBER", pinned: true }, { person: "m", name: "Claude" });
  assert.deepEqual([again.note.id, again.note.added_by, again.note.pinned, again.already_there], [id, "Sam", true, true]);
  assert.deepEqual(await wall(), [["Call the plumber"], []]);
});

test("changes one thing or several, and keeps the rest", async () => {
  const id = await add("dentist froms", { pinned: true });
  const { note } = await act("change", { id, text: "dentist forms", was: "dentist froms", done: true });
  assert.deepEqual([note.text, note.pinned, note.added_by, note.done], ["dentist forms", true, "Sam", "2027-01-12T10:00"]);
  assert.deepEqual(await act("list"), { notes: [] });
  assert.deepEqual((await act("list", { done: true })).done.map((n) => n.text), ["dentist forms"]);
  assert.equal((await act("change", { id, done: false, pinned: false })).note.done, undefined);
  assert.deepEqual((await view("list")).open.map((n) => [n.text, n.pinned]), [["dentist forms", false]]);
  await assert.rejects(act("change", { id }), /what to change/);
  await assert.rejects(act("change", { id: "nope", done: true }), /"nope".*notes_list/);
});

test("a change made on the wall meanwhile isn't lost, and nothing is half done", async () => {
  const id = await add("milk is off");
  await view("text", { id, text: "milk is in the car", was: "milk is off" });
  await assert.rejects(act("change", { id, text: "milk is fine", was: "milk is off", done: true }), /“milk is in the car” now.*as was/);
  await assert.rejects(act("change", { id, text: "milk is fine" }), /“milk is in the car”/);
  assert.deepEqual(await wall(), [["milk is in the car"], []]);
  await act("change", { id, text: "milk is fine", was: "milk is in the car" });
  // Asked once more, because the answer never came.
  assert.equal((await act("change", { id, text: "milk is fine", was: "milk is in the car" })).note.text, "milk is fine");
});

test("deletes for good, ticked off or not, and what's gone already is fine", async () => {
  const [a, b] = [await add("a"), await add("b")];
  await add("c");
  await act("change", { id: b, done: true });
  assert.deepEqual(await act("remove", { ids: [a, b, "nope"] }), { removed: ["a", "b"], not_there: ["nope"] });
  assert.deepEqual(await act("remove", { ids: [a] }), { removed: [], not_there: [a] });
  assert.deepEqual([await wall(), saved.size], [[["c"], []], 1]);
});

test("an assistant and a screen at the same time don't undo each other", async () => {
  const id = await add("a typo");
  await Promise.all([act("change", { id, pinned: true }), view("text", { id, was: "a typo", text: "fixed" }), act("change", { id, done: true }), act("add", { text: "new" }), act("add", { text: "NEW" })]);
  const { open, done } = await view("list");
  assert.deepEqual([open.map((n) => n.text), done.map((n) => [n.text, n.pinned])], [["new"], [["fixed", true]]]);
});

test("everything is there after a restart, and old ticked notes stay gone", async () => {
  await add("kept");
  await act("change", { id: await add("ticked"), done: true });
  server = await start(rails);
  assert.deepEqual((await act("list")).notes.map((n) => [n.text, n.added_by]), [["kept", "Sam"]]);
  mock.timers.tick(KEEP_MS);
  assert.deepEqual((await act("list", { done: true })).done, []);
});

test("says what's wrong, but not what went wrong inside", async (t) => {
  await assert.rejects(act("add", { text: " \n " }), /Write something/);
  t.mock.method(console, "error", () => {});
  broken = true;
  await assert.rejects(act("add", { text: "a" }), { message: "Couldn't save that. Try again." });
  broken = false;
  await add("a");
  assert.deepEqual(await wall(), [["a"], []]);
});
