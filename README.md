<div align="center">

<img src="icons/icon-192.png" width="96" alt="">

# Folio

**Your PDFs, EPUBs and texts as a shelf of real books, to be read in the browser.**

[![Live demo](https://img.shields.io/badge/live-demo-1f4a3d)](https://ailuckly.github.io/folio/)
[![Three.js r170](https://img.shields.io/badge/three.js-r170-22324f)](https://threejs.org)
[![No build step](https://img.shields.io/badge/build-none-c0792a)](#development)
[![Works offline](https://img.shields.io/badge/works-offline-571f30)](#your-books-stay-with-you)
[![Pull requests welcome](https://img.shields.io/badge/PRs-welcome-5f6b3a)](#contributing)

[Try it](https://ailuckly.github.io/folio/) · [Features](#features) · [Getting started](#getting-started) · [Development](#development) · [Contributing](#contributing) · [简体中文](README.zh-CN.md)

</div>

![A shelf of clothbound books on an oak plank, one of them facing you](docs/shelf.jpg)

Folio turns the files you already have into books you can take off a shelf, open and leaf through. It runs entirely in the browser. There is no account, nothing to install, and your books never leave your device.

> [!NOTE]
> This is a modified version of [proclus381/folio](https://github.com/proclus381/folio), which created the shelf, the page turn, the light and the typesetter. See [what this version adds](#what-this-version-adds).

## Features

### Pages that behave like paper

![A page is taken by its corner, bends, and falls on the other side](docs/turn.webp)

Take a page by its corner and peel it as slowly as you like, or stop it in mid-air. The paper bends, its shadow follows, and the print on the other side shines through.

### Notes in the margin

![Highlighted lines and an open sticky note](docs/read.jpg)

- Pen, pencil, highlighters and an eraser, with pressure if your pen has it
- Highlighters that keep to the lines of text
- Sticky notes, and bookmarks with names and colours
- Export to PDF with your marks in it

### Plain text, properly typeset

![Four styles: Gutenberg, typescript, Song print and gold on indigo](docs/styles.jpg)

EPUB, TXT and Markdown become a book with a title page, contents, running heads and footnotes. There are 6 everyday styles and 12 historical ones, offered according to the book's language. Plays and poems keep their speakers, verse lines and line numbers. A Chinese text can be a Song woodblock print, gold on indigo paper or a 1930s Shanghai edition, in columns and read from the right.

### A room to read in

![A page turning by the light of an oil lamp](docs/night.jpg)

Read by a candle, an oil lamp, a banker's lamp, a fire, a sunny window or a rainy one. Change the wall and the shelf, and each book's cloth or leather, colour and paper.

### And the rest

- **Search** your titles, or the words inside a book
- **Right-to-left books** in Arabic and Hebrew open and turn the right way
- **Turn the whole book round** for maps and tables printed sideways
- **Arrange the shelf** by author, letter, reading status or shelves of your own
- **English and Chinese** interface

## Getting started

1. Open **[ailuckly.github.io/folio](https://ailuckly.github.io/folio/)**. The first visit takes a few seconds to load.
2. Drop your books on the page, or press **＋** at the top right.
3. Click a book to open it. Swipe, click near the edge, or pull a corner to turn the page.

| Format | How it is shown |
| --- | --- |
| PDF | Shown as it is. Scans can be searched only if they went through text recognition. |
| EPUB | Typeset as a book. Files with DRM can't be opened. |
| TXT, Markdown | Typeset as a book. |
| XML (TEI) | Typeset as a book. This is the format scholars keep their editions in, such as the Perseus library's. |

<details>
<summary><b>Keyboard shortcuts</b></summary>

<br>

On Windows and Linux, use `Ctrl` for `⌘`.

| Key | Action |
| --- | --- |
| `←` `→` | Turn the page, or go to the next book on the shelf |
| `Enter` / `Esc` | Open / close |
| `⌘F` | Search |
| `⌘Z` / `⇧⌘Z` | Undo / redo |
| `H` `P` `G` `E` | Highlighter, pen, pencil, eraser |
| `B` | Bookmark |
| `N` | Sticky note |
| `R` | Back to where you were |
| `+` `−` `0` | Zoom in, out, reset |
| `T` / `⇧T` | Turn the book clockwise / anticlockwise |
| `M` | Reading glass |
| `F` | Full screen |
| `L` | Light and room |

</details>

## Your books stay with you

Books, notes and reading positions are kept in your browser's own storage (IndexedDB). The app sends nothing to a server and works offline after the first visit.

That also means nobody else has a copy. Clearing the site's data deletes your library, and nothing is synced between devices. **Settings → Backup** saves everything in one ZIP file, which you can restore on another device.

## Browser support

Folio needs WebGL 2. It is tested mainly in Chromium on macOS. Safari, Firefox and phones haven't been tested thoroughly, so [reports](https://github.com/ailuckly/folio/issues) from there are especially useful.

## Development

There are no dependencies to install and nothing to build. Any static server will do:

```bash
git clone https://github.com/ailuckly/folio.git
cd folio
python3 -m http.server 8000
```

Open `http://localhost:8000/?dev`. The `?dev` skips the offline cache, so a reload shows your changes. If you have opened that address without it before, clear its site data first.

### Architecture

Folio is plain JavaScript in ES modules. [Three.js](https://threejs.org) draws, [pdf.js](https://mozilla.github.io/pdf.js/) reads PDFs and [pdf-lib](https://pdf-lib.js.org) exports them. All three are in `vendor/`, so nothing is loaded from elsewhere.

```text
index.html            the page and its controls
sw.js                 offline cache
css/app.css           styles
js/
  main.js             start: scene, camera, input, the library's state
  shelf.js            the shelf; binding.js and stamping.js make the books on it
  reader*.js          the open book; turning.js and bend.js turn its pages
  lights.js           the lights; lightfield.js works out how they fall on a page
  ink.js              pen, pencil and highlighter; notes.js, markers.js
  library.js          import and export; store.js, backup.js
  ui*.js              the interface; lang.js and lang/ translate it
  type/               the typesetter: reads EPUB, TXT, Markdown and TEI, writes a PDF
```

### Deployment

Put the folder on any static host, such as GitHub Pages. Offline use needs HTTPS.

Before you publish a change, update `sw.js` by hand: `FILES` lists what is kept for offline use, and `VERSION` names the release. If `VERSION` stays the same, returning visitors keep seeing the old files.

## Contributing

Bug reports, ideas and pull requests are welcome.

- **Bugs:** [open an issue](https://github.com/ailuckly/folio/issues/new) with your browser, your system and the steps. A screenshot helps, and so does the kind of file, but please don't attach books you have no right to share.
- **Code:** keep a pull request to one subject. There is no automated test suite, so say what you tried and in which browser.
- **Translations:** write a list like `js/lang/zh.js` and enter it in `js/lang.js`. Anything left out is shown in English.

## What this version adds

**New:** a Chinese interface, sticky notes, named and coloured bookmarks, full-screen reading, turning the book round, and Arabic and Hebrew books read from right to left.

**Fixed:**

- Searching, selecting and copying Chinese and Japanese
- Exporting PDFs that are encrypted but need no password
- Keeping marks on their words after a backup is restored
- Arabic, Hebrew, Hindi and Thai lettering on spines and covers
- Word order, numbers and search in typeset Arabic and Hebrew
- Pages turning black with some graphics drivers

Most of this has also been [offered to the original project](https://github.com/proclus381/folio/pulls?q=is%3Apr+author%3Aailuckly).

## Credits and licence

Folio was created by [proclus381](https://github.com/proclus381/folio). The original project has no open-source licence yet ([discussion](https://github.com/proclus381/folio/issues/5)), and the copyright in its code remains with its author.

Third-party libraries and typefaces keep their own licences: see `vendor/`, `fonts/` and [`assets/type/LICENSES.txt`](assets/type/LICENSES.txt).
