/* Benchmarks on index.html. Timed runs turn three gears, one turn per run slowed 20x; sizes are bars.
   Every number comes from tork-benchmarks/data/results.json (28 Dec 2026), Tork and Luau sandboxed. */
(function () {
    "use strict";

    var rowsHost = document.getElementById("bench-list-rows");
    var rotorsHost = document.getElementById("bench-rotors");
    var pickHost = document.getElementById("bench-pick");
    var verdictEl = document.getElementById("bench-verdict");
    var noteEl = document.getElementById("bench-note");
    var pauseBtn = document.getElementById("bench-pause");
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-bench-tab]"));
    if (!rowsHost || !rotorsHost || !tabs.length) return;

    var CATEGORIES = {
        core: {
            timed: true,
            note: "Median of 15 samples per configuration on Apple M1 Max (macOS arm64), 28 Dec 2026. Tork 0.3.0 (commit 108575a), Luau 0.741, and Lua 5.5.1, all interpreted (no AOT compilation), Tork and Luau both sandboxed, each at its faster compiler level. Lower is better.",
            rows: [
                { name: "closures", sub: "lexical capture & upvalues", tork: 124, luau: 135, lua: 294, unit: "ms", badge: "2.37×", badgeSub: "vs Lua · 1.09× Luau" },
                { name: "calls", sub: "register frame dispatch", tork: 136, luau: 138, lua: 351, unit: "ms", badge: "2.58×", badgeSub: "vs Lua · 1.01× Luau" },
                { name: "array", sub: "indexed table loops", tork: 269, luau: 256, lua: 568, unit: "ms", badge: "2.11×", badgeSub: "vs Lua · Luau 1.05× faster" },
                { name: "coroutines", sub: "stackful yield & resume", tork: 174, luau: 162, lua: 379, unit: "ms", badge: "2.17×", badgeSub: "vs Lua · Luau 1.08× faster" },
                { name: "strings", sub: "pattern & buffer ops", tork: 257, luau: 271, lua: 395, unit: "ms", badge: "1.54×", badgeSub: "vs Lua · 1.06× Luau" },
                { name: "methods", sub: "inline-cached dispatch", tork: 374, luau: 391, lua: 501, unit: "ms", badge: "1.34×", badgeSub: "vs Lua · 1.05× Luau" }
            ]
        },
        workloads: {
            timed: true,
            note: "Full algorithmic benchmarks from the same 15-sample Apple M1 Max (macOS arm64) run, 28 Dec 2026. All three run interpreted, with no AOT compilation, and Tork and Luau sandboxed. Luau is faster than Tork on 8 of the 32 workloads. Lower is better.",
            rows: [
                { name: "binary trees", sub: "generational GC stress", tork: 340, luau: 366, lua: 690, unit: "ms", badge: "2.03×", badgeSub: "vs Lua · 1.08× Luau" },
                { name: "spectral norm", sub: "nested FP loops", tork: 272, luau: 279, lua: 570, unit: "ms", badge: "2.10×", badgeSub: "vs Lua · 1.03× Luau" },
                { name: "fib", sub: "deep recursion", tork: 150, luau: 228, lua: 212, unit: "ms", badge: "1.53×", badgeSub: "vs Luau · 1.42× Lua" },
                { name: "nbody", sub: "orbital simulation", tork: 527, luau: 484, lua: 741, unit: "ms", badge: "1.41×", badgeSub: "vs Lua · Luau 1.09× faster" },
                { name: "loops", sub: "tight numeric loop", tork: 243, luau: 306, lua: 324, unit: "ms", badge: "1.34×", badgeSub: "vs Lua · 1.26× Luau" },
                { name: "fannkuch", sub: "array permutations", tork: 165, luau: 246, lua: 201, unit: "ms", badge: "1.49×", badgeSub: "vs Luau · 1.22× Lua" }
            ]
        },
        memory: {
            verdict: "63% less allocated than Luau across all 32 workloads",
            note: "Rounded memory medians including allocator reservations across all 32 workloads. Allocations count total bytes allocated including memory later freed. Lower is better.",
            rows: [
                { name: "Allocated (32 workloads)", sub: "sum of workload medians",    tork: 1116, luau: 3054, lua: 5138, unit: "MiB", badge: "−63%", badgeSub: "vs Luau · −78% Lua" },
                { name: "Standard-state memory",    sub: "fresh VM + stdlib",          tork: 113, luau: 267, lua: 18, unit: "KiB", badge: "−58%", badgeSub: "vs Luau" },
                { name: "Highest peak heap",        sub: "largest workload median",    tork: 83, luau: 75, lua: 62, unit: "MiB", badge: "+11%", badgeSub: "vs Luau" }
            ]
        },
        footprint: {
            verdict: "2.2× smaller bytecode than Luau across all 32 workloads",
            note: "Whole KiB (1 KiB = 1,024 B) on Apple M1 Max arm64. Runtime machine code excludes optional batteries. Lower is better.",
            rows: [
                { name: "Bytecode (32 workloads)", sub: "compiled chunks combined",   tork: 18, luau: 38, lua: 42, unit: "KiB", badge: "−54%", badgeSub: "vs Luau · −58% Lua" },
                { name: "Runtime + compiler",      sub: "full embeddable library",    tork: 490, luau: 755, lua: 217, unit: "KiB", badge: "−35%", badgeSub: "vs Luau" },
                { name: "Runtime machine code",    sub: "TORK_NO_COMPILER pure C99",  tork: 256, luau: 251, lua: 170, unit: "KiB", badge: "+2%", badgeSub: "vs Luau" }
            ]
        }
    };

    var RUNTIMES = ["tork", "luau", "lua"];
    var NAMES = { tork: "Tork 0.3.0", luau: "Luau 0.741", lua: "Lua 5.5.1" };

    function fmtNum(n) {
        return n >= 1000 ? n.toLocaleString("en-US") : String(n);
    }

    /* "vs Luau · 1.21× Lua": the badge compares with the first runtime named. */
    function verdict(r) {
        return r.badge + " faster than " + (/^vs Luau/.test(r.badgeSub) ? "Luau" : "Lua") + " on " + r.name + ", interpreted";
    }

    function showRun(r) {
        RUNTIMES.forEach(function (k) {
            var el = rotorsHost.querySelector(".is-" + k);
            el.querySelector(".gear").style.setProperty("--ms", r[k]);
            el.querySelector("b").textContent = fmtNum(r[k]);
        });
        verdictEl.textContent = verdict(r);
        pickHost.querySelectorAll("button").forEach(function (b) {
            var on = b.textContent === r.name;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", String(on));
        });
    }

    function barRow(r) {
        var max = Math.max(r.tork, r.luau, r.lua);
        return '<div class="bars-row"><h3>' + r.name + "<small>" + r.sub + "</small></h3><div>" + RUNTIMES.map(function (k) {
            return '<div class="bar is-' + k + '"><span>' + NAMES[k] + '</span><i style="width:' + (r[k] / max * 100).toFixed(1) + '%"></i><span>' + fmtNum(r[k]) + " " + r.unit + "</span></div>";
        }).join("") + "</div><strong>" + r.badge + "<small>" + r.badgeSub + "</small></strong></div>";
    }

    function render(key) {
        var cat = CATEGORIES[key];
        if (!cat) return;
        tabs.forEach(function (t) {
            var on = t.getAttribute("data-bench-tab") === key;
            t.classList.toggle("active", on);
            t.setAttribute("aria-selected", String(on));
            t.tabIndex = on ? 0 : -1;
        });
        noteEl.textContent = cat.note;
        rotorsHost.hidden = pickHost.hidden = !cat.timed;
        rowsHost.hidden = !!cat.timed;
        if (!cat.timed) {
            rowsHost.innerHTML = cat.rows.map(barRow).join("");
            verdictEl.textContent = cat.verdict;
            return;
        }
        pickHost.textContent = "";
        cat.rows.forEach(function (r) {
            var b = document.createElement("button");
            b.type = "button";
            b.textContent = r.name;
            b.title = r.sub;
            b.addEventListener("click", function () { showRun(r); });
            pickHost.appendChild(b);
        });
        showRun(cat.rows[0]);
    }

    tabs.forEach(function (btn, idx) {
        btn.addEventListener("click", function () { render(btn.getAttribute("data-bench-tab")); });
        btn.addEventListener("keydown", function (e) {
            var next = null;
            if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
            else if (e.key === "ArrowLeft") next = (idx + tabs.length - 1) % tabs.length;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = tabs.length - 1;
            if (next !== null) {
                e.preventDefault();
                tabs[next].focus();
                render(tabs[next].getAttribute("data-bench-tab"));
            }
        });
    });

    pauseBtn.addEventListener("click", function () {
        var paused = rotorsHost.classList.toggle("is-paused");
        pauseBtn.textContent = paused ? "Play" : "Pause";
        pauseBtn.setAttribute("aria-pressed", String(paused));
    });

    render("core");
})();
