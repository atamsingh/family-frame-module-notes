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
  /* A face signs the note, after its last word. Just less than a line high, so it never makes one taller. */
  .face { vertical-align: top; font-size: .8em; font-weight: 400; line-height: 1; margin: .03em 0 0 .3em; }

  /* The tile. The notes are as large as they fit: see fit(). Fingers get rows of 44px, where cells aren't smaller than that.
     --zoom is how large everything is, next to how it is at 100 percent: what someone chose, or less when that doesn't fit.
     --high and --wide are a hundredth of the room for .say, at 100 percent and then as much larger or smaller. */
  .tile { --zoom: var(--text-scale, 1); --high: 1cqh; --wide: 1cqw; font-size: calc(1em / var(--text-scale, 1) * var(--zoom)); --row: 0px; --tap: max(2em, var(--row)); height: 100%; box-sizing: border-box; padding: .35em .5em; overflow: hidden; display: grid; grid-template: "head" auto "list" minmax(0, 1fr) "more" auto "problem" auto / minmax(0, 1fr); cursor: pointer; }
  @media (pointer: coarse) { .tile { font-size: max(12px, max(1em / var(--text-scale, 1), 12px) * var(--zoom)); --row: clamp(32px, var(--cell) * .55, 44px); } }
  .tile header { grid-area: head; display: flex; align-items: center; gap: .4em; }
  .open { flex: 1; min-width: 0; min-height: var(--tap); padding: 0 .4em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .plus { width: var(--tap); height: var(--tap); flex: none; display: grid; place-items: center; border-radius: .6em; background: var(--field); }
  .tile .list { grid-area: list; column-gap: 1em; overflow: hidden; }
  .tile li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; break-inside: avoid; line-height: 1.25; padding: calc(var(--air) / 2) 0; }
  .tile .check { width: max(min(1.8em, var(--cell) * .9), var(--row)); min-height: max(1.65em, var(--row)); align-self: stretch; }
  .tile .check svg { width: min(1.3em, var(--cell) * .66); height: auto; }
  .tile .words { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines); overflow: hidden; margin: .15em 0; }
  .tile .strict .word { overflow-wrap: normal; }
  .tile li > svg { width: min(1em, var(--cell) * .5); height: auto; margin: 0 .35em; }
  .more { grid-area: more; white-space: nowrap; color: var(--dim); font-weight: 600; }
  .tile .problem { grid-area: problem; }
  .tile .problem, .tile .more { padding: .1em .45em; }
  .tile .list:not(.faces) .face { display: none; }
  .last { white-space: nowrap; } 
  /* Low: the button next to the notes, and no title. */
  .low { grid-template: "list head" minmax(0, 1fr) "more head" auto "problem problem" auto / minmax(0, 1fr) auto; }
  .low .open, .low.slim header { display: none; } .low header { padding-left: .4em; }
  .low .list { align-self: center; max-height: 100%; }
  .low:has(.problem:not(:empty)) > :not(.problem) { display: none; } .low .problem { grid-area: 1 / 1 / -1 / -1; align-self: center; }

  /* One thing to say, as large as there's room for: that there's nothing here. */
  .say { grid-area: list; container-type: size; min-width: 0; }
  .say > span { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: min(4cqh, .6em); text-align: center; line-height: 1.15; }
  .say svg { width: min(40 * var(--high), 56 * var(--wide), 8em); height: auto; color: var(--accent); stroke-width: 1.5; }
  .say p { font-size: max(.95em, min(14 * var(--high), 11 * var(--wide), 2.4em)); font-weight: 600; }
  .say small { display: none; margin-top: .3em; color: var(--dim); font-weight: 400; font-size: .65em; }
  @container (min-width: 16em) and (min-height: 9em) { .say small { display: block; } }
  @container (min-aspect-ratio: 5/2) {
    .say > span { flex-direction: row; gap: min(3cqw, 1.2em); text-align: left; }
    .say svg { width: min(64 * var(--high), 20 * var(--wide), 8em); }
    .say p { font-size: max(1em, min(36 * var(--high), 6 * var(--wide), 2.4em)); }
  }

  /* Sized in cells, like the tiles: 1em is 0.3 of one, and the top row is one cell. Only fingers need more.
     Only the notes scroll, so the top needs nothing behind it: the page may be glass. */
  .page { --tap: 2.2em; container-type: inline-size; height: 100%; display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); }
  @media (pointer: coarse) { .page { font-size: max(1em, 16px); --tap: max(2.2em, 44px); } }
  .head { padding: .55em .9em; display: grid; gap: .4em; }
  .page .scroll { overflow-y: auto; overscroll-behavior: contain; padding: 0 .9em 1.2em; }
  .top { display: grid; grid-template: "back title" "form form" / auto minmax(0, 1fr); align-items: center; gap: .5em; }
  h1 { font-size: 1.25em; line-height: 1.2; padding: 0 .3em; white-space: nowrap; }
  form { grid-area: form; display: flex; gap: .5em; align-items: end; }
  @container (min-width: 36em) { .top { grid-template: "back title form" / auto auto minmax(0, 1fr); } form { margin-left: .4em; } .top.fixing { align-items: end; } }
  /* On a phone, changing a note has more buttons than there's room for beside the words. */
  @container (max-width: 24em) { form.fixing { flex-wrap: wrap; justify-content: end; } .fixing textarea { flex: 1 0 100%; } }
  textarea { flex: 1; min-width: 0; box-sizing: border-box; min-height: var(--tap); max-height: 8em; field-sizing: content; resize: none; line-height: 1.3; padding: calc((var(--tap) - 1.3em) / 2 - 2px) .7em; border: 2px solid var(--line); border-radius: .6em; background: var(--field); }
  ::placeholder { color: var(--dim); opacity: 1; }
  .btn { min-width: var(--tap); min-height: var(--tap); padding: .3em .9em; border-radius: .6em; background: var(--field); font-weight: 600; display: flex; align-items: center; justify-content: center; gap: .4em; }
  .btn.main { background: var(--accent); color: var(--on-accent); }
  .btn.square { padding: 0; }
  .page .list { columns: 16em; column-gap: 1.6em; }
  .page li { display: flex; align-items: stretch; break-inside: avoid; border-bottom: 1px solid var(--line); }
  .page li.now { background: var(--field); border-radius: .5em; }
  .page li > button { min-width: var(--tap); min-height: 2.8em; display: grid; place-items: center; }
  .page li > .edit { min-width: 1.8em; }
  @container (max-width: 24em) { .page li > .edit { min-width: 32px; } }
  .page li p { flex: 1; min-width: 0; align-content: center; padding: .35em .3em; font-size: 1.1em; line-height: 1.3; }
  .page li .change { cursor: pointer; }
  .page button.face { position: relative; } .page button.face::after { content: ""; position: absolute; inset: -.8em; }
  .edit, .pin, .bin, .adder { color: var(--dim); } .edit svg { width: 1em; height: 1em; }
  .page .none { padding: 2em .3em; text-align: center; color: var(--dim); }
  h2 { font-size: 1em; margin: 1.4em .3em .3em; } h2 small { font-size: .9em; font-weight: 400; color: var(--dim); margin-left: .5em; }
`;

const ICONS = {
  open: '<circle cx="12" cy="12" r="8.5"/>',
  ticked: '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.7 2.7 5-5.4"/>',
  pin: '<path d="M8.5 4h7M10 4v5.5L7 14h10l-3-4.5V4"/><path d="M12 14v6.5"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  paper: '<path d="M5 4.5h14V14l-5.5 5.5H5zM19 14h-5.5v5.5M8.5 9h7M8.5 12.5h4"/>',
  back: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  person: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>',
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

/** The face of whoever added it, if there is one. A family of one has none: it would be the same on every note. */
const faceOf = (frame, { by }) => (by && (frame.example || frame.people().length > 1) && frame.face(by)) || null;

/** Puts a note's words in `el`, with the face after them. The last word goes along when the face needs a new line. */
function signed(el, note, face) {
  if (!face) {
    el.append(note.text);
    return el;
  }
  face.classList.add("face");
  const last = /(?<!\S)\S{1,15}$/.exec(note.text)?.[0] ?? "";
  const before = note.text.slice(0, note.text.length - last.length);
  el.append(before, make("span", { className: "last" }, last, face));
  return el;
}

const example = () => {
  const open = ["Dentist forms are on the counter", "Call the plumber", "Library books are due on Friday", "Parcel for next door in the hall"];
  const people = [{ name: "Sam", color: "#b4552d" }, { name: "Robin", color: "#2d6a4f" }, { name: "Alex", color: "#5b4b9a" }];
  return {
    rev: 1,
    open: open.map((text, i) => ({ id: `${i}`, text, pinned: i === 0, at: 9 - i, done: null, by: people[i] ?? null })),
    done: [{ id: "9", text: "Buy a birthday card", pinned: false, at: 1, done: 1, by: people[1] }],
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

  /** Does one thing, and says so if it didn't work. Gives the server's answer, or null. */
  const send = async (path, body) => {
    if (frame.example) return null;
    sending++;
    try {
      const state = await frame.call(path, body);
      if (state.rev >= newest.rev) newest = state;
      tell("");
      return state;
    } catch (e) {
      tell(e.message);
      return null;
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
    /** Whether something was ticked here a moment ago. */
    ticking: () => leaving.size > 0,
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

/** More than any tile has room for. */
const MOST_ROWS = 60;

/**
 * Picks the first look that everything fits in, in as few columns as it takes. If there's none, a `last` one, in the
 * columns that show the most. `fits(look, columns, shown, strict)` tries one. Strict is without breaking a word in two,
 * which happens only where even one column is too narrow for it.
 */
export function choose(count, looks, most, fits) {
  const ways = [...Array.from({ length: most }, (_, i) => ({ columns: i + 1, strict: true })), { columns: 1, strict: false }];
  for (const strict of [true, false])
    for (const look of looks)
      for (const way of ways) if (!look.last && way.strict === strict && fits(look, way.columns, count, strict)) return { look, ...way, shown: count };
  let best = { shown: 0 };
  for (const look of looks.filter((look) => look.last))
    for (const way of ways) {
      let [shown, high] = [0, count - 1];
      while (shown < high) {
        const half = Math.ceil((shown + high) / 2);
        if (fits(look, way.columns, half, way.strict)) shown = half;
        else high = half - 1;
      }
      if (shown > best.shown) best = { look, ...way, shown };
    }
  return best.shown ? best : { look: { ...looks.at(-1), lines: 1 }, columns: 1, strict: false, shown: 1, forced: true };
}

/**
 * How large to make everything, next to 100 percent: what someone chose, or the largest below it that fits. Smaller always
 * fits. It goes down in steps of five hundredths, so choosing more never gives less.
 */
export function zoomFor(chosen, fits) {
  let percent = Math.round(chosen * 100);
  while (!fits(percent / 100) && percent > 100) percent = Math.max(100, percent - 5);
  return percent / 100;
}

/**
 * The looks with letters like in `look`, the one that was best at 100 percent: with everything in them, and then with less.
 * Notes that were whole there aren't cut to make them larger. `shrink` is for letters that get smaller than 1em, which is
 * never too small to read.
 */
export function alike(looks, look, shrink = 1) {
  const same = looks.filter((l) => l.size === look.size && !l.last && (!l.lines || look.lines));
  const less = (look.lines ? [undefined, 3, 2] : [undefined]).map((lines) => ({ size: look.size, lines, last: true }));
  return [...same, { ...look, last: false }, ...less].map((l) => ({ ...l, size: Math.max(l.size * shrink, Math.min(l.size, 1)) }));
}

/**
 * Lays out the notes, and says how many of the `total` there's no room for. Gives what `choose` chose, and if it `fitted`.
 * With `whole`, no word may break in two.
 */
function fit(list, more, total, looks, most, whole) {
  const rows = [...list.children];
  // Very long words may break at any size, or one of them would make all the others small.
  const words = [...list.querySelectorAll(".words")].filter((el) => !/\S{18}/.test(el.textContent));
  for (const el of words) el.classList.add("word");
  const room = list.parentElement.clientHeight / parseFloat(getComputedStyle(list.parentElement).fontSize);
  const lay = (look, columns, shown, strict) => {
    list.style.fontSize = `${look.size}em`;
    list.style.columnCount = columns;
    list.style.setProperty("--lines", look.lines ?? 99);
    list.classList.toggle("strict", strict);
    rows.forEach((row, i) => { row.hidden = i >= shown; });
    more.hidden = shown === total;
    more.textContent = `and ${total - shown} more`;
  };
  const fits = (look, columns, shown, strict) => {
    if (shown === rows.length && shown < total) return false;
    if (whole && !strict) return false;
    if (shown * look.size * 1.25 > room * columns) return false; // never, so don't try
    lay(look, columns, shown, strict);
    return inside(list) && !(strict && words.some((el) => el.scrollWidth > el.clientWidth + 1));
  };
  list.style.setProperty("--air", "0em");
  const best = choose(rows.length, looks, most, fits);
  let fitted = false;
  // What's left over goes between the rows.
  for (const air of [0.8, 0.6, 0.4, 0.2, 0]) {
    list.style.setProperty("--air", `${air}em`);
    if ((fitted = fits(best.look, best.columns, best.shown, best.strict))) break;
  }
  lay(best.look, best.columns, best.shown, best.strict);
  return { ...best, fitted: fitted && !best.forced };
}
const inside = (box) => box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth + 1;

/**
 * How the notes can look, best first: the size of the letters in em, and how many lines of each to show. One short note is
 * as large as a real one. With several, a long one is cut before it makes all the others small. The page has all of it.
 */
export function looksFor({ cols, rows }, count) {
  const side = Math.min(cols, rows);
  const largest = count === 1 ? Math.min(5, Math.max(3, rows)) : count < 4 ? Math.min(3.2, Math.max(2.2, side * 0.35)) : Math.min(2.6, Math.max(2, side * 0.22));
  const sizes = [1];
  while (sizes[0] * 1.08 < largest) sizes.unshift(sizes[0] * 1.08);
  const large = sizes.filter((size) => size >= 1.3).map((size) => ({ size }));
  const small = sizes.filter((size) => size < 1.3).map((size) => ({ size }));
  const cut = (looks, ...lines) => lines.flatMap((most) => looks.map((look) => ({ ...look, lines: most })));
  return [
    ...large, ...(count > 1 ? cut(large.filter((look) => look.size < 1.6), 8, 6, 5, 4) : []),
    ...small, ...(count > 1 ? cut(small, 8, 6, 4, 3, 2) : cut(small.slice(-1), ...Array.from({ length: 23 }, (_, i) => 24 - i))),
    ...[3, 2].map((lines) => ({ size: 1, lines, last: true })),
  ];
}

function tile(el, frame) {
  const { cols, rows } = frame;
  const count = make("span", { className: "count" });
  const list = make("ul", { className: "list" });
  const more = make("p", { className: "more", hidden: true });
  const say = make("button", { className: "say", hidden: true }, make("span", {}, icon("paper"), make("p", {}, "No notes", make("small", {}, "Tap to write one"))));
  const problem = make("p", { className: "problem", role: "alert" });
  const title = make("button", { className: "open", "aria-label": "Notes. Open" }, "Notes", count);
  const header = make("header", {},
    title,
    make("button", { className: "plus", "aria-label": "Add a note", onclick: (e) => { e.stopPropagation(); frame.openFull({ add: true }); } }, icon("plus")));
  header.style.fontSize = `${cols < 4 || rows < 4 ? 1 : Math.min(1.6, Math.max(1.1, Math.min(cols, rows) * 0.17))}em`;
  const box = make("div", { className: `tile${rows < 3 ? " low" : ""}${cols < 4 ? " slim" : ""}`, onclick: () => frame.openFull(data.notes.open.length ? null : { add: true }) },
    header, list, more, say, problem);
  el.append(box);

  /** Everything at 100 percent first. That decides how large the notes are, and then it all gets larger or smaller together. */
  const layOut = () => {
    for (const name of ["--high", "--wide"]) box.style.removeProperty(name);
    let first, em, room;
    const at = (zoom) => {
      box.style.setProperty("--zoom", zoom);
      for (const [name, most] of Object.entries(room ?? {})) box.style.setProperty(name, `${(most / 100) * zoom}px`);
      const now = parseFloat(getComputedStyle(box).fontSize);
      em ??= now;
      const done = place(zoom, zoom === 1 ? undefined : (looks) => alike(looks, first.look, em * zoom / now), first?.strict);
      first ??= done;
      return done.fitted && [box, title, more].every(inside);
    };
    at(1);
    const chosen = frame.text ?? 1;
    if (chosen === 1) return;
    const { height, width } = getComputedStyle(say);
    room = { "--high": parseFloat(height) || 0, "--wide": parseFloat(width) || 0 };
    zoomFor(chosen, at);
  };

  /** Faces come last. When not all fit, the ones that would need a line of their own go, and never one on a note that's cut. */
  const place = (zoom, pick = (looks) => looks, whole = false) => {
    const total = data.notes.open.length;
    say.hidden = total > 0;
    list.hidden = !total;
    more.hidden = true;
    if (!total) return { fitted: inside(say) };
    const fitAll = (faces) => {
      list.classList.toggle("faces", faces);
      return (best = fit(list, more, total, pick(looksFor(frame, total)), Math.max(1, Math.floor(cols / 4 / zoom)), whole));
    };
    let best;
    // A note by itself leaves room for its face, unless that would cut its words.
    if (total > 1 || fitAll(true).look.lines) fitAll(false);
    const signed = [...list.querySelectorAll(".face")].map((face) => ({ face, words: face.closest(".words") }));
    for (const s of signed) s.height = s.words.clientHeight;
    const hide = (when) => { for (const s of signed) s.face.hidden = when(s); };
    hide(() => false);
    list.classList.add("faces");
    hide(({ words }) => words.scrollHeight > words.clientHeight + 4 || words.scrollWidth > words.clientWidth + 1);
    if (!inside(list)) hide(() => false); // or this sees no overflow where a face is hidden already, and brings it back
    if (!inside(list)) hide(({ words, height }) => words.scrollHeight > height + 4 || words.scrollWidth > words.clientWidth + 1);
    if (!inside(list)) list.classList.remove("faces");
    return best;
  };

  /** What the notes were laid out for. */
  let drawn = {};
  const data = keep(frame, ({ open }) => {
    count.textContent = open.filter((n) => !n.done).length || "";
    const now = { rows: JSON.stringify([open.map((n) => [n.id, n.text, n.pinned, n.by]), frame.people()]), problem: problem.textContent };
    // While someone's ticking, only the circles change: no row moves, and none is replaced under a finger.
    if (now.problem === drawn.problem && (data.ticking() || now.rows === drawn.rows)) {
      for (const row of list.children) {
        const note = open.find((n) => n.id === row.dataset.id);
        if (!note || row.classList.contains("off") === !!note.done) continue;
        row.classList.toggle("off", !!note.done);
        const check = row.querySelector(".check");
        const focused = check.matches(":focus");
        check.replaceWith(data.check(note));
        if (focused) row.querySelector(".check").focus({ preventScroll: true });
      }
      return;
    }
    drawn = now;
    redraw(list, ...open.slice(0, MOST_ROWS).map((n) => make("li", { "data-id": n.id, className: `${n.pinned ? "pinned" : ""}${n.done ? " off" : ""}` }, data.check(n), signed(make("span", { className: "words" }), n, faceOf(frame, n)), n.pinned && cols > 4 && icon("pin"))));
    layOut();
  }, problem);

  // Fonts differ in width, and may arrive after the notes.
  const again = () => requestAnimationFrame(layOut);
  frame.onTheme(again);
  document.fonts.addEventListener("loadingdone", again);
  return { start: data.start, stop: () => { data.stop(); document.fonts.removeEventListener("loadingdone", again); } };
}

// ---- the full page

/**
 * What's being written. Outside the page, because a keyboard opening can resize the screen, and then the frame draws the
 * page again. `fix` is the note being changed: its `id`, what it `was`, and the `text` so far. `at` is the last key press.
 */
const nothing = () => ({ text: "", pinned: false, fix: null, at: Date.now() });
let writing = nothing();
/** After this long it's someone else at the wall, who shouldn't find half a note. */
const FORGET_MS = 10 * 60_000;
let saving = false;
/** Draws the form of the page that's there now, also after a save that began before the page was drawn again. */
let drawForm = () => {};

function page(el, frame) {
  if (Date.now() - writing.at > FORGET_MS) writing = nothing();
  const count = make("span", { className: "count" });
  const problem = make("p", { className: "problem", role: "alert" });
  const lists = make("div", { className: "scroll" });
  const field = make("textarea", { rows: 1, maxLength: 300, autocomplete: "off", enterKeyHint: "done" });
  const pin = make("button", { className: "btn square pin", type: "button" }, icon("pin"));
  const adder = make("button", { className: "btn square adder", type: "button" });
  const save = make("button", { className: "btn main" });
  const cancel = make("button", { className: "btn", type: "button" }, "Cancel");

  const find = (id) => [...data.notes.open, ...data.notes.done].find((n) => n.id === id);
  const whose = ({ by }) => `Added by ${frame.people().find((p) => p.id === by)?.name ?? "nobody"}. Change`;
  /** Puts another face on a note. Closing the question changes nothing. */
  const repick = async (note) => {
    const by = await frame.pick("Who added this?");
    if (by !== undefined && by !== note.by) await data.send("by", { id: note.id, by });
  };

  /** One form at the top, for a new note or to change one. The lists below can then change without taking it away. */
  drawForm = () => {
    const { fix } = writing;
    field.value = fix ? fix.text : writing.text;
    field.placeholder = "Write a note…";
    field.setAttribute("aria-label", fix ? "Change the note" : "Write a note");
    pin.hidden = !!fix;
    pin.setAttribute("aria-pressed", String(writing.pinned));
    pin.setAttribute("aria-label", "Pin it to the top");
    save.textContent = fix ? "Save" : "Add";
    cancel.hidden = !fix;
    form.classList.toggle("fixing", !!fix);
    save.disabled = saving;
    drawAdder();
  };
  /** Who added the note that's being changed: here, because one that has nobody has no face to press. */
  const drawAdder = () => {
    const note = writing.fix && find(writing.fix.id);
    adder.hidden = !note || frame.people().length < 2;
    if (adder.hidden) return;
    adder.replaceChildren(faceOf(frame, note) ?? icon("person"));
    adder.setAttribute("aria-label", whose(note));
    adder.onclick = () => repick(note);
  };
  const change = (note) => {
    writing.fix = note && { id: note.id, was: note.text, text: note.text };
    writing.at = Date.now();
    data.tell("");
    drawForm();
    draw(data.notes);
    if (note) field.focus();
  };
  field.oninput = () => {
    (writing.fix ?? writing).text = field.value;
    writing.at = Date.now();
  };
  pin.onclick = () => { writing.pinned = !writing.pinned; drawForm(); field.focus(); };
  cancel.onclick = () => change(null);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const { fix, pinned } = writing;
    const text = field.value;
    if (!text.trim()) return field.focus();
    saving = true;
    drawForm();
    // Told once that someone else changed it, saving again means it.
    const was = fix?.told ? find(fix.id)?.text : fix?.was;
    const saved = await (fix ? data.send("text", { id: fix.id, text, was }) : data.send("add", { text, pinned }));
    saving = false;
    if (fix) {
      if (!saved) fix.told = true;
      else if (writing.fix === fix) writing.fix = null;
      // Unless they were already writing the next one.
    } else if (saved && writing.text === text) Object.assign(writing, { text: "", pinned: false });
    drawForm();
    draw(data.notes);
    if (fix || !saved) return;
    lists.scrollTop = 0;
    field.focus();
    // The note is on the wall already, so it doesn't matter how long an answer takes.
    const who = saved.added && (await frame.who());
    if (who) await data.send("by", { id: saved.added, by: who.id });
  };
  const form = make("form", {
    onsubmit: submit,
    onkeydown: (e) => {
      if (e.key === "Enter" && e.target === field && !e.isComposing) submit(e);
      if (e.key === "Escape" && writing.fix) change(null);
    },
  }, field, pin, adder, cancel, save);

  const row = (n, bin) => {
    const face = faceOf(frame, n);
    const words = signed(make("p", { className: `words${n.done ? "" : " change"}`, onclick: () => { if (!n.done) change(n); } }), n,
      face && make("button", { "aria-label": whose(n), onclick: (e) => { e.stopPropagation(); repick(n); } }, face));
    return make("li", { "data-id": n.id, className: `${n.pinned ? "pinned" : ""}${n.done ? " off" : ""}${writing.fix?.id === n.id ? " now" : ""}` }, data.check(n), words, ...(n.done
      ? [bin && make("button", { className: "bin", "aria-label": `Delete: ${n.text}`, onclick: () => data.send("delete", { id: n.id }) }, icon("bin"))]
      : [
        make("button", { className: "edit", "aria-label": `Change: ${n.text}`, onclick: () => change(n) }, icon("edit")),
        make("button", { className: "pin", "aria-pressed": String(n.pinned), "aria-label": `Pin to the top: ${n.text}`, onclick: () => data.send("pin", { id: n.id, pinned: !n.pinned }) }, icon("pin")),
      ]));
  };
  function draw({ open, done }) {
    count.textContent = open.filter((n) => !n.done).length || "";
    redraw(lists,
      open.length ? make("ul", { className: "list" }, ...open.map((n) => row(n, false))) : make("p", { className: "none" }, "No notes. Write one above."),
      done.length > 0 && make("h2", {}, "Done", make("small", {}, "Kept for a week. Tap the circle to bring one back.")),
      done.length > 0 && make("ul", { className: "list" }, ...done.map((n) => row(n, true))));
    drawAdder();
  }
  const data = keep(frame, draw, problem);

  el.append(make("div", { className: "page" },
    make("div", { className: "head" },
      make("div", { className: "top" }, make("button", { className: "btn square", "aria-label": "Back", onclick: () => frame.close() }, icon("back")), make("h1", {}, "Notes", count), form),
      problem),
    lists));
  drawForm();
  if (frame.opened?.add || writing.text || writing.fix) field.focus();
  return data;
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
