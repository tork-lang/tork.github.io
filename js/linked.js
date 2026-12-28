/* Shows Tork source beside its `tork disasm` listing, and links each line to its instructions.
   In a listing "[n]" opens source line n; the instructions after it continue that line. */
(function () {
    "use strict";
    var HL = window.TorkHighlight;

    window.TorkLinked = function (srcHost, opsHost, sayEl) {
        var lines = [], ops = [];

        function show(n) {
            var count = 0;
            lines.forEach(function (el, i) {
                el.classList.toggle("on", i + 1 === n);
                if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", String(i + 1 === n));
            });
            ops.forEach(function (op) {
                var on = op.line === n;
                if (on) count++;
                op.el.classList.toggle("on", on);
            });
            sayEl.textContent = "Line " + n + (count === 0 ? " emits no instructions."
                : " becomes " + count + (count === 1 ? " instruction." : " instructions."));
        }

        return function load(code, disasm, first) {
            srcHost.textContent = "";
            opsHost.textContent = "";
            lines = code.split("\n").map(function (text, i) {
                var plain = /^[\s}]*$/.test(text);
                var el = document.createElement(plain ? "div" : "button");
                el.className = "ln";
                el.innerHTML = "<span>" + (i + 1) + "</span><span>" + HL.tork(text) + "</span>";
                if (!plain) {
                    el.type = "button";
                    el.addEventListener("click", function () { show(i + 1); });
                }
                srcHost.appendChild(el);
                return el;
            });
            var line = 0;
            ops = disasm.split("\n").map(function (text) {
                var tag = /^\s*\d+\s+\[(\d+)\]/.exec(text);
                if (tag) line = Number(tag[1]);
                else if (!/^\s*\d+\s/.test(text)) line = 0;
                var el = document.createElement("span"), at = line;
                el.className = "op";
                el.textContent = text;
                if (at) {
                    el.setAttribute("data-line", at);
                    el.addEventListener("click", function () { show(at); });
                }
                opsHost.appendChild(el);
                return { el: el, line: at };
            });
            show(first);
        };
    };
})();
