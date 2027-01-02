# Notes

Short notes on the wall for [Family Frame](https://github.com/atamsingh/family-frame), like "Dentist forms are on the
counter". Anyone can add one, fix it, pin it to the top and tick it off. A little face shows who added it.

## Install

In your frame, open Settings, then Modules, press Add a module and paste this:

```
atamsingh/family-frame-module-notes
```

There's nothing to set up. For faces, add your family in Settings, under Family.

## On the wall

![Every size](docs/views.png)

- **Tap the circle** when a note is dealt with. It stays for five seconds, crossed out, so you can tap again if that was a
  mistake.
- **Tap +** to write one, or anywhere else for the full page.
- Pinned notes are at the top, in bold and with a pin. Under them, the newest is first.
- The face of whoever added a note comes after its last word, where there's room. Words always come first.
- **With more room** it says when each note was written, and then what was done this week, next to the open ones or under them.
- **Any size works**, from 3x2 to 12x12. A few notes get larger letters until the tile is well filled, and many go in columns. A long one is
  cut before others are left out. When there are too many notes for the tile, it says how many more there are. **Text size**, under Arrange the wall, makes everything on the tile smaller or larger.

## The full page

![The full page, by day and at night](docs/page.png)

The same on a phone:

![The full page on a phone, by day and at night](docs/phone.png)

- **Write** at the top. Press the pin next to it for a note that matters. A note has room for 300 characters.
- **Whose is it?** The note is on the wall first. Then, on a screen everyone shares, the frame asks who you are, once.
  Skip it and the note has no face.
- **Wrong face?** Tap it and choose someone else, or nobody. For a note without a face, tap its words and then the person
  at the top.
- **Fix** a note by tapping its words. If someone else changed it at the same time, you're told before yours is saved.
- **Pin** or unpin with the pin on its right.
- Fixing, pinning, ticking and bringing back never ask who you are, and keep the face.
- **Done** notes are at the bottom for a week, at most 50 of them. Tap the circle to bring one back, or the bin to delete it
  now.

Half a note is kept for ten minutes, also when you go back to the wall. In a family of one there are no faces.

## Ask an assistant

You can also just ask Claude, or another assistant. Connect it first, in Settings, under Assistants. Then say things
like:

- "Put a note on the wall: swim bag is by the door."
- "What notes are there?"
- "The dentist forms are done, take that note off."

It can see the notes, add one, change, pin or tick off one, and delete them. A note it adds has your face. One that's
ticked off stays under Done for a week. One that's deleted is gone, and here it doesn't have to be ticked off first.

## Themes

Colours and fonts come from the frame's theme.

![In every theme](docs/themes.png)

## Change it

There's no build step: `views.js` draws and `server.js` keeps the notes. `node --test` checks the server half, what
assistants can do, and how a tile decides what fits. To redo the pictures, run this in a copy of the Family Frame repo:

```bash
npm run pictures -- ../family-frame-module-notes
```

To release a version, change `version` in `module.json`, commit, and tag the commit with the same number, like `v1.2.0`.

## Licence

[MIT](LICENSE).
