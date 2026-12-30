<div align="center">

<img src="icons/icon-192.png" width="96" alt="">

# Folio

**Your PDFs, EPUBs and texts as a shelf of real books, to be read in the browser.**

[![Live demo](https://img.shields.io/badge/live-demo-1f4a3d)](https://ailuckly.github.io/folio/)
[![Three.js r170](https://img.shields.io/badge/three.js-r170-22324f)](https://threejs.org)
[![No build step](https://img.shields.io/badge/build-none-c0792a)](#development)
[![Works offline](https://img.shields.io/badge/works-offline-571f30)](#your-books-stay-with-you)
[![License: GPL v3](https://img.shields.io/badge/license-GPL--3.0-4a4a55)](LICENSE)
[![Pull requests welcome](https://img.shields.io/badge/PRs-welcome-5f6b3a)](#contributing)

[Try it](https://ailuckly.github.io/folio/) · [Download](https://github.com/ailuckly/folio/releases/latest) · [Features](#features) · [Getting started](#getting-started) · [Development](#development) · [Contributing](#contributing) · [简体中文](README.zh-CN.md)

</div>

![A shelf of clothbound books on an oak plank, one of them facing you](docs/shelf.jpg)

Folio turns the files you already have into books you can take off a shelf, open and leaf through. It runs in the browser, with nothing to install, or as an app for Windows, macOS, Linux and Android. There is no account, and your books stay on your device.

## Features

### Pages that behave like paper

![A page is taken by its corner, bends, and falls on the other side](docs/turn.webp)

Take a page by its corner and peel it as slowly as you like, or stop it in mid-air. The paper bends, its shadow follows, and the print on the other side shines through.

### Notes in the margin

![Highlighted lines and an open sticky note](docs/read.jpg)

- Pen, pencil, highlighters and an eraser, with pressure if your pen has it
- Notes from the keyboard: with the pen in hand, tap the paper and type, and it is written in handwriting. Drag the words to move them
- Highlighters that keep to the lines of text; tap a highlight to change its colour, copy it or remove it
- Sticky notes, and bookmarks with names and colours
- Export to PDF with your marks in it

### Plain text, properly typeset

![Four styles: Gutenberg, typescript, Song print and gold on indigo](docs/styles.jpg)

EPUB, TXT and Markdown become a book with a title page, contents, running heads and footnotes. There are 7 everyday styles and 12 historical ones, offered according to the book's language and age. Plays and poems keep their speakers, verse lines and line numbers. Chinese novels in TXT get a contents list of their volumes and chapters, and the title and author are read from the first lines. A Chinese text can be a Song woodblock print, gold on indigo paper or a 1930s Shanghai edition, in columns and read from the right.

### A catalogue of free books

Search Project Gutenberg, the Internet Archive, Standard Ebooks, Wikisource, Perseus and three more libraries from **＋ → Catalogue**. The book you choose goes straight onto the shelf.

You can add **libraries of your own** beside them, there or in the settings: the OPDS address of Calibre, Calibre-Web, Kavita or Komga, a repository on GitHub, or a folder on a web server. The website can only read libraries that allow it, as GitHub does. The apps, from version 1.1, read them all, including one on a computer at home.

### A room to read in

![A page turning by the light of an oil lamp](docs/night.jpg)

Read by a candle, an oil lamp, a banker's lamp, a fire, a sunny window or a rainy one. Change the wall and the shelf, and each book's cloth or leather, colour and paper, or give it a cover picture of your own.

### And the rest

- **Search** your titles, or the words inside a book
- **Right-to-left books** open and turn the right way: Arabic, Hebrew, and Chinese or Japanese set in columns
- **Turn the whole book round** for maps and tables printed sideways
- **Arrange the shelf** by author, letter, reading status or shelves of your own
- **Undo** when you have removed a book by mistake
- **English and Chinese** interface

## Getting started

1. Open **[ailuckly.github.io/folio](https://ailuckly.github.io/folio/)**. The first visit takes a few seconds to load.
2. Drop your books on the page, or press **＋** at the top right.
3. Click a book to open it. Swipe, click near the edge, or pull a corner to turn the page.

| Format | How it is shown |
| --- | --- |
| PDF | Shown as it is. Scans can be searched only if they went through text recognition. |
| EPUB | Typeset as a book. Files with DRM can't be opened. |
| TXT, Markdown | Typeset as a book. Chinese texts may be in UTF-8, GBK or Big5. |
| XML (TEI) | Typeset as a book. This is the format scholars keep their editions in, such as the Perseus library's. |

<details>
<summary><b>Keyboard shortcuts</b></summary>

<br>

On Windows and Linux, use `Ctrl` for `⌘`.

| Key | Action |
| --- | --- |
| `←` `→` | Turn the page, or go to the next book on the shelf |
| `Enter` / `Esc` | Open / close |
| `Home` / `End` | Beginning / end of the open book |
| `⌘O` | Add books, on the shelf |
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

## Apps

[Download the latest version](https://github.com/ailuckly/folio/releases/latest) for Windows, macOS 13 or later, Linux, or Android 8 or later. The apps open PDF, EPUB, TXT and Markdown files straight from the file manager. On an Android tablet you can also drag books in from a window beside it.

The apps are not signed yet, so your system will warn you the first time; the release notes say what to do. An app has a library of its own. To move your books there from the browser, use **Settings → Backup**.

## Your books stay with you

Books, notes and reading positions are kept in your browser's own storage (IndexedDB). None of it is uploaded, and the app works offline after the first visit. It goes online only for the catalogue and libraries you add yourself: your search words and downloads then go to the libraries you search.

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
  catalogue.js        the free libraries; wikisource.js, ownlib.js (your own)
  ui*.js              the interface; lang.js and lang/ translate it
  type/               the typesetter: reads EPUB, TXT, Markdown and TEI, writes a PDF
desktop/              the app for Windows, macOS and Linux (Electron)
mobile/               the app for Android (Capacitor)
releases/             release notes, and how a release is made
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

**New:** a Chinese interface, sticky notes, a list of bookmarks with colours, full-screen reading, and turning the book round.

**Fixed:**

- Searching, selecting and copying Chinese and Japanese
- Chapters, titles and authors of Chinese novels in TXT
- Arabic, Hebrew, Hindi and Thai lettering on spines and covers
- Dates, decimals and English paragraphs in typeset Arabic and Hebrew
- Recognising scans and PDFs in columns that are read from right to left
- Pages turning black with some graphics drivers

Most of this has also been [offered to the original project](https://github.com/proclus381/folio/pulls?q=is%3Apr+author%3Aailuckly). Two earlier fixes, for exporting encrypted PDFs and for marks after a restored backup, are already part of it. New versions of the original are merged here; the last one is from December 27, 2026.

## Credits and licence

Folio was created by [proclus381](https://github.com/proclus381/folio) and is free software under the [GNU General Public License, version 3](LICENSE). This version has been modified by [ailuckly](https://github.com/ailuckly) since December 2026 and is under the same licence.

Third-party libraries, typefaces and catalogue data keep their own licences, listed in [COPYRIGHT](COPYRIGHT).
