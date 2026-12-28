/* Benchmarks on index.html. Timed runs turn three gears, one turn per run slowed 20x; sizes are bars.
   Every measurement matches the 15-sample Apple M1 Max (20 Dec 2026) run in tork-benchmarks/results.md. */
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
            note: "Median of 15 samples per configuration on Apple M1 Max (macOS arm64), 20 Dec 2026. Tork 0.2.0, Luau 0.741, and Lua 5.5.1, interpreted, each at its fastest measured compiler level. Lower is better.",
            rows: [
                { name: "closures",   sub: "lexical capture & upvalues", tork: 121, luau: 133, lua: 320, unit: "ms", badge: "2.64×", badgeSub: "vs Lua" },
                { name: "calls",      sub: "register frame dispatch",    tork: 136, luau: 139, lua: 353, unit: "ms", badge: "2.60×", badgeSub: "vs Lua" },
                { name: "array",      sub: "indexed table loops",        tork: 274, luau: 461, lua: 578, unit: "ms", badge: "2.11×", badgeSub: "vs Lua · 1.68× Luau" },
                { name: "coroutines", sub: "stackful yield & resume",    tork: 185, luau: 224, lua: 378, unit: "ms", badge: "2.04×", badgeSub: "vs Lua · 1.21× Luau" },
                { name: "strings",    sub: "pattern & buffer ops",       tork: 237, luau: 253, lua: 369, unit: "ms", badge: "1.56×", badgeSub: "vs Lua" },
                { name: "methods",    sub: "inline-cached dispatch",     tork: 373, luau: 392, lua: 508, unit: "ms", badge: "1.36×", badgeSub: "vs Lua" }
            ]
        },
        workloads: {
            timed: true,
            note: "Full algorithmic benchmarks from the same 15-sample Apple M1 Max (macOS arm64) run, 20 Dec 2026. Interpreted mode across all three VMs. Lower is better.",
            rows: [
                { name: "binary trees",  sub: "generational GC stress", tork: 336, luau: 370, lua: 718, unit: "ms", badge: "2.14×", badgeSub: "vs Lua" },
                { name: "spectral norm", sub: "nested FP loops",        tork: 264, luau: 271, lua: 559, unit: "ms", badge: "2.12×", badgeSub: "vs Lua" },
                { name: "fib",           sub: "deep recursion",         tork: 148, luau: 210, lua: 211, unit: "ms", badge: "1.43×", badgeSub: "vs Lua · 1.42× Luau" },
                { name: "nbody",         sub: "orbital simulation",     tork: 526, luau: 533, lua: 744, unit: "ms", badge: "1.41×", badgeSub: "vs Lua" },
                { name: "loops",         sub: "tight numeric loop",     tork: 243, luau: 307, lua: 325, unit: "ms", badge: "1.34×", badgeSub: "vs Lua · 1.26× Luau" },
                { name: "fannkuch",      sub: "array permutations",     tork: 164, luau: 243, lua: 199, unit: "ms", badge: "1.48×", badgeSub: "vs Luau · 1.21× Lua" }
            ]
        },
        memory: {
            verdict: "56% less allocated than Luau across all 32 workloads",
            note: "Rounded memory medians including allocator reservations across all 32 workloads. Allocations count total bytes allocated including memory later freed. Lower is better.",
            rows: [
                { name: "Allocated (32 workloads)", sub: "sum of workload medians",    tork: 1117, luau: 2513, lua: 5101, unit: "MiB", badge: "−56%", badgeSub: "vs Luau · −78% Lua" },
                { name: "Standard-state memory",    sub: "fresh VM + stdlib",          tork: 113,  luau: 249,  lua: 18,   unit: "KiB", badge: "−55%", badgeSub: "vs Luau" },
                { name: "Highest peak heap",        sub: "largest workload median",    tork: 83,   luau: 102,  lua: 62,   unit: "MiB", badge: "−19%", badgeSub: "vs Luau" }
            ]
        },
        footprint: {
            verdict: "2.0× smaller bytecode than Luau across all 32 workloads",
            note: "Whole KiB (1 KiB = 1,024 B) on Apple M1 Max arm64. Runtime machine code excludes optional batteries. Lower is better.",
            rows: [
                { name: "Bytecode (32 workloads)", sub: "compiled chunks combined",   tork: 18,  luau: 37,  lua: 42,  unit: "KiB", badge: "−51%", badgeSub: "vs Luau · −57% Lua" },
                { name: "Runtime + compiler",      sub: "full embeddable library",    tork: 482, luau: 755, lua: 217, unit: "KiB", badge: "−36%", badgeSub: "vs Luau" },
                { name: "Runtime machine code",    sub: "TORK_NO_COMPILER pure C99",  tork: 251, luau: 251, lua: 170, unit: "KiB", badge: "≈ Luau", badgeSub: "0 dependencies" }
            ]
        }
    };

    var RUNTIMES = ["tork", "luau", "lua"];
    var NAMES = { tork: "Tork", luau: "Luau", lua: "Lua" };

    function fmtNum(n) {
        return n >= 1000 ? n.toLocaleString("en-US") : String(n);
    }

    /* "vs Luau · 1.21× Lua": the badge compares with the first runtime named. */
    function verdict(r) {
        return r.badge + " faster than " + (/^vs Luau/.test(r.badgeSub) ? "Luau" : "Lua") + " on " + r.name;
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
