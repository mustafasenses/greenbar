# greenbar

Turn a GitHub avatar into an ASCII portrait and a ready-to-paste profile README.

**[Try it live → mustafasenses.dev/greenbar](https://mustafasenses.dev/greenbar/)**

Type a username, and greenbar pulls the avatar and the public profile, redraws the picture in
ASCII, and sets a neofetch-style detail panel next to it — as an SVG card that follows the
viewer's GitHub theme, or as plain text in a code block.

Everything runs in the browser. No account, no token, no backend.

## How the portrait is drawn

Most image-to-ASCII tools treat a character as a grey pixel and pick it by brightness alone,
which blurs every edge. greenbar picks each character for its **shape**, after
[Alex Harri's approach](https://alexharri.com/blog/ascii-rendering):

- Every glyph of the embedded font is rasterised and measured through six staggered sampling
  circles, giving it a 6-D "where is the ink" vector.
- The photo is sampled through the same circles per cell, plus ten circles reaching into the
  neighbouring cells. Those sharpen boundaries, so an edge lands on a `/`, `(` or `_` that
  actually follows it.
- The nearest glyph in that space wins.

Around that: linear-light sampling, a percentile tone stretch over the subject only, local
contrast for facial features, and background removal — a flood fill for flat backdrops, and
MediaPipe's selfie segmenter, run on-device, for photos.

## Features

- **SVG card** (recommended) — JetBrains Mono embedded in the file, tight line spacing, up to 200
  columns, a dark and a light variant switched by a `<picture>` tag, optional photo colour.
  Downloads as a zip with the README and both SVGs.
- **Plain text** — the portrait and panel in a single Markdown code block, nothing to commit
  but the README.
- **Three layouts** — side by side, stacked, or portrait only.
- **You decide what gets published.** Every panel row is a checkbox; labels and values are
  editable, and you can add rows of your own.
- Background removal, square or circle frame, zoom and framing, brightness, contrast, detail
  and edge controls, three character pools.
- **Turkish and English interface.** The generated README is always English.
- Upload your own image instead of the avatar.

The background model (~4 MB, WASM from jsDelivr plus a 250 KB model shipped with the app) is
only fetched the first time a photo needs it.

## Getting started

The [live version](https://mustafasenses.dev/greenbar/) is the same build this repo
produces. To run it yourself:

```bash
npm install
npm run dev
```

Then open the URL Vite prints. To produce a static build:

```bash
npm run build
npm run preview
```

## Putting it on your profile

Create a public repository named exactly like your GitHub username. For the SVG card, put the
`README.md` and both SVG files from the zip in its root; for plain text, paste the output into
`README.md`. GitHub pins that file to the top of your profile.

## Deployment

Two workflows live in `.github/workflows`:

- **CI** builds every pull request.
- **Deploy** publishes `dist/` to GitHub Pages on every push to `main`.

To switch it on, go to *Settings → Pages* in the repository and set the source to
**GitHub Actions**.

## License

MIT
