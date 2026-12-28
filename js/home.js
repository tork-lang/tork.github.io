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

    /* ---- 3D scene, loaded when it comes near the window ---- */
    (function () {
        var section = $("scene"), pause = $("em-pause"), scene = null, booted = false, near = false, shape = "gear", tour = 0;
        var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-em-shape]"));

        function script(src) {
            return new Promise(function (done, fail) {
                var s = document.createElement("script");
                s.src = src; s.onload = done; s.onerror = fail;
                document.head.appendChild(s);
            });
        }
        function show(name) {
            shape = name;
            buttons.forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-em-shape") === name); });
            scene.load(window.TORK_SHAPES[name]);
        }
        function boot() {
            booted = true;
            Promise.all(["demo/engine.js?v=5", "demo/shapes.js?v=5", "js/cubes.js?v=1"].map(script)).then(function () {
                return window.TorkCubes($("em-viewport"), {
                    touched: function () { tour = -1; },
                    tick: function () {
                        $("em-meter").textContent = window.TorkCubes.time(scene.cost()) + " ms to run place() " +
                            scene.count().toLocaleString("en") + " times, every frame, in the Tork VM.";
                        if (tour >= 0 && ++tour >= 40) {
                            var names = Object.keys(window.TORK_SHAPES);
                            tour = 0;
                            show(names[(names.indexOf(shape) + 1) % names.length]);
                        }
                    }
                });
            }).then(function (s) {
                scene = s;
                $("em-loading").hidden = true;
                buttons.forEach(function (b) { b.disabled = false; });
                pause.disabled = false;
                pause.textContent = scene.isPaused() ? "Play" : "Pause";
                show(shape);
                scene.run(near);
            }).catch(function (e) { $("em-loading").textContent = e.message || "The scene could not start in this browser."; });
        }
        buttons.forEach(function (b) {
            b.addEventListener("click", function () { tour = -1; show(b.getAttribute("data-em-shape")); });
        });
        pause.addEventListener("click", function () {
            scene.pause(!scene.isPaused());
            pause.textContent = scene.isPaused() ? "Play" : "Pause";
        });
        new IntersectionObserver(function (list) {
            near = list[list.length - 1].isIntersecting;
            if (near && !booted) boot();
            if (scene) scene.run(near);
        }, { rootMargin: "220px 0px" }).observe(section);
    })();
})();
