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

  /* The tile. How a list looks is further down, the same as in Chores and Groceries. --zoom is how large someone wants the letters. */
  .tile .part:first-child { grid-template-rows: auto minmax(0, 1fr) auto; } .tile.low .part { grid-template-rows: minmax(0, 1fr); }
  .plus { width: var(--row); height: var(--row); font-size: var(--title); flex: none; display: grid; place-items: center; border-radius: .5em; background: var(--field); } .plus svg { width: 1.1em; height: 1.1em; }
  .open { flex: 0 1 auto; min-width: 0; align-self: stretch; display: flex; align-items: center; gap: .5em; white-space: nowrap; }
  .open .count { margin: 0; } .head .plus { margin-left: auto; } .head .more:not(:empty) + .plus { margin-left: 0; }
  .list { min-width: 0; min-height: 0; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); }
  .tile li { list-style: none; }
  /* The circle can be pressed a little to the left of it too. */
  .tile .list .columns { margin-left: calc(-1 * var(--x)); padding-left: var(--x); }
  .tile button.check { flex: none; align-self: stretch; box-sizing: content-box; width: 1.75em; margin-left: -.7em; padding-left: .7em; justify-items: start; }
  .tile .check svg { width: 1.5em; height: 1.5em; margin-left: -.13em; }
  .tile .pinned .words { font-weight: 700; } .tile .pinned > svg { width: 1em; height: 1em; margin-left: .3em; }
  .tile .list .small { font-size: var(--quiet, .83em); }
  .tile .bare .face, .tile .timeless .small { display: none; }
  .tile .done .check { flex: none; width: 1.75em; justify-items: start; } .tile .done .words { font-weight: 400; color: var(--dim); } .tile .extra .title { color: var(--dim); }
  .last { white-space: nowrap; }
  .tile .problem { padding-top: .2em; } .tile .problem:empty { display: none; }
  .low:has(.problem:not(:empty)) .part > :not(.problem) { display: none; }
  .tiny .head { display: none; } .tile.tiny .part { grid-template-rows: minmax(0, 1fr); } .tiny .list { grid-template-rows: minmax(0, 1fr) auto; } .tiny .rest { font-size: .65em; line-height: 1.2; color: var(--dim); }
  /* Nothing open, and what was done under it. */
  .tile.below.quiet { grid-template-rows: minmax(0, 1fr) auto; }

  /* One thing to say, as large as there's room for: that there's nothing here. */
  .say { container-type: size; min-width: 0; align-self: stretch; }
  .say > span { --high: calc(1cqh * var(--zoom)); --wide: calc(1cqw * var(--zoom)); height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: min(4cqh, .6em); text-align: center; line-height: 1.15; }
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
  .page > .head { padding: .55em .9em; display: grid; gap: .4em; }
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
  const ago = (days) => Date.now() - days * 86_400_000;
  return {
    rev: 1,
    open: open.map((text, i) => ({ id: `${i}`, text, pinned: i === 0, at: ago(i + 1), done: null, by: people[i] ?? null })),
    done: ["Buy a birthday card", "Swim bag is by the door", "Order new filters"].map((text, i) => ({ id: `${9 + i}`, text, pinned: false, at: ago(9), done: ago(i + 1), by: people[1] })),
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

// ---- How a list fits its tile ------------------------------------------------------------------------------------------
// The same in Chores, Groceries and Notes, so that they look like a family next to each other: change it in all three.
// The letters are as small as is easy to read from a few metres, and a list takes the columns it needs to be there whole.
// Only when there's nothing more to tell do they grow.

/** The sizes of letters, in em. An em is 0.3 of a cell. */
export const STEPS = [3.2, 2.5, 2, 1.6, 1.3, 1.15, 1, 0.9, 0.75];
/** The largest letters for so many things. Long lists stay calm. */
export const largest = (count) => (count < 2 ? 3.2 : count < 4 ? 2 : count < 7 ? 1.6 : 1.3);
/** What's in the tile, in em: the room around it, the heading, the space between columns, and a group's heading and small words next to the letters. */
const PAD = { x: 0.7, y: 0.36 }, GAP = 1.2, HEAD = 0.86, SMALL = 0.83, LINE = 1.2;

let ruler;
const widths = new Map(); // forgotten when a font arrives
/** How wide each word is, in em, in the letters of `style`. */
function wordsOf(text, { fontFamily, letterSpacing = "0", fontSize = "1" }, weight) {
  const key = [weight, fontFamily, letterSpacing, fontSize, text].join("\n");
  if (widths.has(key)) return widths.get(key);
  ruler ??= document.createElement("canvas").getContext("2d");
  ruler.font = `${weight} 100px ${fontFamily}`;
  const apart = (parseFloat(letterSpacing) || 0) / parseFloat(fontSize);
  const wide = (word) => ruler.measureText(word).width / 100 + word.length * apart;
  const words = { space: wide(" "), words: text.split(/\s+/).map((word) => ({ wide: wide(word), long: word.length > 17 })) };
  if (widths.size > 2000) widths.clear();
  widths.set(key, words);
  return words;
}

/** How wide words are on one line, in em. */
const wideOf = ({ words, space }) => words.reduce((x, w, i) => x + w.wide + (i ? space : 0), 0);

/** How many lines words take in a width, and whether an ordinary one had to be broken in two. */
export function linesOf({ words, space }, width) {
  let lines = 1, x = 0, broken = false;
  for (const { wide, long } of words) {
    if (x && x + space + wide > width) { lines++; x = 0; }
    if (wide > width) {
      const more = Math.ceil(wide / width) - 1;
      lines += more;
      x = wide - more * width;
      broken ||= !long;
    } else x += (x && space) + wide;
  }
  return { lines, broken };
}

/** Puts blocks under each other, in `count` columns at most. A heading stays with what's under it, and with `keep` a short group stays whole. */
function fill(blocks, height, count, keep) {
  const cols = [[]];
  let y = 0;
  for (const [i, b] of blocks.entries()) {
    let ahead = 0;
    if (b.head) {
      const end = blocks.findIndex((x, j) => j > i && x.head), group = blocks.slice(i + 1, end < 0 ? undefined : end).map((x) => x.high);
      const all = group.reduce((x, y) => x + y, 0);
      ahead = keep && group.length < 7 && b.high + all <= height ? all : group[0] ?? 0;
    }
    if (cols.at(-1).length && y + b.lead + b.high + ahead > height) {
      if (cols.length === count) return null;
      cols.push([]);
      y = 0;
    }
    y += b.high + (cols.at(-1).length ? b.lead : 0);
    if (y + (b.head ? ahead : 0) > height) return null;
    cols.at(-1).push(b);
  }
  return cols;
}
const highOf = (col) => col.reduce((y, b, i) => y + b.high + (i ? b.lead : 0), 0);

/**
 * One way to lay blocks out, or null when they don't fit. A block is words with `side`, the room next to them, and `small`, how wide the
 * line of small words under them is, if there is one. Columns are equally wide, or as wide as what's in them. `cut` is after how many lines
 * words stop, and `most` is how many they may have before this isn't the way.
 */
function way(blocks, { width, height, letters, least }, { count, even, keep, most = Infinity, cut = Infinity }) {
  const gap = GAP * letters, each = (width - gap * (count - 1)) / count;
  const rows = [];
  let broken = false, short = false, long = false;
  const sized = blocks.map((b) => {
    const size = letters * (b.head ? HEAD : 1);
    const found = even ? linesOf(b, each / size - b.side - 0.05) : { lines: 1 }, lines = Math.min(found.lines, cut);
    if (!b.head) rows.push(lines);
    broken ||= found.broken;
    short ||= found.lines > cut;
    long ||= found.lines > (b.head ? Math.max(most, 2) : most);
    const high = b.head ? size * (lines * 1.25 + 0.15) : Math.max(b.flat ? 0 : least, size * (lines * LINE + (b.small ? SMALL * LINE : 0) + 0.3));
    return { ...b, high, lead: b.head ? size * 0.5 : 0, size };
  });
  let cols = !long && fill(sized, height, count, keep);
  if (!cols) return null;
  // As high as each other, rather than one full and the next nearly empty.
  for (let [low, high] = [0, height]; high - low > 1;) {
    const half = (low + high) / 2, found = fill(sized, half, count, keep);
    if (found) [cols, high] = [found, half];
    else low = half;
  }
  let wide = cols.map(() => each);
  if (!even) {
    const natural = (b) => b.size * (b.side + 0.1 + Math.max(wideOf(b), (b.small || 0) * SMALL));
    wide = cols.map((col) => Math.max(...col.map(natural)));
    const left = width - gap * (cols.length - 1) - wide.reduce((a, b) => a + b, 0);
    if (left < 0) return null;
    wide = wide.map((w) => w + left / cols.length);
  }
  return { cols, widths: wide, lines: rows, broken, cut: short, stop: short ? cut : 0, letters, high: Math.max(...cols.map(highOf)), air: airOf(cols, height) };
}
/** What's left over goes between the rows, but not so much that they stop being a list. */
const airOf = (cols, height) => Math.max(0, Math.min(...cols.map((col) => { const rows = col.filter((b) => !b.head); return Math.min((height - highOf(col)) / rows.length, rows[0].high * 0.8); })));

/**
 * The best way to lay out a list in a room, which has a `width`, `height`, its `letters` and the `least` height of a row. `variants` are
 * what a row can have, best first: each gives the blocks for its first `n` rows, or null when it can't stop there. It looks for one where
 * everything's there and whole, in `whole` lines at most, then with long words cut short, and then for the one that shows the most.
 */
export function arrange({ total, variants, whole = [1, 2, 3], cut = [3, 2], columns = 1, narrow = 6.2, sparse = variants.slice(-1) }, room) {
  const gap = GAP * room.letters, most = Math.max(1, Math.min(6, total, Math.floor((room.width + gap) / (room.letters * narrow + gap))));
  const counts = Array.from({ length: most }, (_, i) => i + 1).sort((a, b) => (a < columns) - (b < columns) || (a < columns ? b - a : a - b));
  const ways = (one) => counts.flatMap((count) => (one && count > 1 ? [{ count, even: true }, { count, even: false }] : [{ count, even: true }]));
  const found = (blocks, v, how) => {
    for (const keep of blocks.some((b) => b.head) ? [true, false] : [false]) {
      const layout = way(blocks, room, { ...how, keep });
      if (layout && !(layout.broken && how.count > 1)) return { ...layout, way: v, variant: variants.indexOf(v), shown: total, total, whole: !layout.cut };
    }
  };
  for (const strict of [true, false]) for (const lines of whole) for (const v of variants) {
    const blocks = v(total);
    if (blocks) for (const how of ways(lines === 1)) {
      const layout = found(blocks, v, { ...how, most: lines });
      if (layout && !(strict && layout.broken)) return layout;
    }
  }
  for (const lines of cut) for (const v of variants) {
    const blocks = v(total);
    if (blocks) for (const how of ways(false)) { const layout = found(blocks, v, { ...how, cut: lines }); if (layout) return layout; }
  }
  let best = null;
  // Each on one line is easier to read, so more lines only when that shows a good deal more.
  for (const lines of [1, ...cut.slice(-2)]) for (const v of sparse) for (const how of ways(lines === 1)) {
    for (let n = Math.min(total - 1, Math.floor(room.height / (room.letters * 1.4) + 1) * how.count); n > (best?.shown ?? 0) * (lines > 1 && best?.one ? 1.3 : 1); n--) {
      const blocks = v(n), layout = blocks && found(blocks, v, { ...how, ...(lines === 1 ? { most: 1 } : { cut: lines }) });
      if (layout) { best = { ...layout, shown: n, whole: false, one: lines === 1 }; break; }
    }
  }
  return best;
}

/** Whether a layout has all that another has: as many rows, as much about each, and still on one line what was on one. One thing by itself may take three. */
export const asGood = (a, b) => !!a && a.shown >= b.shown && a.variant <= b.variant && a.whole >= b.whole && !(a.broken && !b.broken) && a.lines.every((n, i) => n <= (b.lines[i] > 1 || a.total < 2 ? Math.max(3, b.lines[i] + 1) : 1));
/** The layout with the largest letters that still has everything small ones have. `look` gives the one for a size. */
export function grow(look, most) {
  const small = STEPS.at(-1), least = look(small);
  if (least?.whole) for (const step of STEPS) if (step <= most) { const layout = look(step); if (asGood(layout, least)) return { ...layout, step }; }
  return least && { ...least, step: small };
}
/**
 * The layout for someone who wants letters `text` as large, 1 being the usual size. `look` gives one with everything that much larger. Smaller is
 * exactly as asked, and what comes free is for more rows. Larger shows fewer rows first, down to a third, and then stops growing.
 */
export function zoomed(text, usual, look) {
  let percent = Math.round(text * 100);
  if (percent === 100 || !usual) return usual;
  for (; percent > 100; percent -= 5) {
    const layout = look(percent / 100);
    if (layout && layout.shown >= Math.max(Math.min(usual.shown, 2), usual.shown / 3) && !(layout.broken && !usual.broken) && !(layout.cut && !usual.cut)) return layout;
  }
  return percent === 100 ? usual : look(percent / 100) ?? usual;
}

/** The size of everything in a tile, in pixels, with letters `zoom` as large as usual. */
export function measure({ cols, rows, cell }, box, zoom = 1, finger = matchMedia("(pointer: coarse)").matches) {
  const em = 0.3 * cell * zoom, low = rows < 3, high = Math.min(cols, rows);
  const row = Math.max(0.49 * cell * Math.min(1, zoom), finger ? 32 : 0), small = finger ? Math.max(13, Math.min(cell > 75 ? 13 : 15, 0.25 * cell)) : 0, title = Math.max(em * (high < 6 ? 0.95 : 1.15), small), head = Math.max(row, title * 1.25);
  const pad = { x: em * PAD.x * Math.min(1, cols / 5), y: em * PAD.y };
  const width = (box.clientWidth || (cols - 0.14) * cell) - 2 * pad.x, height = (box.clientHeight || (rows - 0.14) * cell) - 2 * pad.y;
  return {
    em, row, low, head, pad,
    /** For the styles below. */
    vars: { "--em": `${em}px`, "--row": `${row}px`, "--title": `${title}px`, "--least": `${small * 0.85}px`, "--head": `${head}px`, "--x": `${pad.x}px`, "--y": `${pad.y}px` },
    /** On a phone the smallest letters stay readable. */
    letters: (step) => Math.max(step * em, small),
    width, height, /** Under the heading. */ body: height - head - 0.1 * em,
  };
}
/** The columns of a layout, as an element. `draw` gives the one for a block. */
function columnsOf({ cols, widths, letters, air, stop, total }, draw, tag = "div") {
  const list = document.createElement("div");
  list.className = total < 4 ? "columns few" : "columns";
  list.style.fontSize = `${letters}px`;
  list.style.gridTemplateColumns = widths.map((w) => `${Math.floor(w)}px`).join(" ");
  list.style.setProperty("--air", `${air}px`);
  list.style.setProperty("--lines", stop || 99);
  for (const col of cols) {
    const e = document.createElement(tag);
    e.className = "col";
    e.append(...col.map(draw));
    list.append(e);
  }
  return list;
}
const over = (e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1;
/** Whether a heading ends in dots: less than a pixel too wide is enough for that. */
const dotted = (e) => {
  const range = document.createRange();
  range.selectNodeContents(e);
  return range.getBoundingClientRect().width > e.getBoundingClientRect().width + 0.02;
};
/** How that looks. What `way` counts with is what it is here. */
const TILE = `
  .tile { font-size: var(--em); height: 100%; box-sizing: border-box; overflow: hidden; display: grid; grid-template: minmax(0, 1fr) / minmax(0, 1fr); cursor: pointer; }
  .tile.beside { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .tile.below { grid-template-rows: auto minmax(0, 1fr); }
  .part { min-width: 0; min-height: 0; box-sizing: border-box; padding: var(--y) var(--x); display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); overflow: hidden; }
  .extra { background: color-mix(in srgb, var(--field) 55%, transparent); } .beside .extra { box-shadow: inset 1px 0 var(--line); } .below .extra { box-shadow: inset 0 1px var(--line); }
  .head { height: var(--head); margin-bottom: .1em; min-width: 0; display: flex; align-items: center; gap: .5em; white-space: nowrap; }
  .head .title { min-width: 0; overflow: hidden; text-overflow: ellipsis; text-align: left; font: 700 var(--title)/1.25 var(--font-display); }
  .head .count, .head .more { flex: none; font-size: max(.72em, var(--title) * .68, var(--least)); color: var(--dim); } .head .more, .head .right { margin-left: auto; }
  .columns { display: grid; column-gap: 1.2em; align-items: start; align-content: start; min-width: 0; min-height: 0; overflow: hidden; }
  .part:only-of-type .few { align-content: center; }
  .col { min-width: 0; }
  .item { display: flex; align-items: center; box-sizing: border-box; width: 100%; min-height: calc(var(--row) + var(--air)); }
  .text { padding: calc(.15em + var(--air) / 2) 0; }
  .item.flat { min-height: 0; }
  .group { margin: .5em 0 0; padding-bottom: .15em; font: 700 .86em/1.25 var(--font); color: var(--accent); overflow-wrap: anywhere; } .col > .group:first-child { margin-top: 0; }
  .text { flex: 1; min-width: 0; }
  .words { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines); overflow: hidden; overflow-wrap: anywhere; line-height: 1.2; font-weight: 500; }
  .small { display: block; font-size: .83em; line-height: 1.2; color: var(--dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mark { flex: none; width: 1.25em; margin-right: .5em; display: grid; place-items: center; }
  .whose { flex: none; margin-left: .45em; display: grid; } .mark .ff-face, .whose .ff-face { font-size: .833em; } .tile .ff-face > * { font-size: .95em; }
  .tile.low .part { grid-template: minmax(0, 1fr) / minmax(0, 1fr) auto; column-gap: .5em; align-items: center; }
  .low .side { display: grid; justify-items: center; gap: .2em; color: var(--dim); font-size: max(.6em, var(--least)); line-height: 1.15; text-align: center; width: min-content; }
`;
// ---- Until here it's the same in all three -----------------------------------------------------------------------------

/** When a note was written, in a few words that can't be taken for what it's about: "2 days ago", not "Wednesday". */
export function since(at, now = Date.now()) {
  const day = (time) => { const d = new Date(time); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000; };
  const lang = /^en\b/.test(navigator.language) ? navigator.language : "en", days = day(now) - day(at);
  if (days < 1) return new Date(at).toLocaleTimeString(lang, { hour: "numeric", minute: "2-digit" });
  return days === 1 ? "Yesterday" : days < 31 ? `${days} days ago` : new Date(at).toLocaleDateString(lang, { day: "numeric", month: "short" });
}

/**
 * Notes as blocks, in every way a tile can show them, best first: with when they were written and who added them. `measured` gives the
 * words of a note. The face goes along with the last word.
 */
export function waysOf(notes, { times, faces }, measured) {
  const way = (timed, signed) => Object.assign((n) => notes.slice(0, n).map((note) => {
    const words = measured(note), last = words.words.at(-1);
    return {
      ...words, words: signed && note.face ? [...words.words.slice(0, -1), { ...last, wide: last.wide + 1.5 }] : words.words,
      side: 1.75 + (note.pin ? 1.3 : 0), small: timed ? 1 : 0, note,
    };
  }), { timed, signed });
  const whose = faces ? [true, false] : [false];
  return { total: notes.length, variants: (times ? [true, false] : [false]).flatMap((t) => whose.map((f) => way(t, f))), sparse: whose.map((f) => way(false, f)) };
}

/** The largest letters that are still pleasant for so many open notes, in em, and the largest for what was done. */
export const pleasant = (count) => [3.2, 3.2, 2.6, 2.3, 2.1][count] ?? (count < 7 ? 1.9 : count < 13 ? 1.6 : 1.3);
const DONE = 1.5;

/**
 * A layout with what's left of `height` between its rows, so that it fills its room. Under large letters, when a note was written doesn't
 * grow along: `small` is the size of those words in pixels.
 */
export function seated(layout, { height, least, small }, most = 1.3) {
  const { letters } = layout, lines = [...layout.lines], quiet = Math.min(SMALL * letters, Math.max(0.58 * letters, small));
  const cols = layout.cols.map((col) => col.map((b) => Math.max(b.flat ? 0 : least, letters * (lines.shift() * LINE + 0.3) + (b.small ? quiet * LINE : 0))));
  const high = Math.max(...cols.map((col) => col.reduce((a, b) => a + b, 0)));
  const air = Math.max(0, Math.min(...cols.map((col) => Math.min((height - col.reduce((a, b) => a + b, 0)) / col.length, col[0] * most))));
  return { ...layout, high, air, quiet, full: Math.min(1, Math.max(...cols.map((col) => col.reduce((a, b) => a + b + air, 0))) / height) };
}

function tile(el, frame) {
  const { cols, rows } = frame;
  const count = make("span", { className: "count" });
  const list = make("div", { className: "list" });
  const more = make("span", { className: "more" });
  const say = make("button", { className: "say", hidden: true }, make("span", {}, icon("paper"), make("p", {}, "No notes", make("small", {}, "Tap to write one"))));
  const problem = make("p", { className: "problem", role: "alert" });
  const title = make("button", { className: "open", "aria-label": "Notes. Open" }, make("span", { className: "title" }, "Notes"), count);
  const plus = make("button", { className: "plus", "aria-label": "Add a note", onclick: (e) => { e.stopPropagation(); frame.openFull({ add: true }); } }, icon("plus"));
  // Low: the button next to the notes, and no title.
  const low = rows < 3 && cols > 3, tiny = rows < 3 && !low;
  const part = make("div", { className: "part" }, ...(low ? [list, say, make("div", { className: "side" }, plus, more)] : [make("header", { className: "head" }, title, more, plus), list, say]), problem);
  const done = make("div", { className: "part extra done" });
  const box = make("div", { className: "tile", onclick: () => frame.openFull(data.notes.open.length ? null : { add: true }) }, part);
  el.append(box);

  const wear = (place, zoom, m = measure(frame, box, zoom), split = 0.5) => {
    box.className = `tile ${place}${low ? " low" : ""}${tiny ? " tiny" : ""}`;
    box.style.setProperty("--zoom", zoom);
    box.style.gridTemplateColumns = place.startsWith("beside") ? `minmax(0, ${split}fr) minmax(0, ${1 - split}fr)` : "";
    for (const [name, value] of Object.entries(m.vars)) box.style.setProperty(name, value);
    place ? box.append(done) : done.remove();
  };
  /** The words of a note, and everything about it. */
  const words = (text, weight) => wordsOf(text, getComputedStyle(box), weight);
  const PANEL = 0.9; // the letters of what was done, next to what's open

  /** What was done this week as blocks, a line for each. */
  const doneBlocks = () => ({ total: data.notes.done.length, narrow: 10, whole: [1, 2], cut: [2], variants: [(n) => data.notes.done.slice(0, n).map((note) => ({ ...words(note.text, 400), side: 1.75, flat: true, note }))] });
  /**
   * The notes, with when they were written where there's room, and then next to them or under them what was done this week. The notes go first:
   * all of that is only there when every note is, whole.
   */
  function layOut() {
    const open = data.notes.open.slice(0, MOST_ROWS), total = data.notes.open.length, text = frame.text ?? 1, week = doneBlocks();
    const places = low || rows < 4 || cols < 4 || !week.total ? [""] : cols > 7 && rows <= cols * 1.25 ? ["beside", "below", ""] : ["below", ""];
    say.hidden = total > 0;
    list.hidden = !total;
    more.textContent = "";
    if (!total) {
      const place = week.total && places[0] && rows > 5 ? places[0] : "";
      for (let zoom = text; ; zoom -= 0.05) {
        wear(place && `${place} quiet`, zoom);
        if (place) {
          const m = measure(frame, box, zoom), width = place === "beside" ? m.width / 2 - m.pad.x : m.width;
          const height = place === "beside" ? m.body : (m.body - m.head) / 2, look = (step) => arrange(week, { width, height, letters: m.letters(step) * PANEL, least: 0 });
          const best = grow(look, DONE);
          drawDone(best && seated(best, { height, least: 0, small: 0 }));
        }
        if (zoom <= 1 || [say, title].every((e) => !over(e))) return;
      }
    }
    const notes = open.map((note) => ({ ...note, pin: note.pinned && cols > 4, face: !!faceOf(frame, note), weight: note.pinned ? 700 : 500 }));
    const what = {
      ...waysOf(notes, { times: rows > 2, faces: notes.some((n) => n.face) }, (n) => words(n.text, n.weight)), total,
      narrow: low ? 12 : 10.5,
      whole: [3, 30], cut: total > 1 ? [8, 6, 5, 4, 3, 2] : Array.from({ length: 24 }, (_, i) => 24 - i),
    };
    for (let tight = 0; tight < 6; tight++) {
      const share = 1 - tight * 0.02;
      const look = (place, a, b, zoom = 1) => {
        const m = measure(frame, box, zoom), half = place === "beside" ? m.width / 2 - m.pad.x : m.width - (low ? m.row + 0.5 * m.em : 0);
        const height = (m.low ? m.height : m.body) - problem.offsetHeight - (tiny && total > 1 ? 0.8 * m.em : 0);
        const columns = low ? Math.min(total, Math.floor(cols / 4)) : half > frame.cell * 7.5 && total > 6 ? 2 : 1;
        let layout = arrange({ ...what, columns }, { width: half * share, height: height * share, letters: m.letters(a), least: m.row });
        if (!layout || (place && !layout.whole)) return null;
        if (place) {
          const small = m.letters(b) * PANEL, free = place === "beside" ? m.body : height - layout.high - m.head - 0.1 * m.em - 2 * m.pad.y;
          const after = free > small * 3 && arrange(week, { width: half * share, height: free * share, letters: small, least: 0 });
          if (!after) return null;
          if (place === "below") { // what's left over goes to both
            layout = { ...layout, air: Math.min(layout.air, (free - after.high) / 2 / Math.max(...layout.cols.map((c) => c.length))) };
            after.air /= 2;
          }
          layout.after = after;
        }
        return { ...layout, m, zoom, place, a, b };
      };
      const least = STEPS.at(-1), cap = largest(total), better = (x, y) => asGood(x, y) && (!y.after || asGood(x.after, y.after));
      let usual = null;
      for (const place of places) {
        const first = look(place, least, least);
        if (!first) continue;
        usual = first;
        if (!first.whole) break;
        const steps = STEPS.toReversed();
        if (place) for (const step of steps) if (step <= 1.3) { const larger = look(place, Math.min(step, cap), step); if (better(larger, first)) usual = larger; }
        const from = usual;
        for (const step of steps) if (step > from.a && step <= cap && (!place || step <= from.b * 1.35)) { const larger = look(place, step, from.b); if (better(larger, first)) usual = larger; }
        break;
      }
      const again = (base) => (zoom) => look(base.place, base.a, base.b, zoom) ?? look("", base.a, base.b, zoom);
      const full = fill(usual, what, week, places, share);
      let fit = full;
      if (usual && text < 1) fit = zoomed(text, full, (zoom) => (full === usual ? null : place(full, zoom, what, week, share)) ?? again(usual)(zoom));
      // Larger letters may leave no room for some notes, but never for no larger letters than there are already.
      if (usual && text > 1) {
        const larger = fill(zoomed(text, usual, again(usual)), what, week, places, share);
        if (larger.letters > full.letters * 0.9) fit = larger;
      }
      if (!fit) return;
      wear(fit.place, fit.zoom, fit.m, fit.split);
      box.style.setProperty("--quiet", fit.quiet ? `${fit.quiet}px` : "");
      if (fit.after) drawDone(fit.after);
      list.classList.toggle("bare", !fit.way.signed);
      list.classList.toggle("timeless", !fit.way.timed);
      redraw(list, columnsOf(fit, (b) => drawNote(data.notes.open.find((n) => n.id === b.note.id) ?? b.note), "ul"));
      const left = total - fit.shown;
      if (tiny && left) list.append(make("p", { className: "rest" }, `and ${left} more`));
      more.textContent = left ? (low ? `${left} more` : `and ${left} more`) : "";
      // In a narrow tile, or with large letters, there's no room for all of the heading.
      for (const shorter of [() => { if (left) more.textContent = `${left} more`; }, () => { if (left) more.textContent = `+${left}`; }, () => { title.firstChild.textContent = ""; }]) { if (!fit.m.low && (over(part.firstChild) || over(title) || dotted(title.firstChild))) shorter(); }
      if (![list.firstChild, done.querySelector(".columns")].some((e) => e?.isConnected && over(e))) return;
    }
  }
  /** What was laid out, in letters as large as `a` for the notes and `b` for what was done, sharing the tile by `split`, or null when that doesn't fit. */
  function place({ place, split, columns, a, b, most = [1, 2, 3], parts = 0, beside = place === "beside" }, zoom, what, week, share, good = (x) => x.whole) {
    const m = measure(frame, box, zoom), side = beside, all = m.width + 2 * m.pad.x;
    const width = (side ? all * split - 2 * m.pad.x : m.width - (low ? m.row + 0.5 * m.em : 0)) * share;
    const height = ((m.low ? m.height : m.body) - problem.offsetHeight) * share, seat = { least: m.row, small: 0.85 * m.em };
    const open = arrange({ ...what, columns, whole: most, cut: [], sparse: [] }, { width, height: height * 1.3, letters: m.letters(a), least: m.row });
    if (!open || !good(open)) return null;
    const own = seated(open, { ...seat, height });
    if (own.high > height) return null;
    const found = { m, zoom, place, split, columns, a, b, most, parts };
    if (!place) return { ...own, ...found, ink: own.high / height };
    const room = side ? height : height - own.high - m.head - 0.1 * m.em - 2 * m.pad.y, letters = m.letters(b) * PANEL;
    const done = room > letters * 2 && arrange({ ...week, columns: parts || 1 }, { width: side ? (all * (1 - split) - 2 * m.pad.x) * share : width, height: room, letters, least: 0 });
    if (!done) return null;
    if (side) { const after = seated(done, { height: room, least: 0, small: 0 }); return { ...own, ...found, after, ink: own.high / height, full: own.full * 0.7 + after.full * 0.3 }; }
    // Under each other they share what's left over, by how large they are.
    const count = (x) => Math.max(...x.cols.map((c) => c.length)), rest = Math.max(0, room - done.high), ours = count(own) * own.letters;
    const top = seated(open, { ...seat, height: own.high + rest * ours / (ours + count(done) * done.letters) }), after = seated(done, { height: done.high + rest - top.air * count(own), least: 0, small: 0 });
    return { ...top, ...found, after, ink: (height - rest) / height, full: 1 - Math.max(0, rest - top.air * count(own) - after.air * count(done)) / height };
  }
  /**
   * That layout, made to fill the tile when everything there is to tell is in it: in every way to share the tile, with letters and rows as large
   * as is pleasant. A note that fits on one line stays on one. With much of
   * the tile empty it may take a second, and a long one more, but only for letters that are a good third larger.
   */
  function fill(usual, what, week, places, share) {
    if (!usual?.whole || tiny) return usual;
    const { zoom } = usual, count = usual.total, enough = { ...what, variants: what.variants.slice(0, usual.variant + 1) };
    const sizes = (most, least) => [...Array.from({ length: 32 }, (_, i) => most / 1.05 ** i).filter((x) => x > least), least].concat(least < usual.a && usual.a < most ? [usual.a] : []).sort((x, y) => y - x);
    const score = (x) => Math.log(x.a) + 0.9 * Math.log(x.full) + (x.after ? 0.3 * Math.log(x.b) : 0);
    const kept = (x) => x?.after.shown >= usual.after.shown && x.after.lines.every((n, i) => n <= usual.after.lines[i]);
    /** The first that fits of sizes that get smaller. */
    const first = (list, look) => {
      let found = null;
      for (let [low, high] = [0, list.length]; low < high;) {
        const half = (low + high) >> 1, x = look(list[half]);
        if (x) [found, high] = [x, half];
        else low = half + 1;
      }
      return found;
    };
    const best = (most, good) => {
      let best = null;
      const consider = (x) => { if (x && (!best || score(x) > score(best))) best = x; };
      for (const where of usual.place ? places.filter(Boolean) : [""]) for (const split of where === "beside" ? [0.5, 0.56, 0.62, 0.68] : [1]) for (const columns of [1, 2, 3].filter((n) => n <= Math.min(count, cols / 4))) {
        const look = (a, more) => place({ place: "", split: where === "beside" ? split : 1, columns, a, most, ...more }, zoom, enough, week, share, good);
        const alone = first(sizes(pleasant(count), 0.75), (a) => look(a, { beside: where === "beside" }));
        if (!where || !alone) { consider(alone); continue; }
        // Next to each other, neither takes room from the other. Under each other, smaller notes leave more for what was done.
        for (const a of where === "beside" ? [alone.a] : sizes(alone.a, 0.75).filter((_, i) => !(i % 2))) for (const parts of where === "below" ? [1, 2, 3].filter((n) => n <= cols / 4) : [1]) {
          consider(first(sizes(Math.min(DONE, Math.max(usual.b, a * 0.85)), 0.75), (b) => { const x = look(a, { place: where, b, parts }); return kept(x) ? x : null; }));
        }
      }
      return best;
    };
    // Never in smaller letters, unless that puts all of them on one line.
    const large = (x) => asGood(x, usual) && x.letters >= usual.letters - 0.01, wrapped = zoom <= 1 && usual.lines.some((n) => n > 1);
    const same = (count > 1 && best([1], wrapped ? (x) => asGood(x, usual) : large)) || best([1, 2, 3], large) || usual;
    if (count > 6 || same.ink > 0.7) return same;
    const taller = best([2, 30], (x) => x.shown >= usual.shown && x.variant <= usual.variant && x.broken <= usual.broken && x.lines.every((n, i) => n <= Math.max(2, usual.lines[i] * 1.7)));
    return taller?.a >= same.a * 1.35 ? taller : same;
  }
  const drawNote = (n) => make("li", { "data-id": n.id, className: `item${n.pinned ? " pinned" : ""}${n.done ? " off" : ""}` }, data.check(n),
    make("span", { className: "text" }, signed(make("span", { className: "words" }), n, faceOf(frame, n)), make("span", { className: "small" }, since(n.at))), n.pinned && cols > 4 && icon("pin"));
  const drawDone = (layout) => {
    const left = data.notes.done.length - (layout?.shown ?? 0);
    done.replaceChildren(make("div", { className: "head" }, make("b", { className: "title" }, "Done this week"), left > 0 && make("span", { className: "more" }, `and ${left} more`)),
      ...(layout ? [columnsOf(layout, (b) => make("div", { className: "item flat" }, make("span", { className: "check" }, icon("ticked")), make("span", { className: "text" }, make("span", { className: "words" }, b.note.text))))] : []));
    const head = done.firstChild;
    if (over(head) && left > 0) head.lastChild.textContent = `+${left}`;
  };

  /** What the notes were laid out for. */
  let drawn = {};
  const data = keep(frame, ({ open, done }) => {
    count.textContent = open.filter((n) => !n.done).length || "";
    const now = { rows: JSON.stringify([open.map((n) => [n.id, n.text, n.pinned, n.by]), done.map((n) => n.id), frame.people(), new Date().toDateString()]), problem: problem.textContent };
    // While someone's ticking, only the circles change: no row moves, and none is replaced under a finger.
    if (now.problem === drawn.problem && (data.ticking() || now.rows === drawn.rows)) {
      for (const row of list.querySelectorAll("li")) {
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
    layOut();
  }, problem);

  // Fonts differ in width, and may arrive after the notes.
  const again = () => requestAnimationFrame(() => { widths.clear(); layOut(); });
  frame.onTheme(again);
  document.fonts.addEventListener("loadingdone", again);
  // "Yesterday" is two days ago after midnight.
  let day = new Date().toDateString();
  const clock = setInterval(() => {
    if (day === new Date().toDateString() || data.ticking()) return;
    day = new Date().toDateString();
    layOut();
  }, 60_000);
  return { start: data.start, stop: () => { data.stop(); clearInterval(clock); document.fonts.removeEventListener("loadingdone", again); } };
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
  el.append(make("style", { textContent: frame.view === "page" ? css : TILE + css }));
  const { start, stop } = (frame.view === "page" ? page : tile)(el, frame);
  try {
    await start();
  } catch (e) {
    stop();
    throw e;
  }
  return stop;
}
