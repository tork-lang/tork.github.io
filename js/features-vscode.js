/* Interactive VS Code Workbench Tour for features/vscode.html.
   Every feature, shortcut, setting, and panel matches tork-lang/tork-vscode. */
(function () {
    "use strict";

    var TABS = {
        lsp: {
            title: "Language Server, Inlay Hints & Explain",
            sub: "Semantic tokens, live diagnostics with evidence, @effect completion, quick fixes, and Tork: Explain",
            cmd: "tork lsp",
            winTitle: "score.tork — Visual Studio Code (Tork)",
            shortcut: "Cmd+. Quick Fix · Tork: Explain",
            statusLeft: "⚙ Tork LSP: Ready (0.2.0)",
            statusRight: "1 Error · Semantic Tokens · UTF-8 · Tork",
            sidebar:
                '<div class="vscode-side-hd">Explorer</div>' +
                '<div class="vscode-test-row">▾ Sources/Game</div>' +
                '<div class="vscode-test-row vs-file-on" style="padding-left:14px">score.tork <span class="vs-err-dot">1</span></div>' +
                '<div class="vscode-test-row" style="padding-left:14px">combat.tork</div>' +
                '<div class="vscode-test-row">Package.tork</div>' +
                '<div class="vscode-test-row">.torkrc</div>' +
                '<div class="vscode-side-hd" style="margin-top:14px">Outline</div>' +
                '<div class="vscode-test-row">ƒ readScore</div>' +
                '<div class="vscode-test-row">ƒ bonus</div>',
            main:
                '<div class="vs-code-pane">' +
                '<div class="vs-ln"><span>1</span><div><span class="vs-kw">public func</span> <span class="vs-fn">readScore</span>(_ board: <span class="vs-ty">[String: Double]</span>, player: <span class="vs-ty">String</span>) -&gt; <span class="vs-ty">Double</span> {</div></div>' +
                '<div class="vs-ln"><span>2</span><div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="vs-kw">let</span> raw<span class="vs-inlay">: Double?</span> = board[player]</div></div>' +
                '<div class="vs-ln vs-ln-focus"><span>3</span><div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="vs-kw">return</span> <span class="vs-squig">raw + 10</span></div></div>' +
                '<div class="vs-ln"><span>4</span><div>}</div></div>' +
                '<div class="vscode-hover">' +
                '<div class="vh-attr">error[E1001] · \'Double?\' may be nil: unwrap it before \'+\'</div>' +
                '<div class="vh-sig">Inferred: Double? · Fact: board[player] may return nil for a missing key (line 2)</div>' +
                '<div class="vs-qf-row">' +
                '<span class="vs-qf-btn">💡 Quick Fix: Use 0 when raw is nil → (raw ?? 0)</span>' +
                '<span class="vs-qf-btn vs-qf-soft">Explain E1001</span>' +
                '</div></div>' +
                '<div class="vs-suggest">' +
                '<div class="vs-suggest-hd">Attribute &amp; effect completion (triggered on <code>@</code> or inside <code>@forbid(</code>)</div>' +
                '<div class="vs-suggest-row is-sel"><span>@pure</span><em>Forbid side effects and global mutation</em></div>' +
                '<div class="vs-suggest-row"><span>@forbid(Random)</span><em>Reject transitive effect Random</em></div>' +
                '<div class="vs-suggest-row"><span>@requires(...)</span><em>Precondition contract</em></div>' +
                '</div></div>',
            highlights: [
                { head: "Semantic Tokens + TextMate", body: "Colors modules, classes, enums, protocols, read-only <code>let</code>s, parameters, and <code>///</code> doc tags accurately." },
                { head: "Inlay Type Hints", body: "Displays inferred types inline (like <code>: Double?</code>) without cluttering source code." },
                { head: "Quick Fixes & Rename", body: "Applies proven nil defaults, <code>let</code> → <code>var</code>, doc skeletons, workspace rename, and fix-all-on-save." }
            ]
        },
        debug: {
            title: "Integrated Source-Level Debugger (DAP)",
            sub: "Conditional breakpoints, logpoints, stepping, locals & upvalues, watch eval, and runtime contract traps",
            cmd: "tork debug --dap",
            winTitle: "cooldown.tork — Debugging (Tork)",
            shortcut: "F5 Continue · F10 Step Over · F11 Step Into",
            statusLeft: "🟠 Debugging: cooldown.tork (checkContracts: true)",
            statusRight: "Paused on breakpoint :4 · Tork",
            sidebar:
                '<div class="vscode-side-hd">Variables · Locals</div>' +
                '<div class="vscode-test-row"><span class="vs-var">remaining</span> = <span class="vs-num">0.2</span></div>' +
                '<div class="vscode-test-row"><span class="vs-var">dt</span> = <span class="vs-num">0.5</span></div>' +
                '<div class="vscode-test-row"><span class="vs-var">next</span> = <span class="vs-num">-0.3</span></div>' +
                '<div class="vscode-side-hd" style="margin-top:12px">Call Stack</div>' +
                '<div class="vscode-test-row vs-file-on">stepCooldown :4</div>' +
                '<div class="vscode-test-row">updatePlayer :19</div>' +
                '<div class="vscode-test-row">&lt;main&gt; :31</div>' +
                '<div class="vscode-side-hd" style="margin-top:12px">Breakpoints</div>' +
                '<div class="vscode-test-row"><span style="color:#ff7b6b">●</span> cooldown.tork:4</div>' +
                '<div class="vscode-test-row"><span style="color:#7ed184">☑</span> Uncaught Errors</div>',
            main:
                '<div class="vs-code-pane">' +
                '<div class="vs-ln"><span>1</span><div><span class="vs-attr">@pure</span> <span class="vs-attr">@requires</span>(dt &gt; 0) <span class="vs-attr">@ensures</span>(result &gt;= 0)</div></div>' +
                '<div class="vs-ln"><span>2</span><div><span class="vs-kw">func</span> <span class="vs-fn">stepCooldown</span>(_ remaining: <span class="vs-ty">Double</span>, dt: <span class="vs-ty">Double</span>) -&gt; <span class="vs-ty">Double</span> {</div></div>' +
                '<div class="vs-ln"><span>3</span><div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="vs-kw">let</span> next = remaining - dt</div></div>' +
                '<div class="vs-ln vs-ln-break"><span class="vs-bp">●</span><div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="vs-kw">return</span> next &gt; 0 ? next : 0</div></div>' +
                '<div class="vs-ln"><span>5</span><div>}</div></div>' +
                '<div class="vscode-hover" style="margin-top:14px">' +
                '<div class="vh-sig">Debug Console (live expression evaluation in paused frame)</div>' +
                '<div>&gt; next &gt; 0 ? next : 0</div>' +
                '<div style="color:#7ed184">0</div>' +
                '<div style="margin-top:4px">&gt; remaining - dt</div>' +
                '<div style="color:#f6b394">-0.3</div>' +
                '</div></div>',
            highlights: [
                { head: "Rich Breakpoints", body: "Supports conditional expressions, hit counts, log messages, and pausing on uncaught or all runtime errors." },
                { head: "Inspect & Edit State", body: "Browse locals, captured upvalues, tables, and metatables—and mutate variables or evaluate expressions while paused." },
                { head: "Contract-Checked Sessions", body: "Set <code>\"checkContracts\": true</code> in <code>launch.json</code> (or <code>tork.checkContracts</code>) to trap <code>@requires</code>/<code>@ensures</code> failures live." }
            ]
        },
        inline: {
            title: "Inline REPL Evaluation (Ctrl+Enter)",
            sub: "Evaluate expressions, selections, or declarations inline with auto-synced imports and definitions",
            cmd: "tork repl --json",
            winTitle: "scratch.tork — Inline Evaluation (Tork)",
            shortcut: "Ctrl+Enter Eval · Ctrl+Alt+Enter File · Esc Clear",
            statusLeft: "⚙ Tork REPL: Active (folder session)",
            statusRight: "2 inline results · UTF-8 · Tork",
            sidebar:
                '<div class="vscode-side-hd">REPL Session</div>' +
                '<div class="vscode-test-row"><span class="vscode-pass">●</span> Warm per folder</div>' +
                '<div class="vscode-test-row">Synced: <code>Player</code></div>' +
                '<div class="vscode-test-row">Synced: <code>import Math</code></div>' +
                '<div class="vscode-side-hd" style="margin-top:14px">Session Commands</div>' +
                '<div class="vscode-test-row">Show REPL Output</div>' +
                '<div class="vscode-test-row">Clear Inline Results</div>' +
                '<div class="vscode-test-row">Restart REPL</div>',
            main:
                '<div class="vs-code-pane">' +
                '<div class="vs-ln"><span>1</span><div><span class="vs-kw">import</span> Math</div></div>' +
                '<div class="vs-ln"><span>2</span><div><span class="vs-kw">class</span> <span class="vs-ty">Player</span> { <span class="vs-kw">var</span> hp: <span class="vs-ty">Double</span> }</div></div>' +
                '<div class="vs-ln"><span>3</span><div></div></div>' +
                '<div class="vs-ln"><span>4</span><div><span class="vs-kw">let</span> hero = Player(hp: 100)<span class="vscode-inline-val">⇒ [hp: 100]</span></div></div>' +
                '<div class="vs-ln vs-ln-focus"><span>5</span><div>Math.hypot(3, 4) * 15<span class="vscode-inline-val">⇒ 75</span></div></div>' +
                '<div class="vs-ln"><span>6</span><div>hero.hp / 0<span class="vscode-inline-val" style="background:rgba(224,92,68,.24);color:#ffb3a3">⚠ inf</span></div></div>' +
                '<div class="vscode-hover">' +
                '<div class="vh-sig">Hover inline result for full value &amp; printed stdout</div>' +
                '<div class="vh-doc">Before each evaluation, modified imports, <code>func</code>, <code>class</code>, <code>enum</code>, <code>protocol</code>, and <code>extension</code> declarations are synced automatically into the REPL session.</div>' +
                '</div></div>',
            highlights: [
                { head: "Auto-Synced Declarations", body: "Edit a class or function and hit <code>Ctrl+Enter</code> on a test expression—declarations update in the session automatically." },
                { head: "Per-Folder Working Directory", body: "Relative <code>require(\"./...\")</code> paths and package imports resolve identically to <code>tork run</code>." },
                { head: "Zero-Friction Cleanup", body: "Press <code>Esc</code> or edit a line to clear decorations instantly, or reset state anytime with <em>Tork: Restart REPL</em>." }
            ]
        },
        tests: {
            title: "Test Explorer & Contract Profiles",
            sub: "Auto-discovers Tests/ suites, runs tests with or without --check-contracts, and debugs individual tests",
            cmd: "tork test --check-contracts --json",
            winTitle: "cooldown_test.tork — Test Explorer (Tork)",
            shortcut: "Click gutter ▶ Run or Debug · Profile: Run (Check Contracts)",
            statusLeft: "✓ Tests: 3/3 passed (Check Contracts)",
            statusRight: "1.4 ms · Tork",
            sidebar:
                '<div class="vscode-side-hd">Test Explorer</div>' +
                '<div class="vscode-test-row">▾ Tests/GameTests</div>' +
                '<div class="vscode-test-row" style="padding-left:10px"><span class="vscode-pass">✓</span> cooldown_test.tork</div>' +
                '<div class="vscode-test-row vs-file-on" style="padding-left:22px"><span class="vscode-pass">✓</span> clamps at zero</div>' +
                '<div class="vscode-test-row" style="padding-left:22px"><span class="vscode-pass">✓</span> ticks normally</div>' +
                '<div class="vscode-test-row" style="padding-left:10px"><span class="vscode-pass">✓</span> combat_test.tork</div>' +
                '<div class="vscode-test-row" style="padding-left:22px"><span class="vscode-pass">✓</span> deterministic damage</div>' +
                '<div class="vscode-side-hd" style="margin-top:12px">Run Profiles</div>' +
                '<div class="vscode-test-row">• Run (Default)</div>' +
                '<div class="vscode-test-row vs-file-on">• Run (Check Contracts)</div>' +
                '<div class="vscode-test-row">• Debug</div>',
            main:
                '<div class="vs-code-pane">' +
                '<div class="vs-ln"><span>1</span><div><span class="vs-kw">import</span> GameCore</div></div>' +
                '<div class="vs-ln"><span>2</span><div></div></div>' +
                '<div class="vs-ln vs-ln-focus"><span class="vscode-pass">✓</span><div><span class="vs-fn">test</span>(<span class="vs-str">"clamps at zero"</span>) {</div></div>' +
                '<div class="vs-ln"><span>4</span><div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="vs-kw">let</span> next = stepCooldown(0.2, dt: 0.5)</div></div>' +
                '<div class="vs-ln"><span>5</span><div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="vs-fn">expectEqual</span>(next, 0)</div></div>' +
                '<div class="vs-ln"><span>6</span><div>}</div></div>' +
                '<div class="vscode-hover">' +
                '<div class="vh-sig" style="color:#7ed184">✓ clamps at zero passed in 1.2 ms (contracts enforced)</div>' +
                '<div class="vh-doc">Executed with <code>tork test --check-contracts --json</code> from the package root. Any <code>@requires</code> or <code>@ensures</code> failure reports directly on the failing test line.</div>' +
                '</div></div>',
            highlights: [
                { head: "Live Discovery", body: "Lists every test under <code>Tests/</code> or <code>tests/</code> automatically via <code>tork test --json --list</code>." },
                { head: "Contract Test Profile", body: "Built-in <strong>Run (Check Contracts)</strong> profile toggles <code>--check-contracts</code> without changing your code." },
                { head: "One-Click Test Debugging", body: "Debug any single test case under <code>tork debug --dap</code> with automatic <code>--filter</code> scoping." }
            ]
        },
        tools: {
            title: "Disassembly, Live Doc Preview & Symbolication",
            sub: "Inspect VM bytecode, preview generated Markdown docs on save, and decode stripped release traces side-by-side",
            cmd: "tork disasm · tork doc · tork symbolicate",
            winTitle: "Split View — Disassembly & Symbolicate (Tork)",
            shortcut: "Tork: Disassemble File · Symbolicate Crash Trace...",
            statusLeft: "⚙ Tork Tools: -O1 Disasm · TORKMAP 1",
            statusRight: "Read-only virtual docs · Tork",
            sidebar:
                '<div class="vscode-side-hd">Tool Views</div>' +
                '<div class="vscode-test-row vs-file-on">Disassemble (-O1)</div>' +
                '<div class="vscode-test-row">Preview Docs (Live)</div>' +
                '<div class="vscode-test-row">Symbolicate Trace</div>' +
                '<div class="vscode-side-hd" style="margin-top:14px">Release Map</div>' +
                '<div class="vscode-test-row">release.map</div>' +
                '<div class="vscode-test-row">M m0 Sources/Game/…</div>' +
                '<div class="vscode-test-row">S d computeDamage</div>',
            main:
                '<div class="vs-split-pane">' +
                '<div class="vs-code-pane" style="border-right:1px solid #2b2d34">' +
                '<div class="vscode-side-hd" style="margin-bottom:8px">Tork: Disassemble File (-O1)</div>' +
                '<pre class="vs-mini-pre">function takeDamage (2 params, 3 regs)\n  0 [5] TGETF 2 0 "hp"\n  2     SUB   2 2 1\n  3     TSETF 2 0 "hp"\n  5 [6] TGETF 2 0 "hp"\n  7     RET   2 2</pre>' +
                '</div>' +
                '<div class="vs-code-pane">' +
                '<div class="vscode-side-hd" style="margin-bottom:8px">Tork: Symbolicate Crash Trace</div>' +
                '<pre class="vs-mini-pre"><span style="color:#f6b394"># Stripped production frame:</span>\n=m0#1+11: attempt to index nil\n\n<span style="color:#7ed184"># Decoded with release.map:</span>\nSources/Game/main.tork:18\n  in CombatRule.computeDamage</pre>' +
                '</div></div>',
            highlights: [
                { head: "Live Disassembly", body: "Check exact register usage and instruction counts at <code>-O0</code>, <code>-O1</code>, or <code>-O2</code> without leaving the editor." },
                { head: "Live Doc Preview", body: "<code>Tork: Preview Documentation</code> runs <code>tork doc</code> into a Markdown preview that refreshes automatically on save." },
                { head: "Off-Device Symbolication", body: "Decode stripped <code>=m0#1+11</code> production crash traces right inside VS Code against your CI <code>release.map</code>." }
            ]
        }
    };

    function select(key) {
        var t = TABS[key];
        if (!t) return;
        document.querySelectorAll("[data-vs-tab]").forEach(function (btn) {
            var on = btn.getAttribute("data-vs-tab") === key;
            btn.classList.toggle("active", on);
            btn.setAttribute("aria-selected", String(on));
        });
        document.getElementById("vs-title").textContent = t.title;
        document.getElementById("vs-sub").textContent = t.sub;
        document.getElementById("vs-cmd").textContent = t.cmd;
        document.getElementById("vs-win-title").textContent = t.winTitle;
        document.getElementById("vs-win-shortcut").textContent = t.shortcut;
        document.getElementById("vs-sidebar").innerHTML = t.sidebar;
        document.getElementById("vs-main").innerHTML = t.main;
        document.getElementById("vs-status-left").textContent = t.statusLeft;
        document.getElementById("vs-status-right").textContent = t.statusRight;
        document.getElementById("vs-highlights").innerHTML = t.highlights.map(function (h) {
            return '<div class="sec-card"><h3>' + h.head + '</h3><p class="muted" style="margin:0;font-size:14px;line-height:1.55">' + h.body + '</p></div>';
        }).join("");
    }

    document.querySelectorAll("[data-vs-tab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            select(btn.getAttribute("data-vs-tab"));
        });
    });

    select("lsp");
})();
