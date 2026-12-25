# Notes

Short notes on the wall for [Family Frame](https://github.com/atamsingh/family-frame), like "Dentist forms are on the
counter". Anyone can add one, fix it, pin it to the top and tick it off.

## Install

In your frame, open Settings, then Modules, press Add a module and paste this:

```
atamsingh/family-frame-module-notes
```

There's nothing to set up.

## On the wall

![Every size](docs/views.png)

- **Tap the circle** when a note is dealt with. It stays for five seconds, crossed out, so you can tap again if that was a
  mistake.
- **Tap +** to write one, or anywhere else for the full page.
- Pinned notes are at the top, in bold and with a pin. Under them, the newest is first.
- The text is as big as fits. When there are too many notes for the tile, it says how many more there are.

Sizes: 6x4, 6x6, 6x2, 4x4, 4x6, 12x4 and 12x6.

## The full page

![The full page, by day and at night](docs/page.png)

- **Write** at the top. Press the pin next to it for a note that matters. A note has room for 300 characters.
- **Fix** a note by tapping its words. If someone else changed it at the same time, you're told before yours is saved.
- **Pin** or unpin with the pin on its right.
- **Done** notes are at the bottom for a week, at most 50 of them. Tap the circle to bring one back, or the bin to delete it
  now.

It goes back to the wall by itself after two minutes without a touch, or ten when a note is half written.

## Themes

Colours and fonts come from the frame's theme.

![In every theme](docs/themes.png)

## Change it

There's no build step: `views.js` draws and `server.js` keeps the notes. `node --test` checks the server half. To redo the
pictures, run this in a copy of the Family Frame repo:

```bash
npm run pictures -- ../family-frame-module-notes
```

To release a version, change `version` in `module.json`, commit, and tag the commit with the same number, like `v1.1.0`.
