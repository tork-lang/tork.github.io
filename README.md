# Tork Website (`tork-lang.org`)

Static website, documentation, WebAssembly Playground, and 3D Engine Demo for
the [Tork](https://github.com/tork-lang/tork) programming language, served by
GitHub Pages at **[https://tork-lang.org](https://tork-lang.org)**.

There is no static site generator or npm build step: every HTML, CSS, and
JavaScript file is handwritten and served directly.

## Local preview

Serve the repository root over HTTP (required for the Playground Web Worker and
WebAssembly modules):

```sh
python3 -m http.server 8000
```

Then open [http://localhost:8000/](http://localhost:8000/).

## Rebuilding WebAssembly artifacts

The Playground (`playground/tork.js` + `playground/tork.wasm`) and 3D Engine
Demo (`demo/engine.js` + `demo/engine.wasm`) are compiled from a local checkout
of [tork-lang/tork](https://github.com/tork-lang/tork) using Emscripten
(`emcc`):

```sh
./scripts/build-wasm.sh ../tork
```

All intermediate object files and archives stay under `build/` inside this
repository (`../tork` is not modified). Bump the `?v=` query strings in
`playground/worker.js` + `js/playground.js` (and `demo.html`, `js/home.js` + `js/cubes.js`)
when refreshing the WebAssembly binaries.

## Verification

Validate local links, stale references, and the WebAssembly Playground runtime
(with Node.js):

```sh
python3 scripts/check.py
```

Pass `--tork /path/to/tork` to also format-check and type-check every runnable
documentation and Playground sample:

```sh
python3 scripts/check.py --tork ../tork/build/make/toolchain/tork
```

## Related repositories

- Core language, `libtork`, batteries & toolchain: [tork-lang/tork](https://github.com/tork-lang/tork)
- VS Code extension: [Marketplace](https://marketplace.visualstudio.com/items?itemName=tork.tork), [source](https://github.com/tork-lang/tork-vscode)
- Benchmarks: [tork-lang/tork-benchmarks](https://github.com/tork-lang/tork-benchmarks)

## License

Apache License 2.0.
