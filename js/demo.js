/* Interactive 3D Engine Demo: runs examples/embed-game-engine in WebAssembly on a 2D Canvas
   paired with a live syntax-highlighted Tork editor and transactional hot-reload. */
(function () {
    "use strict";
    var HL = window.TorkHighlight;
    var shell = document.getElementById("demo-shell");
    var canvasWrap = document.getElementById("canvas-wrap");
    var canvas = document.getElementById("viewport");
    var ctx = canvas.getContext("2d", { alpha: false });
    var loadingEl = document.getElementById("loading");
    var canvasErrEl = document.getElementById("canvas-err");
    var metricsEl = document.getElementById("metrics");
    var statusEl = document.getElementById("status");
    var consoleWrap = document.getElementById("console");
    var consoleOut = document.getElementById("console-out");
    var clearConsoleBtn = document.getElementById("clear-console");

    var src = document.getElementById("src");
    var hl = document.getElementById("hl");
    var gutter = document.getElementById("gutter");
    var presetsEl = document.getElementById("presets");
    var presetBtns = Array.prototype.slice.call(document.querySelectorAll("[data-demo-preset]"));
    var resetBtn = document.getElementById("reset");
    var runBtn = document.getElementById("run");
    var pauseBtn = document.getElementById("pause");
    var resetCamBtn = document.getElementById("reset-cam");
    var toggleEditorBtn = document.getElementById("toggle-editor");
    var addCubeBtn = document.getElementById("add-cube");
    var addPyrBtn = document.getElementById("add-pyramid");
    var addSphereBtn = document.getElementById("add-sphere");

    var presets = JSON.parse(document.getElementById("presets-data").textContent);
    var currentPreset = "ring";
    var M = null;
    var api = null;
    var imgData = null;
    var fps = 60.0;
    var lastTime = 0;
    var lastMetricUpdate = 0;
    var runtimeErrorShown = false;
    var consoleLines = 0;
    var keysDown = Object.create(null);
    var demoActive = false;

    /* ---- Editor ---- */
    function refreshHighlight() {
        var text = src.value;
        hl.innerHTML = HL.tork(text) + "\n";
        var n = text.split("\n").length, g = [];
        for (var i = 1; i <= n; i++) g.push(i);
        gutter.textContent = g.join("\n");
    }

    function setCode(text) {
        src.value = text;
        refreshHighlight();
    }

    function insertAtCursor(text) {
        if (!document.execCommand || !document.execCommand("insertText", false, text)) {
            src.setRangeText(text, src.selectionStart, src.selectionEnd, "end");
            refreshHighlight();
        }
    }

    src.addEventListener("input", refreshHighlight);
    src.addEventListener("keydown", function (e) {
        if ((e.metaKey || e.ctrlKey) && (e.key === "Enter" || e.key.toLowerCase() === "r")) {
            e.preventDefault();
            reloadScene();
        } else if (e.key === "Tab" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            insertAtCursor("    ");
        } else if (e.key === "Enter" && !e.shiftKey) {
            var before = src.value.slice(0, src.selectionStart);
            var line = before.slice(before.lastIndexOf("\n") + 1);
            var indent = line.match(/^\s*/)[0];
            if (/\{\s*$/.test(line)) indent += "    ";
            e.preventDefault();
            insertAtCursor("\n" + indent);
        }
    });

    /* ---- Status & Console ---- */
    function setStatus(isErr, msg) {
        statusEl.textContent = msg;
        statusEl.classList.toggle("is-err", !!isErr);
        statusEl.classList.toggle("is-ok", !isErr);
        if (isErr) {
            canvasErrEl.textContent = msg;
            canvasErrEl.hidden = !shell.classList.contains("expanded");
        } else {
            canvasErrEl.hidden = true;
            canvasErrEl.textContent = "";
        }
    }

    function appendConsole(text) {
        if (consoleLines >= 200) return;
        consoleLines++;
        consoleWrap.hidden = false;
        consoleOut.textContent += text + "\n";
        consoleOut.scrollTop = consoleOut.scrollHeight;
    }

    clearConsoleBtn.addEventListener("click", function () {
        consoleOut.textContent = "";
        consoleLines = 0;
        consoleWrap.hidden = true;
    });

    /* ---- Engine lifecycle ---- */
    function resizeCanvas() {
        if (!api) return;
        var rect = canvasWrap.getBoundingClientRect();
        var w = Math.max(240, Math.min(960, Math.round(rect.width)));
        var h = Math.max(220, Math.min(640, Math.round(rect.height)));
        if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
            api.resize(w, h);
            imgData = ctx.createImageData(w, h);
        }
    }

    function reloadScene() {
        if (!api) return;
        runtimeErrorShown = false;
        var ok = api.reload(src.value);
        if (ok) {
            var count = api.objectCount();
            var reloads = api.reloadCount();
            setStatus(false, "Reloaded #" + reloads + " · " + count + (count === 1 ? " object" : " objects"));
        } else {
            setStatus(true, api.error() || "Script error");
        }
        updateMetrics(true);
    }

    function spawnKind(kind) {
        if (!api) return;
        var updated = api.appendSpawn(src.value, kind);
        setCode(updated);
        reloadScene();
    }

    function updateMetrics(force) {
        if (!api) return;
        var now = performance.now();
        if (!force && now - lastMetricUpdate < 200) return;
        lastMetricUpdate = now;
        var paused = api.isPaused();
        metricsEl.textContent =
            Math.round(fps) + " FPS · " +
            api.objectCount() + " objects · " +
            "reload #" + api.reloadCount() +
            (paused ? " · PAUSED" : "");
        pauseBtn.textContent = paused ? "Resume" : "Pause";
    }

    function tick(now) {
        requestAnimationFrame(tick);
        if (!api || !demoActive) { lastTime = 0; return; }
        if (!lastTime) lastTime = now;
        var dt = (now - lastTime) / 1000;
        lastTime = now;
        if (dt > 0.05) dt = 0.05;
        if (dt > 1e-4) fps = fps * 0.92 + (1 / dt) * 0.08;

        /* Camera pan with WASD/QE while textarea is not focused. */
        if (document.activeElement !== src) {
            var spd = dt * 4.5;
            var fwd = (keysDown.w ? 1 : 0) - (keysDown.s ? 1 : 0);
            var right = (keysDown.d ? 1 : 0) - (keysDown.a ? 1 : 0);
            var up = (keysDown.e ? 1 : 0) - (keysDown.q ? 1 : 0);
            if (fwd || right || up) api.pan(fwd * spd, right * spd, up * spd);
        }

        if (!api.step(dt)) {
            if (!runtimeErrorShown) {
                runtimeErrorShown = true;
                setStatus(true, api.error() || "Runtime error");
            }
        }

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
        updateMetrics(false);
    }

    /* ---- Viewport pointer, wheel & keyboard controls ---- */
    var dragging = false, lastX = 0, lastY = 0;

    canvas.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
        canvas.focus({ preventScroll: true });
    });

    canvas.addEventListener("pointermove", function (e) {
        if (!dragging || !api) return;
        var dx = e.clientX - lastX;
        var dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        api.orbit(-dx * 0.008, dy * 0.008);
    });

    function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
        }
    }
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("wheel", function (e) {
        if (!api) return;
        e.preventDefault();
        var delta = Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.012, 1.2);
        api.zoom(delta);
    }, { passive: false });

    window.addEventListener("keydown", function (e) {
        if (!demoActive) return;
        if (e.key === "F1") {
            e.preventDefault();
            toggleEditor();
            return;
        }
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "r" && document.activeElement !== src) {
            e.preventDefault();
            reloadScene();
            return;
        }
        if (document.activeElement === src) return;
        var k = e.key.toLowerCase();
        if (k === "w" || k === "a" || k === "s" || k === "d" || k === "q" || k === "e") {
            keysDown[k] = true;
        } else if (e.code === "Space" && document.activeElement === canvas) {
            e.preventDefault();
            togglePause();
        }
    });

    window.addEventListener("keyup", function (e) {
        var k = e.key.toLowerCase();
        if (keysDown[k]) keysDown[k] = false;
    });

    window.addEventListener("blur", function () {
        keysDown = Object.create(null);
    });

    /* ---- Toolbar controls ---- */
    function togglePause() {
        if (!api) return;
        api.setPaused(api.isPaused() ? 0 : 1);
        updateMetrics(true);
    }

    function toggleEditor() {
        var expanded = shell.classList.toggle("expanded");
        toggleEditorBtn.textContent = expanded ? "Show Editor" : "Expand";
        canvasErrEl.hidden = !(expanded && statusEl.classList.contains("is-err") && canvasErrEl.textContent);
        resizeCanvas();
    }

    runBtn.addEventListener("click", reloadScene);
    pauseBtn.addEventListener("click", togglePause);
    resetCamBtn.addEventListener("click", function () { if (api) api.resetCamera(); });
    toggleEditorBtn.addEventListener("click", toggleEditor);
    addCubeBtn.addEventListener("click", function () { spawnKind("cube"); });
    addPyrBtn.addEventListener("click", function () { spawnKind("pyramid"); });
    addSphereBtn.addEventListener("click", function () { spawnKind("sphere"); });

    function selectPreset(name) {
        if (presets[name] == null) return;
        currentPreset = name;
        if (presetsEl) presetsEl.value = name;
        presetBtns.forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-demo-preset") === name);
        });
        setCode(presets[name]);
        if (api) {
            api.resetCamera();
            reloadScene();
        }
    }

    if (presetsEl) {
        presetsEl.addEventListener("change", function () { selectPreset(presetsEl.value); });
    }
    presetBtns.forEach(function (btn) {
        btn.addEventListener("click", function () { selectPreset(btn.getAttribute("data-demo-preset")); });
    });

    resetBtn.addEventListener("click", function () {
        setCode(presets[currentPreset] || presets.ring);
        if (api) {
            api.resetCamera();
            api.setPaused(0);
            reloadScene();
        }
    });

    /* ---- Boot ---- */
    setCode(presets.ring || "");

    if (typeof ResizeObserver !== "undefined") {
        new ResizeObserver(function () { window.requestAnimationFrame(resizeCanvas); }).observe(canvasWrap);
    } else {
        window.addEventListener("resize", resizeCanvas);
    }

    if (typeof window.createTorkEngine !== "function") {
        loadingEl.textContent = "Failed to load demo/engine.js. Serve the site over HTTP.";
        setStatus(true, "WebAssembly module unavailable");
        return;
    }

    window.createTorkEngine({
        locateFile: function (path, prefix) { return prefix + path + "?v=3"; },
        print: function (s) { appendConsole(s); },
        printErr: function (s) { appendConsole(s); }
    }).then(function (mod) {
        M = mod;
        api = {
            init: M.cwrap("wasm_init", "number", ["number", "number"]),
            resize: M.cwrap("wasm_resize", null, ["number", "number"]),
            reload: M.cwrap("wasm_reload", "number", ["string"]),
            error: M.cwrap("wasm_error", "string", []),
            step: M.cwrap("wasm_step", "number", ["number"]),
            render: M.cwrap("wasm_render", "number", ["number", "number"]),
            pixels: M.cwrap("wasm_pixels", "number", []),
            width: M.cwrap("wasm_width", "number", []),
            height: M.cwrap("wasm_height", "number", []),
            orbit: M.cwrap("wasm_orbit", null, ["number", "number"]),
            zoom: M.cwrap("wasm_zoom", null, ["number"]),
            pan: M.cwrap("wasm_pan", null, ["number", "number", "number"]),
            resetCamera: M.cwrap("wasm_reset_camera", null, []),
            setPaused: M.cwrap("wasm_set_paused", null, ["number"]),
            isPaused: M.cwrap("wasm_is_paused", "number", []),
            objectCount: M.cwrap("wasm_object_count", "number", []),
            reloadCount: M.cwrap("wasm_reload_count", "number", []),
            appendSpawn: M.cwrap("wasm_append_spawn", "string", ["string", "string"])
        };

        var rect = canvasWrap.getBoundingClientRect();
        var initW = Math.max(320, Math.min(960, Math.round(rect.width) || 720));
        var initH = Math.max(240, Math.min(640, Math.round(rect.height) || 520));
        canvas.width = initW;
        canvas.height = initH;
        api.init(initW, initH);
        imgData = ctx.createImageData(initW, initH);

        loadingEl.hidden = true;
        runBtn.disabled = false;
        pauseBtn.disabled = false;
        resetCamBtn.disabled = false;
        addCubeBtn.disabled = false;
        addPyrBtn.disabled = false;
        addSphereBtn.disabled = false;

        reloadScene();
        requestAnimationFrame(tick);
    }).catch(function (err) {
        loadingEl.textContent = "Could not start WebAssembly engine: " + err.message;
        setStatus(true, "WebAssembly initialization failed");
    });

    window.Tork3DDemo = {
        activate: function () {
            demoActive = true;
            if (api) { api.setPaused(0); window.requestAnimationFrame(resizeCanvas); }
        },
        deactivate: function () {
            demoActive = false;
            keysDown = Object.create(null);
            if (api) api.setPaused(1);
        }
    };
})();
