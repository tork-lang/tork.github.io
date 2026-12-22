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

    function esc(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function allItems() { return CORE.concat(LIBS); }

    function findItem(list, id) {
        for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
        return null;
    }

    function renderChips(containerId, list, isExtra) {
        var host = document.getElementById(containerId);
        if (!host) return;
        host.innerHTML = list.map(function (it) {
            var sz = isExtra ? "" : '<span class="chip-sz">' + (it.on ? it.kb.toFixed(1) + " KB" : "off") + "</span>";
            return '<button type="button" class="feat-chip' + (it.on ? " on" : "") + '" data-cfg-id="' + it.id + '" aria-pressed="' + String(it.on) + '">' +
                esc(it.label) + sz + "</button>";
        }).join("");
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
            lines.push('    if (tkL_loadstring(L, "print(1 + 2)") == TK_OK) {');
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
        renderChips("cfg-core", CORE, false);
        renderChips("cfg-libs", LIBS, false);
        renderChips("cfg-extra", EXTRA, true);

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
        var pct = Math.round((est / FULL_KB) * 100);
        var dropPct = Math.round(((FULL_KB - est) / FULL_KB) * 100);

        document.getElementById("cfg-size").textContent = est.toFixed(1) + " KB";
        document.getElementById("cfg-bar").style.width = pct + "%";

        var deltaEl = document.getElementById("cfg-delta");
        if (saved < 0.1) {
            deltaEl.textContent = "full build baseline";
            deltaEl.className = "metric-badge badge-neutral";
        } else {
            deltaEl.textContent = "−" + saved.toFixed(1) + " KB (−" + dropPct + "%)";
            deltaEl.className = "metric-badge badge-good";
        }

        var offCount = allItems().filter(function (i) { return !i.on; }).length;
        document.getElementById("cfg-note").textContent = offCount === 0
            ? "Includes compiler, task scheduler, and all 11 standard library modules."
            : "Stripped " + offCount + " module" + (offCount === 1 ? "" : "s") +
              (hasCompiler ? "; runtime compilation enabled." : "; loads precompiled .tkb bytecode only.");

        var cmd = "cc -std=c99 -O2 " + (flags.length ? flags.join(" ") + " " : "") + "-Ibuild/dist host.c build/dist/tork.c -lm -o app";
        document.getElementById("cfg-cmd").textContent = cmd;
        document.getElementById("cfg-host-code").textContent = buildHostCode(hasCompiler, hasTask, hasSandbox, hasProfile);

        document.querySelectorAll("[data-cfg-id]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var id = btn.getAttribute("data-cfg-id");
                var it = findItem(CORE, id) || findItem(LIBS, id) || findItem(EXTRA, id);
                if (!it) return;
                it.on = !it.on;
                clearPresetHighlight();
                render();
            });
        });
    }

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

    var copyBtn = document.getElementById("cfg-copy");
    if (copyBtn) {
        copyBtn.addEventListener("click", function () {
            var text = document.getElementById("cfg-cmd").textContent;
            if (navigator.clipboard) navigator.clipboard.writeText(text);
            copyBtn.textContent = "Copied";
            setTimeout(function () { copyBtn.textContent = "Copy"; }, 1200);
        });
    }

    render();
})();
