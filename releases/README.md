# Releases of this version of Folio

The installers here are made apart from the original project's: their own app id, library and updates. The original's notes
and workflow stay as they are in [`desktop/releases`](../desktop/releases) and `desktop.yml`, which doesn't run in this repository.

## Making one

1. Write `releases/1.2.0.md` and merge it.
2. **Actions ▸ Installers ▸ Run workflow**, with the version. GitHub builds the apps for Windows, macOS, Linux and Android,
   tries them out, and puts them into a **draft** that only the maintainers see.
3. Try the files, then publish the draft. That sets the tag, and the installed apps find it as an update.

Without a version, the workflow only builds and tests.

| Where | What |
| --- | --- |
| [`desktop`](../desktop) | Windows, macOS and Linux ([Electron](https://www.electronjs.org)) |
| [`mobile`](../mobile) | Android ([Capacitor](https://capacitorjs.com)) |
| `.github/workflows/installers.yml` | Builds, tests, checksums, proof of origin, draft |
| `releases/notes.py` | The table of downloads that goes under the notes |
