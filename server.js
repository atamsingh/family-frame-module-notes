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
    async "/add"({ text, pinned }, by = null) {
      const note = { id: crypto.randomUUID(), text: words(text), pinned: !!pinned, at: Date.now(), done: null, by };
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
  const change = (work) => {
    const turn = queue.then(async () => {
      const more = await work();
      await tidy();
      rev++;
      rails.refresh();
      return more;
    });
    queue = turn.catch(() => {});
    return turn;
  };

  // What assistants can do: the same, with names in place of ids for people.

  const forAssistant = async (notes) => {
    const [people, timeZone] = [await rails.people(), await rails.timezone()];
    // "2027-01-12 10:00:00", in the family's time zone.
    const when = (at) => new Date(at).toLocaleString("sv-SE", { timeZone }).slice(0, 16).replace(" ", "T");
    return notes.map((n) => ({
      id: n.id, text: n.text, pinned: n.pinned, added: when(n.at),
      added_by: people.find((p) => p.id === n.by)?.name, // left out for nobody
      done: n.done ? when(n.done) : undefined,
    }));
  };
  const known = async (id) => {
    const note = (await all()).find((n) => n.id === id);
    if (!note) throw new Sorry(`There's no note with the id "${id}". Call notes_list for what's there now.`);
    return note;
  };
  /** What went wrong, in words an assistant can do something with. */
  const act = (work) => async (input, by) => {
    try {
      return await work(input, by);
    } catch (e) {
      if (e instanceof Sorry) throw e;
      console.error("notes:", e);
      throw new Error("Couldn't save that. Try again.");
    }
  };

  const actions = {
    list: act(async ({ done }) => {
      const s = sort(await all());
      return { notes: await forAssistant(s.open), ...(done && { done: await forAssistant(s.done) }) };
    }),
    add: act(async ({ text, pinned }, by) => {
      const person = (await rails.people()).some((p) => p.id === by?.person) ? by.person : null;
      const { added, note } = await change(async () => {
        const { added } = (await doing["/add"]({ text, pinned }, person)) ?? {};
        const { open } = sort(await all());
        return { added, note: open.find((n) => (added ? n.id === added : same(n.text, words(text)))) };
      });
      return { note: (await forAssistant([note]))[0], already_there: !added };
    }),
    change: act(async ({ id, text, was, pinned, done }) => {
      if (text === undefined && pinned === undefined && done === undefined) throw new Sorry("Say what to change: text, pinned or done.");
      const note = await change(async () => {
        const { text: now } = await known(id);
        if (text !== undefined) {
          if (was !== now && words(text) !== now) throw new Sorry(`It says “${now}” now. To change that, call this again with those words as was.`);
          await doing["/text"]({ id, text, was: now });
        }
        if (pinned !== undefined) await doing["/pin"]({ id, pinned });
        if (done !== undefined) await doing["/done"]({ id, done });
        return known(id);
      });
      return { note: (await forAssistant([note]))[0] };
    }),
    /** For good, also when it wasn't ticked off: an assistant asks first, and a finger that slips doesn't get here. */
    remove: act(async ({ ids }) => {
      const gone = await change(async () => {
        const notes = (await all()).filter((n) => ids.includes(n.id));
        for (const n of notes) await drop(n);
        return notes;
      });
      return { removed: gone.map((n) => n.text), not_there: ids.filter((id) => !gone.some((n) => n.id === id)) };
    }),
  };

  return {
    actions,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      try {
        if (request.method === "GET" && pathname === "/list") return Response.json(await state());
        if (request.method === "POST" && Object.hasOwn(doing, pathname)) {
          const body = (await request.json().catch(() => null)) ?? {};
          const more = await change(async () => doing[pathname](body));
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
