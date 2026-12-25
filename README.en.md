<p align="right"><a href="README.md">中文</a> | English</p>

# Folio

Your PDFs, EPUBs and texts as a shelf of real books, to be read in the browser.

**[Open ailuckly.github.io/folio](https://ailuckly.github.io/folio/)**. There is nothing to install and no account. Your books stay on your device and are never uploaded.

![The shelf: clothbound books on an oak plank, one of them facing you](docs/shelf.jpg)

> This is a modified version of [proclus381/folio](https://github.com/proclus381/folio). The shelf, the page turn, the light and the typesetter are all proclus381's work. I added a Chinese interface, sticky notes, a list of bookmarks and more, and fixed some bugs: see [what is different here](#what-is-different-here).

## What it does

**Pages that turn.** The paper bends, its shadow follows, and the print on the other side shines through. Take a page by its corner and peel it slowly, or stop it in mid-air.

![A page turning by the light of an oil lamp](docs/night.jpg)

**Notes.** A pen, a pencil, highlighters and an eraser, with pressure if your pen has it. Highlighters keep to the lines of text. There are sticky notes too, and bookmarks you can name and colour. All of it can be exported as a PDF with your marks in it.

![Highlighted lines and an open sticky note](docs/read.jpg)

**Plain text, properly set.** EPUB, TXT and Markdown become a book with a title page, contents, running heads and footnotes. There are 6 everyday styles, and 14 historical ones offered according to the book's language. A Chinese text can be a Song woodblock print, gold on indigo paper or a 1930s Shanghai edition, in columns and read from the right.

![Four styles: Gutenberg, typescript, Song print, gold on indigo](docs/styles.jpg)

**A room to read in.** Read by a candle, an oil lamp, a banker's lamp, a fire, a sunny window or a rainy one. Change the wall and the shelf, and each book's cloth or leather, colour and paper.

**And also:**

- Search your titles, or the words inside a book; Chinese and Japanese are picked up word by word
- Arabic and Hebrew books are read from right to left
- `T` turns the whole book round, for maps and tables printed sideways
- Group by author, letter, reading status or shelves of your own
- Save the whole library as one ZIP file and bring it back on another device
- Works offline after the first visit, and can be installed as an app

## Getting started

1. Open the [page](https://ailuckly.github.io/folio/). The first visit takes a few seconds to load.
2. Drop your books on it, or press **＋** at the top right. It takes PDF, EPUB, TXT and Markdown.
3. Click a book to open it. Swipe, click near the edge, or pull a corner to turn the page.

The interface follows your system's language. You can choose English or Chinese in the settings.

| Key | | Key | |
| --- | --- | --- | --- |
| `←` `→` | Turn the page, or go to the next book | `⌘F` | Search |
| `Enter` / `Esc` | Open / close | `⌘Z` / `⇧⌘Z` | Undo / redo |
| `H` `P` `G` `E` | Highlighter, pen, pencil, eraser | `+` `−` `0` | Zoom |
| `B` | Bookmark | `T` / `⇧T` | Turn the book clockwise / anticlockwise |
| `N` | Sticky note | `M` | Reading glass |
| `R` | Back to where you were | `F` | Full screen |
| `L` | Light and room | | |

On Windows, use `Ctrl` for `⌘`.

## Good to know

- **Keep a backup.** Books and notes live in your browser. Clearing the site's data deletes them, and nothing is synced between devices. "Backup" in the settings saves everything in one file.
- **Scanned PDFs** that never went through text recognition are only pictures, so there is nothing to search.
- **EPUBs with DRM** can't be opened. MOBI and AZW3 aren't supported.
- I test mostly in Chromium on a Mac. Safari, Firefox and phones haven't been tested thoroughly. Please [open an issue](https://github.com/ailuckly/folio/issues) if something is wrong there.

## Run it yourself

There are no dependencies to install and nothing to build. Any static server will do:

```bash
git clone https://github.com/ailuckly/folio.git
cd folio
python3 -m http.server 8000
```

Then open `http://localhost:8000/?dev`. Opening `index.html` as a file won't work, because browsers don't load modules from local files.

`?dev` skips the offline cache, so a reload shows your changes. If you have opened that address without `?dev` before, clear its site data first.

**Deploying:** put the folder on any static host, such as GitHub Pages. Offline use needs HTTPS.

**Update `sw.js` before you publish.** `FILES` lists what is kept for offline use and `VERSION` names the release. If you change the code but not `VERSION`, returning visitors keep seeing the old version. The `tools/build-sw.mjs` named at the top of that file isn't in the original repository, so for now this is done by hand.

## Finding your way in the code

Plain JavaScript (ES modules). [Three.js](https://threejs.org) draws, [pdf.js](https://mozilla.github.io/pdf.js/) reads PDFs and [pdf-lib](https://pdf-lib.js.org) exports them. All three are in `vendor/`, and nothing outside is contacted while it runs.

| Where | What |
| --- | --- |
| `js/main.js` | Start: scene, camera, input, the library's state |
| `js/shelf.js` `js/binding.js` `js/stamping.js` | The shelf, cloth and leather, stamped titles and ornaments |
| `js/reader*.js` `js/turning.js` `js/bend.js` | The open book: view, page turns, how paper bends |
| `js/lights.js` `js/lightfield.js` | The lights, and how they fall on the page |
| `js/ink.js` `js/notes.js` `js/markers.js` | Ink, sticky notes, bookmark flags |
| `js/library.js` `js/store.js` `js/backup.js` | Import and export, IndexedDB, backups |
| `js/type/` | The typesetter: reads EPUB, TXT and Markdown, breaks lines and pages, writes the PDF |
| `js/ui*.js` `css/app.css` | The interface |
| `js/lang.js` `js/lang/zh.js` | Translations |

**To add a language,** write a list like `js/lang/zh.js` and enter it in `js/lang.js`. Anything left out is shown in English.

## What is different here

New:

- An interface in Chinese
- Sticky notes, and bookmarks with names, colours and a list
- Full-screen reading
- Turning the book round for pages printed sideways
- Arabic and Hebrew books read from right to left

Fixed:

- Searching, selecting and copying Chinese and Japanese
- Exporting PDFs that are encrypted but need no password
- Marks that no longer matched the text after restoring a backup
- Arabic, Hebrew, Hindi and Thai on spines and covers
- Word order, numbers and search in typeset Arabic and Hebrew
- Black pages on some graphics drivers

Apart from the Chinese interface and full screen, most of this has been [offered to the original project](https://github.com/proclus381/folio/pulls?q=is%3Apr+author%3Aailuckly).

## Licence

The original project has **no licence** yet. People have [asked its author](https://github.com/proclus381/folio/issues/5), and I am waiting for the answer too. Until then, please don't treat this repository as open source that you may freely use or redistribute. If you want to use the code, ask the original author first.

Third-party parts keep their own licences: see `vendor/` for Three.js, pdf.js and pdf-lib, `fonts/` for the interface's typefaces, and [`assets/type/LICENSES.txt`](assets/type/LICENSES.txt) for the typesetter's typefaces and hyphenation tables.

## Thanks

Folio was created by [proclus381](https://github.com/proclus381). If you like the shelf, please star the [original project](https://github.com/proclus381/folio).
