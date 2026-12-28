/* Interactive Host Build Configurator for features/embedding.html.
   Deltas are measured from real `tests/libtork/dist.py` Linux x86_64 -O2 .text sizes. */
(function () {
    "use strict";
    var FULL_KB = 538.0;

    var CORE = [
        { id: "compiler", label: "Compiler",       macro: "TORK_NO_COMPILER",      kb: 232.0, on: true },
        { id: "task",     label: "Task scheduler", macro: "TORK_NO_TASK",          kb: 13.1,  on: true }
    ];

    var LIBS = [
        { id: "base",      label: "base",      macro: "TORK_NO_LIB_BASE",      kb: 7.7,  on: true },
        { id: "coroutine", label: "coroutine", macro: "TORK_NO_LIB_COROUTINE", kb: 3.9,  on: true },
        { id: "string",    label: "string",    macro: "TORK_NO_LIB_STRING",    kb: 32.9, on: true },
        { id: "table",     label: "table",     macro: "TORK_NO_LIB_TABLE",     kb: 19.2, on: true },
        { id: "bit32",     label: "bit32",     macro: "TORK_NO_LIB_BIT32",     kb: 10.7, on: true },
        { id: "integer",   label: "integer",   macro: "TORK_NO_LIB_INTEGER",   kb: 8.2,  on: true },
        { id: "vector",    label: "vector",    macro: "TORK_NO_LIB_VECTOR",    kb: 9.3,  on: true },
        { id: "buffer",    label: "buffer",    macro: "TORK_NO_LIB_BUFFER",    kb: 12.9, on: true },
        { id: "utf8",      label: "utf8",      macro: "TORK_NO_LIB_UTF8",      kb: 1.8,  on: true },
        { id: "os",        label: "os",        macro: "TORK_NO_LIB_OS",        kb: 2.4,  on: true },
        { id: "debug",     label: "debug",     macro: "TORK_NO_LIB_DEBUG",     kb: 1.5,  on: true }
    ];

    var EXTRA = [
        { id: "sandbox", label: "Sandbox + heap cap", on: true },
        { id: "profile", label: "Profiled bytecode",  on: false }
    ];

    function allItems() { return CORE.concat(LIBS); }

    function findItem(list, id) {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
        return null;
    }

    /* The binary as a squarified treemap. What no macro removes is one fixed block. */
    var map = document.getElementById("cfg-map");
    var REST = FULL_KB - allItems().reduce(function (n, it) { return n + it.kb; }, 0);

    function layout(items, w, h) {
        var total = items.reduce(function (n, i) { return n + i.kb; }, 0), scale = w * h / total;
        var x = 0, y = 0, left = items.slice(), out = [];
        while (left.length) {
            var short = Math.min(w - x, h - y), row = [], sum = 0, best = Infinity;
            while (left.length) {
                var next = sum + left[0].kb * scale, side = next / short;
                var worst = Math.max.apply(null, row.concat(left[0]).map(function (i) {
                    var len = i.kb * scale / side;
                    return Math.max(len / side, side / len);
                }));
                if (row.length && worst > best) break;
                best = worst;
                sum = next;
                row.push(left.shift());
            }
            var thick = sum / short, pos = 0, tall = w - x >= h - y;
            row.forEach(function (i) {
                var len = i.kb * scale / thick;
                out.push({ item: i, x: tall ? x : x + pos, y: tall ? y + pos : y, w: tall ? thick : len, h: tall ? len : thick });
                pos += len;
            });
            if (tall) x += thick; else y += thick;
        }
        return out;
    }

    function drawMap() {
        var w = map.clientWidth, h = map.clientHeight;
        if (!map.children.length) {
            allItems().concat({ id: "rest", label: "VM and GC", kb: REST, on: true }).sort(function (a, b) { return b.kb - a.kb; }).forEach(function (it) {
                var b = document.createElement("button");
                b.type = "button";
                b.disabled = it.id === "rest";
                b.innerHTML = "<span>" + it.label + "</span><small>" + it.kb.toFixed(1) + " KB</small>";
                b.title = b.disabled ? "Always there" : it.macro;
                b.item = it;
                b.addEventListener("click", function () {
                    it.on = !it.on;
                    clearPresetHighlight();
                    render();
                });
                map.appendChild(b);
            });
        }
        var boxes = layout(Array.prototype.map.call(map.children, function (b) { return b.item; }), w, h);
        boxes.forEach(function (r, i) {
            var b = map.children[i];
            b.style.left = r.x + "px";
            b.style.top = r.y + "px";
            b.style.width = r.w + "px";
            b.style.height = r.h + "px";
            b.classList.toggle("tiny", r.w < 96 || r.h < 54);
            b.classList.toggle("big", r.w > 300 && r.h > 160);
            b.classList.toggle("off", !r.item.on);
            if (!b.disabled) b.setAttribute("aria-pressed", String(r.item.on));
        });
    }

    function buildHostCode(hasCompiler, hasTask, hasSandbox, hasProfile) {
        var lines = [
            '#include <stdio.h>',
            '#include "tork.h"',
            '',
            'int main(void) {'
        ];
        if (hasSandbox || hasProfile) {
            lines.push('    tk_Config cfg = {0};');
            if (hasSandbox) lines.push('    cfg.heap_limit = 8 * 1024 * 1024; /* 8 MiB hard cap */');
            if (hasProfile) lines.push('    cfg.bytecode_key = my_key_32bytes; /* optional runtime ChaCha20 key */');
            lines.push('    tk_State *L = tk_newstate(NULL, NULL, &cfg);');
        } else {
            lines.push('    tk_State *L = tk_newstate(NULL, NULL, NULL);');
        }
        lines.push('    tk_openlibs(L);');
        if (hasSandbox) {
            lines.push('    tk_sandbox(L); /* freeze shared globals */');
        }
        if (hasCompiler) {
            lines.push('    if (tk_loadstring(L, "=host", "print(1 + 2)", 12, 0) == TK_OK) {');
            lines.push('        tk_pcall(L, 0, 0, TK_NOHANDLER);');
            lines.push('    }');
        } else {
            lines.push('    /* Compiler stripped: load precompiled .tkb bundle directly */');
            lines.push('    tkL_openrequire(L);');
            lines.push('    if (tkL_loadbundle(L, game_tkb, game_tkb_len) == TK_OK) {');
            lines.push('        tk_pcall(L, 0, 0, TK_NOHANDLER);');
            lines.push('    }');
        }
        if (hasTask) {
            lines.push('    while (tk_taskstep(L, now_seconds(), 0.004) > 0) { /* frame loop */ }');
        }
        lines.push('    tk_close(L);');
        lines.push('    return 0;');
        lines.push('}');
        return lines.join("\n");
    }

    function render() {
        drawMap();
        document.getElementById("opt-sandbox").checked = findItem(EXTRA, "sandbox").on;
        document.getElementById("opt-prof").checked = findItem(EXTRA, "profile").on;

        var saved = 0;
        var flags = [];
        allItems().forEach(function (it) {
            if (!it.on) {
                saved += it.kb;
                flags.push("-D" + it.macro);
            }
        });
        var hasProfile = findItem(EXTRA, "profile").on;
        var hasSandbox = findItem(EXTRA, "sandbox").on;
        var hasCompiler = findItem(CORE, "compiler").on;
        var hasTask = findItem(CORE, "task").on;
        if (hasProfile) flags.push('-DTORK_PROFILE_HEADER=\'"build_profile.h"\'');

        var est = Math.max(175.0, FULL_KB - saved);
        var dropPct = Math.round(((FULL_KB - est) / FULL_KB) * 100);
        document.getElementById("cfg-size").textContent = Math.round(est);
        document.getElementById("cfg-delta").textContent = saved < 0.1 ? "" : "−" + saved.toFixed(1) + " KB (−" + dropPct + "%).";

        var offCount = allItems().filter(function (i) { return !i.on; }).length;
        document.getElementById("cfg-note").textContent = offCount === 0
            ? "Everything in: compiler, task scheduler and 11 library modules."
            : "Cut " + offCount + " module" + (offCount === 1 ? "" : "s") +
              (hasCompiler ? "; still compiles source." : "; loads precompiled bundles only.");

        var cmd = "cc -std=c99 -O2 " + (flags.length ? flags.join(" ") + " " : "") + "-Ibuild/dist host.c build/dist/tork.c -lm -o app";
        document.getElementById("cfg-cmd").textContent = cmd;
        document.getElementById("cfg-host-code").textContent = buildHostCode(hasCompiler, hasTask, hasSandbox, hasProfile);

    }

    [["opt-sandbox", "sandbox"], ["opt-prof", "profile"]].forEach(function (p) {
        document.getElementById(p[0]).addEventListener("change", function (e) {
            findItem(EXTRA, p[1]).on = e.target.checked;
            clearPresetHighlight();
            render();
        });
    });
    window.addEventListener("resize", drawMap);

    function clearPresetHighlight() {
        document.querySelectorAll("[data-embed-preset]").forEach(function (b) { b.classList.remove("active"); });
    }

    function applyPreset(name) {
        if (name === "full") {
            allItems().forEach(function (i) { i.on = true; });
            findItem(EXTRA, "sandbox").on = true;
            findItem(EXTRA, "profile").on = false;
        } else if (name === "game") {
            allItems().forEach(function (i) { i.on = true; });
            findItem(CORE, "compiler").on = false;
            findItem(LIBS, "os").on = false;
            findItem(LIBS, "debug").on = false;
            findItem(EXTRA, "sandbox").on = true;
            findItem(EXTRA, "profile").on = true;
        } else if (name === "minimal") {
            allItems().forEach(function (i) { i.on = false; });
            findItem(LIBS, "base").on = true;
            findItem(EXTRA, "sandbox").on = true;
            findItem(EXTRA, "profile").on = false;
        }
        document.querySelectorAll("[data-embed-preset]").forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-embed-preset") === name);
        });
        render();
    }

    document.querySelectorAll("[data-embed-preset]").forEach(function (b) {
        b.addEventListener("click", function () { applyPreset(b.getAttribute("data-embed-preset")); });
    });

    document.getElementById("cfg-copy").addEventListener("click", function () {
        window.TorkCopy(this, document.getElementById("cfg-cmd").textContent);
    });

    render();
})();
