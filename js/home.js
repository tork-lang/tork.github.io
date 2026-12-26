/* Homepage interactive mini-labs for index.html:
   1. Hero Terminal | Agent setup switcher
   2. Zero-Cost Syntax live WebAssembly runner (playground/worker.js) + real tork disasm
   3. Static Safety (@requires slider, @forbid call-graph SVG, --verify flow)
   4. Compact Bytecode Hardening strip (driven by real window.TORK_SECURITY_DATA)
   5. Lazy-loaded 3D C99+Wasm Engine preview + libtork C99 footprint presets */
(function () {
    "use strict";
    var HL = window.TorkHighlight;
    function esc(s) {
        return HL ? HL.escape(String(s)) : String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function copyWithFeedback(btn, text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).catch(function () {});
        }
        var prev = btn.textContent;
        btn.textContent = "Copied";
        window.setTimeout(function () { btn.textContent = prev; }, 1300);
    }
    function shareCode(text) {
        var bytes = new TextEncoder().encode(text), bin = "";
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    /* ======================================================================
       1. HERO SETUP SWITCHER (Terminal | Agent)
       ====================================================================== */
    (function initHeroSetup() {
        var bodyEl = document.getElementById("hero-setup-body");
        var copyBtn = document.getElementById("hero-setup-copy");
        var tabs = document.querySelectorAll("[data-setup-tab]");
        if (!bodyEl || !tabs.length) return;

        var SETUP = {
            terminal: {
                wrap: false,
                raw: "curl -fsSL https://raw.githubusercontent.com/tork-lang/tork/main/scripts/install.sh | sh\ntork new hello && cd hello && tork run",
                html: '<span class="hero-setup-prompt">$ </span>curl -fsSL https://raw.githubusercontent.com/tork-lang/tork/main/scripts/install.sh | sh\n<span class="hero-setup-prompt">$ </span>tork new hello &amp;&amp; cd hello &amp;&amp; tork run'
            },
            agent: {
                wrap: true,
                raw: "Set up Tork from https://github.com/tork-lang/tork, read skills/tork/SKILL.md, and verify edits with tork check --json.",
                html: '<span class="hero-setup-prompt">&gt; </span>Set up Tork from https://github.com/tork-lang/tork, read skills/tork/SKILL.md, and verify edits with tork check --json.'
            }
        };
        var current = "terminal";

        tabs.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var k = btn.getAttribute("data-setup-tab");
                if (!SETUP[k]) return;
                current = k;
                tabs.forEach(function (b) {
                    var on = b === btn;
                    b.classList.toggle("active", on);
                    b.setAttribute("aria-selected", String(on));
                });
                bodyEl.classList.toggle("is-wrap", !!SETUP[k].wrap);
                bodyEl.innerHTML = SETUP[k].html;
            });
        });

        if (copyBtn) {
            copyBtn.addEventListener("click", function () {
                copyWithFeedback(copyBtn, SETUP[current].raw);
            });
        }
    })();

    /* ======================================================================
       2. ZERO-COST SYNTAX + LIVE WASM RUNNER
       ====================================================================== */
    (function initZeroCost() {
        var srcEl = document.getElementById("zc-src");
        var hlEl = document.getElementById("zc-hl");
        var fileEl = document.getElementById("zc-file");
        var runBtn = document.getElementById("zc-run");
        var runLabel = document.getElementById("zc-run-label");
        var pgLink = document.getElementById("zc-pg-link");
        var outEl = document.getElementById("zc-out");
        var msEl = document.getElementById("zc-ms");
        var bcTitle = document.getElementById("zc-bc-title");
        var bcCode = document.getElementById("zc-bc-code");
        var bcNote = document.getElementById("zc-bc-note");
        var tabs = document.querySelectorAll("[data-zc-tab]");
        if (!srcEl || !tabs.length) return;

        var CASES = {
            classes: {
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
                bcNote: "<strong>Zero class-runtime overhead:</strong> <code>TOBJ</code> clones a pre-shaped template table (<code>[\"hp\": nil]</code>), and <code>TGETF</code>/<code>TSETF</code>/<code>SELF</code> cache the slot index inline on first access."
            },
            enums: {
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
                bcNote: "<strong>Direct interned tag checks:</strong> <code>JNEK</code> tests enum tags by pointer equality in one instruction; <code>TGETN</code> reads associated payloads by slot index with no hash lookup."
            },
            optionals: {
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
                    "  function findBonus (line 1, 2 params, 4 regs, 0 upvalues)\n" +
                    "       0 [2] TGET 2 0 1\n" +
                    "       1     JNIL 2 1 ; to 3\n" +
                    "       2     JMP 2 ; to 5\n" +
                    "       3 [3] KNUM 3 0\n" +
                    "       4     RET 3 2\n" +
                    "       5 [5] MULK 3 2 2\n" +
                    "       6     RET 3 2",
                bcNote: "<strong>7 instructions total for <code>findBonus</code>:</strong> <code>TGET</code> → <code>JNIL</code> → <code>MULK</code>. Zero optional wrapper allocations; <code>T?</code> is value-or-nil directly."
            },
            async: {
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
                bcNote: "<strong><code>await loadScore(2)</code> is a plain <code>CALL 0 2 2</code>:</strong> zero extra opcodes, zero heap-allocated futures, and deterministic stepping via <code>tk_taskstep</code>."
            }
        };

        var worker = null;
        var workerReady = false;
        var pendingSrc = null;
        var timeoutId = null;
        var runLines = [];

        function syncHighlight() {
            hlEl.innerHTML = (HL ? HL.tork(srcEl.value) : esc(srcEl.value)) + "\n";
            pgLink.href = "playground.html#code=" + shareCode(srcEl.value + "\n");
        }

        function setRunning(on) {
            runBtn.disabled = on;
            runBtn.classList.toggle("is-running", on);
            runLabel.textContent = on ? "Running" : "Run";
        }

        function startWorker() {
            if (worker) return;
            try {
                worker = new Worker("playground/worker.js?v=13");
            } catch (e) {
                setRunning(false);
                outEl.className = "zc-out-text is-err";
                outEl.textContent = "WebAssembly worker unavailable (serve over HTTP to run inline).";
                msEl.textContent = "offline";
                return;
            }
            worker.onmessage = function (ev) {
                var msg = ev.data;
                if (msg.type === "ready") {
                    workerReady = true;
                    if (pendingSrc !== null) {
                        var code = pendingSrc;
                        pendingSrc = null;
                        dispatch(code);
                    }
                } else if (msg.type === "out") {
                    msg.lines.forEach(function (pair) { runLines.push(pair); });
                } else if (msg.type === "done") {
                    window.clearTimeout(timeoutId);
                    setRunning(false);
                    var errs = runLines.filter(function (p) { return p[0] === "err"; }).map(function (p) { return p[1]; });
                    var outs = runLines.filter(function (p) { return p[0] === "out"; }).map(function (p) { return p[1]; });
                    if (msg.status !== 0 || errs.length) {
                        outEl.className = "zc-out-text is-err";
                        outEl.textContent = errs.concat(outs).join("\n") || "Error (exit " + msg.status + ")";
                    } else {
                        outEl.className = "zc-out-text";
                        outEl.textContent = outs.length ? outs.join("\n") : "(no output)";
                    }
                    msEl.textContent = "ran in " + msg.ms.toFixed(1) + " ms · libtork wasm";
                }
            };
            worker.onerror = function () {
                window.clearTimeout(timeoutId);
                setRunning(false);
                worker = null;
                workerReady = false;
                outEl.className = "zc-out-text is-err";
                outEl.textContent = "Could not load playground/tork.wasm.";
                msEl.textContent = "error";
            };
        }

        function dispatch(code) {
            runLines = [];
            setRunning(true);
            msEl.textContent = "running…";
            timeoutId = window.setTimeout(function () {
                if (worker) { worker.terminate(); worker = null; workerReady = false; }
                setRunning(false);
                outEl.className = "zc-out-text is-err";
                outEl.textContent = "Stopped after 3 s (infinite loop guard).";
                msEl.textContent = "timed out";
            }, 3000);
            worker.postMessage({ src: code });
        }

        function runCurrent() {
            var code = srcEl.value;
            if (!worker) {
                setRunning(true);
                msEl.textContent = "loading wasm…";
                pendingSrc = code;
                startWorker();
            } else if (!workerReady) {
                pendingSrc = code;
            } else {
                dispatch(code);
            }
        }

        function selectTab(key) {
            var c = CASES[key];
            if (!c) return;
            tabs.forEach(function (b) {
                var on = b.getAttribute("data-zc-tab") === key;
                b.classList.toggle("active", on);
                b.setAttribute("aria-selected", String(on));
            });
            fileEl.textContent = c.file;
            srcEl.value = c.code;
            syncHighlight();
            outEl.className = "zc-out-text";
            outEl.textContent = c.output;
            msEl.textContent = "ready · libtork wasm";
            bcTitle.textContent = "tork disasm " + c.file;
            bcCode.textContent = c.disasm;
            bcNote.innerHTML = c.bcNote;
        }

        srcEl.addEventListener("input", syncHighlight);
        srcEl.addEventListener("keydown", function (e) {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                runCurrent();
            }
        });
        runBtn.addEventListener("click", runCurrent);
        tabs.forEach(function (btn) {
            btn.addEventListener("click", function () {
                selectTab(btn.getAttribute("data-zc-tab"));
            });
        });

        selectTab("classes");
    })();

    /* ======================================================================
       3. STATIC SAFETY, EFFECTS & AGENTS MINI-LAB
       ====================================================================== */
    (function initSafetyLab() {
        var tabs = document.querySelectorAll("[data-sf-tab]");
        var cueEl = document.getElementById("sf-cue");
        if (!tabs.length) return;

        var CUES = {
            requires: "Drag dt to 0 or below to watch tork check reject the call site with E1180",
            forbid: "Toggle between Buggy and Fixed to see transitive @effect(AssetLoad) blocked across the call graph",
            verify: "Step through a real coding-agent loop: catch E1001, explain with exact UTF-16 fix, verify in memory"
        };

        var views = {
            requires: document.getElementById("sf-view-requires"),
            forbid: document.getElementById("sf-view-forbid"),
            verify: document.getElementById("sf-view-verify")
        };

        tabs.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var k = btn.getAttribute("data-sf-tab");
                tabs.forEach(function (b) {
                    var on = b === btn;
                    b.classList.toggle("active", on);
                    b.setAttribute("aria-selected", String(on));
                });
                Object.keys(views).forEach(function (vk) {
                    if (views[vk]) views[vk].hidden = vk !== k;
                });
                if (cueEl && CUES[k]) cueEl.textContent = CUES[k];
            });
        });

        /* --- Sub-demo A: @requires slider --- */
        var slider = document.getElementById("sf-dt-slider");
        var dtVal = document.getElementById("sf-dt-val");
        var dtStamp = document.getElementById("sf-dt-stamp");
        var dtDiag = document.getElementById("sf-dt-diag");
        var dtCode = document.getElementById("sf-dt-code");
        var dtTag = document.getElementById("sf-dt-code-tag");

        function renderDt() {
            if (!slider || !dtCode) return;
            var v = parseFloat(slider.value);
            var s = v.toFixed(1);
            var ok = v > 0;
            var rem = Math.max(0, 1.2 - v).toFixed(1);

            dtVal.textContent = s;
            dtStamp.textContent = ok ? "PROVED · 0 errors" : "E1180 · REJECTED";
            dtStamp.className = "stamp " + (ok ? "stamp-ok" : "stamp-err");
            dtTag.textContent = ok ? "erased in release" : "tork check fails";

            if (ok) {
                dtDiag.className = "sf-diag-box is-ok";
                dtDiag.textContent = "✓ tork check: precondition dt > 0 proved at call site · stepCooldown(1.2, dt: " + s + ") → " + rem + " · 0 bytes added to release bytecode";
            } else {
                dtDiag.className = "sf-diag-box is-err";
                dtDiag.textContent = "error[E1180]: @requires precondition not proven at call site (dt = " + s + " fails dt > 0). Guard with `guard dt > 0 else { return remaining }`.";
            }

            var hl = HL ? HL.tork : esc;
            var cls = ok ? "sf-code-line-hl is-ok" : "sf-code-line-hl is-err";
            dtCode.innerHTML =
                hl("@pure\n@bounded\n") +
                '<span class="' + cls + '">' + hl("@requires(dt > 0)") + "</span>\n" +
                hl("@ensures(result >= 0)\n" +
                   "func stepCooldown(_ remaining: Double, dt: Double) -> Double {\n" +
                   "    let next = remaining - dt\n" +
                   "    return next > 0 ? next : 0\n" +
                   "}\n\n") +
                '<span class="' + cls + '">' + hl("let next = stepCooldown(1.2, dt: " + s + ")") + "</span>";
        }

        if (slider) {
            slider.addEventListener("input", renderDt);
            renderDt();
        }

        /* --- Sub-demo B: @forbid Call Graph --- */
        var modeBtns = document.querySelectorAll("[data-forbid-mode]");
        var graphStamp = document.getElementById("sf-graph-stamp");
        var graphDiag = document.getElementById("sf-graph-diag");
        var graphCode = document.getElementById("sf-graph-code");
        var edge1 = document.getElementById("sf-edge-1");
        var edge2 = document.getElementById("sf-edge-2");
        var nodeMid = document.getElementById("sf-node-mid");
        var nodeLeaf = document.getElementById("sf-node-leaf");

        function renderForbid(mode) {
            var isBug = mode === "bug";
            modeBtns.forEach(function (b) {
                b.classList.toggle("active", b.getAttribute("data-forbid-mode") === mode);
            });
            if (graphStamp) {
                graphStamp.textContent = isBug ? "E1179 · BLOCKED" : "PASSES · --effects=strict";
                graphStamp.className = "stamp " + (isBug ? "stamp-err" : "stamp-ok");
            }
            if (edge1) edge1.style.opacity = isBug ? "1" : "0.14";
            if (edge2) edge2.style.opacity = isBug ? "1" : "0.14";
            if (nodeMid) nodeMid.style.opacity = isBug ? "1" : "0.28";
            if (nodeLeaf) nodeLeaf.style.opacity = isBug ? "1" : "0.28";

            if (graphDiag) {
                graphDiag.className = "sf-diag-box " + (isBug ? "is-err" : "is-ok");
                graphDiag.textContent = isBug
                    ? "error[E1179]: Forbidden effect 'AssetLoad' reached here (stepFrame → spawnBoss → Engine.loadTexture)"
                    : "✓ tork check --effects=strict: stepFrame reaches only WorldWrite; AssetLoad never enters the 60 fps hook.";
            }
            if (graphCode) {
                var hl = HL ? HL.tork : esc;
                if (isBug) {
                    graphCode.innerHTML =
                        hl("import Engine\n\nfunc spawnBoss() {\n    let _ = Engine.loadTexture(\"boss.png\")\n}\n\n@forbid(AssetLoad)\nfunc stepFrame(_ dt: Double) {\n    moveHero(dt * 10)\n") +
                        '<span class="sf-code-line-hl is-err">' + hl("    spawnBoss()   // E1179: AssetLoad forbidden") + "</span>\n" +
                        hl("}");
                } else {
                    graphCode.innerHTML =
                        hl("import Engine\n\n// Preload outside the frame loop:\nlet bossTex = Engine.loadTexture(\"boss.png\")\n\n@forbid(AssetLoad)\nfunc stepFrame(_ dt: Double) {\n") +
                        '<span class="sf-code-line-hl is-ok">' + hl("    moveHero(dt * 10)   // WorldWrite only") + "</span>\n" +
                        hl("}");
                }
            }
        }

        modeBtns.forEach(function (b) {
            b.addEventListener("click", function () {
                renderForbid(b.getAttribute("data-forbid-mode"));
            });
        });
        renderForbid("bug");
    })();

    /* ======================================================================
       4. COMPACT BYTECODE HARDENING STRIP (real window.TORK_SECURITY_DATA)
       ====================================================================== */
    (function initHardeningStrip() {
        var DATA = window.TORK_SECURITY_DATA;
        if (!DATA) return;

        var state = { strip: false, mangle: false, profile: false, encrypt: false };
        var BUCKET_ORDER = [
            { key: "header",    label: "Headers",       cls: "seg-header" },
            { key: "meta",      label: "Paths",         cls: "seg-meta" },
            { key: "strings",   label: "Strings",       cls: "seg-strings" },
            { key: "code",      label: "Bytecode",      cls: "seg-code" },
            { key: "consts",    label: "Constants",     cls: "seg-consts" },
            { key: "debug",     label: "Debug",         cls: "seg-debug" },
            { key: "encrypted", label: "ChaCha20 body", cls: "seg-enc" }
        ];
        var DOMAIN_WORDS = [
            "Sources/Game/main.tork", "CombatRule", "computeDamage",
            "baseCritRate", "armorPiercing", "attack", "armor", "isBoss", "init"
        ];

        function isDomain(s) {
            if (s === "__init" || s === "__index") return false;
            for (var i = 0; i < DOMAIN_WORDS.length; i++) {
                if (s === DOMAIN_WORDS[i]) return true;
            }
            return false;
        }
        function curKey() {
            return (state.strip ? "1" : "0") + (state.mangle ? "1" : "0") +
                   (state.profile ? "1" : "0") + (state.encrypt ? "1" : "0");
        }
        function buildCmd() {
            var parts = ["tork build"];
            if (state.strip) parts.push("--strip");
            if (state.mangle) parts.push("--mangle");
            if (state.profile) parts.push("--profile " + DATA.seed);
            if (state.encrypt) parts.push("--encrypt");
            if (state.strip || state.mangle) parts.push("--symbol-map release.map");
            return parts.join(" ");
        }

        function render() {
            var key = curKey();
            var v = DATA.variants[key] || DATA.variants["0000"];

            ["strip", "mangle", "profile", "encrypt"].forEach(function (k) {
                var cb = document.getElementById("hd-opt-" + k);
                var card = document.querySelector('[data-hd-toggle="' + k + '"]');
                if (cb) cb.checked = state[k];
                if (card) card.classList.toggle("on", state[k]);
            });
            document.querySelectorAll("[data-hd-preset]").forEach(function (btn) {
                btn.classList.toggle("active", btn.getAttribute("data-hd-preset") === key);
            });

            var cliEl = document.getElementById("hd-cli");
            if (cliEl) cliEl.textContent = buildCmd();

            var baseSize = DATA.variants["0000"].size;
            var diff = v.size - baseSize;
            var pct = Math.round((diff / baseSize) * 100);
            var sizeEl = document.getElementById("hd-size");
            var deltaEl = document.getElementById("hd-size-delta");
            if (sizeEl) sizeEl.textContent = v.size + " B";
            if (deltaEl) {
                if (diff === 0) {
                    deltaEl.textContent = "baseline";
                    deltaEl.className = "metric-badge badge-neutral";
                } else if (diff < 0) {
                    deltaEl.textContent = diff + " B (" + pct + "%)";
                    deltaEl.className = "metric-badge badge-good";
                } else {
                    deltaEl.textContent = "+" + diff + " B";
                    deltaEl.className = "metric-badge badge-neutral";
                }
            }

            var leakedEl = document.getElementById("hd-leaked");
            var leakedBadge = document.getElementById("hd-leaked-badge");
            if (leakedEl) leakedEl.textContent = String(v.domainCount);
            if (leakedBadge) {
                if (v.domainCount === 0) {
                    leakedBadge.textContent = state.encrypt ? "ChaCha20 ciphertext" : "0 domain names";
                    leakedBadge.className = "metric-badge badge-good";
                } else {
                    leakedBadge.textContent = "in plaintext";
                    leakedBadge.className = "metric-badge badge-warn";
                }
            }

            var entEl = document.getElementById("hd-entropy");
            var entBar = document.getElementById("hd-entropy-bar");
            if (entEl) entEl.textContent = v.entropy.toFixed(2) + " b/B";
            if (entBar) {
                entBar.style.width = Math.min(100, Math.round((v.entropy / 8) * 100)) + "%";
                entBar.className = "ent-fill " + (v.entropy >= 7 ? "ent-high" : "ent-low");
            }

            var wordNote = document.getElementById("hd-word-note");
            if (wordNote) {
                wordNote.innerHTML = state.encrypt
                    ? "Payload encrypted with 96-bit nonce · first ciphertext word: <code>" + esc(v.firstWord) + "</code>"
                    : "First instruction word: <code>" + esc(v.firstWord) + "</code> (" + (state.profile ? "Profiled Layout 2" : "Standard Layout 0") + ")";
            }

            var barHost = document.getElementById("hd-stack-bar");
            var legHost = document.getElementById("hd-stack-legend");
            if (barHost && legHost) {
                var total = v.size || 1;
                barHost.innerHTML = BUCKET_ORDER.filter(function (b) { return (v.buckets[b.key] || 0) > 0; }).map(function (b) {
                    var w = ((v.buckets[b.key] / total) * 100).toFixed(2);
                    return '<span class="stack-seg ' + b.cls + '" style="width:' + w + '%" title="' + esc(b.label) + ": " + v.buckets[b.key] + ' B"></span>';
                }).join("");
                legHost.innerHTML = BUCKET_ORDER.filter(function (b) { return (v.buckets[b.key] || 0) > 0; }).map(function (b) {
                    return '<span class="legend-item" style="cursor:default"><i class="legend-dot ' + b.cls + '"></i>' + esc(b.label) + " <span>" + v.buckets[b.key] + " B</span></span>";
                }).join("");
            }

            var strHost = document.getElementById("hd-strings");
            var strSub = document.getElementById("hd-str-sub");
            if (strHost) {
                if (state.encrypt) {
                    if (strSub) strSub.textContent = "0 readable strings";
                    strHost.innerHTML = '<div class="sec-strings-clean"><span><strong>Encrypted at rest:</strong> zero readable identifiers, module paths, or string literals appear anywhere in <code>Game.tkb</code>.</span></div>';
                } else {
                    if (strSub) strSub.textContent = v.domainCount + " domain · " + v.strings.length + " total";
                    strHost.innerHTML = v.strings.map(function (s) {
                        var cls = isDomain(s) ? "str-exposed" : "str-internal";
                        return '<span class="str-chip ' + cls + '">' + esc(s) + "</span>";
                    }).join("");
                }
            }

            var disasmEl = document.getElementById("hd-disasm");
            var vmTag = document.getElementById("hd-vm-tag");
            if (disasmEl) {
                disasmEl.textContent = v.disasm;
                disasmEl.className = "sec-disasm-pre" + (state.encrypt ? " is-enc" : state.profile ? " is-prof" : "");
            }
            if (vmTag) {
                vmTag.textContent = state.encrypt ? "ChaCha20 + L2" : state.profile ? "Profiled (L2)" : "Standard (L0)";
            }
        }

        ["strip", "mangle", "profile", "encrypt"].forEach(function (k) {
            var cb = document.getElementById("hd-opt-" + k);
            if (!cb) return;
            cb.addEventListener("change", function () {
                state[k] = cb.checked;
                if (k === "encrypt" && state.encrypt) state.profile = true;
                if (k === "profile" && !state.profile) state.encrypt = false;
                render();
            });
        });

        document.querySelectorAll("[data-hd-preset]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var p = btn.getAttribute("data-hd-preset");
                state.strip = p[0] === "1";
                state.mangle = p[1] === "1";
                state.profile = p[2] === "1";
                state.encrypt = p[3] === "1";
                render();
            });
        });

        var copyBtn = document.getElementById("hd-copy");
        if (copyBtn) {
            copyBtn.addEventListener("click", function () {
                copyWithFeedback(copyBtn, buildCmd());
            });
        }

        render();
    })();

    /* ======================================================================
       5. EMBED IN TWO FILES: LAZY 3D C99+WASM ENGINE + FOOTPRINT PRESETS
       ====================================================================== */
    (function initEmbedSection() {
        /* --- Footprint presets (real tests/libtork/dist.py Linux x64 -O2 .text sizes) --- */
        var FP = {
            full: {
                size: "538.0 KB",
                bar: 100,
                delta: "full build baseline",
                deltaCls: "badge-neutral",
                note: "Includes compiler, task scheduler, and all 11 standard library modules.",
                cmd: "cc -std=c99 -O2 -Ibuild/dist host.c build/dist/tork.c -lm -o app",
                code:
                    'tk_State *L = tk_newstate(NULL, NULL, NULL);\n' +
                    'tk_openlibs(L);\n' +
                    'tk_sandbox(L);\n' +
                    'if (tkL_loadstring(L, "print(1 + 2)") == TK_OK) {\n' +
                    '    tk_pcall(L, 0, 0, TK_NOHANDLER);\n' +
                    '}'
            },
            game: {
                size: "302.1 KB",
                bar: 56,
                delta: "−235.9 KB (−44%)",
                deltaCls: "badge-good",
                note: "Compiler, os, and debug stripped; loads precompiled hardened .tkb bundles.",
                cmd: "cc -std=c99 -O2 -DTORK_NO_COMPILER -DTORK_NO_LIB_OS -DTORK_NO_LIB_DEBUG -Ibuild/dist host.c build/dist/tork.c -lm -o game",
                code:
                    'tk_Config cfg = { .heap_limit = 8 * 1024 * 1024 };\n' +
                    'tk_State *L = tk_newstate(NULL, NULL, &cfg);\n' +
                    'tk_openlibs(L);\n' +
                    'tk_sandbox(L);\n' +
                    'tkL_loadbundle(L, game_tkb, game_tkb_len);\n' +
                    'tk_pcall(L, 0, 0, TK_NOHANDLER);'
            },
            minimal: {
                size: "182.7 KB",
                bar: 34,
                delta: "−355.3 KB (−66%)",
                deltaCls: "badge-good",
                note: "Core VM + GC + base library only; ideal for embedded plugins and Wasm.",
                cmd: "cc -std=c99 -O2 -DTORK_NO_COMPILER -DTORK_NO_TASK -DTORK_NO_LIB_STRING -DTORK_NO_LIB_TABLE ... host.c tork.c -lm -o mini",
                code:
                    'tk_Config cfg = { .heap_limit = 2 * 1024 * 1024 };\n' +
                    'tk_State *L = tk_newstate(NULL, NULL, &cfg);\n' +
                    'tk_openbase(L);\n' +
                    'tk_sandbox(L);\n' +
                    'tkL_loadbundle(L, plugin_tkb, plugin_tkb_len);\n' +
                    'tk_pcall(L, 0, 0, TK_NOHANDLER);'
            }
        };

        var fpBtns = document.querySelectorAll("[data-em-fp]");
        var fpSize = document.getElementById("em-fp-size");
        var fpDelta = document.getElementById("em-fp-delta");
        var fpBar = document.getElementById("em-fp-bar");
        var fpNote = document.getElementById("em-fp-note");
        var fpCmd = document.getElementById("em-fp-cmd");
        var fpCode = document.getElementById("em-fp-code");
        var fpCopy = document.getElementById("em-fp-copy");
        var activeFp = "game";

        function selectFp(key) {
            var p = FP[key];
            if (!p) return;
            activeFp = key;
            fpBtns.forEach(function (b) {
                b.classList.toggle("active", b.getAttribute("data-em-fp") === key);
            });
            if (fpSize) fpSize.textContent = p.size;
            if (fpDelta) {
                fpDelta.textContent = p.delta;
                fpDelta.className = "metric-badge " + p.deltaCls;
            }
            if (fpBar) fpBar.style.width = p.bar + "%";
            if (fpNote) fpNote.textContent = p.note;
            if (fpCmd) fpCmd.textContent = p.cmd;
            if (fpCode) fpCode.textContent = p.code;
        }

        fpBtns.forEach(function (b) {
            b.addEventListener("click", function () { selectFp(b.getAttribute("data-em-fp")); });
        });
        if (fpCopy) {
            fpCopy.addEventListener("click", function () {
                copyWithFeedback(fpCopy, FP[activeFp].cmd);
            });
        }
        selectFp("game");

        /* --- Lazy-booted 3D C99+Wasm Engine preview --- */
        var card = document.getElementById("em-3d-card");
        var wrap = document.getElementById("em-canvas-wrap");
        var canvas = document.getElementById("em-viewport");
        var loadingEl = document.getElementById("em-loading");
        var metricsEl = document.getElementById("em-3d-metrics");
        var sceneBtns = document.querySelectorAll("[data-em-scene]");
        var addCubeBtn = document.getElementById("em-add-cube");
        if (!card || !canvas || !wrap) return;

        var SCENES = {
            ring:
                'import Engine\nimport Math\n' +
                'Engine.setSky(top: Vector(0.06, 0.10, 0.20), bottom: Vector(0.18, 0.25, 0.38))\n' +
                'let center = Engine.spawn(kind: "cube", position: Vector(0, 1.1, 0), color: Vector(0.95, 0.45, 0.22), scale: Vector(1.2, 1.2, 1.2), name: "center")\n' +
                'let ringCount = 6\nvar ring: [Engine.Entity] = []\n' +
                'for i in 1...ringCount {\n' +
                '    let a = (i - 1) * (Math.pi * 2 / ringCount)\n' +
                '    let k = i % 2 == 0 ? "pyramid" : "sphere"\n' +
                '    let c = i % 2 == 0 ? Vector(0.24, 0.80, 0.96) : Vector(0.42, 0.92, 0.56)\n' +
                '    ring.append(Engine.spawn(kind: k, position: Vector(Math.cos(a) * 3.4, 0.9, Math.sin(a) * 3.4), color: c, scale: Vector(0.75, 0.75, 0.75)))\n' +
                '}\n' +
                'public func update(_ dt: Double) {\n' +
                '    let t = Engine.time()\n' +
                '    center.rotate(Vector(dt * 0.65, dt * 1.05, 0))\n' +
                '    for (i, item) in ring.enumerated() {\n' +
                '        let a = t * 0.75 + (i - 1) * (Math.pi * 2 / ringCount)\n' +
                '        item.position = Vector(Math.cos(a) * 3.4, 0.9 + Math.sin(t * 2.4 + i) * 0.35, Math.sin(a) * 3.4)\n' +
                '        item.rotate(Vector(0, dt * 1.4, dt * 0.45))\n' +
                '    }\n' +
                '}\n',
            solar:
                'import Engine\nimport Math\n' +
                'Engine.setSky(top: Vector(0.02, 0.03, 0.08), bottom: Vector(0.08, 0.11, 0.20))\n' +
                'let sun = Engine.spawn(kind: "sphere", position: Vector(0, 1.4, 0), color: Vector(1.0, 0.76, 0.22), scale: Vector(1.7, 1.7, 1.7), name: "sun")\n' +
                'let inner = Engine.spawn(kind: "sphere", position: Vector(2.4, 1.4, 0), color: Vector(0.92, 0.42, 0.28), scale: Vector(0.55, 0.55, 0.55), name: "inner")\n' +
                'let earth = Engine.spawn(kind: "sphere", position: Vector(4.0, 1.4, 0), color: Vector(0.25, 0.68, 0.96), scale: Vector(0.85, 0.85, 0.85), name: "earth")\n' +
                'let moon = Engine.spawn(kind: "cube", position: Vector(4.9, 1.4, 0), color: Vector(0.84, 0.86, 0.90), scale: Vector(0.28, 0.28, 0.28), name: "moon")\n' +
                'public func update(_ dt: Double) {\n' +
                '    let t = Engine.time()\n' +
                '    sun.rotate(Vector(0, dt * 0.4, 0))\n' +
                '    inner.position = Vector(Math.cos(t * 1.9) * 2.3, 1.4, Math.sin(t * 1.9) * 2.3)\n' +
                '    let ex = Math.cos(t * 0.95) * 4.0\n    let ez = Math.sin(t * 0.95) * 4.0\n' +
                '    earth.position = Vector(ex, 1.4, ez)\n    earth.rotate(Vector(0, dt * 1.8, 0))\n' +
                '    moon.position = Vector(ex + Math.cos(t * 4.2) * 1.05, 1.55 + Math.sin(t * 4.2) * 0.2, ez + Math.sin(t * 4.2) * 1.05)\n' +
                '}\n'
        };

        var currentSrc = SCENES.ring;
        var booted = false;
        var visible = false;
        var rafId = null;
        var M = null;
        var api = null;
        var ctx = canvas.getContext("2d", { alpha: false });
        var imgData = null;
        var fps = 60.0;
        var lastTime = 0;
        var lastMetric = 0;

        function resize() {
            if (!api) return;
            var r = wrap.getBoundingClientRect();
            var w = Math.max(240, Math.min(720, Math.round(r.width)));
            var h = Math.max(220, Math.min(420, Math.round(r.height)));
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w;
                canvas.height = h;
                api.resize(w, h);
                imgData = ctx.createImageData(w, h);
            }
        }

        function drawOnce(now) {
            if (!api) return;
            if (!lastTime) lastTime = now;
            var dt = Math.min(0.05, (now - lastTime) / 1000);
            lastTime = now;
            if (dt > 1e-4) fps = fps * 0.92 + (1 / dt) * 0.08;
            api.step(dt);
            var w = api.width(), h = api.height();
            if (w > 0 && h > 0) {
                api.render(fps, 0);
                var ptr = api.pixels();
                if (!imgData || imgData.width !== w || imgData.height !== h) {
                    canvas.width = w;
                    canvas.height = h;
                    imgData = ctx.createImageData(w, h);
                }
                imgData.data.set(M.HEAPU8.subarray(ptr, ptr + w * h * 4));
                ctx.putImageData(imgData, 0, 0);
            }
            if (now - lastMetric > 250) {
                lastMetric = now;
                metricsEl.textContent = Math.round(fps) + " FPS · " + api.objectCount() + " objects";
            }
        }

        function loop(now) {
            if (!visible || document.hidden) {
                rafId = null;
                lastTime = 0;
                return;
            }
            drawOnce(now);
            rafId = window.requestAnimationFrame(loop);
        }

        function kickLoop() {
            if (api && visible && !document.hidden && !rafId) {
                lastTime = 0;
                rafId = window.requestAnimationFrame(loop);
            }
        }

        function loadScript(src, cb, onErr) {
            var s = document.createElement("script");
            s.src = src;
            s.onload = cb;
            s.onerror = onErr;
            document.head.appendChild(s);
        }

        function boot() {
            if (booted) return;
            booted = true;
            metricsEl.textContent = "Loading Wasm…";
            loadScript("demo/engine.js?v=3", function () {
                if (typeof window.createTorkEngine !== "function") {
                    loadingEl.textContent = "Serve over HTTP to launch 3D WebAssembly demo.";
                    metricsEl.textContent = "offline";
                    return;
                }
                window.createTorkEngine({
                    locateFile: function (path, prefix) { return prefix + path + "?v=3"; },
                    print: function () {},
                    printErr: function () {}
                }).then(function (mod) {
                    M = mod;
                    api = {
                        init: M.cwrap("wasm_init", "number", ["number", "number"]),
                        resize: M.cwrap("wasm_resize", null, ["number", "number"]),
                        reload: M.cwrap("wasm_reload", "number", ["string"]),
                        step: M.cwrap("wasm_step", "number", ["number"]),
                        render: M.cwrap("wasm_render", "number", ["number", "number"]),
                        pixels: M.cwrap("wasm_pixels", "number", []),
                        width: M.cwrap("wasm_width", "number", []),
                        height: M.cwrap("wasm_height", "number", []),
                        orbit: M.cwrap("wasm_orbit", null, ["number", "number"]),
                        zoom: M.cwrap("wasm_zoom", null, ["number"]),
                        resetCamera: M.cwrap("wasm_reset_camera", null, []),
                        objectCount: M.cwrap("wasm_object_count", "number", []),
                        appendSpawn: M.cwrap("wasm_append_spawn", "string", ["string", "string"])
                    };
                    var r = wrap.getBoundingClientRect();
                    var w = Math.max(240, Math.min(720, Math.round(r.width) || 560));
                    var h = Math.max(220, Math.min(420, Math.round(r.height) || 320));
                    canvas.width = w;
                    canvas.height = h;
                    api.init(w, h);
                    imgData = ctx.createImageData(w, h);
                    api.reload(currentSrc);

                    loadingEl.hidden = true;
                    sceneBtns.forEach(function (b) { b.disabled = false; });
                    if (addCubeBtn) addCubeBtn.disabled = false;
                    drawOnce(performance.now());
                    kickLoop();
                }).catch(function () {
                    loadingEl.textContent = "Could not initialize 3D WebAssembly engine.";
                    metricsEl.textContent = "unavailable";
                });
            }, function () {
                loadingEl.textContent = "Could not load demo/engine.js.";
                metricsEl.textContent = "unavailable";
            });
        }

        /* Drag-to-orbit & scroll-to-zoom */
        var dragging = false, lx = 0, ly = 0;
        canvas.addEventListener("pointerdown", function (e) {
            if (e.button !== 0 || !api) return;
            dragging = true; lx = e.clientX; ly = e.clientY;
            canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener("pointermove", function (e) {
            if (!dragging || !api) return;
            api.orbit(-(e.clientX - lx) * 0.008, (e.clientY - ly) * 0.008);
            lx = e.clientX; ly = e.clientY;
        });
        function stopDrag(e) {
            if (!dragging) return;
            dragging = false;
            if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
                canvas.releasePointerCapture(e.pointerId);
            }
        }
        canvas.addEventListener("pointerup", stopDrag);
        canvas.addEventListener("pointercancel", stopDrag);
        canvas.addEventListener("wheel", function (e) {
            if (!api) return;
            e.preventDefault();
            api.zoom(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.012, 1.2));
        }, { passive: false });

        sceneBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var key = btn.getAttribute("data-em-scene");
                if (!api || !SCENES[key]) return;
                currentSrc = SCENES[key];
                sceneBtns.forEach(function (b) { b.classList.toggle("active", b === btn); });
                api.resetCamera();
                api.reload(currentSrc);
                metricsEl.textContent = Math.round(fps) + " FPS · " + api.objectCount() + " objects";
            });
        });
        if (addCubeBtn) {
            addCubeBtn.addEventListener("click", function () {
                if (!api) return;
                currentSrc = api.appendSpawn(currentSrc, "cube");
                api.reload(currentSrc);
                metricsEl.textContent = Math.round(fps) + " FPS · " + api.objectCount() + " objects";
            });
        }

        if (typeof ResizeObserver !== "undefined") {
            new ResizeObserver(function () { window.requestAnimationFrame(resize); }).observe(wrap);
        }
        document.addEventListener("visibilitychange", kickLoop);

        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    visible = en.isIntersecting;
                    if (visible) {
                        boot();
                        kickLoop();
                    }
                });
            }, { rootMargin: "220px 0px" }).observe(card);
        } else {
            visible = true;
            boot();
        }
    })();
})();
