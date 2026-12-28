# tork.github.io: agent instructions

The Tork website (`https://tork-lang.org`), as static files served directly by GitHub Pages: the home page, Features showcase, docs (`docs/0.3.0/`, with older versions beside it), the Playground (`libtork` and all 8 batteries built to WebAssembly), and the 3D Engine Demo (`embed-game-engine` in WebAssembly). Serve the folder (`python3 -m http.server`) so the Playground's worker and WebAssembly modules can load.

Edit the HTML, CSS, and JavaScript directly; there is no static site generator or npm build step, and none is added without the owner.

## Rules

- **R3. The docs come first.** The site describes Tork exactly as `tork-lang/tork` (`docs/` and the code) does: no feature, platform, project, number or link that does not exist. Every runnable code example on the site runs with `tork run` and prints what the page shows.
- **R4. Original code only.** Handwritten HTML, CSS and JavaScript; no copied templates, highlighters or icon sets.
- **R5. Generated intermediates go under `build/`.** `scripts/build-wasm.sh` writes intermediate build objects only under `build/` (gitignored), then copies the final `.js`/`.wasm` bundles into `playground/` and `demo/`.

## Layout

| Path | What it is |
|---|---|
| `CNAME`, `.nojekyll` | GitHub Pages custom domain (`tork-lang.org`) and raw static serving |
| `index.html`, `playground.html`, `demo.html` | top-level pages |
| `features/` | visual showcase subpages (`index.html`, `aot.html`, `agents.html`, `security.html`, `embedding.html`, `vscode.html`, `plugins.html`) |
| `docs/<version>/` | the documentation pages for that release (`docs/0.3.0/start/first-program.html`), one topic per page, in the reading order of `js/nav.js` |
| `js/nav.js` | the docs' table of contents (sidebar, previous/next) and `TORK_VERSION` |
| `js/site.js` | header, install band, footer, docs sidebar, breadcrumbs, outline, and code blocks |
| `js/linked.js` | source lines linked to their `tork disasm` instructions (home and Language) |
| `js/tooling.js` | the `tork` commands on the Tooling page |
| `js/features-aot.js` | the Native page: AOT benchmark numbers (from `tork-benchmarks/data/`), generated C, struct memory and targets |
| `js/highlight.js`, `js/playground.js` | the Tork highlighter and the Playground editor |
| `js/cubes.js`, `js/demo.js` | the cube scene of the home page and `demo.html` (WebGL 2), and the editor beside it |
| `playground/` | `host.c` (the wasm host), its build `tork.js` + `tork.wasm`, and `worker.js` |
| `demo/` | `engine.js`, `engine.wasm` and `shapes.js`, built by `examples/embed-game-engine/run.sh --wasm --out ../tork.github.io/demo` in `tork-lang/tork` |
| `scripts/` | `build-wasm.sh` (rebuild Playground & Demo WASM from `../tork`) and `check.py` (link, WASM, and sample verification) |
| `css/site.css`, `img/` | styles and images |

## Design

- One idea, torque: dark ground, one orange (`--orange`), `Saira Condensed` headlines, the gear from `img/gear.svg`. No mascot, no illustrations.
- Every page has one working instrument driven by real data (gears, contract gauge, byte wall, binary map, generated C). Lists are `.rows`, never grids of cards. Code sits in a `.pane`. `.seg` is the only selected-state control.
- Motion means something (a gear turn is a benchmark run) and stops under `prefers-reduced-motion`.

## Writing a docs page

- `<body data-root="../../" data-doc="language/classes">`, then `<main class="wrap docs"><article class="prose">`; the sidebar, breadcrumbs, outline and previous/next links are added by `site.js`. A new page also gets an entry in `js/nav.js`.
- One topic per page: an `h1`, a `p.lead` summary, sections that pair a short explanation with code, an `.under-hood` box (what it compiles to and its cost), and `ul.see-also` links.
- Code: `<pre class="code" data-run>` for runnable Tork (a Run button opens it in the Playground), followed by `<pre class="output">` with exactly what `tork run` prints. `data-lang="shell" | "c" | "text"` for other code, `data-title` for a file name. Escape `<`, `>` and `&`.
- Callouts: `<div class="callout note | tip | important | warning">`.
- Keep the worker and runtime cache versions (`?v=`) together in `playground/worker.js` + `js/playground.js` (and `demo.html`, `js/home.js` + `js/cubes.js`) when refreshing WebAssembly artifacts.
- Run `python3 scripts/check.py` (and `--tork ../tork/build/make/toolchain/tork` when available) after changes.
