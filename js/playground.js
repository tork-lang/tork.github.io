/* The Playground: an editor, a worker running libtork in WebAssembly, examples and share links. */
(function () {
    "use strict";
    var LIMIT_MS = 10000, MAX_LINES = 5000;
    var HL = window.TorkHighlight;
    var src = document.getElementById("src");
    var hl = document.getElementById("hl");
    var gutter = document.getElementById("gutter");
    var runBtn = document.getElementById("run");
    var status = document.getElementById("status");
    var output = document.getElementById("output");
    var logs = document.getElementById("logs");
    var samples = JSON.parse(document.getElementById("samples").textContent);

    /* ---- Editor ---- */
    function refresh() {
        var text = src.value;
        hl.innerHTML = HL.tork(text) + "\n";
        var n = text.split("\n").length, g = [];
        for (var i = 1; i <= n; i++) g.push(i);
        gutter.textContent = g.join("\n");
    }
    function setCode(text) {
        src.value = text;
        refresh();
    }
    function insert(text) {
        /* execCommand keeps the browser's undo history; fall back to setRangeText. */
        if (!document.execCommand || !document.execCommand("insertText", false, text)) {
            src.setRangeText(text, src.selectionStart, src.selectionEnd, "end");
            refresh();
        }
    }
    src.addEventListener("input", refresh);
    src.addEventListener("keydown", function (e) {
        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
            e.preventDefault();
            run();
        } else if (e.key === "Tab" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            insert("    ");
        } else if (e.key === "Enter" && !e.shiftKey) {
            /* Keep the line's indentation, one level more after an opening brace. */
            var before = src.value.slice(0, src.selectionStart);
            var line = before.slice(before.lastIndexOf("\n") + 1);
            var indent = line.match(/^\s*/)[0];
            if (/\{\s*$/.test(line)) indent += "    ";
            e.preventDefault();
            insert("\n" + indent);
        }
    });

    /* ---- Share links: #code= is the source as base64url UTF-8 (webpage/build.py writes the same). ---- */
    function encode(text) {
        var bytes = new TextEncoder().encode(text), bin = "";
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    function decode(s) {
        var bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    }
    function fromHash() {
        var m = /code=([A-Za-z0-9_-]+)/.exec(location.hash);
        if (m) {
            try { setCode(decode(m[1])); return true; } catch (err) { /* a damaged link: show the default */ }
        }
        return false;
    }
    window.addEventListener("hashchange", fromHash);

    var examples = document.querySelectorAll("[data-example]");
    function mark(name) {
        examples.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-example") === name); });
    }
    examples.forEach(function (b) {
        b.addEventListener("click", function () {
            var name = b.getAttribute("data-example");
            setCode(samples[name]);
            mark(name);
            history.replaceState(null, "", location.pathname);
            if (ready) run();
        });
    });
    document.getElementById("share").addEventListener("click", function () {
        var btn = this;
        history.replaceState(null, "", "#code=" + encode(src.value));
        if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(function () {});
        btn.textContent = "Link copied";
        window.setTimeout(function () { btn.textContent = "Copy link"; }, 1400);
    });

    /* ---- Output ---- */
    var lines = 0;
    function clear() {
        output.textContent = "";
        lines = 0;
    }
    function append(kind, text) {
        if (lines === MAX_LINES) note("… output truncated after " + MAX_LINES + " lines");
        if (++lines > MAX_LINES) return;
        var span = document.createElement("span");
        if (kind === "err") span.className = "err";
        span.textContent = text + "\n";
        output.appendChild(span);
    }
    function note(text) {
        var span = document.createElement("span");
        span.className = "note";
        span.textContent = text + "\n";
        output.appendChild(span);
    }
    function log(text) {
        var t = new Date().toLocaleTimeString();
        logs.textContent += "[" + t + "] " + text + "\n";
    }
    document.querySelectorAll(".out-tab").forEach(function (tab, _, all) {
        tab.addEventListener("click", function () {
            all.forEach(function (t) { t.classList.toggle("on", t === tab); });
            output.hidden = tab.getAttribute("data-tab") !== "output";
            logs.hidden = !output.hidden;
        });
    });

    /* ---- Worker ---- */
    var worker = null, greeted = false, ready = false, running = false, timer = 0;
    function start() {
        ready = false;
        worker = new Worker("playground/worker.js?v=14");
        worker.onmessage = function (e) {
            var m = e.data;
            if (m.type === "ready") {
                ready = true;
                runBtn.disabled = false;
                status.textContent = "Ready";
                log("Tork " + window.TORK_VERSION + " loaded (WebAssembly)");
                if (!greeted && src.value === samples.hello) run();
                greeted = true;
            } else if (m.type === "out") {
                m.lines.forEach(function (l) { append(l[0], l[1]); });
            } else if (m.type === "done") {
                finish(m.status === 0 ? "Finished" : "Failed", m.ms);
            }
        };
        worker.onerror = function (e) {
            status.textContent = "Could not start Tork";
            log("worker error: " + e.message);
        };
    }
    function finish(word, ms) {
        clearTimeout(timer);
        running = false;
        runBtn.disabled = false;
        var t = ms < 1 ? "<1 ms" : ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(2) + " s";
        status.textContent = word + " in " + t;
        log(word.toLowerCase() + " in " + t + ", " + lines + " line" + (lines === 1 ? "" : "s") + " of output");
        if (!lines) note("(no output)");
    }
    function run() {
        if (!ready || running) return;
        running = true;
        runBtn.disabled = true;
        status.textContent = "Running…";
        clear();
        worker.postMessage({ src: src.value });
        timer = setTimeout(function () {
            worker.terminate();
            append("err", "stopped: the program ran for more than " + LIMIT_MS / 1000 + " seconds");
            running = false;
            status.textContent = "Stopped";
            log("stopped after " + LIMIT_MS / 1000 + " s; restarting Tork");
            runBtn.disabled = true;
            start();
        }, LIMIT_MS);
    }
    runBtn.addEventListener("click", run);

    if (!fromHash()) { setCode(samples.hello || ""); mark("hello"); }
    start();
})();
