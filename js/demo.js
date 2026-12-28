/* demo.html, Cubes: the editor, the shapes and the meter around js/cubes.js. */
(function () {
    "use strict";
    var $ = function (id) { return document.getElementById(id); };
    var HL = window.TorkHighlight, SHAPES = window.TORK_SHAPES, names = Object.keys(SHAPES);
    var src = $("src"), hl = $("hl"), gutter = $("gutter"), status = $("status"), loading = $("loading");
    var shapeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-shape]"));
    var codeBtns = Array.prototype.slice.call(document.querySelectorAll("[data-code]"));
    var scene = null, booting = false, active = false, shape = names[0], wantNative = false;
    var touring = !window.matchMedia("(prefers-reduced-motion: reduce)").matches, tour = 0, typing = 0;

    function paint() {
        hl.innerHTML = HL.tork(src.value) + "\n";
        gutter.textContent = src.value.split("\n").map(function (_, i) { return i + 1; }).join("\n");
    }
    function say(message, bad) {
        status.textContent = message;
        status.classList.toggle("is-err", !!bad);
        status.hidden = !message;
    }
    function complain(rest) { say(scene.error().replace(/^scene\.tork:/, "Line ") + ". " + rest, true); }

    /* Native code is compiled from the shapes as they ship: an edited one runs in the VM. */
    function chooseCode() {
        var edited = src.value !== SHAPES[shape];
        var on = scene ? scene.native(wantNative && !edited ? shape : "") : false;
        codeBtns.forEach(function (b) {
            var isNative = b.getAttribute("data-code") === "native";
            b.setAttribute("aria-pressed", String(isNative === on));
            b.classList.toggle("active", isNative === on);
            if (isNative) b.disabled = !scene || edited;
        });
        $("code-note").textContent = edited
            ? "Your version runs in the VM. To make it native, compile it with tork build --aot."
            : on ? "The same script, compiled to C with tork build --aot." : "The script as you see it, run by the interpreter.";
        meter();
    }
    function run() {
        if (!scene) return;
        if (scene.load(src.value)) { say(""); chooseCode(); }
        else complain("The last good version is still running.");
    }
    function show(name) {
        shape = name;
        src.value = SHAPES[name];
        src.scrollTop = 0; $("editor").scrollTop = 0;
        $("shape-file").textContent = name + ".tork";
        shapeBtns.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-shape") === name); });
        paint(); run(); chooseCode();
    }
    function stopTour() { touring = false; }
    function meter() {
        if (!scene || scene.isPaused() || !scene.cost()) return;
        $("ms").textContent = window.TorkCubes.time(scene.cost()) + " ms";
        $("calls").textContent = "to run place() " + scene.count().toLocaleString("en") + " times, every frame, " +
            (scene.isNative() ? "as native code" : "in the Tork VM");
    }
    function setPaused(yes) {
        scene.pause(yes);
        $("pause").textContent = yes ? "Play" : "Pause";
    }

    shapeBtns.forEach(function (b) { b.addEventListener("click", function () { stopTour(); show(b.getAttribute("data-shape")); }); });
    codeBtns.forEach(function (b) {
        b.addEventListener("click", function () { stopTour(); wantNative = b.getAttribute("data-code") === "native"; chooseCode(); });
    });
    $("reset").addEventListener("click", function () { stopTour(); show(shape); if (scene) scene.resetView(); });
    $("pause").addEventListener("click", function () { setPaused(!scene.isPaused()); });
    $("toggle-editor").addEventListener("click", function () {
        var wide = $("demo-shell").classList.toggle("expanded");
        this.textContent = wide ? "Show script" : "Expand";
    });

    src.addEventListener("focus", stopTour);
    src.addEventListener("input", function () {
        stopTour(); paint();
        clearTimeout(typing); typing = setTimeout(run, 250);
    });
    src.addEventListener("keydown", function (e) {
        var text = null;
        if (e.key === "Tab" && !e.metaKey && !e.ctrlKey && !e.shiftKey) text = "    ";
        else if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
            var line = src.value.slice(0, src.selectionStart).split("\n").pop();
            text = "\n" + line.match(/^\s*/)[0] + (/\{\s*$/.test(line) ? "    " : "");
        }
        if (text === null) return;
        e.preventDefault();
        if (!document.execCommand("insertText", false, text)) {
            src.setRangeText(text, src.selectionStart, src.selectionEnd, "end");
            src.dispatchEvent(new Event("input"));
        }
    });

    function boot() {
        booting = true;
        window.TorkCubes($("viewport"), {
            wheel: true,
            touched: stopTour,
            failed: function () { complain("The cubes stopped where they were."); },
            tick: function () {
                meter();
                if (touring && ++tour >= 40) { tour = 0; show(names[(names.indexOf(shape) + 1) % names.length]); }
            }
        }).then(function (s) {
            scene = s;
            loading.hidden = true;
            $("pause").disabled = false;
            setPaused(scene.isPaused());
            if (scene.isPaused()) $("calls").textContent = "Press Play to start.";
            run(); chooseCode();
            scene.run(active);
        }).catch(function (e) { loading.textContent = e.message || "The demo could not start in this browser."; });
    }

    show(shape);
    window.Tork3DDemo = {
        activate: function () { active = true; if (scene) scene.run(true); else if (!booting) boot(); },
        deactivate: function () { active = false; if (scene) scene.run(false); }
    };
})();
