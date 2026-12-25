// The server half: keeps the notes, and tells every screen when one changes.
// Each note is saved by itself, as { id, text, pinned, at, done, by }. `done` is when it was ticked off, or null. `by` is
// the id of the person who added it, or null.

export const LONGEST = 300;
export const MOST = 200;
/** Ticked notes stay this long, and only the newest of them. */
export const KEEP_MS = 7 * 24 * 3600e3;
export const KEEP_DONE = 50;

/** Something to tell the person who asked. */
class Sorry extends Error {}

function words(text) {
  const tidy = typeof text === "string" ? text.replace(/\s+/g, " ").trim() : "";
  if (!tidy) throw new Sorry("Write something first.");
  if (tidy.length > LONGEST) throw new Sorry(`That's too long for a note. Keep it under ${LONGEST} characters.`);
  return tidy;
}
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

export default async function start(rails) {
  // Grows with every change, so a view can tell which answer is newer. From the clock, so it's also higher after a restart.
  let rev = Date.now();
  let queue = Promise.resolve();

  const all = async () => (await rails.store.list()).filter((row) => row.key.startsWith("note:")).map((row) => row.value);
  const save = (note) => rails.store.put(`note:${note.id}`, note);
  const drop = (note) => rails.store.delete(`note:${note.id}`);

  /** Open notes, pinned first and then the newest; and ticked ones that aren't old yet, the last one ticked first. */
  const sort = (notes) => ({
    open: notes.filter((n) => !n.done).sort((a, b) => b.pinned - a.pinned || b.at - a.at),
    done: notes.filter((n) => n.done > Date.now() - KEEP_MS).sort((a, b) => b.done - a.done).slice(0, KEEP_DONE),
  });
  const state = async () => {
    const now = rev;
    return { rev: now, ...sort(await all()) };
  };
  /** Forgets old ticked notes. Only along with another change, so nothing is written on a timer. */
  const tidy = async () => {
    const notes = await all();
    const kept = new Set(sort(notes).done.map((n) => n.id));
    for (const n of notes) if (n.done && !kept.has(n.id)) await drop(n);
  };
  const one = async (id) => {
    const note = (await all()).find((n) => n.id === id);
    if (!note) throw new Sorry("That note was deleted on another screen.");
    return note;
  };

  // Each says how things should be, not "the other way", so two screens doing the same is harmless.
  const doing = {
    async "/add"({ text, pinned }) {
      const note = { id: crypto.randomUUID(), text: words(text), pinned: !!pinned, at: Date.now(), done: null, by: null };
      const { open } = sort(await all());
      const twin = open.find((n) => same(n.text, note.text));
      if (twin) {
        if (note.pinned && !twin.pinned) await save({ ...twin, pinned: true });
        return;
      }
      if (open.length >= MOST) throw new Sorry("That's a lot of notes. Tick some off first.");
      await save(note);
      return { added: note.id };
    },
    /** Who added it, or null for nobody. Comes after the note is saved, so no note waits for an answer. */
    async "/by"({ id, by }) {
      const note = await one(id);
      if (by !== null && !(await rails.people()).some((p) => p.id === by)) throw new Sorry("That person isn't in the family any more.");
      await save({ ...note, by });
    },
    /** `was` is what it said when they started typing. */
    async "/text"({ id, text, was }) {
      const note = await one(id);
      const now = words(text);
      if (note.text !== was && note.text !== now) throw new Sorry(`Someone else just changed it to “${note.text}”. Save again to use yours.`);
      await save({ ...note, text: now });
    },
    async "/pin"({ id, pinned }) {
      await save({ ...(await one(id)), pinned: !!pinned });
    },
    async "/done"({ id, done }) {
      const note = await one(id);
      if (!!note.done !== !!done) await save({ ...note, done: done ? Date.now() : null });
    },
    /** For good. Only a ticked one, so it always takes two presses. */
    async "/delete"({ id }) {
      const note = (await all()).find((n) => n.id === id);
      if (note && !note.done) throw new Sorry("Someone brought that note back. Tick it off first.");
      if (note) await drop(note);
    },
  };
  /** One change at a time, so two screens can't undo each other's. */
  const change = (what, body) => {
    const turn = queue.then(async () => {
      const more = await doing[what](body);
      await tidy();
      rev++;
      rails.refresh();
      return more;
    });
    queue = turn.catch(() => {});
    return turn;
  };

  return {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      try {
        if (request.method === "GET" && pathname === "/list") return Response.json(await state());
        if (request.method === "POST" && Object.hasOwn(doing, pathname)) {
          const more = await change(pathname, (await request.json().catch(() => null)) ?? {});
          return Response.json({ ...(await state()), ...more });
        }
      } catch (e) {
        if (e instanceof Sorry) return Response.json({ error: e.message }, { status: 400 });
        console.error("notes:", e);
        return Response.json({ error: "Couldn't save that. Try again." }, { status: 500 });
      }
      return Response.json({ error: "Not found" }, { status: 404 });
    },
  };
}
