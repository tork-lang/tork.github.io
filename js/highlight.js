/* A small Tork highlighter. The word lists follow tork-vscode/syntaxes/tork.tmLanguage.json. */
(function () {
    "use strict";
    var KEY = words("break case catch continue default do else for guard if in repeat return switch throw try where while await " +
        "let var func class struct mutating enum protocol extension typealias subscript init deinit import " +
        "public private static override prefix throws async as is typeof self super true false nil");
    var TYPE = words("Any Unknown Never Void Nil Bool Double Int String Vector Buffer Thread Userdata Table Function Type Task CancellationError");
    var LIB = words("Coroutine Bit32 OS Debug Task");
    var TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\\(.*?\)|\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b0[xX][0-9a-fA-F_]+\b|\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(\s*\()?/g;

    function words(s) {
        var o = Object.create(null);
        s.split(" ").forEach(function (w) { o[w] = true; });
        return o;
    }
    function esc(s) {
        return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function span(cls, s) {
        return '<span class="tk-' + cls + '">' + esc(s) + "</span>";
    }
    /* Interpolations inside strings are highlighted as code. */
    function string(s) {
        var out = "", i = 0, start = 0;
        while ((i = s.indexOf("\\(", i)) >= 0) {
            var depth = 1, j = i + 2;
            while (j < s.length && depth > 0) {
                if (s[j] === "(") depth++;
                else if (s[j] === ")") depth--;
                j++;
            }
            out += span("str", s.slice(start, i + 2)) + tork(s.slice(i + 2, j - 1)) + span("str", ")");
            start = i = j;
        }
        return out + span("str", s.slice(start));
    }
    function tork(src) {
        /* A fresh regex per call: string() calls back in for interpolations. */
        var out = "", last = 0, m, re = new RegExp(TOKEN.source, "g");
        while ((m = re.exec(src)) !== null) {
            out += esc(src.slice(last, m.index));
            if (m[1]) out += span("com", m[1]);
            else if (m[2]) out += string(m[2]);
            else if (m[3]) out += span("num", m[3]);
            else {
                var w = m[4], call = m[5] || "";
                if (KEY[w]) out += span("key", w);
                else if (TYPE[w] || /^[A-Z]/.test(w)) out += span("type", w);
                else if (LIB[w] && src[m.index + w.length] === ".") out += span("lib", w);
                else if (call) out += span("fn", w);
                else out += esc(w);
                out += esc(call);
            }
            last = re.lastIndex;
        }
        return out + esc(src.slice(last));
    }
    function shell(src) {
        return src.split("\n").map(function (line) {
            var hash = line.search(/\s#\s/);
            if (hash < 0) return esc(line);
            return esc(line.slice(0, hash)) + span("com", line.slice(hash));
        }).join("\n");
    }
    window.TorkHighlight = { tork: tork, shell: shell, escape: esc };
})();
