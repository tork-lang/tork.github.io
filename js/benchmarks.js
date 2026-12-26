/* Tabbed kinetic benchmark showcase for index.html.
   Every measurement matches the 15-sample Apple M1 Max (20 Dec 2026) run in tork-benchmarks/results.md. */
(function () {
    "use strict";

    var rowsHost = document.getElementById("bench-list-rows");
    var heroMultEl = document.getElementById("bench-hero-mult");
    var heroTextEl = document.getElementById("bench-hero-text");
    var noteEl = document.getElementById("bench-note");
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-bench-tab]"));
    if (!rowsHost || !tabs.length) return;

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    var CATEGORIES = {
        core: {
            heroMult: "2.6×",
            heroNum: 2.6,
            heroPrefix: "",
            heroSuffix: "×",
            heroDecimals: 1,
            heroText: "faster than Lua 5.5 on closures & calls",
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
            heroMult: "2.1×",
            heroNum: 2.1,
            heroPrefix: "",
            heroSuffix: "×",
            heroDecimals: 1,
            heroText: "faster than Lua 5.5 on binary trees & spectral norm",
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
            heroMult: "−56%",
            heroNum: 56,
            heroPrefix: "−",
            heroSuffix: "%",
            heroDecimals: 0,
            heroText: "less allocated than Luau across all 32 workloads",
            note: "Rounded memory medians including allocator reservations across all 32 workloads. Allocations count total bytes allocated including memory later freed. Lower is better.",
            rows: [
                { name: "Allocated (32 workloads)", sub: "sum of workload medians",    tork: 1117, luau: 2513, lua: 5101, unit: "MiB", badge: "−56%", badgeSub: "vs Luau · −78% Lua" },
                { name: "Standard-state memory",    sub: "fresh VM + stdlib",          tork: 113,  luau: 249,  lua: 18,   unit: "KiB", badge: "−55%", badgeSub: "vs Luau" },
                { name: "Highest peak heap",        sub: "largest workload median",    tork: 83,   luau: 102,  lua: 62,   unit: "MiB", badge: "−19%", badgeSub: "vs Luau" }
            ]
        },
        footprint: {
            heroMult: "2.0×",
            heroNum: 2.0,
            heroPrefix: "",
            heroSuffix: "×",
            heroDecimals: 1,
            heroText: "smaller bytecode than Luau across all 32 workloads",
            note: "Whole KiB (1 KiB = 1,024 B) on Apple M1 Max arm64. Runtime machine code excludes optional batteries. Lower is better.",
            rows: [
                { name: "Bytecode (32 workloads)", sub: "compiled chunks combined",   tork: 18,  luau: 37,  lua: 42,  unit: "KiB", badge: "−51%", badgeSub: "vs Luau · −57% Lua" },
                { name: "Runtime + compiler",      sub: "full embeddable library",    tork: 482, luau: 755, lua: 217, unit: "KiB", badge: "−36%", badgeSub: "vs Luau" },
                { name: "Runtime machine code",    sub: "TORK_NO_COMPILER pure C99",  tork: 251, luau: 251, lua: 170, unit: "KiB", badge: "≈ Luau", badgeSub: "0 dependencies" }
            ]
        }
    };

    var animRaf = null;
    var activeKey = "core";

    function fmtNum(n) {
        return n >= 1000 ? n.toLocaleString("en-US") : String(n);
    }

    function animateHeroMult(cat) {
        if (!heroMultEl) return;
        if (animRaf) window.cancelAnimationFrame(animRaf);
        if (reducedMotion.matches) {
            heroMultEl.textContent = cat.heroMult;
            return;
        }
        var target = cat.heroNum;
        var start = Math.max(0.1, target * 0.45);
        var t0 = performance.now();
        var dur = 260;
        function step(now) {
            var p = Math.min(1, (now - t0) / dur);
            var eased = 1 - Math.pow(1 - p, 3);
            var val = start + (target - start) * eased;
            heroMultEl.textContent = cat.heroPrefix + val.toFixed(cat.heroDecimals) + cat.heroSuffix;
            if (p < 1) {
                animRaf = window.requestAnimationFrame(step);
            } else {
                heroMultEl.textContent = cat.heroMult;
                animRaf = null;
            }
        }
        animRaf = window.requestAnimationFrame(step);
    }

    function render(key, animate) {
        var cat = CATEGORIES[key];
        if (!cat) return;
        activeKey = key;

        tabs.forEach(function (t) {
            var on = t.getAttribute("data-bench-tab") === key;
            t.classList.toggle("active", on);
            t.setAttribute("aria-selected", String(on));
        });

        if (heroTextEl) heroTextEl.textContent = cat.heroText;
        if (noteEl) noteEl.textContent = cat.note;
        if (animate) {
            animateHeroMult(cat);
        } else if (heroMultEl) {
            heroMultEl.textContent = cat.heroMult;
        }

        var html = cat.rows.map(function (r) {
            var max = Math.max(r.tork, r.luau, r.lua, 1);
            var pTork = Math.max(5, (r.tork / max) * 100).toFixed(1);
            var pLuau = Math.max(5, (r.luau / max) * 100).toFixed(1);
            var pLua = Math.max(5, (r.lua / max) * 100).toFixed(1);
            var initW = animate && !reducedMotion.matches ? "4%" : null;
            return (
                '<div class="bench-list-row">' +
                  '<div class="bench-row-label"><strong>' + r.name + '</strong><span>' + r.sub + '</span></div>' +
                  '<div class="bench-row-tracks">' +
                    '<div class="bench-t-line is-tork"><span class="bench-t-lang">Tork</span><span class="bench-t-rail"><span class="bench-t-fill b-tork" data-w="' + pTork + '%" style="width:' + (initW || pTork + "%") + '"></span></span></div>' +
                    '<div class="bench-t-line"><span class="bench-t-lang">Luau</span><span class="bench-t-rail"><span class="bench-t-fill b-luau" data-w="' + pLuau + '%" style="width:' + (initW || pLuau + "%") + '"></span></span></div>' +
                    '<div class="bench-t-line"><span class="bench-t-lang">Lua</span><span class="bench-t-rail"><span class="bench-t-fill b-lua" data-w="' + pLua + '%" style="width:' + (initW || pLua + "%") + '"></span></span></div>' +
                  '</div>' +
                  '<div class="bench-row-mult">' + r.badge + '<small>' + r.badgeSub + '</small></div>' +
                  '<div class="bench-row-nums"><strong>' + fmtNum(r.tork) + " " + r.unit + '</strong><br>' + fmtNum(r.luau) + " · " + fmtNum(r.lua) + " " + r.unit + '</div>' +
                '</div>'
            );
        }).join("");

        rowsHost.innerHTML = html;

        if (animate && !reducedMotion.matches) {
            window.requestAnimationFrame(function () {
                rowsHost.querySelectorAll(".bench-t-fill[data-w]").forEach(function (bar) {
                    bar.style.width = bar.getAttribute("data-w");
                });
            });
        }
    }

    tabs.forEach(function (btn, idx) {
        btn.addEventListener("click", function () {
            render(btn.getAttribute("data-bench-tab"), true);
        });
        btn.addEventListener("keydown", function (e) {
            var next = null;
            if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
            else if (e.key === "ArrowLeft") next = (idx + tabs.length - 1) % tabs.length;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = tabs.length - 1;
            if (next !== null) {
                e.preventDefault();
                tabs[next].focus();
                render(tabs[next].getAttribute("data-bench-tab"), true);
            }
        });
    });

    render(activeKey, false);
})();
