/* The commands of the tork executable on features/plugins.html. */
(function () {
    "use strict";
    var DOCS = "../docs/0.3.0/toolchain/";
    var VERBS = [
        ["run", "tork run", "Runs source files, packages, or precompiled bundles with --bytecode.", "run"],
        ["check", "tork check", "Checks types, nil safety, effects and contracts. Answers in JSON with --json, --explain, --verify and --stdio.", "check"],
        ["build", "tork build", "Packages bytecode, with --strip, --mangle, --profile and --encrypt when you ship.", "build"],
        ["build --aot", "tork build --aot", "Compiles to native code through portable C99, for desktop, mobile, WebAssembly and consoles.", "aot"],
        ["test", "tork test", "Runs your suites, and enforces contracts with --check-contracts.", "test"],
        ["fmt", "tork fmt", "Formats to one canonical style. Use --check in CI.", "fmt"],
        ["lint", "tork lint", "Finds unidiomatic code and applies the safe fixes with --fix.", "lint"],
        ["bench", "tork bench", "Measures execution time and allocations for each benchmark.", "test"],
        ["repl", "tork repl", "An interactive session in the terminal, or over JSON with --json.", "run"],
        ["debug", "tork debug", "Steps through source in the terminal, or serves any DAP client with --dap.", "debug"],
        ["doc", "tork doc", "Writes a Markdown API reference from your doc comments.", "doc"],
        ["disasm", "tork disasm", "Shows the register bytecode your code compiles to.", "disasm"],
        ["lsp", "tork lsp", "The language server: diagnostics, hover, completion, rename and quick fixes.", "editors"],
        ["symbolicate", "tork symbolicate", "Turns a stripped crash trace back into files, lines and names.", "build"]
    ];
    var host = document.getElementById("verbs");
    if (!host) return;
    var btns = VERBS.map(function (v) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = v[0];
        b.addEventListener("click", function () { select(v); });
        host.appendChild(b);
        return b;
    });
    function select(v) {
        btns.forEach(function (b) {
            var on = b.textContent === v[0];
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", String(on));
        });
        document.getElementById("verb-cmd").textContent = v[1];
        document.getElementById("verb-text").textContent = v[2];
        document.getElementById("verb-link").href = DOCS + v[3] + ".html";
    }
    select(VERBS[0]);
})();
