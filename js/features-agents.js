/* Interactive Agent Verification Loop lab for features/agents.html.
   All JSON responses and exit codes below are captured verbatim from `tork check` and `tork test`. */
(function () {
    "use strict";
    var HL = window.TorkHighlight;

    function esc(s) {
        return HL ? HL.escape(String(s)) : String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    var SCENARIOS = {
        nil: {
            cli: "tork check --explain score.tork:3:16 --json",
            title: "Nil Safety & Structured Fix (E1001)",
            sub: "Dictionary lookup returns Double?; checker proves why and emits an exact fix edit",
            badge: "exit 0 after --verify",
            p1Name: "1. score.tork (agent draft)",
            p1Tag: "E1001",
            p1Html: function () {
                return HL.tork(
                    "public func readScore(\n" +
                    "    _ board: [String: Double],\n" +
                    "    player: String\n" +
                    ") -> Double {\n" +
                    "    let raw = board[player]\n" +
                    "    return raw + 10   // <- Double? may be nil\n" +
                    "}"
                );
            },
            p1Note: "<strong>Static check catches missing unwrap:</strong> <code>'Double?' may be nil: unwrap it before '+'</code>.",
            p2Name: "2. tork check --explain --json",
            p2Tag: "explain.response",
            p2Text: JSON.stringify({
                type: "explain.response",
                data: {
                    inferred: "Double?",
                    facts: [{
                        message: "board[player] may return nil for a missing key.",
                        at: { file: "score.tork", range: { start: { line: 1, character: 14 }, end: { line: 1, character: 27 } } }
                    }],
                    assumptions: ["board satisfies its declared type [String: Double]."],
                    fixes: [{
                        type: "fix",
                        data: {
                            title: "Use 0 when raw is nil",
                            behavior: "changes",
                            edits: [{
                                file: "score.tork",
                                range: { start: { line: 2, character: 11 }, end: { line: 2, character: 14 } },
                                text: "(raw ?? 0)"
                            }]
                        }
                    }]
                }
            }, null, 2),
            p2Note: "<strong>No guesswork for the agent:</strong> gives the inferred type, source fact, assumption, and exact UTF-16 edit.",
            p3Name: "3. tork check --verify fix1.patch --json",
            p3Tag: "0 diagnostics",
            p3Html: function () {
                return (
                    "--- score.tork\n+++ score.tork\n@@ -1,4 +1,4 @@\n" +
                    " public func readScore(_ board: [String: Double], player: String) -> Double {\n" +
                    "     let raw = board[player]\n" +
                    '<span class="feat-diff-del">-    return raw + 10</span>' +
                    '<span class="feat-diff-add">+    return (raw ?? 0) + 10</span>' +
                    " }\n\n" +
                    "// verify.response (checked in memory, 0 files written):\n" +
                    JSON.stringify({
                        type: "verify.response",
                        data: { snapshot: "1214b-39a48a1432fa2-1", files: [{ file: "score.tork", diagnostics: [] }] }
                    }, null, 2)
                );
            },
            p3Note: "<strong>Verified without touching disk:</strong> exit code <code>0</code> confirms zero remaining errors or warnings."
        },
        effect: {
            cli: "tork check --effects=strict --json combat.tork",
            title: "Static Effect & Capability Boundary (E1179)",
            sub: "@forbid(Random) rejects calls to Math.random() before a single line executes",
            badge: "exit 0 after fix",
            p1Name: "1. combat.tork (violates @forbid)",
            p1Tag: "E1179",
            p1Html: function () {
                return HL.tork(
                    "import Math\n\n" +
                    "@forbid(Random)\n" +
                    "public func deterministicDamage(_ base: Double) -> Double {\n" +
                    "    let jitter = Math.random()   // <- @effect(Random)\n" +
                    "    return base + jitter\n" +
                    "}"
                );
            },
            p1Note: "<strong>Lock-step gameplay safety:</strong> <code>Math.random</code> declares <code>@effect(Random)</code> in <code>batteries/math/types.tork</code>.",
            p2Name: "2. tork check --effects=strict --json",
            p2Tag: "check.response",
            p2Text: JSON.stringify({
                type: "check.response",
                data: {
                    snapshot: "1214c-39a48a1e500c4-strict-1",
                    files: [{
                        file: "combat.tork",
                        diagnostics: [{
                            code: "E1179",
                            severity: "error",
                            message: "'deterministicDamage' forbids effect 'Random', which is performed here",
                            range: { start: { line: 4, character: 17 }, end: { line: 4, character: 21 } }
                        }]
                    }]
                }
            }, null, 2),
            p2Note: "<strong>Transitive capability tracking:</strong> works across user functions, batteries, and host C APIs defined in <code>types.tork</code>.",
            p3Name: "3. Deterministic fix (passes strict)",
            p3Tag: "0 diagnostics",
            p3Html: function () {
                return (
                    '<span class="feat-diff-del">-public func deterministicDamage(_ base: Double) -> Double {</span>' +
                    '<span class="feat-diff-del">-    let jitter = Math.random()</span>' +
                    '<span class="feat-diff-del">-    return base + jitter</span>' +
                    '<span class="feat-diff-add">+public func deterministicDamage(_ base: Double, seed: Double) -> Double {</span>' +
                    '<span class="feat-diff-add">+    return base + Math.floor(seed % 5)</span>' +
                    "\n// check.response (--effects=strict):\n" +
                    JSON.stringify({
                        type: "check.response",
                        data: { snapshot: "1214d-39a48a2849a30-strict-1", files: [{ file: "combat.tork", diagnostics: [] }] }
                    }, null, 2)
                );
            },
            p3Note: "<strong><code>Math.floor</code> is <code>@pure</code>:</strong> strict effect analysis passes with 0 diagnostics."
        },
        contracts: {
            cli: "tork test --check-contracts --json cooldown_test.tork",
            title: "Executable @requires & @ensures Contracts",
            sub: "Contract assertions activate in tests and erase completely in release builds",
            badge: "1/1 passed",
            p1Name: "1. cooldown_test.tork (buggy return)",
            p1Tag: "Contract failed",
            p1Html: function () {
                return HL.tork(
                    "@pure\n" +
                    "@requires(dt > 0)\n" +
                    "@ensures(result >= 0)\n" +
                    "func stepCooldown(_ remaining: Double, dt: Double) -> Double {\n" +
                    "    return remaining - dt   // <- returns -0.3!\n" +
                    "}\n\n" +
                    "test(\"cooldown never goes negative\") {\n" +
                    "    let next = stepCooldown(0.2, dt: 0.5)\n" +
                    "    expectEqual(next, 0)\n" +
                    "}"
                );
            },
            p1Note: "<strong>Postcondition guards the boundary:</strong> even before <code>expectEqual</code> runs, <code>@ensures(result >= 0)</code> traps the negative result.",
            p2Name: "2. tork test --check-contracts --json",
            p2Tag: "JSONL fail",
            p2Text:
                JSON.stringify({
                    event: "test",
                    file: "cooldown_test.tork",
                    line: 8,
                    name: "cooldown never goes negative",
                    status: "failed",
                    message: "error: contract violation: @ensures failed"
                }, null, 2) + "\n" +
                JSON.stringify({ event: "summary", files: 1, tests: 1, passed: 0, failed: 1, skipped: 0 }),
            p2Note: "<strong>Deterministic failure signal:</strong> structured JSONL test events separate contract breaches from test assertion mismatches.",
            p3Name: "3. Clamped fix (contract + test pass)",
            p3Tag: "1/1 passed",
            p3Html: function () {
                return (
                    '<span class="feat-diff-del">-    return remaining - dt</span>' +
                    '<span class="feat-diff-add">+    let next = remaining - dt</span>' +
                    '<span class="feat-diff-add">+    return next &gt; 0 ? next : 0</span>' +
                    "\n// tork test --check-contracts --json:\n" +
                    JSON.stringify({
                        event: "test",
                        file: "cooldown_test.tork",
                        line: 9,
                        name: "cooldown never goes negative",
                        status: "passed"
                    }, null, 2) + "\n" +
                    JSON.stringify({ event: "summary", files: 1, tests: 1, passed: 1, failed: 0, skipped: 0 })
                );
            },
            p3Note: "<strong>Zero release cost:</strong> <code>tork build</code> compiles without contract checks unless explicitly requested."
        },
        stdio: {
            cli: "tork check --stdio --effects=strict",
            title: "Retained In-Memory JSONL Session (--stdio)",
            sub: "Try multiple candidate edits against one snapshot with millisecond rollback",
            badge: "snapshot preserved",
            p1Name: "1. Baseline check.request -> snapshot",
            p1Tag: "Session init",
            p1Html: function () {
                return esc(
                    "// -> stdin\n" +
                    JSON.stringify({ type: "check.request", data: { files: ["rules.tork"] } }, null, 2) +
                    "\n\n// <- stdout\n" +
                    JSON.stringify({
                        type: "check.response",
                        data: { snapshot: "12150-39a48a3e671d8-1", files: [{ file: "rules.tork", diagnostics: [] }] }
                    }, null, 2)
                );
            },
            p1Note: "<strong>Retained workspace state:</strong> one process keeps parsed modules, summaries, and snapshot IDs warm across edits.",
            p2Name: "2. Candidate A (type error rejected)",
            p2Tag: "E1014",
            p2Text:
                "// -> verify.request (try `a + \"oops\"`)\n" +
                JSON.stringify({
                    type: "verify.request",
                    data: {
                        snapshot: "12150-39a48a3e671d8-1",
                        edits: [{ file: "rules.tork", range: { start: { line: 1, character: 11 }, end: { line: 1, character: 16 } }, text: 'a + "oops"' }]
                    }
                }, null, 2) + "\n\n// <- verify.response\n" +
                JSON.stringify({
                    type: "verify.response",
                    data: {
                        snapshot: "12150-39a48a3e671d8-1",
                        files: [{ file: "rules.tork", diagnostics: [{ code: "E1014", severity: "error", message: "'+' cannot be applied to 'Double' and '\"oops\"'" }] }]
                    }
                }, null, 2),
            p2Note: "<strong>Automatic rollback:</strong> failed candidate is discarded immediately; the baseline snapshot remains untouched.",
            p3Name: "3. Candidate B (passes same snapshot)",
            p3Tag: "0 diagnostics",
            p3Html: function () {
                return esc(
                    "// -> verify.request (try `a + b * 2`)\n" +
                    JSON.stringify({
                        type: "verify.request",
                        data: {
                            snapshot: "12150-39a48a3e671d8-1",
                            edits: [{ file: "rules.tork", range: { start: { line: 1, character: 11 }, end: { line: 1, character: 16 } }, text: "a + b * 2" }]
                        }
                    }, null, 2) + "\n\n// <- verify.response\n" +
                    JSON.stringify({
                        type: "verify.response",
                        data: { snapshot: "12150-39a48a3e671d8-1", files: [{ file: "rules.tork", diagnostics: [] }] }
                    }, null, 2)
                );
            },
            p3Note: "<strong>Stale-snapshot safe:</strong> if a file changes on disk, Tork returns <code>stale-snapshot</code> instead of applying misplaced edits."
        }
    };

    function select(key) {
        var s = SCENARIOS[key];
        if (!s) return;
        document.querySelectorAll("[data-agent-tab]").forEach(function (btn) {
            var on = btn.getAttribute("data-agent-tab") === key;
            btn.classList.toggle("active", on);
            btn.setAttribute("aria-selected", String(on));
        });
        document.getElementById("ag-cli").textContent = s.cli;
        document.getElementById("ag-title").textContent = s.title;
        document.getElementById("ag-sub").textContent = s.sub;
        document.getElementById("ag-badge").textContent = s.badge;

        document.getElementById("ag-p1-name").textContent = s.p1Name;
        document.getElementById("ag-p1-tag").textContent = s.p1Tag;
        document.getElementById("ag-p1-body").innerHTML = s.p1Html();
        document.getElementById("ag-p1-note").innerHTML = s.p1Note;

        document.getElementById("ag-p2-name").textContent = s.p2Name;
        document.getElementById("ag-p2-tag").textContent = s.p2Tag;
        document.getElementById("ag-p2-body").textContent = s.p2Text;
        document.getElementById("ag-p2-note").innerHTML = s.p2Note;

        document.getElementById("ag-p3-name").textContent = s.p3Name;
        document.getElementById("ag-p3-tag").textContent = s.p3Tag;
        document.getElementById("ag-p3-body").innerHTML = s.p3Html();
        document.getElementById("ag-p3-note").innerHTML = s.p3Note;
    }

    document.querySelectorAll("[data-agent-tab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            select(btn.getAttribute("data-agent-tab"));
        });
    });

    var copyBtn = document.getElementById("ag-copy");
    if (copyBtn) {
        copyBtn.addEventListener("click", function () {
            var text = document.getElementById("ag-cli").textContent;
            if (navigator.clipboard) navigator.clipboard.writeText(text);
            copyBtn.textContent = "Copied";
            setTimeout(function () { copyBtn.textContent = "Copy"; }, 1200);
        });
    }

    select("nil");
})();
