/* Interactive "Swift Syntax -> Zero-Cost Primitives" inspector for features/index.html.
   Every disassembly and output below is captured verbatim from `tork disasm` and `tork run`. */
(function () {
    "use strict";
    var HL = window.TorkHighlight;
    if (!HL) return;

    var CASES = {
        classes: {
            title: "Classes → Metatable Tables",
            sub: "Template object allocation (TOBJ) + inline-cached method & field ops",
            file: "player.tork",
            output: "75",
            code:
                "class Player {\n" +
                "    var hp: Double\n\n" +
                "    func takeDamage(_ dmg: Double) -> Double {\n" +
                "        self.hp -= dmg\n" +
                "        return self.hp\n" +
                "    }\n" +
                "}\n\n" +
                "let p = Player(hp: 100)\n" +
                "print(p.takeDamage(25))",
            disasm:
                "function <anonymous> (line 1, 0 params, vararg, 6 regs, 0 upvalues)\n" +
                "     0 [1] TNEW 0 2 0\n" +
                "     2     TSETF 0 0 \"__index\"\n" +
                "     4 [4] CLOSURE 2 0\n" +
                "     5     TSETF 2 0 \"takeDamage\"\n" +
                "     7 [10] TOBJ 1 0 [\"hp\": nil]\n" +
                "     9     KNUM 2 100\n" +
                "    10     TSETF 2 1 \"hp\"\n" +
                "    12 [11] GGET 2 \"print\"\n" +
                "    14     SELF 3 1 \"takeDamage\"\n" +
                "    16     KNUM 5 25\n" +
                "    17     CALL 3 3 0\n" +
                "    18     CALL 2 0 1\n" +
                "    19     RET 0 1\n" +
                "  function takeDamage (line 4, 2 params, 3 regs, 0 upvalues)\n" +
                "       0 [5] TGETF 2 0 \"hp\"\n" +
                "       2     SUB 2 2 1\n" +
                "       3     TSETF 2 0 \"hp\"\n" +
                "       5 [6] TGETF 2 0 \"hp\"\n" +
                "       7     RET 2 2",
            srcNote: "<strong>Memberwise initializer generated automatically.</strong> Type annotations (<code>Double</code>) are checked by <code>tork check</code> and completely erased from bytecode.",
            bcNote: "<strong>Zero class-runtime overhead:</strong> <code>TOBJ</code> clones a pre-shaped template table (<code>[\"hp\": nil]</code>), and <code>TGETF</code>/<code>TSETF</code>/<code>SELF</code> cache the slot index inline on first access."
        },
        enums: {
            title: "Enums → Tagged Values",
            sub: "Plain cases are interned strings; associated payloads use compact tagged tables",
            file: "state.tork",
            output: "hit 42",
            code:
                "enum Phase {\n" +
                "    case idle\n" +
                "    case attack(power: Double)\n" +
                "}\n\n" +
                "func describe(_ p: Phase) -> String {\n" +
                "    switch p {\n" +
                "    case .idle:\n" +
                "        return \"ready\"\n" +
                "    case .attack(let power):\n" +
                "        return \"hit \\(power)\"\n" +
                "    }\n" +
                "}\n\n" +
                "print(describe(.attack(power: 42)))",
            disasm:
                "function <anonymous> (line 1, 0 params, vararg, 7 regs, 0 upvalues)\n" +
                "     0 [1] TNEW 0 1 0\n" +
                "     2     TSETF 0 0 \"__index\"\n" +
                "     4 [6] CLOSURE 1 0\n" +
                "     5 [15] GGET 2 \"print\"\n" +
                "     7     MOV 3 1\n" +
                "     8     TOBJ 4 0 [:]\n" +
                "    10     KCONST 5 \"attack\"\n" +
                "    11     KNUM 6 42\n" +
                "    12     TFILL 4 2 1 0\n" +
                "    14     CALL 3 2 0\n" +
                "    15     CALL 2 0 1\n" +
                "    16     RET 0 1\n" +
                "  function describe (line 6, 1 params, 5 regs, 0 upvalues)\n" +
                "       0 [7] MOV 1 0\n" +
                "       1     ISTYPE 2 0 7\n" +
                "       2     JF 2 1 ; to 4\n" +
                "       3     TGETN 1 0 0\n" +
                "       4 [8] JNEK 0 \"idle\" ; to 8\n" +
                "       6 [9] KCONST 2 \"ready\"\n" +
                "       7     RET 2 2\n" +
                "       8 [10] JNEK 1 \"attack\" ; to 15\n" +
                "      10     TGETN 2 0 1\n" +
                "      11 [11] KCONST 3 \"hit \"\n" +
                "      12     MOV 4 2\n" +
                "      13     ICAT 3 3 4\n" +
                "      14     RET 3 2\n" +
                "      15 [6] RET 0 1",
            srcNote: "<strong>Exhaustive matching checked statically.</strong> Missing a case in <code>switch</code> is caught by <code>tork check</code> (<code>E1003</code>) before execution.",
            bcNote: "<strong>Direct pointer-equality tag tests:</strong> <code>JNEK</code> compares interned case tags in a single instruction, and <code>TGETN</code> reads payload slot 1 with no hash lookup."
        },
        optionals: {
            title: "Optionals → Nil Guards",
            sub: "No wrapper box allocation — T? is represented as value-or-nil directly",
            file: "lookup.tork",
            output: "30",
            code:
                "func findBonus(_ scores: [String: Double], name: String) -> Double {\n" +
                "    guard let s = scores[name] else {\n" +
                "        return 0\n" +
                "    }\n" +
                "    return s * 2\n" +
                "}\n\n" +
                "print(findBonus([\"ada\": 15], name: \"ada\"))",
            disasm:
                "function <anonymous> (line 1, 0 params, vararg, 5 regs, 0 upvalues)\n" +
                "     0 [1] CLOSURE 0 0\n" +
                "     1 [8] GGET 1 \"print\"\n" +
                "     3     MOV 2 0\n" +
                "     4     TCLONE 3 [\"ada\": 15]\n" +
                "     5     KCONST 4 \"ada\"\n" +
                "     6     CALL 2 3 0\n" +
                "     7     CALL 1 0 1\n" +
                "     8     RET 0 1\n" +
                "  function findBonus (line 1, 2 params, 4 regs, 0 upvalues)\n" +
                "       0 [2] TGET 2 0 1\n" +
                "       1     JNIL 2 1 ; to 3\n" +
                "       2     JMP 2 ; to 5\n" +
                "       3 [3] KNUM 3 0\n" +
                "       4     RET 3 2\n" +
                "       5 [5] MULK 3 2 2\n" +
                "       6     RET 3 2",
            srcNote: "<strong>Dictionary lookups return <code>Double?</code>.</strong> Using <code>s</code> without unwrapping fails <code>tork check</code> (<code>E1001</code>); <code>guard let</code> narrows it to non-nil <code>Double</code>.",
            bcNote: "<strong>7 instructions total for <code>findBonus</code>:</strong> <code>TGET</code> → <code>JNIL</code> → <code>MULK</code>. Zero optional wrapper objects are ever allocated."
        },
        closures: {
            title: "Closures → Flat Upvalues",
            sub: "Lexical capture using open/closed upvalue slots with zero heap frames on hot calls",
            file: "counter.tork",
            output: "11  12",
            code:
                "func makeCounter(start: Double) -> () -> Double {\n" +
                "    var n = start\n" +
                "    return {\n" +
                "        n += 1\n" +
                "        return n\n" +
                "    }\n" +
                "}\n\n" +
                "let next = makeCounter(start: 10)\n" +
                "print(next(), next())",
            disasm:
                "function <anonymous> (line 1, 0 params, vararg, 5 regs, 0 upvalues)\n" +
                "     0 [1] CLOSURE 0 0\n" +
                "     1 [9] MOV 1 0\n" +
                "     2     KNUM 2 10\n" +
                "     3     CALL 1 2 2\n" +
                "     4 [10] GGET 2 \"print\"\n" +
                "     6     MOV 3 1\n" +
                "     7     CALL 3 1 2\n" +
                "     8     MOV 4 1\n" +
                "     9     CALL 4 1 0\n" +
                "    10     CALL 2 0 1\n" +
                "    11     RET 0 1\n" +
                "  function makeCounter (line 1, 1 params, 3 regs, 0 upvalues)\n" +
                "       0 [2] MOV 1 0\n" +
                "       1 [3] CLOSURE 2 0\n" +
                "       2     RET 2 2\n" +
                "    function <anonymous> (line 3, 0 params, 1 regs, 1 upvalues)\n" +
                "      upvalue 0: ref 1\n" +
                "         0 [4] UGET 0 0\n" +
                "         1     ADDK 0 0 1\n" +
                "         2     USET 0 0\n" +
                "         3 [5] UGET 0 0\n" +
                "         4     RET 0 2",
            srcNote: "<strong>Immutable captures copy by value; mutable <code>var</code> captures share a slot.</strong> Notice <code>upvalue 0: ref 1</code> in the inner closure.",
            bcNote: "<strong>Tiny 5-instruction closure body:</strong> <code>UGET</code>, constant-folded <code>ADDK</code>, <code>USET</code>, <code>UGET</code>, <code>RET</code>—using just 1 register."
        },
        async: {
            title: "Async / Await → Stackful Coroutines",
            sub: "Zero-instruction await calls backed by single-threaded cooperative tasks",
            file: "jobs.tork",
            output: "50",
            code:
                "async func loadScore(_ id: Double) -> Double {\n" +
                "    await Task.yield()\n" +
                "    return id * 10\n" +
                "}\n\n" +
                "Task {\n" +
                "    let a = await loadScore(2)\n" +
                "    let b = await loadScore(3)\n" +
                "    print(a + b)\n" +
                "}",
            disasm:
                "function <anonymous> (line 1, 0 params, vararg, 3 regs, 0 upvalues)\n" +
                "     0 [1] CLOSURE 0 0\n" +
                "     1 [6] GGET 1 \"Task\"\n" +
                "     3     CLOSURE 2 1\n" +
                "     4     CALL 1 2 1\n" +
                "     5     RET 0 1\n" +
                "  function loadScore (line 1, 1 params, 2 regs, 0 upvalues)\n" +
                "       0 [2] GPATH 1 Task.yield\n" +
                "       1     CALL 1 1 1\n" +
                "       2 [3] MULK 1 0 10\n" +
                "       3     RET 1 2\n" +
                "  function <anonymous> (line 6, 0 params, 4 regs, 1 upvalues)\n" +
                "    upvalue 0: val 0\n" +
                "       0 [7] UGET 0 0\n" +
                "       1     KNUM 1 2\n" +
                "       2     CALL 0 2 2\n" +
                "       3 [8] UGET 1 0\n" +
                "       4     KNUM 2 3\n" +
                "       5     CALL 1 2 2\n" +
                "       6 [9] GGET 2 \"print\"\n" +
                "       8     ADD 3 0 1\n" +
                "       9     CALL 2 2 1\n" +
                "      10 [6] RET 0 1",
            srcNote: "<strong>No state-machine code bloat or colored-heap futures.</strong> Because Tork-to-Tork calls never recurse on the C stack, any nested call can suspend cleanly.",
            bcNote: "<strong><code>await loadScore(2)</code> is a plain <code>CALL 0 2 2</code>:</strong> zero extra opcodes, zero heap allocation on suspension, and deterministic frame-by-frame scheduling via <code>tk_taskstep</code>."
        }
    };

    function shareCode(text) {
        var bytes = new TextEncoder().encode(text), bin = "";
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    var FIRST = { classes: 10, enums: 8, optionals: 2, closures: 4, async: 7 };
    var load = window.TorkLinked(document.getElementById("lang-src-code"), document.getElementById("lang-bc-code"), document.getElementById("lang-say"));
    var currentKey = "classes";
    var wasmWorker = null;
    var wasmReady = false;
    var pendingRun = null;
    var runLines = [];
    var runTimer = null;

    function runInline() {
        var c = CASES[currentKey];
        var btn = document.getElementById("lang-run-inline");
        var outEl = document.getElementById("lang-summary-out");
        if (!c || !btn || !outEl) return;

        function setBusy(on) {
            btn.disabled = on;
            btn.textContent = on ? "Running…" : "Run";
        }
        function dispatch(code) {
            runLines = [];
            setBusy(true);
            runTimer = window.setTimeout(function () {
                if (wasmWorker) { wasmWorker.terminate(); wasmWorker = null; wasmReady = false; }
                setBusy(false);
                outEl.textContent = "timed out";
            }, 3000);
            wasmWorker.postMessage({ src: code });
        }

        if (!wasmWorker) {
            setBusy(true);
            pendingRun = c.code;
            try {
                wasmWorker = new Worker("../playground/worker.js?v=13");
            } catch (e) {
                setBusy(false);
                outEl.textContent = c.output + " (serve over HTTP for Wasm)";
                return;
            }
            wasmWorker.onmessage = function (ev) {
                var m = ev.data;
                if (m.type === "ready") {
                    wasmReady = true;
                    if (pendingRun !== null) {
                        var s = pendingRun;
                        pendingRun = null;
                        dispatch(s);
                    }
                } else if (m.type === "out") {
                    m.lines.forEach(function (pair) { runLines.push(pair); });
                } else if (m.type === "done") {
                    window.clearTimeout(runTimer);
                    setBusy(false);
                    var outs = runLines.filter(function (p) { return p[0] === "out"; }).map(function (p) { return p[1]; });
                    outEl.textContent = (outs.join(" ") || "(no output)") + " (" + m.ms.toFixed(1) + " ms · wasm)";
                }
            };
            wasmWorker.onerror = function () {
                window.clearTimeout(runTimer);
                setBusy(false);
                wasmWorker = null;
                wasmReady = false;
            };
        } else if (wasmReady) {
            dispatch(c.code);
        } else {
            pendingRun = c.code;
        }
    }

    function select(key) {
        var c = CASES[key];
        if (!c) return;
        currentKey = key;
        document.querySelectorAll("[data-lang-tab]").forEach(function (btn) {
            var on = btn.getAttribute("data-lang-tab") === key;
            btn.classList.toggle("active", on);
            btn.setAttribute("aria-selected", String(on));
        });
        document.getElementById("lang-summary-title").textContent = c.title;
        document.getElementById("lang-summary-sub").textContent = c.sub;
        document.getElementById("lang-summary-out").textContent = c.output;
        document.getElementById("lang-src-file").textContent = c.file;
        load(c.code, c.disasm, FIRST[key]);
        document.getElementById("lang-src-note").innerHTML = c.srcNote;
        document.getElementById("lang-bc-title").textContent = "tork disasm " + c.file;
        document.getElementById("lang-bc-note").innerHTML = c.bcNote;
        document.getElementById("lang-run-link").href = "../playground.html#code=" + shareCode(c.code + "\n");
    }

    document.querySelectorAll("[data-lang-tab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            select(btn.getAttribute("data-lang-tab"));
        });
    });

    var runBtn = document.getElementById("lang-run-inline");
    if (runBtn) runBtn.addEventListener("click", runInline);

    select("classes");

    /* ---- One program, annotated for Swift and Lua programmers. Notes: line -> [differs, text] ---- */
    var LOOT =
        "enum Loot {\n" +
        "    case coins(amount: Double)\n" +
        "    case item(name: String)\n" +
        "}\n" +
        "\n" +
        "func label(_ loot: Loot) -> String {\n" +
        "    switch loot {\n" +
        "    case .coins(let n) where n >= 100: return \"a small fortune\"\n" +
        "    case .coins(let n): return \"\\(n) coins\"\n" +
        "    case .item(let name): return \"one \" .. name\n" +
        "    }\n" +
        "}\n" +
        "\n" +
        "func split(_ total: Double, by players: Double = 2) -> (Double, Double) {\n" +
        "    return (total ~/ players, total % players)\n" +
        "}\n" +
        "\n" +
        "var chest = [Loot.coins(amount: 120), Loot.item(name: \"lamp\")]\n" +
        "chest.append(.coins(amount: 5))\n" +
        "print(#chest, label(chest[1]))\n" +
        "\n" +
        "for (i, loot) in chest.enumerated() {\n" +
        "    print(i, label(loot))\n" +
        "}\n" +
        "\n" +
        "let (each, left) = split(125)\n" +
        "print(\"\\(each) each, \\(left) left\")";
    var FROM = {
        swift: {
            guide: ["from-swift", "Every difference from Swift"],
            notes: {
                2: [0, "Cases carry values."],
                8: [0, "Patterns, bindings and where."],
                10: [1, "Strings join with .. and not +"],
                14: [0, "Labels and default values."],
                15: [1, "~/ is floor division."],
                18: [1, "120 is a Double. An Int is 120i."],
                20: [1, "# is the length, and the first element is 1."],
                22: [1, "The index starts at 1 here too."],
                27: [0, "String interpolation."]
            }
        },
        lua: {
            guide: ["from-lua", "Every difference from Lua and Luau"],
            notes: {
                1: [1, "Enums and classes are part of the language."],
                6: [1, "func and braces. Types are optional, and erased."],
                7: [1, "A real switch, with patterns."],
                10: [0, "Strings still join with .."],
                14: [0, "Functions return several values."],
                15: [1, "~/ is floor division, because // is a comment."],
                18: [1, "let and var, never local. Arrays use [ ]."],
                19: [1, "Table functions are methods."],
                20: [0, "# is the length, and arrays start at 1."],
                27: [1, "Values go straight into the string."]
            }
        }
    };
    function annotate(from) {
        var f = FROM[from], differ = 0;
        document.getElementById("read-lines").innerHTML = LOOT.split("\n").map(function (text, i) {
            var note = f.notes[i + 1];
            if (note && note[0]) differ++;
            return '<div class="read-ln' + (note && note[0] ? " on" : "") + '"><span>' + (i + 1) + "</span><code>" + (HL.tork(text) || " ") + "</code>" +
                (note ? "<em>" + HL.escape(note[1]) + "</em>" : "") + "</div>";
        }).join("");
        document.getElementById("read-say").textContent = differ + " of " + LOOT.split("\n").length + " lines are new to you.";
        var guide = document.getElementById("read-guide");
        guide.href = "../docs/0.2.0/start/" + f.guide[0] + ".html";
        guide.textContent = f.guide[1];
        document.querySelectorAll("[data-from]").forEach(function (b) {
            var on = b.getAttribute("data-from") === from;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", String(on));
        });
    }
    document.querySelectorAll("[data-from]").forEach(function (b) {
        b.addEventListener("click", function () { annotate(b.getAttribute("data-from")); });
    });
    document.getElementById("read-play").href = "../playground.html#code=" + shareCode(LOOT + "\n");
    annotate("swift");
})();
