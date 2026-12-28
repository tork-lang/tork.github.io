/* The home page instruments: setup command, source to bytecode, the contract gauge, the byte wall, the 3D scene. */
(function () {
    "use strict";
    var HL = window.TorkHighlight;
    var DATA = window.TORK_SECURITY_DATA;
    var $ = function (id) { return document.getElementById(id); };

    function choose(attr, onPick) {
        var btns = document.querySelectorAll("[" + attr + "]");
        btns.forEach(function (b) {
            b.addEventListener("click", function () {
                btns.forEach(function (o) {
                    o.classList.toggle("active", o === b);
                    o.setAttribute("aria-pressed", String(o === b));
                });
                onPick(b.getAttribute(attr));
            });
        });
    }

    /* ---- Setup ---- */
    var SETUP = {
        terminal: "curl -fsSL https://raw.githubusercontent.com/tork-lang/tork/main/scripts/install.sh | sh",
        agent: "Set up Tork from https://github.com/tork-lang/tork, read skills/tork/SKILL.md, and verify edits with tork check --json."
    };
    choose("data-setup", function (k) {
        $("setup-code").textContent = SETUP[k];
        $("setup-cmd").classList.toggle("is-agent", k === "agent");
    });
    $("setup-copy").addEventListener("click", function () { window.TorkCopy(this, $("setup-code").textContent); });

    /* ---- Source to bytecode ---- */
    var CODE =
        "class Player {\n" +
        "    var hp: Double\n\n" +
        "    func takeDamage(_ dmg: Double) -> Double {\n" +
        "        self.hp -= dmg\n" +
        "        return self.hp\n" +
        "    }\n" +
        "}\n\n" +
        "let p = Player(hp: 100)\n" +
        "print(p.takeDamage(25))";
    var DISASM =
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
        "       7     RET 2 2";
    window.TorkLinked($("home-src"), $("home-ops"), $("home-say"))(CODE, DISASM, 10);
    var bin = "";
    new TextEncoder().encode(CODE + "\n").forEach(function (b) { bin += String.fromCharCode(b); });
    $("home-play").href = "playground.html#code=" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    /* ---- Contract gauge ---- */
    function gauge() {
        var v = parseFloat($("dt").value), s = v.toFixed(1), ok = v > 0;
        $("safety").classList.toggle("is-bad", !ok);
        $("dt-num").textContent = s.replace("-", "−");
        $("dt-verdict").textContent = ok ? "Proved. No errors." : "E1180. Call rejected.";
        $("dt-code").innerHTML = "<mark>@requires(dt &gt; 0)</mark> @ensures(result &gt;= 0)\nfunc stepCooldown(_ remaining: Double, dt: Double) -&gt; Double { … }\n\nstepCooldown(1.2, <mark>dt: " + s + "</mark>)" +
            (ok ? "   // " + Math.max(0, 1.2 - v).toFixed(1) : "   // dt &gt; 0 is not proven here");
    }
    $("dt").addEventListener("input", gauge);
    gauge();

    /* ---- Byte wall ---- */
    var KIND = {
        b_magic: "header", b_hdr: "header", c_magic: "header", c_hdr: "header", c_fp: "header", c_nonce: "header",
        b_meta: "meta", strings: "strings", code: "code", consts: "consts", debug: "debug", encrypted: "encrypted"
    };
    var LABEL = { header: "Headers", meta: "Paths", strings: "Strings", debug: "Debug", code: "Bytecode", consts: "Constants", encrypted: "Ciphertext" };
    var bytes = $("bytes"), shown, regionOf;
    function wall(id) {
        var v = shown = DATA.variants[id], out = "";
        regionOf = [];
        v.regions.forEach(function (r) { for (var i = r[0]; i < r[1]; i++) regionOf[i] = r; });
        for (var i = 0; i < 512; i++) out += '<i class="b-' + (i >= v.size ? "gone" : KIND[regionOf[i] ? regionOf[i][2] : "c_hdr"]) + '"></i>';
        bytes.innerHTML = out;
        var used = Object.keys(LABEL).filter(function (k) { return v.buckets[k] > 0; });
        bytes.setAttribute("aria-label", v.size + " bytes: " + used.map(function (k) { return LABEL[k] + " " + v.buckets[k]; }).join(", "));
        $("byte-key").innerHTML = used.map(function (k) { return '<span><i class="b-' + k + '"></i>' + LABEL[k] + " " + v.buckets[k] + "</span>"; }).join("");
        $("byte-say").textContent = v.size + " bytes. " + (v.domainCount || "None") + " of your names readable.";
        $("byte-read").textContent = "";
    }
    bytes.addEventListener("pointerover", function (e) {
        var i = Array.prototype.indexOf.call(bytes.children, e.target);
        if (i < 0 || i >= shown.size) return;
        $("byte-read").textContent = "0x" + ("000" + i.toString(16)).slice(-4) + "  " + shown.hex.substr(i * 2, 2) + (regionOf[i] ? "  " + regionOf[i][3] : "");
    });
    choose("data-harden", wall);
    wall("0000");

    /* ---- 3D scene, started when it comes near the window ---- */
    (function () {
        /* --- Lazy-booted 3D C99+Wasm Engine preview --- */
        var card = document.getElementById("scene");
        var wrap = document.getElementById("scene");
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

        /* The rasterizer runs on the CPU: draw at most 960 px wide and let the page scale it. */
        function size() {
            var r = wrap.getBoundingClientRect(), k = Math.min(1, 960 / r.width, 640 / r.height);
            return [Math.max(240, Math.round(r.width * k)), Math.max(220, Math.round(r.height * k))];
        }

        function resize() {
            if (!api) return;
            var s = size(), w = s[0], h = s[1];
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
                    var s = size(), w = s[0], h = s[1];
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
