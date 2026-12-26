/* Gear Swarm — Interactive pure-C99 + libtork WebAssembly arcade arena controller.
   Reads packed simulation frames straight from Module.HEAPF32 and renders a crisp
   clockwork/neon-arcade 2D arena with transactional Tork hot-reload. */
(function () {
    "use strict";

    var HL = window.TorkHighlight;
    var ARENA_W = 440;
    var ARENA_H = 270;
    var BUF_HDR = 25;

    var PRESETS = {
        classic:
            "// Gear Swarm — live Tork gameplay & Task coroutine waves!\n" +
            "// Edit fireRate, spread, orbitals, or waves and hit Run (Cmd/Ctrl+Enter).\n" +
            "import Arena\n" +
            "import Math\n\n" +
            "Arena.setPlayer(speed: 225, maxHp: 100)\n" +
            "Arena.setOrbitals(count: 1, radius: 58, speed: 3.8, damage: 18)\n" +
            "Arena.announce(\"WAVE 1 · GEAR SWARM\")\n\n" +
            "var fireDelay = 0.26\n" +
            "var shots = 2\n" +
            "var pierce = 1\n" +
            "var boltDmg = 18.0\n\n" +
            "// Weapon coroutine: fires spinning saw-gears on game time.\n" +
            "Task {\n" +
            "    while true {\n" +
            "        let (px, py) = Arena.playerPos()\n" +
            "        let (ax, ay) = Arena.aimDir()\n" +
            "        let base = Math.atan2(ay, ax)\n" +
            "        let fan = 0.14\n" +
            "        for i in 1...shots {\n" +
            "            let off = (i - (shots + 1) / 2) * fan\n" +
            "            let a = base + off\n" +
            "            Arena.spawnBolt(\n" +
            "                x: px + Math.cos(a) * 16, y: py + Math.sin(a) * 16,\n" +
            "                vx: Math.cos(a) * 470, vy: Math.sin(a) * 470,\n" +
            "                damage: boltDmg, radius: 8.5, pierce: pierce, style: \"saw\"\n" +
            "            )\n" +
            "        }\n" +
            "        await Task.sleep(fireDelay)\n" +
            "    }\n" +
            "}\n\n" +
            "// Wave director coroutine: escalates drones, chargers, splitters & bosses.\n" +
            "Task {\n" +
            "    var wave = 1\n" +
            "    while true {\n" +
            "        Arena.setWave(wave)\n" +
            "        if wave > 1 { Arena.announce(\"WAVE \\(wave)\") }\n" +
            "        let count = 5 + wave * 3\n" +
            "        for i in 1...count {\n" +
            "            let (sx, sy) = Arena.ringPos(320)\n" +
            "            let kind = (wave >= 3 && i % 5 == 0) ? \"splitter\"\n" +
            "                     : (wave >= 2 && i % 3 == 0) ? \"charger\" : \"drone\"\n" +
            "            Arena.spawnEnemy(kind: kind, x: sx, y: sy, hp: 20 + wave * 5, speed: 88 + wave * 6)\n" +
            "            await Task.sleep(0.55)\n" +
            "        }\n" +
            "        if wave % 3 == 0 {\n" +
            "            let (bx, by) = Arena.ringPos(340)\n" +
            "            Arena.announce(\"BOSS CORE INCOMING!\")\n" +
            "            Arena.spawnEnemy(kind: \"boss\", x: bx, y: by, hp: 320 + wave * 60, speed: 62, radius: 30)\n" +
            "        }\n" +
            "        await Task.sleep(2.4)\n" +
            "        wave += 1\n" +
            "    }\n" +
            "}\n\n" +
            "/// Called by the C99 host whenever your core levels up.\n" +
            "public func onLevelUp(_ lvl: Double) {\n" +
            "    Arena.heal(18)\n" +
            "    shots = lvl >= 4 ? 4 : (lvl >= 2 ? 3 : 2)\n" +
            "    pierce = lvl >= 3 ? 2 : 1\n" +
            "    fireDelay = Math.max(0.13, 0.26 - (lvl - 1) * 0.025)\n" +
            "    let orbs = lvl >= 5 ? 4 : (lvl >= 3 ? 3 : 2)\n" +
            "    Arena.setOrbitals(count: orbs, radius: 64, speed: 4.2, damage: 22)\n" +
            "    let (px, py) = Arena.playerPos()\n" +
            "    for i in 1...10 {\n" +
            "        let a = i * (Math.pi * 2 / 10)\n" +
            "        Arena.spawnBolt(x: px, y: py, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, damage: 26, radius: 9, pierce: 2, style: \"nova\")\n" +
            "    }\n" +
            "    Arena.announce(\"LEVEL \\(lvl) · OVERCLOCK!\")\n" +
            "}\n",

        storm:
            "// Saw Storm — 5-way piercing saw fan + 4 orbiting blades vs dense swarms.\n" +
            "import Arena\n" +
            "import Math\n\n" +
            "Arena.setPlayer(speed: 245, maxHp: 120)\n" +
            "Arena.setOrbitals(count: 4, radius: 68, speed: 5.2, damage: 26)\n" +
            "Arena.announce(\"SAW STORM · 60 FPS STRESS\")\n\n" +
            "Task {\n" +
            "    while true {\n" +
            "        let (px, py) = Arena.playerPos()\n" +
            "        let (ax, ay) = Arena.aimDir()\n" +
            "        let base = Math.atan2(ay, ax)\n" +
            "        for i in 1...5 {\n" +
            "            let a = base + (i - 3) * 0.16\n" +
            "            Arena.spawnBolt(x: px, y: py, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, damage: 16, radius: 9, pierce: 2, style: \"saw\")\n" +
            "        }\n" +
            "        await Task.sleep(0.18)\n" +
            "    }\n" +
            "}\n\n" +
            "Task {\n" +
            "    var wave = 1\n" +
            "    while true {\n" +
            "        Arena.setWave(wave)\n" +
            "        for i in 1...(14 + wave * 4) {\n" +
            "            let (sx, sy) = Arena.ringPos(330)\n" +
            "            let k = i % 6 == 0 ? \"splitter\" : (i % 4 == 0 ? \"charger\" : \"drone\")\n" +
            "            Arena.spawnEnemy(kind: k, x: sx, y: sy, hp: 18 + wave * 4, speed: 105 + wave * 5)\n" +
            "            await Task.sleep(0.22)\n" +
            "        }\n" +
            "        await Task.sleep(1.2)\n" +
            "        wave += 1\n" +
            "    }\n" +
            "}\n\n" +
            "public func onLevelUp(_ lvl: Double) {\n" +
            "    Arena.heal(20)\n" +
            "    Arena.setOrbitals(count: Math.min(8, 3 + lvl), radius: 72, speed: 5.8, damage: 30)\n" +
            "    Arena.announce(\"BLADES +1 (LVL \\(lvl))\")\n" +
            "}\n",

        boss:
            "// Boss Rush — piercing cyan plasma lances vs armored Octagon Cores.\n" +
            "import Arena\n" +
            "import Math\n\n" +
            "Arena.setPlayer(speed: 240, maxHp: 120)\n" +
            "Arena.setOrbitals(count: 2, radius: 56, speed: 4.4, damage: 24)\n" +
            "Arena.announce(\"BOSS RUSH · PLASMA LANCE\")\n\n" +
            "var lanceDmg = 34.0\n\n" +
            "Task {\n" +
            "    while true {\n" +
            "        let (px, py) = Arena.playerPos()\n" +
            "        let (ax, ay) = Arena.aimDir()\n" +
            "        let base = Math.atan2(ay, ax)\n" +
            "        for off in [-0.07, 0.0, 0.07] {\n" +
            "            let a = base + off\n" +
            "            Arena.spawnBolt(x: px, y: py, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, damage: lanceDmg, radius: 7.5, pierce: 3, style: \"plasma\")\n" +
            "        }\n" +
            "        await Task.sleep(0.24)\n" +
            "    }\n" +
            "}\n\n" +
            "Task {\n" +
            "    var wave = 1\n" +
            "    while true {\n" +
            "        Arena.setWave(wave)\n" +
            "        let (bx, by) = Arena.ringPos(320)\n" +
            "        Arena.spawnEnemy(kind: \"boss\", x: bx, y: by, hp: 360 + wave * 120, speed: 65 + wave * 4, radius: 31)\n" +
            "        for _ in 1...(3 + wave) {\n" +
            "            let (sx, sy) = Arena.ringPos(300)\n" +
            "            Arena.spawnEnemy(kind: \"charger\", x: sx, y: sy, hp: 36, speed: 120)\n" +
            "            await Task.sleep(0.7)\n" +
            "        }\n" +
            "        await Task.sleep(6.5)\n" +
            "        wave += 1\n" +
            "        Arena.announce(\"BOSS WAVE \\(wave)\")\n" +
            "    }\n" +
            "}\n\n" +
            "public func onLevelUp(_ lvl: Double) {\n" +
            "    lanceDmg += 8\n" +
            "    Arena.heal(25)\n" +
            "    Arena.announce(\"LANCE OVERCHARGE · \\(lanceDmg) DMG\")\n" +
            "}\n",

        glass:
            "// Glass Cannon — 35 HP, turbo speed, 12-way radial nova every 0.48s.\n" +
            "import Arena\n" +
            "import Math\n\n" +
            "Arena.setPlayer(speed: 295, maxHp: 35)\n" +
            "Arena.setOrbitals(count: 3, radius: 52, speed: 6.4, damage: 32)\n" +
            "Arena.announce(\"GLASS CANNON · DON'T GET HIT!\")\n\n" +
            "var spin = 0.0\n" +
            "Task {\n" +
            "    while true {\n" +
            "        let (px, py) = Arena.playerPos()\n" +
            "        spin += 0.28\n" +
            "        for i in 1...12 {\n" +
            "            let a = spin + i * (Math.pi * 2 / 12)\n" +
            "            Arena.spawnBolt(x: px, y: py, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, damage: 24, radius: 8, pierce: 2, style: \"nova\")\n" +
            "        }\n" +
            "        Arena.shake(2.0)\n" +
            "        await Task.sleep(0.48)\n" +
            "    }\n" +
            "}\n\n" +
            "Task {\n" +
            "    var wave = 1\n" +
            "    while true {\n" +
            "        Arena.setWave(wave)\n" +
            "        for i in 1...(10 + wave * 4) {\n" +
            "            let (sx, sy) = Arena.ringPos(330)\n" +
            "            let k = i % 4 == 0 ? \"charger\" : \"drone\"\n" +
            "            Arena.spawnEnemy(kind: k, x: sx, y: sy, hp: 22 + wave * 5, speed: 120 + wave * 8)\n" +
            "            await Task.sleep(0.32)\n" +
            "        }\n" +
            "        await Task.sleep(1.5)\n" +
            "        wave += 1\n" +
            "    }\n" +
            "}\n\n" +
            "public func onLevelUp(_ lvl: Double) {\n" +
            "    Arena.heal(10)\n" +
            "    Arena.announce(\"NOVA LEVEL \\(lvl)\")\n" +
            "}\n"
    };

    /* ---- Procedural WebAudio retro-arcade synth (zero external audio files) ---- */
    var audioCtx = null;
    var sfxEnabled = true;
    var lastFireSfx = 0;
    var lastHitSfx = 0;

    function ensureAudio() {
        if (!sfxEnabled) return null;
        if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
            try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
        }
        if (audioCtx && audioCtx.state === "suspended") {
            audioCtx.resume().catch(function () {});
        }
        return audioCtx;
    }

    function tone(freq, freqEnd, dur, vol, type) {
        var ac = ensureAudio();
        if (!ac) return;
        var now = ac.currentTime;
        var o = ac.createOscillator();
        var g = ac.createGain();
        o.type = type || "triangle";
        o.frequency.setValueAtTime(freq, now);
        o.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + dur);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        o.connect(g);
        g.connect(ac.destination);
        o.start(now);
        o.stop(now + dur + 0.01);
    }

    function playSounds(flags, now) {
        if (!sfxEnabled || !flags || !audioCtx) return;
        if ((flags & 1) && now - lastFireSfx > 95) { lastFireSfx = now; tone(520, 210, 0.055, 0.035, "sawtooth"); }
        if ((flags & 2) && now - lastHitSfx > 65)  { lastHitSfx = now;  tone(310, 140, 0.045, 0.035, "square"); }
        if (flags & 4)   tone(220, 75, 0.11, 0.06, "sawtooth");
        if (flags & 8)   tone(680, 960, 0.06, 0.03, "sine");
        if (flags & 16)  { tone(440, 880, 0.22, 0.07, "triangle"); setTimeout(function () { tone(660, 1320, 0.24, 0.06, "triangle"); }, 70); }
        if (flags & 32)  tone(150, 52, 0.22, 0.09, "sawtooth");
        if (flags & 64)  tone(320, 740, 0.12, 0.055, "sine");
        if (flags & 128) tone(110, 55, 0.38, 0.09, "sawtooth");
    }

    /* ---- Vector geometry helpers ---- */
    function drawGear(ctx, x, y, outerR, innerR, teeth, rot, fill, stroke) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        var step = (Math.PI * 2) / (teeth * 2);
        for (var i = 0; i < teeth * 2; i++) {
            var r = (i % 2 === 0) ? outerR : innerR;
            var a = i * step;
            var px = Math.cos(a) * r;
            var py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
        ctx.restore();
    }

    function drawPoly(ctx, x, y, r, sides, rot, fill, stroke) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        for (var i = 0; i < sides; i++) {
            var a = (i / sides) * Math.PI * 2;
            var px = Math.cos(a) * r;
            var py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.8; ctx.stroke(); }
        ctx.restore();
    }

    /* ---- Controller exported for demo.html tab switcher ---- */
    window.TorkSwarmDemo = (function () {
        var shell = document.getElementById("swarm-shell");
        var canvasWrap = document.getElementById("swarm-canvas-wrap");
        var canvas = document.getElementById("swarm-viewport");
        var loadingEl = document.getElementById("swarm-loading");
        var metricsEl = document.getElementById("swarm-metrics");
        var statusEl = document.getElementById("swarm-status");
        var pauseBtn = document.getElementById("swarm-pause");
        var sfxBtn = document.getElementById("swarm-sfx");
        var expandBtn = document.getElementById("swarm-expand");
        var runBtn = document.getElementById("swarm-run");
        var src = document.getElementById("swarm-src");
        var hl = document.getElementById("swarm-hl");
        var gutter = document.getElementById("swarm-gutter");
        var overEl = document.getElementById("swarm-gameover");
        var overStats = document.getElementById("swarm-over-stats");
        var overRetry = document.getElementById("swarm-over-retry");
        var presetBtns = Array.prototype.slice.call(document.querySelectorAll("[data-swarm-preset]"));
        var restartBtn = document.getElementById("swarm-restart");

        if (!shell || !canvas) return { activate: function () {}, deactivate: function () {} };

        var ctx = canvas.getContext("2d", { alpha: false });
        var M = null;
        var api = null;
        var booted = false;
        var active = false;
        var rafId = null;
        var currentPreset = "classic";
        var fps = 60.0;
        var lastTime = 0;
        var lastHud = 0;
        var keys = Object.create(null);
        var mouseWorld = { x: 0, y: 0, active: false };
        var cam = { x: 0, y: 0, scale: 1 };
        var dashQueued = false;

        function refreshHighlight() {
            var text = src.value;
            hl.innerHTML = (HL ? HL.tork(text) : text) + "\n";
            var n = text.split("\n").length, g = [];
            for (var i = 1; i <= n; i++) g.push(i);
            gutter.textContent = g.join("\n");
        }

        function setCode(text) {
            src.value = text;
            refreshHighlight();
        }

        function setStatus(isErr, msg) {
            statusEl.textContent = msg;
            statusEl.classList.toggle("is-err", !!isErr);
            statusEl.classList.toggle("is-ok", !isErr);
        }

        function resizeCanvas() {
            var r = canvasWrap.getBoundingClientRect();
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            var w = Math.max(260, Math.round(r.width));
            var h = Math.max(220, Math.round(r.height));
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            }
        }

        function reloadGame(keepRun) {
            if (!api) return;
            var ok = api.reload(src.value, keepRun ? 1 : 0);
            if (ok) {
                setStatus(false, (keepRun ? "Hot-reloaded #" : "Started #") + api.reloadCount() + (keepRun ? " (run state kept)" : " · fresh arena"));
                if (!keepRun && overEl) overEl.hidden = true;
            } else {
                setStatus(true, api.error() || "Script error");
            }
        }

        function selectPreset(key) {
            if (!PRESETS[key]) return;
            currentPreset = key;
            presetBtns.forEach(function (b) {
                b.classList.toggle("active", b.getAttribute("data-swarm-preset") === key);
            });
            setCode(PRESETS[key]);
            if (api) reloadGame(false);
        }

        function render(now) {
            if (!api || !M) return;
            var r = canvasWrap.getBoundingClientRect();
            var cw = Math.max(260, r.width);
            var ch = Math.max(220, r.height);
            var ptr = api.buffer() >> 2;
            var F = M.HEAPF32;

            var px = F[ptr + 0], py = F[ptr + 1], aimX = F[ptr + 2], aimY = F[ptr + 3];
            var hp = F[ptr + 4], maxHp = F[ptr + 5], xp = F[ptr + 6], nextXp = F[ptr + 7];
            var level = Math.round(F[ptr + 8]), score = Math.round(F[ptr + 9]);
            var kills = Math.round(F[ptr + 10]), wave = Math.round(F[ptr + 11]);
            var shake = F[ptr + 13], dashT = F[ptr + 14], dashCd = F[ptr + 15];
            var invuln = F[ptr + 16], gameOver = F[ptr + 17] > 0.5;
            var sndFlags = F[ptr + 18] | 0, pSpin = F[ptr + 19];

            var nE = F[ptr + 20] | 0;
            var nB = F[ptr + 21] | 0;
            var nO = F[ptr + 22] | 0;
            var nG = F[ptr + 23] | 0;
            var nP = F[ptr + 24] | 0;

            playSounds(sndFlags, now);

            /* Camera follow + scale to show generous arena around core */
            var scale = Math.min(cw / 680, ch / 430);
            scale = Math.max(0.62, Math.min(1.18, scale));
            cam.scale = scale;
            cam.x += (px * 0.48 - cam.x) * 0.14;
            cam.y += (py * 0.48 - cam.y) * 0.14;

            var shX = shake > 0.1 ? (Math.random() - 0.5) * shake * 1.4 : 0;
            var shY = shake > 0.1 ? (Math.random() - 0.5) * shake * 1.4 : 0;

            /* Background */
            ctx.fillStyle = "#0a0d16";
            ctx.fillRect(0, 0, cw, ch);

            ctx.save();
            ctx.translate(cw * 0.5 + shX, ch * 0.5 + shY);
            ctx.scale(scale, scale);
            ctx.translate(-cam.x, -cam.y);

            /* Subtle warm reactor glow under player */
            var glow = ctx.createRadialGradient(px, py, 8, px, py, 165);
            glow.addColorStop(0, "rgba(232, 94, 36, 0.16)");
            glow.addColorStop(1, "rgba(232, 94, 36, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(px, py, 165, 0, Math.PI * 2);
            ctx.fill();

            /* Engineering grid inside arena */
            ctx.strokeStyle = "rgba(120, 145, 185, 0.085)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (var gx = -ARENA_W; gx <= ARENA_W; gx += 44) {
                ctx.moveTo(gx, -ARENA_H); ctx.lineTo(gx, ARENA_H);
            }
            for (var gy = -ARENA_H; gy <= ARENA_H; gy += 45) {
                ctx.moveTo(-ARENA_W, gy); ctx.lineTo(ARENA_W, gy);
            }
            ctx.stroke();

            /* Arena perimeter wall */
            ctx.strokeStyle = "rgba(232, 94, 36, 0.55)";
            ctx.lineWidth = 2.5;
            ctx.strokeRect(-ARENA_W, -ARENA_H, ARENA_W * 2, ARENA_H * 2);

            var idx = ptr + BUF_HDR;
            var i;

            /* 1. Skip ahead offsets so we can draw back-to-front cleanly */
            var offEnemies = idx;
            var offBolts = offEnemies + nE * 8;
            var offOrbs = offBolts + nB * 7;
            var offGems = offOrbs + nO * 4;
            var offParts = offGems + nG * 4;

            /* Gems (emerald-cyan diamonds) */
            for (i = 0; i < nG; i++) {
                var gi = offGems + i * 4;
                var mx = F[gi], my = F[gi + 1], mv = F[gi + 2];
                var mr = mv > 13 ? 6.2 : 4.6;
                drawPoly(ctx, mx, my, mr, 4, Math.PI * 0.25 + now * 0.003, "#3de3a6", "#b8ffe5");
            }

            /* Particles & shockwave rings */
            var PART_COLS = ["#ff8842", "#47d9ff", "#c47bff", "#ff4f5e", "#52f29b"];
            for (i = 0; i < nP; i++) {
                var pi = offParts + i * 6;
                var ppx = F[pi], ppy = F[pi + 1], psz = F[pi + 2];
                var pa = F[pi + 3], pcol = PART_COLS[(F[pi + 4] | 0) % PART_COLS.length];
                var pkind = F[pi + 5] | 0;
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, pa));
                if (pkind === 1) {
                    ctx.strokeStyle = pcol;
                    ctx.lineWidth = 2.5 * pa + 0.5;
                    ctx.beginPath();
                    ctx.arc(ppx, ppy, psz * (1.25 - pa * 0.75), 0, Math.PI * 2);
                    ctx.stroke();
                } else {
                    ctx.fillStyle = pcol;
                    ctx.beginPath();
                    ctx.arc(ppx, ppy, psz * pa + 0.6, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }

            /* Orbital blades + dashed orbit ring */
            if (nO > 0) {
                var o0x = F[offOrbs], o0y = F[offOrbs + 1];
                var orbR = Math.hypot(o0x - px, o0y - py);
                ctx.save();
                ctx.strokeStyle = "rgba(255, 146, 72, 0.2)";
                ctx.setLineDash([5, 6]);
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(px, py, orbR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                for (i = 0; i < nO; i++) {
                    var oi = offOrbs + i * 4;
                    drawGear(ctx, F[oi], F[oi + 1], F[oi + 2], F[oi + 2] * 0.62, 7, F[oi + 3], "#ff8438", "#ffe0b8");
                }
            }

            /* Bolts (spinning saw-gears / plasma lances / nova stars) */
            for (i = 0; i < nB; i++) {
                var bi = offBolts + i * 7;
                var bx = F[bi], by = F[bi + 1], bvx = F[bi + 2], bvy = F[bi + 3];
                var br = F[bi + 4], bspin = F[bi + 5], bstyle = F[bi + 6] | 0;
                if (bstyle === 1) {
                    /* Plasma lance */
                    var ang = Math.atan2(bvy, bvx);
                    ctx.save();
                    ctx.translate(bx, by);
                    ctx.rotate(ang);
                    ctx.fillStyle = "#5be2ff";
                    ctx.beginPath();
                    ctx.ellipse(0, 0, br * 1.9, br * 0.55, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = "#ffffff";
                    ctx.beginPath();
                    ctx.ellipse(2, 0, br * 1.1, br * 0.25, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                } else if (bstyle === 2) {
                    /* Nova disc */
                    drawGear(ctx, bx, by, br * 1.15, br * 0.5, 6, bspin, "#ff5fa2", "#ffd4ea");
                } else {
                    /* Spinning Saw-Gear */
                    ctx.save();
                    ctx.strokeStyle = "rgba(255, 130, 52, 0.35)";
                    ctx.lineWidth = br * 0.7;
                    ctx.lineCap = "round";
                    ctx.beginPath();
                    ctx.moveTo(bx, by);
                    ctx.lineTo(bx - bvx * 0.025, by - bvy * 0.025);
                    ctx.stroke();
                    ctx.restore();
                    drawGear(ctx, bx, by, br * 1.15, br * 0.68, 8, bspin, "#ff7b29", "#ffe2bd");
                }
            }

            /* Enemies */
            for (i = 0; i < nE; i++) {
                var ei = offEnemies + i * 8;
                var ex = F[ei], ey = F[ei + 1], evx = F[ei + 2], evy = F[ei + 3];
                var er = F[ei + 4], ehp = F[ei + 5], ekind = F[ei + 6] | 0, eflash = F[ei + 7];
                var eang = Math.atan2(evy, evx);
                var flash = eflash > 0.02;

                if (ekind === 0) {
                    /* Drone dart */
                    ctx.save();
                    ctx.translate(ex, ey);
                    ctx.rotate(eang);
                    ctx.fillStyle = flash ? "#ffffff" : "#ff4f5e";
                    ctx.strokeStyle = "#ffc0c6";
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.moveTo(er * 1.25, 0);
                    ctx.lineTo(-er * 0.9, er * 0.82);
                    ctx.lineTo(-er * 0.45, 0);
                    ctx.lineTo(-er * 0.9, -er * 0.82);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                } else if (ekind === 1) {
                    /* Charger diamond */
                    ctx.save();
                    ctx.translate(ex, ey);
                    ctx.rotate(eang);
                    ctx.fillStyle = flash ? "#ffffff" : "#2ccfff";
                    ctx.strokeStyle = "#caf4ff";
                    ctx.lineWidth = 1.6;
                    ctx.beginPath();
                    ctx.moveTo(er * 1.35, 0);
                    ctx.lineTo(0, er * 0.78);
                    ctx.lineTo(-er * 1.1, 0);
                    ctx.lineTo(0, -er * 0.78);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                } else if (ekind === 2) {
                    /* Splitter hexagon */
                    drawPoly(ctx, ex, ey, er, 6, now * 0.002 + i, flash ? "#ffffff" : "#a85cff", "#ead2ff");
                    drawPoly(ctx, ex, ey, er * 0.45, 3, -now * 0.003, "#1a102b", null);
                } else {
                    /* Boss Octagon Dreadnought */
                    drawGear(ctx, ex, ey, er * 1.12, er * 0.88, 8, now * 0.0012, flash ? "#ffffff" : "#d92b4b", "#ffd27d");
                    drawPoly(ctx, ex, ey, er * 0.56, 8, -now * 0.002, "#1c0d16", "#ff8442");
                    /* Boss HP ring */
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
                    ctx.lineWidth = 3.5;
                    ctx.beginPath();
                    ctx.arc(ex, ey, er + 9, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.strokeStyle = "#ffb84d";
                    ctx.beginPath();
                    ctx.arc(ex, ey, er + 9, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ehp);
                    ctx.stroke();
                }
            }

            /* Player: Clockwork Reactor Core */
            if (!gameOver) {
                var blink = invuln > 0 && Math.floor(invuln * 18) % 2 === 0;
                /* Outer dash-ready ring */
                ctx.strokeStyle = dashCd <= 0 ? "rgba(91, 226, 255, 0.42)" : "rgba(255, 255, 255, 0.1)";
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(px, py, 21, 0, Math.PI * 2);
                ctx.stroke();

                /* Precision outer gear ring */
                drawGear(ctx, px, py, 16.5, 12.2, 10, pSpin, blink ? "#ffffff" : (dashT > 0 ? "#5be2ff" : "#e85e24"), "#ffd8bc");
                /* Core chassis */
                ctx.fillStyle = "#161a26";
                ctx.beginPath();
                ctx.arc(px, py, 8.8, 0, Math.PI * 2);
                ctx.fill();
                /* Directional aim chevron */
                var pAng = Math.atan2(aimY, aimX);
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(pAng);
                ctx.fillStyle = "#fff4e6";
                ctx.beginPath();
                ctx.moveTo(11, 0);
                ctx.lineTo(-4, 5.2);
                ctx.lineTo(-1.5, 0);
                ctx.lineTo(-4, -5.2);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            ctx.restore();

            /* ---- Screen-space HUD ---- */
            ctx.save();
            /* HP + XP bars top-left */
            var bx0 = 12, by0 = 12, bw = 152;
            ctx.fillStyle = "rgba(11, 15, 25, 0.78)";
            ctx.fillRect(bx0 - 6, by0 - 6, bw + 66, 44);
            ctx.strokeStyle = "rgba(143, 163, 191, 0.22)";
            ctx.lineWidth = 1;
            ctx.strokeRect(bx0 - 6, by0 - 6, bw + 66, 44);

            var hpFrac = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
            ctx.fillStyle = "rgba(255,255,255,0.12)";
            ctx.fillRect(bx0, by0 + 2, bw, 9);
            ctx.fillStyle = hpFrac > 0.35 ? "#ff6b35" : "#ff3b4e";
            ctx.fillRect(bx0, by0 + 2, bw * hpFrac, 9);

            var xpFrac = nextXp > 0 ? Math.max(0, Math.min(1, xp / nextXp)) : 0;
            ctx.fillStyle = "rgba(255,255,255,0.10)";
            ctx.fillRect(bx0, by0 + 18, bw, 6);
            ctx.fillStyle = "#3de3a6";
            ctx.fillRect(bx0, by0 + 18, bw * xpFrac, 6);

            ctx.fillStyle = "#f2ede6";
            ctx.font = "700 11.5px 'JetBrains Mono', monospace";
            ctx.textAlign = "right";
            ctx.fillText(Math.ceil(hp) + " HP", bx0 + bw + 54, by0 + 10);
            ctx.fillStyle = "#7cf2c7";
            ctx.fillText("LVL " + level, bx0 + bw + 54, by0 + 25);

            /* Score / Wave top-right */
            ctx.textAlign = "right";
            ctx.fillStyle = "rgba(11, 15, 25, 0.78)";
            ctx.fillRect(cw - 166, 6, 154, 44);
            ctx.strokeStyle = "rgba(143, 163, 191, 0.22)";
            ctx.strokeRect(cw - 166, 6, 154, 44);
            ctx.fillStyle = "#ffffff";
            ctx.font = "700 13px 'JetBrains Mono', monospace";
            ctx.fillText(score.toLocaleString("en-US") + " PTS", cw - 20, 24);
            ctx.fillStyle = "#9cb0cc";
            ctx.font = "600 11px 'JetBrains Mono', monospace";
            ctx.fillText("WAVE " + wave + " · " + kills + " KILLS", cw - 20, 41);

            /* Floating announcement banner */
            var banner = api.banner();
            var bAlpha = api.bannerAlpha();
            if (banner && bAlpha > 0.02) {
                ctx.globalAlpha = bAlpha;
                ctx.font = "800 13px 'JetBrains Mono', monospace";
                var tw = ctx.measureText(banner).width + 24;
                ctx.fillStyle = "rgba(232, 94, 36, 0.92)";
                ctx.fillRect(cw * 0.5 - tw * 0.5, 58, tw, 26);
                ctx.fillStyle = "#ffffff";
                ctx.textAlign = "center";
                ctx.fillText(banner, cw * 0.5, 75);
            }
            ctx.restore();

            if (overEl && overEl.hidden !== !gameOver) {
                overEl.hidden = !gameOver;
                if (gameOver && overStats) {
                    overStats.textContent = "Score " + score.toLocaleString("en-US") + " · Wave " + wave + " · Level " + level + " · " + kills + " Kills";
                }
            }

            if (now - lastHud > 220) {
                lastHud = now;
                var paused = api.isPaused();
                metricsEl.textContent =
                    Math.round(fps) + " FPS · " +
                    nE + " foes · " + nB + " bolts" +
                    (paused ? " · PAUSED" : "");
                if (pauseBtn) pauseBtn.textContent = paused ? "Resume" : "Pause";
            }
        }

        function tick(now) {
            if (!active) { rafId = null; lastTime = 0; return; }
            rafId = window.requestAnimationFrame(tick);
            if (!api) return;
            if (!lastTime) lastTime = now;
            var dt = Math.min(0.05, (now - lastTime) / 1000);
            lastTime = now;
            if (dt > 1e-4) fps = fps * 0.92 + (1 / dt) * 0.08;

            var mx = 0, my = 0;
            if (document.activeElement !== src) {
                mx = ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0);
                my = ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.w || keys.arrowup) ? 1 : 0);
            }
            api.input(mx, my, mouseWorld.x, mouseWorld.y, mouseWorld.active ? 1 : 0, dashQueued ? 1 : 0);
            dashQueued = false;

            if (!api.step(dt)) {
                setStatus(true, api.error() || "Runtime error");
            }
            render(now);
        }

        function boot() {
            if (booted) return;
            booted = true;
            setCode(PRESETS[currentPreset]);
            if (typeof window.createTorkSwarm !== "function") {
                loadingEl.textContent = "Failed to load demo/swarm.js. Serve the site over HTTP.";
                setStatus(true, "WebAssembly unavailable");
                return;
            }
            window.createTorkSwarm({
                locateFile: function (path, prefix) { return prefix + path + "?v=1"; },
                print: function () {},
                printErr: function () {}
            }).then(function (mod) {
                M = mod;
                api = {
                    init: M.cwrap("swarm_init", "number", []),
                    reload: M.cwrap("swarm_reload", "number", ["string", "number"]),
                    input: M.cwrap("swarm_input", null, ["number", "number", "number", "number", "number", "number"]),
                    step: M.cwrap("swarm_step", "number", ["number"]),
                    buffer: M.cwrap("swarm_buffer", "number", []),
                    setPaused: M.cwrap("swarm_set_paused", null, ["number"]),
                    isPaused: M.cwrap("swarm_is_paused", "number", []),
                    reloadCount: M.cwrap("swarm_reload_count", "number", []),
                    error: M.cwrap("swarm_error", "string", []),
                    banner: M.cwrap("swarm_banner", "string", []),
                    bannerAlpha: M.cwrap("swarm_banner_alpha", "number", [])
                };
                api.init();
                resizeCanvas();
                loadingEl.hidden = true;
                runBtn.disabled = false;
                pauseBtn.disabled = false;
                reloadGame(false);
                if (active && !rafId) rafId = window.requestAnimationFrame(tick);
            }).catch(function (err) {
                loadingEl.textContent = "Could not start Gear Swarm Wasm: " + err.message;
                setStatus(true, "WebAssembly initialization failed");
            });
        }

        /* ---- Input listeners ---- */
        canvas.addEventListener("pointermove", function (e) {
            var r = canvas.getBoundingClientRect();
            mouseWorld.x = (e.clientX - r.left - r.width * 0.5) / cam.scale + cam.x;
            mouseWorld.y = (e.clientY - r.top - r.height * 0.5) / cam.scale + cam.y;
            mouseWorld.active = true;
        });
        canvas.addEventListener("pointerleave", function () { mouseWorld.active = false; });
        canvas.addEventListener("pointerdown", function () {
            ensureAudio();
            canvas.focus({ preventScroll: true });
            dashQueued = true;
        });

        window.addEventListener("keydown", function (e) {
            if (!active) return;
            if ((e.metaKey || e.ctrlKey) && (e.key === "Enter" || e.key.toLowerCase() === "r")) {
                e.preventDefault();
                reloadGame(true);
                return;
            }
            if (document.activeElement === src) return;
            var k = e.key.toLowerCase();
            if (k === "w" || k === "a" || k === "s" || k === "d" ||
                k === "arrowup" || k === "arrowdown" || k === "arrowleft" || k === "arrowright") {
                e.preventDefault();
                ensureAudio();
                keys[k] = true;
            } else if (e.code === "Space" || k === "shift") {
                e.preventDefault();
                ensureAudio();
                dashQueued = true;
            } else if (k === "r") {
                reloadGame(false);
            } else if (k === "p") {
                if (api) api.setPaused(api.isPaused() ? 0 : 1);
            }
        });
        window.addEventListener("keyup", function (e) {
            var k = e.key.toLowerCase();
            if (keys[k]) keys[k] = false;
        });
        window.addEventListener("blur", function () { keys = Object.create(null); });

        src.addEventListener("input", refreshHighlight);
        src.addEventListener("keydown", function (e) {
            if (e.key === "Tab" && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                src.setRangeText("    ", src.selectionStart, src.selectionEnd, "end");
                refreshHighlight();
            }
        });

        runBtn.addEventListener("click", function () { reloadGame(true); });
        pauseBtn.addEventListener("click", function () {
            if (!api) return;
            api.setPaused(api.isPaused() ? 0 : 1);
        });
        if (sfxBtn) {
            sfxBtn.addEventListener("click", function () {
                sfxEnabled = !sfxEnabled;
                sfxBtn.textContent = sfxEnabled ? "SFX: On" : "SFX: Off";
                sfxBtn.setAttribute("aria-pressed", String(sfxEnabled));
                if (sfxEnabled) ensureAudio();
            });
        }
        if (expandBtn) {
            expandBtn.addEventListener("click", function () {
                var exp = shell.classList.toggle("expanded");
                expandBtn.textContent = exp ? "Show Editor" : "Expand";
                window.requestAnimationFrame(resizeCanvas);
            });
        }
        if (restartBtn) restartBtn.addEventListener("click", function () { reloadGame(false); });
        if (overRetry) overRetry.addEventListener("click", function () { reloadGame(false); });
        presetBtns.forEach(function (btn) {
            btn.addEventListener("click", function () { selectPreset(btn.getAttribute("data-swarm-preset")); });
        });

        if (typeof ResizeObserver !== "undefined") {
            new ResizeObserver(function () { window.requestAnimationFrame(resizeCanvas); }).observe(canvasWrap);
        }

        return {
            activate: function () {
                active = true;
                boot();
                window.requestAnimationFrame(resizeCanvas);
                if (api && !rafId) {
                    api.setPaused(0);
                    rafId = window.requestAnimationFrame(tick);
                }
            },
            deactivate: function () {
                active = false;
                keys = Object.create(null);
                if (api) api.setPaused(1);
            }
        };
    })();
})();
