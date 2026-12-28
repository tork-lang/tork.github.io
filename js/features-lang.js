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

    /* ---- The same bug in Lua and in Tork ----
       Every output is copied from a run of Lua 5.5.1, `tork check` or `tork run`. */
    var BUGS = [
        {
            "tab": "Missing value",
            "file": "shop",
            "lua": "local prices = { sword = 120, potion = 15 }\n\nlocal function sell(name)\n    local price = prices[name]\n    return price / 2\nend\n\nprint(sell(\"sword\"))\nprint(sell(\"shield\"))",
            "luaLine": 5,
            "luaOut": "60.0\nlua: shop.lua:5: attempt to perform arithmetic on a nil value (local 'price')",
            "luaSay": "The game stops when a player tries to sell a shield.",
            "tork": "let prices: [String: Double] = [\"sword\": 120, \"potion\": 15]\n\nfunc sell(_ name: String) -> Double {\n    let price = prices[name]\n    return price / 2\n}\n\nprint(sell(\"sword\"))\nprint(sell(\"shield\"))",
            "torkLine": 5,
            "torkOut": "error[E1001]: 'Double?' may be nil: unwrap it before '/'\n  --> shop.tork:5:18\n  |\n5 |     return price / 2\n  |                  ^",
            "torkCmd": "tork check shop.tork",
            "torkSay": "The type says the price may be missing, so you must handle it."
        },
        {
            "tab": "Typo",
            "file": "player",
            "lua": "local player = { health = 100 }\n\nlocal function hit(amount)\n    player.heatlh = player.health - amount\nend\n\nhit(60)\nhit(60)\nprint(player.health)",
            "luaLine": 4,
            "luaOut": "100",
            "luaSay": "No error. The player can never die.",
            "tork": "class Player {\n    var health = 100\n\n    func hit(_ amount: Double) {\n        self.heatlh = self.health - amount\n    }\n}\n\nlet player = Player()\nplayer.hit(60)\nplayer.hit(60)\nprint(player.health)",
            "torkLine": 5,
            "torkOut": "error[E1009]: 'Player' has no member 'heatlh'\n  --> player.tork:5:14\n  |\n5 |         self.heatlh = self.health - amount\n  |              ^^^^^^",
            "torkCmd": "tork check player.tork",
            "torkSay": "A class has the fields it declares, and no others."
        },
        {
            "tab": "New case",
            "file": "enemy",
            "lua": "local function speed(kind)\n    if kind == \"walker\" then return 2 end\n    if kind == \"runner\" then return 6 end\n    -- \"flyer\" was added last week\nend\n\nlocal x = 0\nx = x + speed(\"flyer\")",
            "luaLine": 8,
            "luaOut": "lua: enemy.lua:8: attempt to perform arithmetic on a nil value",
            "luaSay": "Every new flyer stops the game.",
            "tork": "enum Enemy {\n    case walker, runner\n    case flyer  // added last week\n}\n\nfunc speed(_ kind: Enemy) -> Double {\n    switch kind {\n    case .walker: return 2\n    case .runner: return 6\n    }\n}\n\nprint(speed(.flyer))",
            "torkLine": 7,
            "torkOut": "error[E1003]: switch does not cover Enemy.flyer\n  --> enemy.tork:7:5\n  |\n7 |     switch kind {\n  |     ^^^^^^",
            "torkCmd": "tork check enemy.tork",
            "torkSay": "Add an enemy, and the checker lists each switch that forgot it."
        },
        {
            "tab": "Shared data",
            "file": "spawn",
            "lua": "local spawn = { x = 0, y = 0 }\n\nlocal a = spawn\nlocal b = spawn\na.x = 50\n\nprint(b.x)",
            "luaLine": 5,
            "luaOut": "50",
            "luaSay": "No error. Moving one enemy moves them all.",
            "tork": "struct Point {\n    var x: Double\n    var y: Double\n}\n\nlet spawn = Point(x: 0, y: 0)\nvar a = spawn\nlet b = spawn\na.x = 50\n\nprint(b.x)",
            "torkLine": 0,
            "torkOut": "0",
            "torkCmd": "tork run spawn.tork",
            "torkSay": "Nothing to catch: a struct is copied, so the bug can’t happen."
        },
        {
            "tab": "Swapped values",
            "file": "heal",
            "lua": "local function heal(amount, seconds)\n    return amount .. \" hp over \" .. seconds .. \" s\"\nend\n\n-- meant: 50 hp over 3 seconds\nprint(heal(3, 50))",
            "luaLine": 6,
            "luaOut": "3 hp over 50 s",
            "luaSay": "No error. The numbers are just wrong.",
            "tork": "func heal(amount: Double, seconds: Double) -> String {\n    return \"\\(amount) hp over \\(seconds) s\"\n}\n\n// meant: 50 hp over 3 seconds\nprint(heal(3, 50))",
            "torkLine": 6,
            "torkOut": "error[E1024]: argument 1 needs the label 'amount:'\n  --> heal.tork:6:12\n  |\n6 | print(heal(3, 50))\n  |            ^",
            "torkCmd": "tork check heal.tork",
            "torkSay": "Arguments have names, so the call says what each number is."
        },
        {
            "tab": "Hidden garbage",
            "file": "update",
            "lua": "local function update(bullets, dt)\n    for i, b in ipairs(bullets) do\n        bullets[i] = { x = b.x + b.vx * dt, vx = b.vx }\n    end\nend\n\nlocal bullets = {}\nfor i = 1, 1000 do bullets[i] = { x = 0, vx = i } end\n\ncollectgarbage(\"stop\")\nlocal before = collectgarbage(\"count\")\nfor frame = 1, 60 do update(bullets, 1 / 60) end\nprint((collectgarbage(\"count\") - before) // 1 .. \" KB of garbage a second\")",
            "luaLine": 3,
            "luaOut": "5625.0 KB of garbage a second",
            "luaSay": "No error. The game stutters when the collector runs.",
            "tork": "class Bullet {\n    var x = 0\n    var vx = 0\n}\n\n@forbid(Alloc)\npublic func update(_ bullets: [Bullet], dt: Double) {\n    for i in 1...#bullets {\n        let b = bullets[i]\n        bullets[i] = Bullet(x: b.x + b.vx * dt, vx: b.vx)\n    }\n}",
            "torkLine": 10,
            "torkOut": "error[E1179]: 'update' forbids effect 'Alloc', which is performed here\n  --> update.tork:10:22\n   |\n10 |         bullets[i] = Bullet(x: b.x + b.vx * dt, vx: b.vx)\n   |                      ^^^^^^",
            "torkCmd": "tork check update.tork",
            "torkSay": "This function promises not to allocate, and the checker holds it to that."
        }
    ];
    var LUA_KEY = /\b(local|function|return|if|then|end|for|in|do|while|nil|and|or|not|else)\b/;

    function lua(text) {
        return text.split(/(--.*$|"[^"]*"|\b\d+(?:\.\d+)?\b|\b[a-z]+\b)/).map(function (t) {
            var cls = /^--/.test(t) ? "com" : /^"/.test(t) ? "str" : /^\d/.test(t) ? "num" : LUA_KEY.test(t) ? "key" : "";
            return cls ? '<span class="tk-' + cls + '">' + HL.escape(t) + "</span>" : HL.escape(t);
        }).join("");
    }
    function lines(id, code, bad, paint) {
        document.getElementById(id).innerHTML = code.split("\n").map(function (text, i) {
            return '<div class="ln' + (i + 1 === bad ? " on" : "") + '"><span>' + (i + 1) + "</span><span>" + paint(text) + "</span></div>";
        }).join("");
    }
    var bugTabs = document.getElementById("bug-tabs");
    function showBug(n) {
        var b = BUGS[n], put = function (id, text) { document.getElementById(id).textContent = text; };
        Array.prototype.forEach.call(bugTabs.children, function (t, i) {
            t.classList.toggle("active", i === n);
            t.setAttribute("aria-pressed", String(i === n));
        });
        lines("bug-lua", b.lua, b.luaLine, lua);
        lines("bug-tork", b.tork, b.torkLine, HL.tork);
        put("bug-lua-file", b.file + ".lua"); put("bug-lua-cmd", "lua " + b.file + ".lua");
        put("bug-lua-out", b.luaOut); put("bug-lua-say", b.luaSay);
        put("bug-tork-file", b.file + ".tork"); put("bug-tork-cmd", b.torkCmd);
        put("bug-tork-out", b.torkOut); put("bug-tork-say", b.torkSay);
        document.getElementById("bug-play").href = "../playground.html#code=" + shareCode(b.tork + "\n");
    }
    BUGS.forEach(function (b, n) {
        var t = document.createElement("button");
        t.type = "button";
        t.textContent = b.tab;
        t.addEventListener("click", function () { showBug(n); });
        bugTabs.appendChild(t);
    });
    showBug(0);
})();
