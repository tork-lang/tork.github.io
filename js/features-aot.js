/* The Native page: AOT against the interpreter, the C one function becomes, struct memory, and targets.
   Times come from tork-benchmarks/data/results-aot.json, the C from `tork build --aot --emit-c`,
   the bytecode from `tork disasm`, and the targets from `tork targets`. */
(function () {
    "use strict";
    var $ = function (id) { return document.getElementById(id); };
    var HL = window.TorkHighlight;

    function press(buttons, on) {
        buttons.forEach(function (b) {
            b.classList.toggle("active", b === on);
            b.setAttribute("aria-pressed", String(b === on));
        });
    }
    function all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

    /* ---- Benchmarks: milliseconds in the order of LANGS ---- */
    var LANGS = ["Tork interpreted", "Tork AOT", "Luau native", "LuaJIT", "Swift", "Blood", "Python"];
    var VERSIONS = ["0.3.0", "0.3.0", "0.741", "2.1", "6.2.4", "0.0.24", "3.14.6"];
    /* data:start */
    var RUNS = {
        "nbody": [524.7, 21.8, 152.8, 51.6, 34.4, 18.7, 2689.5],
        "fib": [147.3, 14.1, 99.3, 21.8, 15.9, 16.2, 382.7],
        "spectralnorm": [271.6, 13.7, 51.7, 16.8, 13.7, 13.0, 1682.3],
        "particles": [291.8, 15.1, 119.7, 35.7, 7.9, 7.4, 497.2],
        "strings": [236.4, 39.8, 244.0, 154.0, 516.9, 33.5, 191.9],
        "loops": [242.4, 44.3, 143.5, 63.1, 46.0, 45.5, 1205.5],
        "mandelbrot": [396.9, 57.8, 194.0, 75.0, 56.8, 57.8, 1888.3],
        "matmul": [145.9, 89.9, 39.6, 12.3, 5.9, 1.4, 400.4],
        "fannkuch": [164.7, 139.6, 106.4, 27.2, 14.5, 12.2, 415.7],
        "binarytrees": [338.9, 227.4, 292.6, 259.0, 227.7, 146.6, 631.2],
        "array": [264.0, 61.4, 201.4, 79.8, 29.2, 17.1, 1020.9],
        "map": [220.2, 129.4, 224.1, 123.0, 207.1, 44.4, 331.1],
        "classes": [305.8, 3.1, 341.6, 143.3, 1.6, 1.8, 576.7],
        "sort": [379.7, 86.7, 373.0, 553.4, 100.9, 130.3, 361.1]
    };
    var NOTE = "Median of 15 runs on Apple M1 Max, 28 Dec 2026. Tork’s generated C was compiled with Apple clang 17.0.0 (clang-1700.6.4.2) at -O3. Swift and Blood use their own compilers, Luau native and LuaJIT (build 2.1.1795877850) generate machine code themselves, and Python is interpreted. Luau runs sandboxed, as its own command does; Tork doesn’t. Lower is better.";
    /* data:end */
    /* What a reader needs to know before believing a ratio. */
    var WHY = {
        classes: "Tork AOT, Swift and Blood remove most of the objects this benchmark creates.",
        matmul: "Tork’s arrays are untyped in this benchmark, so AOT gains little; Swift’s and Blood’s are typed.",
        fannkuch: "Tork’s arrays are untyped in this benchmark, so AOT gains little; Swift’s and Blood’s are typed.",
        strings: "Swift spends its time here in String(format:)."
    };

    function ms(n) { return n < 10 ? n.toFixed(1) : String(Math.round(n)); }

    function race(name, button) {
        var t = RUNS[name], gears = all("#race-rotors .gear");
        press(all("#race-pick button"), button);
        gears[0].style.setProperty("--ms", t[0]);
        gears[1].style.setProperty("--ms", t[1]);
        $("race-vm").textContent = ms(t[0]);
        $("race-aot").textContent = ms(t[1]);
        var ratio = t[0] / t[1];
        $("race-verdict").textContent = ratio.toFixed(ratio < 10 ? 1 : 0) + "× faster than the interpreter on " + name;
        $("race-note").textContent = (WHY[name] ? WHY[name] + " " : "") + NOTE;
        var order = t.map(function (v, i) { return [v, i]; }).sort(function (a, b) { return a[0] - b[0]; });
        var max = order[order.length - 1][0];
        $("race-field").innerHTML = order.map(function (o) {
            return '<div class="' + (o[1] === 1 ? "is-aot" : o[1] === 0 ? "is-vm" : "") + '"><span>' + LANGS[o[1]] + " <small>" + VERSIONS[o[1]] + '</small></span><i style="width:' +
                (o[0] / max * 100).toFixed(2) + '%"></i><span>' + ms(o[0]) + " ms</span></div>";
        }).join("");
    }
    Object.keys(RUNS).forEach(function (name, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = name;
        b.addEventListener("click", function () { race(name, b); });
        $("race-pick").appendChild(b);
        if (i === 0) race(name, b);
    });
    $("race-pause").addEventListener("click", function () {
        var paused = $("race-rotors").classList.toggle("is-paused");
        this.textContent = paused ? "Play" : "Pause";
        this.setAttribute("aria-pressed", String(paused));
    });

    /* ---- One function, as bytecode and as C: [source line, text] ---- */
    var CODE = [
        "struct Boid {",
        "    var x: Double",
        "    var y: Double",
        "    var speed: Double",
        "}",
        "",
        "func step(_ flock: [Boid], _ dt: Double) -> Double {",
        "    var total = 0.0",
        "    for i in 1...#flock {",
        "        flock[i].x += flock[i].speed * dt",
        "        total += flock[i].x",
        "    }",
        "    return total",
        "}"
    ];
    var REST = "\n\nlet flock: [Boid] = []\nfor i in 1...1000 {\n    flock.append(Boid(x: 0, y: 0, speed: i))\n}\nprint(step(flock, 0.5))\n";
    var OUT = {
        vm: {
            title: "tork disasm boids.tork",
            unit: [" instruction.", " instructions."],
            none: " emits no instructions here.",
            note: "The function <code>step</code>. Every step decodes an instruction, checks types and looks up fields.",
            ops: [
                [0, "function step (line 7, 2 params, 9 regs, 0 upvalues)"],
                [8, "     0 [8] KNUM 2 0"],
                [9, "     1 [9] KNUM 3 1"],
                [9, "     2     LEN 4 0"],
                [9, "     3     RFORPREP 3 15 ; to 19"],
                [10, "     4 [10] TGET 6 0 3"],
                [10, "     5     TGETF 7 6 \"x\""],
                [10, "     7     TGET 8 0 3"],
                [10, "     8     TGETF 8 8 \"speed\""],
                [10, "    10     MUL 8 8 1"],
                [10, "    11     ADD 7 7 8"],
                [10, "    12     TSETF 7 6 \"x\""],
                [11, "    14 [11] TGET 6 0 3"],
                [11, "    15     TGETF 6 6 \"x\""],
                [11, "    17     ADD 2 2 6"],
                [9, "    18 [9] RFORLOOP 3 -15 ; to 4"],
                [13, "    19 [13] RET 2 2"]
            ]
        },
        aot: {
            title: "tork build --aot --emit-c out boids.tork",
            unit: [" line of C.", " lines of C."],
            say: { 9: "Line 9 becomes the loop around them." },
            none: " needs no C of its own.",
            note: "The struct and the loop of <code>step</code>, as written. Left out: declarations, and the loop’s setup with its one bounds check.",
            ops: [
                [1, "typedef struct tork_s_0 {"],
                [2, "    double x;"],
                [3, "    double y;"],
                [4, "    double speed;"],
                [1, "} tork_s_0;"],
                [0, ""],
                [7, "static double p0_fast(tk_State *L, tka_PackedArr * pa_r0, double d_r1)"],
                [7, "{"],
                [0, "    ..."],
                [8, "    d_r2 = (double)0;"],
                [0, "    ..."],
                [9, "bb_1:"],
                [10, "    p0_r6 = &_pd_0[(size_t)(_il_3 - 1)];"],
                [10, "    d_r7 = p0_r6->x;"],
                [10, "    p0_r8 = &_pd_0[(size_t)(_il_3 - 1)];"],
                [10, "    d_r8 = p0_r8->speed;"],
                [10, "    d_r8 = (d_r8 * d_r1);"],
                [10, "    d_r7 = (d_r7 + d_r8);"],
                [10, "    p0_r6->x = d_r7;"],
                [11, "    p0_r6 = &_pd_0[(size_t)(_il_3 - 1)];"],
                [11, "    d_r6 = p0_r6->x;"],
                [11, "    d_r2 = (d_r2 + d_r6);"],
                [9, "    if (tki_likely(++_il_3 <= _ih_3)) { d_r3 = (double)_il_3; goto bb_1; }"],
                [0, "    ..."],
                [13, "    return d_r2;"]
            ]
        }
    };
    var kind = "aot", line = 10, srcEls = [], opEls = [];

    function showLine(n) {
        line = n;
        var o = OUT[kind], count = 0;
        srcEls.forEach(function (el, i) {
            el.classList.toggle("on", i + 1 === n);
            if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", String(i + 1 === n));
        });
        o.ops.forEach(function (op, i) {
            var on = op[0] === n;
            if (on) count++;
            opEls[i].classList.toggle("on", on);
        });
        $("c-say").textContent = o.say && o.say[n] || "Line " + n + (count ? " becomes " + count + o.unit[count === 1 ? 0 : 1] : o.none);
    }
    function showKind(k) {
        var o = OUT[kind = k];
        press(all("[data-becomes]"), document.querySelector('[data-becomes="' + k + '"]'));
        $("c-title").textContent = o.title;
        $("c-note").innerHTML = o.note;
        $("c-ops").textContent = "";
        opEls = o.ops.map(function (op) {
            var el = document.createElement("span");
            el.className = "op";
            el.textContent = op[1] || " ";
            if (op[0]) {
                el.setAttribute("data-line", op[0]);
                el.addEventListener("click", function () { showLine(op[0]); });
            }
            $("c-ops").appendChild(el);
            return el;
        });
        showLine(line);
    }
    srcEls = CODE.map(function (text, i) {
        var plain = /^[\s}]*$/.test(text), el = document.createElement(plain ? "div" : "button");
        el.className = "ln";
        el.innerHTML = "<span>" + (i + 1) + "</span><span>" + HL.tork(text) + "</span>";
        if (!plain) {
            el.type = "button";
            el.addEventListener("click", function () { showLine(i + 1); });
        }
        $("c-src").appendChild(el);
        return el;
    });
    all("[data-becomes]").forEach(function (b) {
        b.addEventListener("click", function () { showKind(b.getAttribute("data-becomes")); });
    });
    showKind("aot");
    $("c-play").href = "../playground.html#code=" + btoa(CODE.join("\n") + REST).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    /* ---- Memory of 1,000 Boids: bytes held after a full collection ---- */
    var MEM = {
        vm: { bytes: 200688, say: "1,000 objects, about 200 bytes each." },
        aot: { bytes: 25072, say: "1 block with room for 1,024. 8× smaller." }
    };
    var cells = $("mem-cells"), CELL = 64, full = Math.ceil(MEM.vm.bytes / CELL), frag = document.createDocumentFragment();
    for (var i = 0; i < full; i++) frag.appendChild(document.createElement("i"));
    cells.appendChild(frag);
    function memory(k) {
        var m = MEM[k], used = Math.ceil(m.bytes / CELL), kb = (m.bytes / 1000).toFixed(0);
        press(all("[data-mem]"), document.querySelector('[data-mem="' + k + '"]'));
        for (var i = 0; i < full; i++) cells.children[i].className = i < used ? "" : "off";
        $("mem-kb").textContent = kb;
        $("mem-say").textContent = m.say;
        cells.setAttribute("aria-label", kb + " KB in squares of 64 bytes");
    }
    all("[data-mem]").forEach(function (b) {
        b.addEventListener("click", function () { memory(b.getAttribute("data-mem")); });
    });
    memory("aot");

    /* ---- Targets ---- */
    var PLATFORMS = [
        { name: "Desktop", cmd: "tork build --aot --release -O 2 --target macos game.tork -o game", say: "One program for Apple silicon and Intel.", rows: [
            ["macos", "Universal: arm64 and x86_64. Also <code>macos-arm64</code> and <code>macos-x64</code>. Program, library or XCFramework."],
            ["linux-x64, linux-arm64", "Program, static library or shared library."],
            ["windows-x64, windows-arm64", "Not supported yet. <code>--emit-c</code> writes the C files there."]
        ] },
        { name: "iOS", cmd: "tork build --aot --release -O 2 --target ios --kind xcframework --emit-header Rules.h Rules.tork -o Rules.xcframework", say: "An XCFramework for device and simulator.", rows: [
            ["ios", "Both slices in one XCFramework, or static libraries."],
            ["ios-arm64, iossim-arm64", "One slice at a time: device or simulator."]
        ] },
        { name: "Android", cmd: "tork build --aot --release -O 2 --target android --kind shared rules.tork -o rules", say: "Shared libraries for arm64 and x86_64.", rows: [
            ["android", "arm64-v8a and x86_64 together. API 24 and later, aligned for 16 KiB pages."],
            ["android-arm64, android-x64", "One ABI at a time: program, static library or shared library."]
        ] },
        { name: "Web", cmd: "tork build --aot --release -O 2 --target web-wasm32 game.tork -o game.js", say: "A .js loader and its .wasm module.", rows: [
            ["web-wasm32", "Built with Emscripten and WebAssembly’s own exceptions."]
        ] },
        { name: "Consoles", cmd: "tork build --aot --release -O 2 --target portable-c99 --kind c-project game.tork -o dist/game", say: "Plain C99 for any SDK or engine.", rows: [
            ["portable-c99", "Sources with no POSIX headers and a <code>CMakeLists.txt</code>, to compile inside a console SDK, Unreal or Godot."]
        ] }
    ];
    PLATFORMS.forEach(function (p, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = p.name;
        b.addEventListener("click", pick);
        $("tg-pick").appendChild(b);
        function pick() {
            press(all("#tg-pick button"), b);
            $("tg-cmd").textContent = p.cmd;
            $("tg-say").textContent = p.say;
            $("tg-rows").innerHTML = p.rows.map(function (r) {
                return '<div class="row"><h3><code>' + r[0].replace(/, /g, "<br>") + "</code></h3><p>" + r[1] + "</p></div>";
            }).join("");
        }
        if (i === 0) pick();
    });
    $("tg-copy").addEventListener("click", function () { window.TorkCopy(this, $("tg-cmd").textContent); });
})();
