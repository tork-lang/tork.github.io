#!/usr/bin/env python3
"""Validates the standalone Tork website (tork-lang.org):
  1. All local href/src links across **/*.html resolve to real files.
  2. No stale repository or old-version references remain.
  3. Playground WebAssembly (playground/tork.js + tork.wasm) runs via Node.js
     and matches window.TORK_VERSION in js/nav.js.
  4. Optional (--tork PATH): formats and type-checks every runnable code block
     in docs/ and playground.html.
"""
import argparse
import glob
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

STALE_RE = re.compile(r"erickjung|0\.1\.0|0\.1\.1|editors/vscode")
SKIP_STALE_FILES = {"playground/tork.js", "demo/engine.js", "demo/shapes.js", "demo/swarm.js", "demo/obby.js", "scripts/check.py"}
LINK_RE = re.compile(r"""(?:href|src)=["']([^"']+)["']""")
# Samples that intentionally demonstrate a lint warning (e.g., shadowing).
CHECK_EXCEPTIONS = {"0.3.0-language-variables": "W1004"}


def read_site_version():
    nav = open(os.path.join(ROOT, "js", "nav.js"), encoding="utf-8").read()
    m = re.search(r'window\.TORK_VERSION\s*=\s*"([^"]+)"', nav)
    if not m:
        sys.exit("check: could not read window.TORK_VERSION from js/nav.js")
    return m.group(1)


def check_links():
    broken = []
    pages = sorted(glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True))
    for page in pages:
        rel_page = os.path.relpath(page, ROOT)
        if rel_page.startswith("build" + os.sep):
            continue
        text = open(page, encoding="utf-8").read()
        for m in LINK_RE.finditer(text):
            target = m.group(1)
            if target.startswith(("http://", "https://", "mailto:", "#", "javascript:", "data:")):
                continue
            clean = target.split("#", 1)[0].split("?", 1)[0]
            if not clean:
                continue
            if clean.startswith("/"):
                resolved = os.path.normpath(os.path.join(ROOT, clean.lstrip("/")))
            else:
                resolved = os.path.normpath(os.path.join(os.path.dirname(page), clean))
            if not os.path.exists(resolved):
                broken.append("%s -> %s" % (rel_page, target))
    return len(pages), broken


def check_seo():
    errors = []
    for req in ("robots.txt", "sitemap.xml", "404.html", os.path.join("img", "og-card.png")):
        if not os.path.isfile(os.path.join(ROOT, req)):
            errors.append("missing SEO asset: " + req)
    pages = sorted(glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True))
    titles = {}
    indexable = 0
    for page in pages:
        rel = os.path.relpath(page, ROOT).replace(os.sep, "/")
        if rel.startswith("build/") or rel == "404.html":
            continue
        indexable += 1
        s = open(page, encoding="utf-8").read()
        mt = re.search(r"<title>(.*?)</title>", s, re.S)
        md = re.search(r'<meta name="description" content="([^"]+)"', s)
        if not mt or not mt.group(1).strip():
            errors.append("missing <title>: " + rel)
        else:
            t = mt.group(1).strip()
            v = re.match(r"docs/([^/]+)/", rel)
            key = (v.group(1) if v else "", t)  # versions of a page share its title
            if key in titles:
                errors.append("duplicate <title> %r: %s and %s" % (t, titles[key], rel))
            titles[key] = rel
        if not md:
            errors.append("missing meta description: " + rel)
        for needle in ('rel="canonical"', 'property="og:title"', 'property="og:image"', 'name="twitter:card"'):
            if needle not in s:
                errors.append("missing %s in %s" % (needle, rel))
        mld = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S)
        if not mld:
            errors.append("missing JSON-LD in " + rel)
        else:
            try:
                json.loads(mld.group(1))
            except ValueError as e:
                errors.append("invalid JSON-LD in %s: %s" % (rel, e))
    sm_path = os.path.join(ROOT, "sitemap.xml")
    if os.path.isfile(sm_path):
        try:
            tree = ET.parse(sm_path)
            ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
            locs = [el.text.strip() for el in tree.findall("s:url/s:loc", ns) if el.text]
            if len(locs) != indexable:
                errors.append("sitemap.xml has %d URLs, expected %d" % (len(locs), indexable))
            for loc in locs:
                if not loc.startswith("https://tork-lang.org/"):
                    errors.append("bad sitemap URL: " + loc)
                    continue
                path_part = loc[len("https://tork-lang.org/"):]
                if not path_part or path_part.endswith("/"):
                    path_part += "index.html"
                if not os.path.isfile(os.path.join(ROOT, path_part)):
                    errors.append("sitemap URL missing on disk: " + loc)
        except ET.ParseError as e:
            errors.append("invalid sitemap.xml: " + str(e))
    if not errors:
        print("seo ok: %d indexable pages, unique titles, OG/Twitter/JSON-LD, robots.txt, sitemap.xml" % indexable)
    return errors


def check_stale():
    hits = []
    for dirpath, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "build", "__pycache__")]
        for f in files:
            if not f.endswith((".html", ".js", ".css", ".md", ".sh", ".py", ".c")):
                continue
            full = os.path.join(dirpath, f)
            rel = os.path.relpath(full, ROOT).replace(os.sep, "/")
            if rel in SKIP_STALE_FILES:
                continue
            text = open(full, encoding="utf-8").read()
            for lineno, line in enumerate(text.splitlines(), 1):
                if STALE_RE.search(line):
                    hits.append("%s:%d: %s" % (rel, lineno, line.strip()))
    return hits


def check_wasm(version):
    node = shutil.which("node")
    if not node:
        return ["node not found on PATH; cannot smoke-test playground/tork.wasm"]
    script = r"""
const createTork = require("./playground/tork.js");
const createEngine = require("./demo/engine.js");
(async () => {
  const out = [];
  const err = [];
  const M = await createTork({
    print: (s) => out.push(s),
    printErr: (s) => err.push(s),
  });
  const run = M.cwrap("run", "number", ["string"]);
  const code = 'import Math\nimport Foundation\nimport IO\nprint(_VERSION)\nprint(Math.floor(4.7))\nprint(Foundation.JSON.encode([1, 2]))\n';
  const status = run(code);
  if (status !== 0 || err.length > 0) {
    console.error("Playground error:", status, err);
    process.exit(1);
  }
  const want = ["Tork " + process.argv[1], "4", "[1,2]"];
  if (JSON.stringify(out) !== JSON.stringify(want)) {
    console.error("Playground mismatch: got", out, "want", want);
    process.exit(1);
  }
  const E = await createEngine({ print: () => {}, printErr: (s) => console.error(s) });
  global.window = {};
  require("./demo/shapes.js");
  const eLoad = E.cwrap("engine_load", "number", ["string", "string"]);
  const eNative = E.cwrap("engine_native", "number", ["string"]);
  const eStill = E.cwrap("engine_still", null, ["number", "number", "number"]);
  E.cwrap("engine_init", null, ["number"])(2000);
  const ePos = E.cwrap("engine_positions", "number", [])() >> 2;
  for (const name in window.TORK_SHAPES) {
    const places = ["", name].map((mode) => {
      const ready = eLoad(window.TORK_SHAPES[name], "=scene.tork") && eNative(mode);
      if (ready) eStill(1, 800, 600);
      return ready && E.HEAPF32.slice(ePos, ePos + 6000).join();
    });
    if (!places[0] || places[0] !== places[1]) {
      console.error("Cubes: the VM and native code disagree on " + name);
      process.exit(1);
    }
  }
  if (eLoad("let =", "=scene.tork")) {
    console.error("Cubes: a broken script was accepted");
    process.exit(1);
  }
  const createSwarm = require("./demo/swarm.js");
  const S = await createSwarm({ print: () => {}, printErr: (s) => console.error(s) });
  const sInit = S.cwrap("swarm_init", "number", []);
  const sReload = S.cwrap("swarm_reload", "number", ["string", "number"]);
  const sStep = S.cwrap("swarm_step", "number", ["number"]);
  const sBuf = S.cwrap("swarm_buffer", "number", []);
  sInit();
  const ok = sReload('import Arena\nArena.spawnEnemy(kind: "drone", x: 120, y: 0)\nArena.spawnBolt(x: 0, y: 0, vx: 300, vy: 0)\n', 0);
  if (!ok || !sStep(0.016)) {
    console.error("Gear Swarm smoke test failed");
    process.exit(1);
  }
  const ptr = sBuf() >> 2;
  if (S.HEAPF32[ptr + 20] < 1 || S.HEAPF32[ptr + 21] < 1) {
    console.error("Gear Swarm entities missing");
    process.exit(1);
  }
  const createObby = require("./demo/obby.js");
  const O = await createObby({ print: () => {}, printErr: (s) => console.error(s) });
  const oInit = O.cwrap("obby_init", "number", []);
  const oReload = O.cwrap("obby_reload", "number", ["string"]);
  const oStep = O.cwrap("obby_step", "number", ["number"]);
  const oBuf = O.cwrap("obby_buffer", "number", []);
  oInit();
  const ook = oReload('import Workspace\nWorkspace.addPart(position: Vector(0, 0, 0), size: Vector(6, 1, 6))\n');
  if (!ook || !oStep(0.016)) {
    console.error("Tork Obby smoke test failed");
    process.exit(1);
  }
  const optr = oBuf() >> 2;
  if (O.HEAPF32[optr + 22] < 1) {
    console.error("Tork Obby parts missing");
    process.exit(1);
  }
  console.log("wasm ok: Playground (" + out[0] + ") + Cubes + Gear Swarm + Tork Obby loaded");
})();
"""
    r = subprocess.run([node, "-e", script, version], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        return ["WASM smoke test failed:\n" + r.stdout + r.stderr]
    print(r.stdout.strip())
    return []


def check_samples(tork, version):
    tork = os.path.abspath(tork)
    errors = []
    docs_root = os.path.join(ROOT, "docs", version)
    pages = sorted(glob.glob(os.path.join(docs_root, "**", "*.html"), recursive=True))

    tmpdir = tempfile.mkdtemp(prefix="tork-site-check-")
    try:
        fmt_count = 0
        run_count = 0
        for p in pages:
            rel = os.path.relpath(p, ROOT)
            name = os.path.relpath(p, os.path.join(ROOT, "docs")).replace(os.sep, "-")[:-5]
            text = open(p, encoding="utf-8").read()
            for i, m in enumerate(re.finditer(r'<pre class="code"([^>]*)>\n?(.*?)</pre>', text, re.S)):
                attrs, body = m.group(1), html.unescape(m.group(2))
                if 'data-lang="' in attrs and 'data-lang="tork"' not in attrs:
                    continue
                r = subprocess.run([tork, "fmt", "-"], input=body, capture_output=True, text=True)
                if r.returncode == 0:
                    fmt_count += 1
                    if r.stdout.rstrip("\n") != body.rstrip("\n"):
                        errors.append("not formatted: %s (block %d)" % (rel, i))
                if "data-run" in attrs:
                    run_count += 1
                    with open(os.path.join(tmpdir, "%s-%02d.tork" % (name, i)), "w", encoding="utf-8") as f:
                        f.write(body)

        playground = os.path.join(ROOT, "playground.html")
        m = re.search(r'<script type="application/json" id="samples">(.*?)</script>',
                      open(playground, encoding="utf-8").read(), re.S)
        for sname, code in json.loads(m.group(1)).items():
            fmt_count += 1
            run_count += 1
            r = subprocess.run([tork, "fmt", "-"], input=code, capture_output=True, text=True)
            if r.returncode != 0 or r.stdout.rstrip("\n") != code.rstrip("\n"):
                errors.append("not formatted: playground.html (%s)" % sname)
            with open(os.path.join(tmpdir, "playground-%s.tork" % sname), "w", encoding="utf-8") as f:
                f.write(code)

        r = subprocess.run([tork, "check", "--json", "."], cwd=tmpdir, capture_output=True, text=True)
        try:
            files = json.loads(r.stdout)["data"]["files"]
        except (ValueError, KeyError):
            errors.append("tork check failed:\n" + r.stdout + r.stderr)
            files = []
        for f in files:
            base = os.path.basename(f["file"]).rsplit("-", 1)[0]
            for d in f["diagnostics"]:
                if CHECK_EXCEPTIONS.get(base) != d["code"]:
                    errors.append("sample %s: %s %s" % (f["file"], d["code"], d["message"]))
        print("samples ok: %d formatted, %d runnable checked" % (fmt_count, run_count))
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    return errors


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tork", help="Path to tork CLI binary to format/check runnable samples")
    args = ap.parse_args()

    version = read_site_version()
    failures = []

    n_pages, broken = check_links()
    if broken:
        failures.extend(["broken link: " + b for b in broken])
    else:
        print("links ok: %d HTML pages, 0 broken local links" % n_pages)

    stale = check_stale()
    if stale:
        failures.extend(["stale ref: " + s for s in stale])
    else:
        print("stale refs ok: 0 matches")

    failures.extend(check_seo())

    failures.extend(check_wasm(version))

    if args.tork:
        failures.extend(check_samples(args.tork, version))

    if failures:
        sys.exit("site check failed:\n" + "\n".join(failures))


if __name__ == "__main__":
    main()
