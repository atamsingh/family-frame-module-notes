// Notes' views: a tile to read notes and tick them off, and a full page to write, fix, pin and bring them back.
// Colours and fonts come from the frame's theme.

const css = `
  button, textarea { font: inherit; color: inherit; }
  button { cursor: pointer; border: 0; background: none; padding: 0; text-align: left; }
  :focus-visible { outline: 3px solid var(--accent); outline-offset: -3px; }
  [hidden] { display: none !important; }
  svg { display: block; width: 1.3em; height: 1.3em; flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  h1, h2, p, ul { margin: 0; padding: 0; } ul { list-style: none; }
  h1, .open { font-family: var(--font-display); font-weight: 700; }
  .count { color: var(--dim); font-weight: 400; margin-left: .45em; }
  .words { overflow-wrap: anywhere; }
  .check { display: grid; place-items: center; color: var(--dim); }
  .check[aria-checked=true], .pin[aria-pressed=true], .pinned > svg { color: var(--accent); }
  .pin[aria-pressed=true] svg, .pinned > svg { fill: currentColor; }
  .pinned .words { font-weight: 700; }
  .off .words { color: var(--dim); text-decoration: line-through; font-weight: 400; }
  .problem { color: var(--danger); }
  .none { color: var(--dim); }

  .tile { --tap: 2.2em; --row: 0px; height: 100%; display: grid; grid-template: "head" auto "list" minmax(0, 1fr) "more" auto "problem" auto / minmax(0, 1fr); padding: .35em .5em; cursor: pointer; }
  @media (pointer: coarse) { .tile { --tap: max(2.2em, 32px); --row: 32px; } }
  .tile header { display: flex; align-items: center; gap: .4em; }
  .open { flex: 1; min-width: 0; min-height: var(--tap); padding: 0 .4em; font-size: 1.1em; }
  .plus { width: var(--tap); height: var(--tap); display: grid; place-items: center; border-radius: .6em; background: var(--field); }
  .tile .list { grid-area: list; column-fill: auto; column-gap: 1em; overflow: hidden; }
  .tile .two { columns: 2; }
  .tile li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; break-inside: avoid; line-height: 1.25; }
  .tile .check { width: max(1.9em, var(--row)); min-height: max(1.65em, var(--row)); align-self: stretch; }
  .tile .words { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines); overflow: hidden; margin: .15em 0; }
  .tile li > svg { width: 1em; height: 1em; margin: 0 .35em; }
  .tile .none, .tile .problem, .tile .more { padding: 0 .45em; }
  .more { grid-area: more; color: var(--dim); font-weight: 600; }
  .tile .problem { grid-area: problem; }
  .low { grid-template: "list head" minmax(0, 1fr) "more head" auto "problem problem" auto / minmax(0, 1fr) auto; }
  .low header { grid-area: head; } .low .open { display: none; }
  .low .list { align-content: center; }

  /* Sized in cells, like the tiles: 1em is 0.3 of one, and the top row is one cell. Only fingers need more.
     Only the notes scroll, so the top needs nothing behind it: the page may be glass. */
  .page { --tap: 2.2em; container-type: inline-size; height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr); }
  @media (pointer: coarse) { .page { font-size: max(1em, 16px); --tap: max(2.2em, 44px); } }
  .head { padding: .55em .9em; display: grid; gap: .4em; }
  .page .scroll { overflow-y: auto; overscroll-behavior: contain; padding: 0 .9em 1.2em; }
  .top { display: grid; grid-template: "back title" "form form" / auto minmax(0, 1fr); align-items: center; gap: .5em; }
  h1 { font-size: 1.25em; line-height: 1.2; padding: 0 .3em; white-space: nowrap; }
  form { grid-area: form; display: flex; gap: .5em; align-items: end; }
  @container (min-width: 36em) { .top { grid-template: "back title form" / auto auto minmax(0, 1fr); } form { margin-left: .4em; } .top.fixing { align-items: end; } }
  textarea { flex: 1; min-width: 0; box-sizing: border-box; min-height: var(--tap); max-height: 8em; field-sizing: content; resize: none; line-height: 1.3; padding: calc((var(--tap) - 1.3em) / 2 - 2px) .7em; border: 2px solid var(--line); border-radius: .6em; background: var(--field); }
  ::placeholder { color: var(--dim); opacity: 1; }
  .btn { min-width: var(--tap); min-height: var(--tap); padding: .3em .9em; border-radius: .6em; background: var(--field); font-weight: 600; display: flex; align-items: center; justify-content: center; gap: .4em; }
  .btn.main { background: var(--accent); color: var(--on-accent); }
  .btn.square { padding: 0; }
  .page .list { columns: 16em; column-gap: 1.6em; }
  .page li { display: flex; align-items: stretch; break-inside: avoid; border-bottom: 1px solid var(--line); }
  .page li.now { background: var(--field); border-radius: .5em; }
  .page li button { min-width: var(--tap); min-height: 2.8em; display: grid; place-items: center; }
  .page li .change { flex: 1; min-width: 0; grid-template-columns: minmax(0, 1fr) auto; gap: .5em; place-items: center stretch; padding: .35em .3em; line-height: 1.3; }
  .page li p { flex: 1; min-width: 0; align-self: center; padding: .35em .3em; line-height: 1.3; }
  .change .words { font-size: 1.1em; }
  .change svg, .pin, .bin { color: var(--dim); } .change svg { width: 1em; height: 1em; }
  .page .none { padding: 2em .3em; text-align: center; }
  h2 { font-size: 1em; margin: 1.4em .3em .3em; } h2 small { font-size: .9em; font-weight: 400; color: var(--dim); margin-left: .5em; }
`;

const ICONS = {
  open: '<circle cx="12" cy="12" r="8.5"/>',
  ticked: '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.7 2.7 5-5.4"/>',
  pin: '<path d="M8.5 4h7M10 4v5.5L7 14h10l-3-4.5V4"/><path d="M12 14v6.5"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  edit: '<path d="M5 19h3.5L19 8.5 15.5 5 5 15.5zM13 7.5l3.5 3.5"/>',
  bin: '<path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>',
};
const icon = (name) => {
  const box = document.createElement("template");
  box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return box.content.firstChild;
};

/** An element. Text always goes in as text, never as HTML. */
function make(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k.includes("-") || k === "role" ? el.setAttribute(k, v) : (el[k] = v);
  el.append(...children.filter(Boolean));
  return el;
}

/** Swaps the rows of some lists, leaving a keyboard where it was. */
function redraw(box, ...children) {
  const at = box.getRootNode().activeElement;
  const [id, kind] = box.contains(at) ? [at.closest("li")?.dataset.id, at.classList[0]] : [];
  box.replaceChildren(...children.filter(Boolean));
  if (id) [...box.querySelectorAll("li")].find((li) => li.dataset.id === id)?.querySelector(`.${kind}`)?.focus({ preventScroll: true });
}

const example = () => {
  const open = ["Dentist forms are on the counter", "Call the plumber", "Library books are due on Friday", "Parcel for next door is in the hall"];
  return {
    rev: 1,
    open: open.map((text, i) => ({ id: `${i}`, text, pinned: i === 0, at: 9 - i, done: null })),
    done: [{ id: "9", text: "Buy a birthday card", pinned: false, at: 1, done: 1 }],
  };
};

/** How long a ticked note stays where it was, for a tap that was a mistake. */
const UNDO_MS = 5000;

/** How long a problem is shown. On a wall, nobody comes by to close it. */
const PROBLEM_MS = 10_000;

/** What both views share: the notes, now and whenever any screen changes them, and ticking them off. */
function keep(frame, draw, problem) {
  const notes = { open: [], done: [] };
  let newest = { rev: 0, open: [], done: [] };
  let sending = 0;
  let timer, told;
  // Ticked here a moment ago. They leave together, so rows don't move under a finger that's ticking several.
  const leaving = new Set();

  /** Shows the newest answer, unless one is still on its way that knows about the last tap. */
  const show = () => {
    if (sending) return;
    const here = newest.done.filter((n) => leaving.has(n.id));
    leaving.clear();
    for (const n of here) leaving.add(n.id);
    notes.open = [...newest.open, ...here].sort((a, b) => b.pinned - a.pinned || b.at - a.at);
    notes.done = newest.done.filter((n) => !leaving.has(n.id));
    draw(notes);
  };
  const take = (state) => {
    if (state.rev >= newest.rev) newest = state;
    show();
  };
  const load = async () => take(await frame.call("list"));
  const tell = (text) => {
    problem.textContent = text;
    clearTimeout(told);
    if (text) told = setTimeout(() => { problem.textContent = ""; draw(notes); }, PROBLEM_MS);
  };

  /** Does one thing, and says so if it didn't work. */
  const send = async (path, body) => {
    if (frame.example) return false;
    sending++;
    try {
      const state = await frame.call(path, body);
      if (state.rev >= newest.rev) newest = state;
      tell("");
      return true;
    } catch (e) {
      tell(e.message);
      return false;
    } finally {
      sending--;
      show();
    }
  };
  const leave = () => {
    leaving.clear();
    show();
  };
  return {
    notes,
    send,
    tell,
    /** A round box to tick a note off with, or to bring it back. */
    check: (note) => make("button", {
      className: "check", role: "checkbox", "aria-checked": String(!!note.done), "aria-label": note.done ? `Bring back: ${note.text}` : `Done: ${note.text}`,
      onclick: (e) => {
        e.stopPropagation();
        if (frame.example) return;
        const done = !note.done;
        // Shown at once. If it doesn't work, what the server said last comes back.
        for (const list of [notes.open, notes.done]) for (const [i, n] of list.entries()) if (n.id === note.id) list[i] = { ...n, done: done ? Date.now() : null };
        if (done) leaving.add(note.id);
        clearTimeout(timer);
        timer = setTimeout(leave, UNDO_MS);
        draw(notes);
        send("done", { id: note.id, done });
      },
    }, icon(note.done ? "ticked" : "open")),
    start() {
      if (frame.example) return take(example());
      frame.onRefresh(() => load().catch((e) => console.error("notes:", e)));
      return load(); // if this fails, the frame shows why in the tile
    },
    stop: () => { clearTimeout(timer); clearTimeout(told); },
  };
}

// ---- the tile

/**
 * How a tile can look, best first: the size of the text in em, and how many lines of a note to show. Wide tiles use two
 * columns, except in the first. Big enough to read from across the room, so one long note is cut before it makes all the
 * others small. The page has all of it.
 */
const LOOKS = [[1.75, 99, "one"], [1.75, 99], [1.5, 99], [1.3, 99], [1.5, 4], [1.3, 4], [1.15, 99], [1.15, 4], [1.15, 3], [1.15, 2]];

/** More than any tile has room for. */
const MOST_ROWS = 30;

/** Set by the tile's plus, for the page that opens next. */
let adding = false;

function tile(el, frame) {
  const count = make("span", { className: "count" });
  const list = make("ul", { className: "list" });
  const more = make("p", { className: "more", hidden: true });
  const problem = make("p", { className: "problem", role: "alert" });
  el.append(make("div", { className: `tile${frame.rows < 3 ? " low" : ""}`, onclick: () => frame.openFull() },
    make("header", {},
      make("button", { className: "open", "aria-label": "Notes. Open" }, "Notes", count),
      make("button", { className: "plus", "aria-label": "Add a note", onclick: () => { adding = true; } }, icon("plus"))),
    list, more, problem));

  /** Picks the first look where everything fits. In the last one, the notes there's no room for are counted instead. */
  let unseen = 0;
  const fit = () => {
    const rows = [...list.children];
    const fits = () => list.scrollHeight <= list.clientHeight + 1 && list.scrollWidth <= list.clientWidth + 1;
    more.hidden = true;
    for (const row of rows) row.hidden = false;
    for (const [size, lines, one] of LOOKS) {
      list.classList.toggle("two", frame.cols >= 10 && rows.length > 1 && !one);
      list.style.fontSize = `${size}em`;
      list.style.setProperty("--lines", lines);
      if (!unseen && fits()) return;
    }
    if (frame.rows < 3) list.style.setProperty("--lines", 1);
    more.hidden = false;
    for (let shown = rows.length; ; shown--) {
      more.textContent = `and ${rows.length - shown + unseen} more`;
      if (shown === 1 || fits()) return;
      rows[shown - 1].hidden = true;
    }
  };
  const data = keep(frame, ({ open }) => {
    unseen = Math.max(0, open.length - MOST_ROWS);
    count.textContent = open.filter((n) => !n.done).length || "";
    redraw(list, ...(open.length
      ? open.slice(0, MOST_ROWS).map((n) => make("li", { "data-id": n.id, className: `${n.pinned ? "pinned" : ""}${n.done ? " off" : ""}` }, data.check(n), make("span", { className: "words" }, n.text), n.pinned && icon("pin")))
      : [make("li", { className: "none" }, "No notes")]));
    fit();
  }, problem);

  // Fonts differ in width, and may arrive after the notes.
  const again = () => requestAnimationFrame(fit);
  frame.onTheme(again);
  document.fonts.addEventListener("loadingdone", again);
  return { start: data.start, stop: () => { data.stop(); document.fonts.removeEventListener("loadingdone", again); } };
}

// ---- the full page

/** Back to the wall after this long untouched, or longer with something half written. */
const IDLE_MS = 2 * 60_000;
const IDLE_WRITING_MS = 10 * 60_000;

/**
 * What's being written. Outside the page, because a keyboard opening can resize the screen, and then the frame draws the
 * page again. `fix` is the note being changed: its `id`, what it `was`, and the `text` so far.
 */
const nothing = () => ({ text: "", pinned: false, fix: null });
let writing = nothing();

function page(el, frame) {
  let idle;
  const count = make("span", { className: "count" });
  const problem = make("p", { className: "problem", role: "alert" });
  const lists = make("div", { className: "scroll" });
  const field = make("textarea", { rows: 1, maxLength: 300, autocomplete: "off", enterKeyHint: "done" });
  const pin = make("button", { className: "btn square pin", type: "button" }, icon("pin"));
  const save = make("button", { className: "btn main" });
  const cancel = make("button", { className: "btn", type: "button" }, "Cancel");

  const leave = () => {
    writing = nothing();
    frame.close();
  };
  const stir = () => {
    clearTimeout(idle);
    if (!frame.example) idle = setTimeout(leave, writing.text || writing.fix ? IDLE_WRITING_MS : IDLE_MS);
  };

  /** One form at the top, for a new note or to change one. The lists below can then change without taking it away. */
  const drawForm = () => {
    const { fix } = writing;
    field.value = fix ? fix.text : writing.text;
    field.placeholder = "Write a note…";
    field.setAttribute("aria-label", fix ? "Change the note" : "Write a note");
    pin.hidden = !!fix;
    pin.setAttribute("aria-pressed", String(writing.pinned));
    pin.setAttribute("aria-label", "Pin it to the top");
    save.textContent = fix ? "Save" : "Add";
    cancel.hidden = !fix;
  };
  const change = (note) => {
    writing.fix = note && { id: note.id, was: note.text, text: note.text };
    data.tell("");
    drawForm();
    draw(data.notes);
    if (note) field.focus();
    stir();
  };
  field.oninput = () => { (writing.fix ?? writing).text = field.value; stir(); };
  pin.onclick = () => { writing.pinned = !writing.pinned; drawForm(); field.focus(); };
  cancel.onclick = () => change(null);

  const submit = async (e) => {
    e.preventDefault();
    if (save.disabled) return;
    const { fix, pinned } = writing;
    const text = field.value;
    if (!text.trim()) return field.focus();
    save.disabled = true;
    // Told once that someone else changed it, saving again means it.
    const was = fix?.told ? [...data.notes.open, ...data.notes.done].find((n) => n.id === fix.id)?.text : fix?.was;
    const ok = await (fix ? data.send("text", { id: fix.id, text, was }) : data.send("add", { text, pinned }));
    save.disabled = false;
    if (!ok) {
      if (fix) fix.told = true;
      return;
    }
    if (fix) return writing.fix === fix && change(null);
    // Unless they were already writing the next one.
    if (writing.text === text) Object.assign(writing, { text: "", pinned: false });
    if (!writing.fix) drawForm();
    lists.scrollTop = 0;
    field.focus();
    stir();
  };
  const form = make("form", {
    onsubmit: submit,
    onkeydown: (e) => {
      if (e.key === "Enter" && e.target === field && !e.isComposing) submit(e);
      if (e.key === "Escape" && writing.fix) change(null);
    },
  }, field, pin, cancel, save);

  const row = (n, bin) => {
    const words = make("span", { className: "words" }, n.text);
    return make("li", { "data-id": n.id, className: `${n.pinned ? "pinned" : ""}${n.done ? " off" : ""}${writing.fix?.id === n.id ? " now" : ""}` }, data.check(n), ...(n.done
      ? [make("p", {}, words), bin && make("button", { className: "bin", "aria-label": `Delete: ${n.text}`, onclick: () => data.send("delete", { id: n.id }) }, icon("bin"))]
      : [
        make("button", { className: "change", "aria-label": `Change: ${n.text}`, onclick: () => change(n) }, words, icon("edit")),
        make("button", { className: "pin", "aria-pressed": String(n.pinned), "aria-label": `Pin to the top: ${n.text}`, onclick: () => data.send("pin", { id: n.id, pinned: !n.pinned }) }, icon("pin")),
      ]));
  };
  function draw({ open, done }) {
    count.textContent = open.filter((n) => !n.done).length || "";
    redraw(lists,
      open.length ? make("ul", { className: "list" }, ...open.map((n) => row(n, false))) : make("p", { className: "none" }, "No notes. Write one above."),
      done.length > 0 && make("h2", {}, "Done", make("small", {}, "Kept for a week. Tap the circle to bring one back.")),
      done.length > 0 && make("ul", { className: "list" }, ...done.map((n) => row(n, true))));
  }
  const data = keep(frame, draw, problem);

  el.append(make("div", { className: "page", onpointerdown: stir, onkeydown: stir },
    make("div", { className: "head" },
      make("div", { className: "top" }, make("button", { className: "btn square", "aria-label": "Back", onclick: leave }, icon("back")), make("h1", {}, "Notes", count), form),
      problem),
    lists));
  drawForm();
  if (adding || writing.text || writing.fix) field.focus();
  adding = false;
  stir();
  return { start: data.start, stop: () => { data.stop(); clearTimeout(idle); } };
}

export async function mount(el, frame) {
  el.append(make("style", { textContent: css }));
  const { start, stop } = (frame.view === "page" ? page : tile)(el, frame);
  try {
    await start();
  } catch (e) {
    stop();
    throw e;
  }
  return stop;
}
