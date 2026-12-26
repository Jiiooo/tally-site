# Tally site

Public website of [Tally](https://github.com/Jiiooo/tally), an Android expense logger for Indonesia. Static files served by GitHub Pages from `main` at https://jiiooo.github.io/tally-site/. No build step, no framework, no requests to other hosts.

## Preview

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000/. English pages live in `en/`.

## Files

- `assets/site.css`, `assets/site.js`: the design and the demos.
- `assets/system.*`, `assets/motion/`: base layer from a frontend kit, kept unedited.
- `assets/fonts/`: Latin subsets of Bricolage Grotesque and Plus Jakarta Sans (OFL).
- `js/tally-parser.js`: the app's own parser compiled for the browser. Do not edit. Rebuild from the app repository:

```bash
dart compile js -O4 --no-source-maps -o ../tally-site/js/tally-parser.js tool/web_parser.dart
```

## Release routine

`version.json` and the `<!--versi-->…<!--/versi-->` mark in `unduh.html` belong to the app's release routine, which rewrites them. Keep exactly one mark, and do not print the version anywhere else.
