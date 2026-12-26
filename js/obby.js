/* Tork Obby — Interactive Roblox-inspired 3D blocky obstacle course controller.
   Drives pure-C99 libtork WebAssembly physics + Workspace/Part scripting and
   renders a crisp, zero-dependency WebGL1 blocky world with procedural studs. */
(function () {
    "use strict";

    var HL = window.TorkHighlight;
    var BUF_HDR = 24;
    var PART_STRIDE = 13;

    var PRESETS = {
        sky:
            "// Tork Obby — Roblox-style 3D obstacle course scripted with Workspace,\n" +
            "// Part.onTouched async callbacks, and cooperative Task coroutines.\n" +
            "import Math\n" +
            "import Workspace\n\n" +
            "Workspace.setGravity(32)\n" +
            "Workspace.setSky(top: Vector(0.14, 0.36, 0.72), bottom: Vector(0.68, 0.85, 0.98))\n" +
            "Workspace.setSpawn(Vector(0, 2.2, 0))\n" +
            "Workspace.announce(\"STAGE 1 · SKY OBBY\")\n\n" +
            "let p = Workspace.player()\n" +
            "p.speed = 9.6\n" +
            "p.jumpPower = 13.0\n\n" +
            "// Helper: spawning a collectible spinning coin using onTouched.\n" +
            "func addCoin(at pos: Vector) {\n" +
            "    let coin = Workspace.addPart(\n" +
            "        position: pos,\n" +
            "        size: Vector(0.85, 0.85, 0.28),\n" +
            "        color: Vector(1.0, 0.80, 0.18),\n" +
            "        material: \"neon\",\n" +
            "        solid: false,\n" +
            "        shape: \"coin\"\n" +
            "    )\n" +
            "    var taken = false\n" +
            "    coin.onTouched { (pl) async in\n" +
            "        if taken {\n" +
            "            return\n" +
            "        }\n" +
            "        taken = true\n" +
            "        coin.visible = false\n" +
            "        pl.addCoin(1)\n" +
            "    }\n" +
            "    Task { () async in\n" +
            "        var t = 0.0\n" +
            "        while !taken {\n" +
            "            t += 0.05\n" +
            "            coin.rotationY = t * 2.8\n" +
            "            await Task.sleep(0.05)\n" +
            "        }\n" +
            "    }\n" +
            "}\n\n" +
            "// Helper: glowing checkpoint pad.\n" +
            "func addCheckpoint(_ id: Double, at pos: Vector) {\n" +
            "    let pad = Workspace.addPart(\n" +
            "        position: pos,\n" +
            "        size: Vector(5.5, 0.7, 5.5),\n" +
            "        color: Vector(0.92, 0.90, 0.86),\n" +
            "        material: \"studs\"\n" +
            "    )\n" +
            "    let beacon = Workspace.addPart(\n" +
            "        position: pos + Vector(0, 0.42, 0),\n" +
            "        size: Vector(2.4, 0.16, 2.4),\n" +
            "        color: Vector(0.24, 0.85, 0.54),\n" +
            "        material: \"neon\",\n" +
            "        solid: false,\n" +
            "        shape: \"pad\"\n" +
            "    )\n" +
            "    let _ = pad\n" +
            "    beacon.onTouched { (pl) async in\n" +
            "        if pl.checkpoint < id {\n" +
            "            pl.setCheckpoint(id, pos + Vector(0, 2.2, 0))\n" +
            "            beacon.color = Vector(0.32, 0.72, 1.0)\n" +
            "            Workspace.announce(\"CHECKPOINT \\(id) REACHED!\")\n" +
            "        }\n" +
            "    }\n" +
            "}\n\n" +
            "// Stage 1: Spawn platform + stepping stones + coins\n" +
            "Workspace.addPart(position: Vector(0, 0, 0), size: Vector(7, 1, 7), color: Vector(0.86, 0.84, 0.80))\n" +
            "Workspace.addPart(position: Vector(0, 0.4, -7.2), size: Vector(3.6, 0.8, 3.6), color: Vector(0.95, 0.46, 0.22))\n" +
            "addCoin(at: Vector(0, 2.0, -7.2))\n" +
            "Workspace.addPart(position: Vector(2.2, 1.0, -12.6), size: Vector(3.4, 0.8, 3.4), color: Vector(0.25, 0.72, 0.94))\n" +
            "addCoin(at: Vector(2.2, 2.6, -12.6))\n" +
            "Workspace.addPart(position: Vector(0, 1.6, -18.2), size: Vector(4.2, 0.8, 4.2), color: Vector(0.95, 0.46, 0.22))\n\n" +
            "// Bounce pad launching up to Stage 2\n" +
            "let bounce = Workspace.addPart(\n" +
            "    position: Vector(0, 2.15, -18.2),\n" +
            "    size: Vector(2.2, 0.3, 2.2),\n" +
            "    color: Vector(1.0, 0.56, 0.12),\n" +
            "    material: \"neon\",\n" +
            "    solid: false,\n" +
            "    shape: \"pad\"\n" +
            ")\n" +
            "bounce.onTouched { (pl) async in\n" +
            "    pl.jump(19.5)\n" +
            "    Workspace.announce(\"BOOST!\")\n" +
            "}\n\n" +
            "// Stage 2: High checkpoint + Disappearing Bridge (onTouched + Task.sleep!)\n" +
            "addCheckpoint(1, at: Vector(0, 5.2, -25.0))\n\n" +
            "for i in 1...4 {\n" +
            "    let z = -30.5 - (i - 1) * 4.4\n" +
            "    let tile = Workspace.addPart(\n" +
            "        position: Vector(0, 5.2, z),\n" +
            "        size: Vector(3.4, 0.65, 3.2),\n" +
            "        color: Vector(0.30, 0.78, 0.92),\n" +
            "        material: \"studs\"\n" +
            "    )\n" +
            "    var busy = false\n" +
            "    tile.onTouched { (_) async in\n" +
            "        if busy {\n" +
            "            return\n" +
            "        }\n" +
            "        busy = true\n" +
            "        tile.color = Vector(0.98, 0.32, 0.22)\n" +
            "        await Task.sleep(0.55)\n" +
            "        tile.solid = false\n" +
            "        tile.visible = false\n" +
            "        await Task.sleep(2.2)\n" +
            "        tile.color = Vector(0.30, 0.78, 0.92)\n" +
            "        tile.solid = true\n" +
            "        tile.visible = true\n" +
            "        busy = false\n" +
            "    }\n" +
            "}\n\n" +
            "// Stage 3: Checkpoint 2 + Moving Elevator + Spinning Lava Sweeper\n" +
            "addCheckpoint(2, at: Vector(0, 5.2, -49.2))\n\n" +
            "let mover = Workspace.addPart(\n" +
            "    position: Vector(0, 5.2, -56.5),\n" +
            "    size: Vector(4.4, 0.75, 4.4),\n" +
            "    color: Vector(0.96, 0.68, 0.20),\n" +
            "    material: \"studs\"\n" +
            ")\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        let t = Workspace.time()\n" +
            "        mover.position = Vector(Math.sin(t * 1.35) * 3.6, 5.2 + Math.sin(t * 0.9) * 0.7, -56.5)\n" +
            "        await Task.sleep(0.016)\n" +
            "    }\n" +
            "}\n\n" +
            "// Sweeper arena platform + rotating neon lava beam\n" +
            "Workspace.addPart(position: Vector(0, 5.5, -66.5), size: Vector(9.5, 0.9, 9.5), color: Vector(0.32, 0.36, 0.44))\n" +
            "addCoin(at: Vector(-2.8, 7.1, -66.5))\n" +
            "addCoin(at: Vector(2.8, 7.1, -66.5))\n\n" +
            "let sweeper = Workspace.addPart(\n" +
            "    position: Vector(0, 6.65, -66.5),\n" +
            "    size: Vector(8.8, 0.55, 0.55),\n" +
            "    color: Vector(1.0, 0.20, 0.24),\n" +
            "    material: \"neon\",\n" +
            "    solid: false\n" +
            ")\n" +
            "sweeper.onTouched { (pl) async in\n" +
            "    Workspace.announce(\"ZAPPED BY SWEEPER!\")\n" +
            "    pl.respawn()\n" +
            "}\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        sweeper.rotationY = Workspace.time() * 1.55\n" +
            "        await Task.sleep(0.016)\n" +
            "    }\n" +
            "}\n\n" +
            "// Finish Platform + Golden Trophy\n" +
            "Workspace.addPart(position: Vector(0, 6.0, -76.5), size: Vector(7.5, 1.0, 7.5), color: Vector(0.95, 0.85, 0.32))\n" +
            "let trophy = Workspace.addPart(\n" +
            "    position: Vector(0, 7.9, -76.5),\n" +
            "    size: Vector(1.4, 2.2, 1.4),\n" +
            "    color: Vector(1.0, 0.82, 0.16),\n" +
            "    material: \"neon\",\n" +
            "    solid: false,\n" +
            "    shape: \"coin\"\n" +
            ")\n" +
            "trophy.onTouched { (pl) async in\n" +
            "    pl.finish()\n" +
            "    Workspace.announce(\"OBBY COMPLETE!\")\n" +
            "}\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        trophy.rotationY = Workspace.time() * 2.2\n" +
            "        await Task.sleep(0.03)\n" +
            "    }\n" +
            "}\n",

        lava:
            "// Rising Lava Tower — climb the spiral studded ledges before the magma catches up!\n" +
            "import Math\n" +
            "import Workspace\n\n" +
            "Workspace.setGravity(30)\n" +
            "Workspace.setSky(top: Vector(0.18, 0.07, 0.08), bottom: Vector(0.62, 0.22, 0.12))\n" +
            "Workspace.setSpawn(Vector(0, 2.2, 0))\n" +
            "Workspace.announce(\"CLIMB! LAVA IS RISING!\")\n\n" +
            "let p = Workspace.player()\n" +
            "p.speed = 10.5\n" +
            "p.jumpPower = 14.0\n\n" +
            "// Central volcano pillar & base pad\n" +
            "Workspace.addPart(position: Vector(0, 10, -7), size: Vector(3.2, 22, 3.2), color: Vector(0.24, 0.22, 0.26))\n" +
            "Workspace.addPart(position: Vector(0, 0, 0), size: Vector(6.0, 1.0, 6.0), color: Vector(0.35, 0.38, 0.44))\n\n" +
            "// Rising neon lava floor\n" +
            "var lavaY = -3.8\n" +
            "let lava = Workspace.addPart(\n" +
            "    position: Vector(0, lavaY, -7),\n" +
            "    size: Vector(42, 1.0, 42),\n" +
            "    color: Vector(1.0, 0.26, 0.06),\n" +
            "    material: \"neon\",\n" +
            "    solid: false\n" +
            ")\n" +
            "lava.onTouched { (pl) async in\n" +
            "    lavaY = -3.8\n" +
            "    Workspace.announce(\"MELTED! TRY AGAIN!\")\n" +
            "    pl.respawn()\n" +
            "}\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        if lavaY < 19.6 {\n" +
            "            lavaY += 0.015\n" +
            "        }\n" +
            "        lava.position = Vector(0, lavaY, -7)\n" +
            "        await Task.sleep(0.016)\n" +
            "    }\n" +
            "}\n\n" +
            "// Spiral climb ledges around the pillar\n" +
            "for i in 1...11 {\n" +
            "    let a = (i - 1) * 0.64\n" +
            "    let x = Math.sin(a) * 5.4\n" +
            "    let z = -7.0 + Math.cos(a) * 5.4\n" +
            "    let y = i * 1.85\n" +
            "    let col = i % 2 == 0 ? Vector(0.95, 0.52, 0.20) : Vector(0.96, 0.78, 0.24)\n" +
            "    Workspace.addPart(position: Vector(x, y, z), size: Vector(3.6, 0.75, 3.6), color: col)\n" +
            "    if i % 3 == 0 {\n" +
            "        let c = Workspace.addPart(\n" +
            "            position: Vector(x, y + 1.4, z), size: Vector(0.85, 0.85, 0.28),\n" +
            "            color: Vector(1.0, 0.88, 0.22), material: \"neon\", solid: false, shape: \"coin\"\n" +
            "        )\n" +
            "        var taken = false\n" +
            "        c.onTouched { (pl) async in\n" +
            "            if taken { return }\n" +
            "            taken = true\n" +
            "            c.visible = false\n" +
            "            pl.addCoin(1)\n" +
            "        }\n" +
            "        Task { () async in\n" +
            "            while !taken {\n" +
            "                c.rotationY = Workspace.time() * 2.8 + i\n" +
            "                await Task.sleep(0.04)\n" +
            "            }\n" +
            "        }\n" +
            "    }\n" +
            "}\n\n" +
            "// Summit safe deck & victory trophy\n" +
            "Workspace.addPart(position: Vector(0, 21.5, -7), size: Vector(6.5, 1.0, 6.5), color: Vector(0.24, 0.86, 0.56))\n" +
            "let trophy = Workspace.addPart(\n" +
            "    position: Vector(0, 23.4, -7), size: Vector(1.5, 2.2, 1.5),\n" +
            "    color: Vector(1.0, 0.88, 0.25), material: \"neon\", solid: false, shape: \"coin\"\n" +
            ")\n" +
            "trophy.onTouched { (pl) async in\n" +
            "    pl.finish()\n" +
            "    Workspace.announce(\"VOLCANO ESCAPED!\")\n" +
            "}\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        trophy.rotationY = Workspace.time() * 2.0\n" +
            "        await Task.sleep(0.03)\n" +
            "    }\n" +
            "}\n",

        lowg:
            "// Low-G Moon Parkour — floaty 0.4g jumps across orbiting neon islands.\n" +
            "import Math\n" +
            "import Workspace\n\n" +
            "Workspace.setGravity(13.5)\n" +
            "Workspace.setSky(top: Vector(0.03, 0.05, 0.16), bottom: Vector(0.16, 0.20, 0.42))\n" +
            "Workspace.setSpawn(Vector(0, 2.2, 0))\n" +
            "Workspace.announce(\"LOW-G MOON PARKOUR · 0.4G\")\n\n" +
            "let p = Workspace.player()\n" +
            "p.speed = 11.8\n" +
            "p.jumpPower = 12.2\n\n" +
            "Workspace.addPart(position: Vector(0, 0, 0), size: Vector(7, 1, 7), color: Vector(0.46, 0.52, 0.68))\n" +
            "let b1 = Workspace.addPart(\n" +
            "    position: Vector(0, 0.6, -2.2), size: Vector(2.4, 0.32, 2.4),\n" +
            "    color: Vector(0.24, 0.92, 1.0), material: \"neon\", solid: false, shape: \"pad\"\n" +
            ")\n" +
            "b1.onTouched { (pl) async in pl.jump(15.5) }\n\n" +
            "// Floating lunar islands\n" +
            "Workspace.addPart(position: Vector(0, 3.2, -13), size: Vector(5.5, 0.9, 5.5), color: Vector(0.54, 0.46, 0.88))\n" +
            "Workspace.addPart(position: Vector(6.0, 5.8, -24), size: Vector(5.0, 0.9, 5.0), color: Vector(0.26, 0.78, 0.96))\n" +
            "Workspace.addPart(position: Vector(-5.5, 8.0, -35), size: Vector(5.0, 0.9, 5.0), color: Vector(0.96, 0.44, 0.68))\n" +
            "let b2 = Workspace.addPart(\n" +
            "    position: Vector(-5.5, 8.6, -36.5), size: Vector(2.4, 0.32, 2.4),\n" +
            "    color: Vector(0.24, 0.92, 1.0), material: \"neon\", solid: false, shape: \"pad\"\n" +
            ")\n" +
            "b2.onTouched { (pl) async in pl.jump(16.8) }\n\n" +
            "// Moving star bridge\n" +
            "let shuttle = Workspace.addPart(position: Vector(0, 12.0, -49), size: Vector(5.0, 0.85, 5.0), color: Vector(0.32, 0.96, 0.72))\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        let t = Workspace.time()\n" +
            "        shuttle.position = Vector(Math.sin(t * 1.1) * 4.5, 12.0 + Math.cos(t * 1.4) * 1.0, -49)\n" +
            "        await Task.sleep(0.016)\n" +
            "    }\n" +
            "}\n\n" +
            "// Coins suspended along the arcs\n" +
            "for pos in [Vector(0, 5.5, -13), Vector(6, 8.0, -24), Vector(-5.5, 10.2, -35), Vector(0, 14.5, -49)] {\n" +
            "    let c = Workspace.addPart(\n" +
            "        position: pos, size: Vector(0.9, 0.9, 0.28),\n" +
            "        color: Vector(1.0, 0.86, 0.22), material: \"neon\", solid: false, shape: \"coin\"\n" +
            "    )\n" +
            "    var taken = false\n" +
            "    c.onTouched { (pl) async in\n" +
            "        if taken { return }\n" +
            "        taken = true\n" +
            "        c.visible = false\n" +
            "        pl.addCoin(1)\n" +
            "    }\n" +
            "    Task { () async in\n" +
            "        while !taken {\n" +
            "            c.rotationY = Workspace.time() * 2.5\n" +
            "            await Task.sleep(0.04)\n" +
            "        }\n" +
            "    }\n" +
            "}\n\n" +
            "// Finish moon base\n" +
            "Workspace.addPart(position: Vector(0, 13.0, -63), size: Vector(7.0, 1.0, 7.0), color: Vector(1.0, 0.78, 0.22))\n" +
            "let trophy = Workspace.addPart(\n" +
            "    position: Vector(0, 15.0, -63), size: Vector(1.5, 2.3, 1.5),\n" +
            "    color: Vector(1.0, 0.90, 0.30), material: \"neon\", solid: false, shape: \"coin\"\n" +
            ")\n" +
            "trophy.onTouched { (pl) async in\n" +
            "    pl.finish()\n" +
            "    Workspace.announce(\"MOON COURSE CLEARED!\")\n" +
            "}\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        trophy.rotationY = Workspace.time() * 1.9\n" +
            "        await Task.sleep(0.03)\n" +
            "    }\n" +
            "}\n",

        spleef:
            "// Falling Tiles — sprint across the 4x6 collapsing tile grid!\n" +
            "// Every tile runs its own async onTouched coroutine with Task.sleep.\n" +
            "import Math\n" +
            "import Workspace\n\n" +
            "Workspace.setGravity(32)\n" +
            "Workspace.setSky(top: Vector(0.08, 0.22, 0.42), bottom: Vector(0.45, 0.74, 0.88))\n" +
            "Workspace.setSpawn(Vector(0, 2.2, 0))\n" +
            "Workspace.announce(\"RUN! TILES DROP IN 0.55S!\")\n\n" +
            "let p = Workspace.player()\n" +
            "p.speed = 11.2\n" +
            "p.jumpPower = 13.5\n\n" +
            "Workspace.addPart(position: Vector(0, 0, 0), size: Vector(10, 1, 5), color: Vector(0.24, 0.78, 0.54))\n\n" +
            "// 4x6 collapsing grid — 24 independent Task coroutines!\n" +
            "for row in 1...6 {\n" +
            "    for col in 1...4 {\n" +
            "        let x = (col - 2.5) * 3.1\n" +
            "        let z = -4.5 - (row - 1) * 3.1\n" +
            "        let baseCol = (row + col) % 2 == 0 ? Vector(0.26, 0.72, 0.96) : Vector(0.62, 0.48, 0.96)\n" +
            "        let tile = Workspace.addPart(position: Vector(x, 0, z), size: Vector(2.85, 0.75, 2.85), color: baseCol)\n" +
            "        var triggered = false\n" +
            "        tile.onTouched { (_) async in\n" +
            "            if triggered { return }\n" +
            "            triggered = true\n" +
            "            tile.color = Vector(1.0, 0.42, 0.16)\n" +
            "            await Task.sleep(0.55)\n" +
            "            tile.solid = false\n" +
            "            tile.visible = false\n" +
            "            await Task.sleep(3.2)\n" +
            "            tile.color = baseCol\n" +
            "            tile.solid = true\n" +
            "            tile.visible = true\n" +
            "            triggered = false\n" +
            "        }\n" +
            "    }\n" +
            "}\n\n" +
            "for i in 1...4 {\n" +
            "    let c = Workspace.addPart(\n" +
            "        position: Vector((i % 2 == 0 ? 1.55 : -1.55), 1.6, -6.0 - (i - 1) * 4.5),\n" +
            "        size: Vector(0.85, 0.85, 0.28), color: Vector(1.0, 0.86, 0.20),\n" +
            "        material: \"neon\", solid: false, shape: \"coin\"\n" +
            "    )\n" +
            "    var taken = false\n" +
            "    c.onTouched { (pl) async in\n" +
            "        if taken { return }\n" +
            "        taken = true\n" +
            "        c.visible = false\n" +
            "        pl.addCoin(1)\n" +
            "    }\n" +
            "    Task { () async in\n" +
            "        while !taken {\n" +
            "            c.rotationY = Workspace.time() * 2.8 + i\n" +
            "            await Task.sleep(0.04)\n" +
            "        }\n" +
            "    }\n" +
            "}\n\n" +
            "Workspace.addPart(position: Vector(0, 0.3, -25.0), size: Vector(9.0, 1.0, 5.5), color: Vector(1.0, 0.78, 0.20))\n" +
            "let trophy = Workspace.addPart(\n" +
            "    position: Vector(0, 2.3, -25.0), size: Vector(1.5, 2.2, 1.5),\n" +
            "    color: Vector(1.0, 0.88, 0.28), material: \"neon\", solid: false, shape: \"coin\"\n" +
            ")\n" +
            "trophy.onTouched { (pl) async in\n" +
            "    pl.finish()\n" +
            "    Workspace.announce(\"GRID SURVIVED!\")\n" +
            "}\n" +
            "Task { () async in\n" +
            "    while true {\n" +
            "        trophy.rotationY = Workspace.time() * 2.1\n" +
            "        await Task.sleep(0.03)\n" +
            "    }\n" +
            "}\n"
    };

    /* ---- Procedural WebAudio SFX ---- */
    var audioCtx = null;
    var sfxEnabled = true;

    function ensureAudio() {
        if (!sfxEnabled) return null;
        if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
        return audioCtx;
    }

    function tone(freq, endFreq, dur, type, vol, delay) {
        var ctx = ensureAudio();
        if (!ctx) return;
        var t0 = ctx.currentTime + (delay || 0);
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = type || "triangle";
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
        gain.gain.setValueAtTime(vol || 0.08, t0);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.01);
    }

    function playSounds(flags) {
        if (!flags || !sfxEnabled) return;
        if (flags & 1) tone(290, 560, 0.09, "triangle", 0.065);
        if (flags & 2) { tone(240, 880, 0.16, "sine", 0.09); tone(480, 1180, 0.14, "triangle", 0.05, 0.04); }
        if (flags & 4) { tone(880, 1320, 0.08, "sine", 0.075); tone(1320, 1760, 0.11, "sine", 0.06, 0.06); }
        if (flags & 8) { tone(523, 659, 0.11, "triangle", 0.08); tone(659, 1046, 0.18, "triangle", 0.08, 0.09); }
        if (flags & 16) tone(240, 90, 0.22, "sawtooth", 0.07);
        if (flags & 32) {
            tone(523, 523, 0.10, "triangle", 0.09, 0.00);
            tone(659, 659, 0.10, "triangle", 0.09, 0.09);
            tone(784, 784, 0.11, "triangle", 0.09, 0.18);
            tone(1046, 1046, 0.28, "triangle", 0.10, 0.28);
        }
    }

    /* ---- Minimal 4x4 Matrix Math ---- */
    function mat4Perspective(out, fovY, aspect, near, far) {
        var f = 1.0 / Math.tan(fovY * 0.5);
        var nf = 1.0 / (near - far);
        out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
        out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
        out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
        out[12] = 0; out[13] = 0; out[14] = (2 * far * near) * nf; out[15] = 0;
        return out;
    }

    function mat4LookAt(out, ex, ey, ez, tx, ty, tz) {
        var zx = ex - tx, zy = ey - ty, zz = ez - tz;
        var zl = Math.hypot(zx, zy, zz) || 1;
        zx /= zl; zy /= zl; zz /= zl;
        var xx = zz, xy = 0, xz = -zx; /* cross((0,1,0), z) */
        var xl = Math.hypot(xx, xy, xz) || 1;
        xx /= xl; xy /= xl; xz /= xl;
        var yx = zy * xz - zz * xy;
        var yy = zz * xx - zx * xz;
        var yz = zx * xy - zy * xx;
        out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
        out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
        out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
        out[12] = -(xx * ex + xy * ey + xz * ez);
        out[13] = -(yx * ex + yy * ey + yz * ez);
        out[14] = -(zx * ex + zy * ey + zz * ez);
        out[15] = 1;
        return out;
    }

    function mat4Mul(out, a, b) {
        for (var c = 0; c < 4; c++) {
            var b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
            out[c * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
            out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
            out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
            out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
        }
        return out;
    }

    /* Build model matrix: Translate(px,py,pz) * RotY(ry) * RotX(rx) * Scale(sx,sy,sz) */
    function mat4Model(out, px, py, pz, ry, rx, sx, sy, sz) {
        var cy = Math.cos(ry), syy = Math.sin(ry);
        var cx = Math.cos(rx), sxx = Math.sin(rx);
        /* R = RotY(ry) * RotX(rx) */
        var r00 = cy,       r01 = syy * sxx, r02 = syy * cx;
        var r10 = 0,        r11 = cx,        r12 = -sxx;
        var r20 = -syy,     r21 = cy * sxx,  r22 = cy * cx;
        out[0] = r00 * sx; out[1] = r10 * sx; out[2]  = r20 * sx; out[3]  = 0;
        out[4] = r01 * sy; out[5] = r11 * sy; out[6]  = r21 * sy; out[7]  = 0;
        out[8] = r02 * sz; out[9] = r12 * sz; out[10] = r22 * sz; out[11] = 0;
        out[12] = px;      out[13] = py;      out[14] = pz;       out[15] = 1;
        return out;
    }

    /* ---- Handwritten WebGL1 Blocky Renderer ---- */
    var SKY_VS =
        "attribute vec2 aPos;" +
        "varying vec2 vUv;" +
        "void main(){" +
        "  vUv = aPos * 0.5 + 0.5;" +
        "  gl_Position = vec4(aPos, 0.999, 1.0);" +
        "}";

    var SKY_FS =
        "precision mediump float;" +
        "varying vec2 vUv;" +
        "uniform vec3 uSkyTop;" +
        "uniform vec3 uSkyBot;" +
        "void main(){" +
        "  float h = clamp(pow(vUv.y, 0.78), 0.0, 1.0);" +
        "  vec3 col = mix(uSkyBot, uSkyTop, h);" +
        "  float sun = smoothstep(0.28, 0.0, length(vUv - vec2(0.76, 0.78)));" +
        "  col += vec3(1.0, 0.95, 0.82) * sun * 0.24;" +
        "  gl_FragColor = vec4(col, 1.0);" +
        "}";

    var BOX_VS =
        "attribute vec3 aPos;" +
        "attribute vec3 aNorm;" +
        "attribute vec2 aUv;" +
        "uniform mat4 uViewProj;" +
        "uniform mat4 uModel;" +
        "varying vec3 vNorm;" +
        "varying vec3 vWorldPos;" +
        "varying vec2 vUv;" +
        "varying vec3 vLocalPos;" +
        "void main(){" +
        "  vec4 wp = uModel * vec4(aPos, 1.0);" +
        "  vWorldPos = wp.xyz;" +
        "  vLocalPos = aPos;" +
        "  vNorm = normalize((uModel * vec4(aNorm, 0.0)).xyz);" +
        "  vUv = aUv;" +
        "  gl_Position = uViewProj * wp;" +
        "}";

    var BOX_FS =
        "precision mediump float;" +
        "varying vec3 vNorm;" +
        "varying vec3 vWorldPos;" +
        "varying vec2 vUv;" +
        "varying vec3 vLocalPos;" +
        "uniform vec3 uColor;" +
        "uniform float uMaterial;" +
        "uniform float uAlpha;" +
        "uniform vec3 uCamPos;" +
        "uniform vec3 uSkyBot;" +
        "void main(){" +
        "  vec3 N = normalize(vNorm);" +
        "  vec3 L = normalize(vec3(0.45, 0.82, 0.36));" +
        "  vec3 V = normalize(uCamPos - vWorldPos);" +
        "  vec3 base = uColor;" +
        "  float ndl = max(dot(N, L), 0.0);" +
        "  float hemi = 0.5 + 0.5 * N.y;" +
        "  vec3 lit;" +
        "  if (uMaterial > 0.5 && uMaterial < 1.5) {" +
        "    float rim = pow(1.0 - max(dot(N, V), 0.0), 2.0);" +
        "    lit = base * (0.95 + 0.25 * ndl) + vec3(0.28) * rim;" +
        "  } else {" +
        "    vec3 amb = mix(vec3(0.26, 0.30, 0.40), vec3(0.56, 0.62, 0.72), hemi);" +
        "    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 28.0) * 0.22;" +
        "    lit = base * (amb + vec3(0.72, 0.70, 0.66) * ndl) + vec3(spec);" +
        "    if (uMaterial < 0.5 && N.y > 0.72) {" +
        "      vec2 cell = fract(vWorldPos.xz) - 0.5;" +
        "      float d = length(cell);" +
        "      float studTop = 1.0 - smoothstep(0.23, 0.27, d);" +
        "      float studRim = smoothstep(0.20, 0.26, d) * (1.0 - smoothstep(0.26, 0.32, d));" +
        "      float studHi = (1.0 - smoothstep(0.08, 0.22, length(cell - vec2(-0.07, -0.07)))) * studTop;" +
        "      lit = lit * (1.0 - studRim * 0.20) + base * (studTop * 0.10) + vec3(studHi * 0.14);" +
        "    }" +
        "    float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));" +
        "    lit *= mix(0.86, 1.0, smoothstep(0.0, 0.06, edge));" +
        "  }" +
        "  float dist = length(uCamPos - vWorldPos);" +
        "  float fog = clamp((dist - 58.0) / 115.0, 0.0, 0.68);" +
        "  vec3 col = mix(lit, uSkyBot, fog);" +
        "  gl_FragColor = vec4(col, uAlpha);" +
        "}";

    function compileShader(gl, type, src) {
        var sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(sh) || "shader compile error");
        }
        return sh;
    }

    function createProgram(gl, vsSrc, fsSrc) {
        var p = gl.createProgram();
        gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
        gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
            throw new Error(gl.getProgramInfoLog(p) || "program link error");
        }
        return p;
    }

    function buildUnitCubeData() {
        /* 6 faces * 4 verts * (pos3 + norm3 + uv2) = 24 * 8 floats */
        var faces = [
            { n: [0, 1, 0],  v: [[-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5]] },
            { n: [0, -1, 0], v: [[-0.5, -0.5, 0.5], [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5]] },
            { n: [0, 0, 1],  v: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
            { n: [0, 0, -1], v: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
            { n: [1, 0, 0],  v: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
            { n: [-1, 0, 0], v: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] }
        ];
        var uvs = [[0, 0], [1, 0], [1, 1], [0, 1]];
        var verts = [];
        var idx = [];
        for (var f = 0; f < 6; f++) {
            var base = f * 4;
            for (var k = 0; k < 4; k++) {
                var p = faces[f].v[k];
                var n = faces[f].n;
                verts.push(p[0], p[1], p[2], n[0], n[1], n[2], uvs[k][0], uvs[k][1]);
            }
            idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
        return { verts: new Float32Array(verts), idx: new Uint16Array(idx) };
    }

    function createRenderer(canvas) {
        var gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "high-performance" }) ||
                 canvas.getContext("experimental-webgl", { antialias: true, alpha: false });
        if (!gl) return null;

        var skyProg = createProgram(gl, SKY_VS, SKY_FS);
        var boxProg = createProgram(gl, BOX_VS, BOX_FS);

        var skyBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

        var cube = buildUnitCubeData();
        var vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, cube.verts, gl.STATIC_DRAW);
        var ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, cube.idx, gl.STATIC_DRAW);

        var skyLoc = {
            aPos: gl.getAttribLocation(skyProg, "aPos"),
            uSkyTop: gl.getUniformLocation(skyProg, "uSkyTop"),
            uSkyBot: gl.getUniformLocation(skyProg, "uSkyBot")
        };
        var boxLoc = {
            aPos: gl.getAttribLocation(boxProg, "aPos"),
            aNorm: gl.getAttribLocation(boxProg, "aNorm"),
            aUv: gl.getAttribLocation(boxProg, "aUv"),
            uViewProj: gl.getUniformLocation(boxProg, "uViewProj"),
            uModel: gl.getUniformLocation(boxProg, "uModel"),
            uColor: gl.getUniformLocation(boxProg, "uColor"),
            uMaterial: gl.getUniformLocation(boxProg, "uMaterial"),
            uAlpha: gl.getUniformLocation(boxProg, "uAlpha"),
            uCamPos: gl.getUniformLocation(boxProg, "uCamPos"),
            uSkyBot: gl.getUniformLocation(boxProg, "uSkyBot")
        };

        var proj = new Float32Array(16);
        var view = new Float32Array(16);
        var vp = new Float32Array(16);
        var model = new Float32Array(16);

        function beginFrame(w, h, skyTop, skyBot, camPos, camTarget) {
            gl.viewport(0, 0, w, h);
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.BLEND);
            gl.useProgram(skyProg);
            gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf);
            gl.enableVertexAttribArray(skyLoc.aPos);
            gl.vertexAttribPointer(skyLoc.aPos, 2, gl.FLOAT, false, 0, 0);
            gl.uniform3f(skyLoc.uSkyTop, skyTop[0], skyTop[1], skyTop[2]);
            gl.uniform3f(skyLoc.uSkyBot, skyBot[0], skyBot[1], skyBot[2]);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.disableVertexAttribArray(skyLoc.aPos);

            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            gl.enable(gl.CULL_FACE);
            gl.cullFace(gl.BACK);

            mat4Perspective(proj, 52 * Math.PI / 180, w / Math.max(1, h), 0.2, 260);
            mat4LookAt(view, camPos[0], camPos[1], camPos[2], camTarget[0], camTarget[1], camTarget[2]);
            mat4Mul(vp, proj, view);

            gl.useProgram(boxProg);
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            gl.enableVertexAttribArray(boxLoc.aPos);
            gl.vertexAttribPointer(boxLoc.aPos, 3, gl.FLOAT, false, 32, 0);
            gl.enableVertexAttribArray(boxLoc.aNorm);
            gl.vertexAttribPointer(boxLoc.aNorm, 3, gl.FLOAT, false, 32, 12);
            gl.enableVertexAttribArray(boxLoc.aUv);
            gl.vertexAttribPointer(boxLoc.aUv, 2, gl.FLOAT, false, 32, 24);
            gl.uniformMatrix4fv(boxLoc.uViewProj, false, vp);
            gl.uniform3f(boxLoc.uCamPos, camPos[0], camPos[1], camPos[2]);
            gl.uniform3f(boxLoc.uSkyBot, skyBot[0], skyBot[1], skyBot[2]);
        }

        function drawBox(px, py, pz, ry, rx, sx, sy, sz, r, g, b, mat, alpha) {
            if (alpha < 0.99) {
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            } else {
                gl.disable(gl.BLEND);
            }
            mat4Model(model, px, py, pz, ry, rx, sx, sy, sz);
            gl.uniformMatrix4fv(boxLoc.uModel, false, model);
            gl.uniform3f(boxLoc.uColor, r, g, b);
            gl.uniform1f(boxLoc.uMaterial, mat);
            gl.uniform1f(boxLoc.uAlpha, alpha);
            gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0);
        }

        return { gl: gl, beginFrame: beginFrame, drawBox: drawBox };
    }

    /* Draw an articulated Roblox-style blocky character in local world space. */
    function drawCharacter(ren, px, py, pz, facing, walkPhase, grounded, shadowY) {
        var swing = grounded ? Math.sin(walkPhase) * 0.58 : 0.35;
        var armSwing = grounded ? -Math.sin(walkPhase) * 0.52 : -0.85;
        var cf = Math.cos(facing), sf = Math.sin(facing);

        function partAt(lx, ly, lz, rx, sx, sy, sz, r, g, b, mat) {
            var wx = px + lx * cf + lz * sf;
            var wz = pz - lx * sf + lz * cf;
            ren.drawBox(wx, py + ly, wz, facing, rx, sx, sy, sz, r, g, b, mat, 1.0);
        }

        /* Crisp drop shadow directly under character */
        if (shadowY > -500) {
            var h = Math.max(0, py - shadowY);
            var s = 0.86 / (1.0 + h * 0.14);
            var a = Math.max(0.14, 0.42 / (1.0 + h * 0.18));
            ren.drawBox(px, shadowY + 0.02, pz, facing, 0, s, 0.03, s, 0.04, 0.06, 0.10, 2, a);
        }

        /* Legs (deep slate navy) */
        partAt(-0.18, 0.36, 0, swing, 0.30, 0.72, 0.32, 0.16, 0.22, 0.34, 2);
        partAt( 0.18, 0.36, 0, -swing, 0.30, 0.72, 0.32, 0.16, 0.22, 0.34, 2);

        /* Torso (signature Tork orange + dark chest plate) */
        partAt(0, 1.02, 0, 0.05 * Math.abs(swing), 0.72, 0.66, 0.38, 0.91, 0.37, 0.14, 2);
        partAt(0, 1.05, 0.19, 0.05 * Math.abs(swing), 0.34, 0.28, 0.05, 0.14, 0.16, 0.22, 2);

        /* Arms */
        partAt(-0.50, 1.02, 0, armSwing, 0.24, 0.62, 0.26, 0.24, 0.31, 0.44, 2);
        partAt( 0.50, 1.02, 0, -armSwing, 0.24, 0.62, 0.26, 0.24, 0.31, 0.44, 2);

        /* Blocky Head + dark front visor so facing is crystal-clear */
        partAt(0, 1.58, 0, 0, 0.46, 0.44, 0.46, 0.98, 0.84, 0.56, 2);
        partAt(0, 1.60, 0.22, 0, 0.36, 0.13, 0.06, 0.11, 0.15, 0.24, 1);
    }

    function init() {
        var shell = document.getElementById("obby-shell");
        if (!shell) return;

        var canvas = document.getElementById("obby-viewport");
        var canvasWrap = document.getElementById("obby-canvas-wrap");
        var loading = document.getElementById("obby-loading");
        var metrics = document.getElementById("obby-metrics");
        var statusEl = document.getElementById("obby-status");
        var srcEl = document.getElementById("obby-src");
        var hlEl = document.getElementById("obby-hl");
        var gutterEl = document.getElementById("obby-gutter");
        var runBtn = document.getElementById("obby-run");
        var pauseBtn = document.getElementById("obby-pause");
        var sfxBtn = document.getElementById("obby-sfx");
        var expandBtn = document.getElementById("obby-expand");
        var respawnBtn = document.getElementById("obby-respawn");
        var resetBtn = document.getElementById("obby-reset");
        var presetBtns = document.querySelectorAll("[data-obby-preset]");

        var hudStage = document.getElementById("obby-hud-stage");
        var hudCoins = document.getElementById("obby-hud-coins");
        var hudTime = document.getElementById("obby-hud-time");
        var hudDeaths = document.getElementById("obby-hud-deaths");
        var bannerEl = document.getElementById("obby-banner");
        var victoryEl = document.getElementById("obby-victory");
        var victoryStats = document.getElementById("obby-victory-stats");
        var victoryReplay = document.getElementById("obby-victory-replay");

        var ren = null;
        try {
            ren = createRenderer(canvas);
        } catch (err) {
            ren = null;
        }

        var active = false;
        var initialized = false;
        var wasmMod = null;
        var api = null;
        var currentPreset = "sky";

        var keys = {};
        var jumpQueued = false;
        var camYaw = 0.0;
        var camPitch = 0.42;
        var camDist = 11.5;
        var camTarget = [0, 2.0, 0];
        var dragging = false;
        var lastX = 0, lastY = 0;

        var rafId = 0;
        var lastTime = 0;
        var fpsFrames = 0, fpsTimer = 0, fpsDisplay = 60;
        var lastReloadCount = 0;
        var lastHudStr = "";

        function syncEditor() {
            var text = srcEl.value;
            hlEl.innerHTML = (HL && HL.tork ? HL.tork(text) : text) + "\n";
            var n = text.split("\n").length;
            var g = [];
            for (var i = 1; i <= n; i++) g.push(i);
            gutterEl.textContent = g.join("\n");
        }

        function setStatus(text, isErr) {
            statusEl.textContent = text;
            statusEl.className = "demo-status " + (isErr ? "is-err" : "is-ok");
        }

        function resizeCanvas() {
            if (!canvasWrap || !canvas) return;
            var rect = canvasWrap.getBoundingClientRect();
            if (rect.width < 20 || rect.height < 20) return;
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            var nw = Math.round(rect.width * dpr);
            var nh = Math.round(rect.height * dpr);
            if (canvas.width !== nw || canvas.height !== nh) {
                canvas.width = nw;
                canvas.height = nh;
            }
        }

        function updatePauseUi() {
            if (!api) return;
            var p = api.isPaused() !== 0;
            pauseBtn.textContent = p ? "Resume" : "Pause";
        }

        function reloadScript(label) {
            if (!api) return;
            var ok = api.reload(srcEl.value);
            if (ok) {
                lastReloadCount = api.reloadCount();
                if (victoryEl) victoryEl.hidden = true;
                camYaw = 0.0;
                camPitch = 0.42;
                setStatus((label || "Reloaded") + " · build #" + lastReloadCount, false);
            } else {
                var err = wasmMod.UTF8ToString(api.error());
                setStatus("Error: " + (err || "script error") + " (previous course kept)", true);
            }
        }

        function selectPreset(name) {
            if (!PRESETS[name]) return;
            currentPreset = name;
            presetBtns.forEach(function (b) {
                b.classList.toggle("active", b.getAttribute("data-obby-preset") === name);
            });
            srcEl.value = PRESETS[name];
            syncEditor();
            if (api) reloadScript("Loaded " + name);
        }

        function formatTime(sec) {
            var m = Math.floor(sec / 60);
            var s = sec - m * 60;
            return (m > 0 ? m + ":" + (s < 10 ? "0" : "") : "") + s.toFixed(1) + "s";
        }

        function renderFrame(now) {
            if (!active) { rafId = 0; return; }
            rafId = requestAnimationFrame(renderFrame);
            if (!api || !wasmMod || !ren) return;

            var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
            lastTime = now;

            /* Keyboard camera nudge (Q / E) */
            if (keys["KeyQ"]) camYaw += dt * 1.9;
            if (keys["KeyE"]) camYaw -= dt * 1.9;

            var mx = (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0) - (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0);
            var mz = (keys["KeyS"] || keys["ArrowDown"] ? 1 : 0) - (keys["KeyW"] || keys["ArrowUp"] ? 1 : 0);
            api.input(mx, mz, -camYaw, jumpQueued ? 1 : 0);
            jumpQueued = false;

            var ok = api.step(dt);
            if (!ok) {
                var err = wasmMod.UTF8ToString(api.error());
                if (err) setStatus("Runtime error: " + err, true);
            }

            var ptr = api.buffer() >>> 2;
            var F = wasmMod.HEAPF32;

            var px = F[ptr], py = F[ptr + 1], pz = F[ptr + 2];
            var facing = F[ptr + 3];
            var walkPhase = F[ptr + 4];
            var grounded = F[ptr + 5] > 0.5;
            var shadowY = F[ptr + 6];
            var checkpoint = F[ptr + 10] | 0;
            var coins = F[ptr + 11] | 0;
            var deaths = F[ptr + 12] | 0;
            var finished = F[ptr + 13] > 0.5;
            var simTime = F[ptr + 14];
            var skyTop = [F[ptr + 15], F[ptr + 16], F[ptr + 17]];
            var skyBot = [F[ptr + 18], F[ptr + 19], F[ptr + 20]];
            var soundFlags = F[ptr + 21] | 0;
            var partCount = F[ptr + 22] | 0;
            var finishTime = F[ptr + 23];

            if (soundFlags) playSounds(soundFlags);

            /* Smooth 3rd-person camera follow */
            var follow = Math.min(1, dt * 9.5);
            camTarget[0] += (px - camTarget[0]) * follow;
            camTarget[1] += (py + 1.5 - camTarget[1]) * follow;
            camTarget[2] += (pz - camTarget[2]) * follow;

            var cp = Math.cos(camPitch), sp = Math.sin(camPitch);
            var camPos = [
                camTarget[0] + Math.sin(camYaw) * camDist * cp,
                camTarget[1] + camDist * sp,
                camTarget[2] + Math.cos(camYaw) * camDist * cp
            ];

            ren.beginFrame(canvas.width, canvas.height, skyTop, skyBot, camPos, camTarget);

            /* Draw all workspace parts */
            var idx = ptr + BUF_HDR;
            for (var i = 0; i < partCount; i++) {
                var o = idx + i * PART_STRIDE;
                var bx = F[o], by = F[o + 1], bz = F[o + 2];
                var sx = F[o + 3], sy = F[o + 4], sz = F[o + 5];
                var r = F[o + 6], g = F[o + 7], b = F[o + 8];
                var rotY = F[o + 9];
                var mat = F[o + 10];
                var shape = F[o + 11] | 0;
                var dy = shape === 2 ? Math.sin(simTime * 3.5 + i) * 0.18 : 0;
                ren.drawBox(bx, by + dy, bz, rotY, 0, sx, sy, sz, r, g, b, mat, 1.0);
            }

            /* Draw articulated 3rd-person blocky character + drop shadow */
            drawCharacter(ren, px, py, pz, facing, walkPhase, grounded, shadowY);

            /* Update DOM HUD */
            var dispTime = finished && finishTime > 0 ? finishTime : simTime;
            var hudKey = checkpoint + "|" + coins + "|" + deaths + "|" + Math.floor(dispTime * 10);
            if (hudKey !== lastHudStr) {
                lastHudStr = hudKey;
                if (hudStage) hudStage.textContent = "CP " + checkpoint;
                if (hudCoins) hudCoins.textContent = String(coins);
                if (hudTime) hudTime.textContent = formatTime(dispTime);
                if (hudDeaths) hudDeaths.textContent = String(deaths);
            }

            if (bannerEl) {
                var ba = api.bannerAlpha();
                if (ba > 0.02) {
                    bannerEl.textContent = wasmMod.UTF8ToString(api.banner());
                    bannerEl.style.opacity = String(ba);
                    bannerEl.hidden = false;
                } else {
                    bannerEl.hidden = true;
                }
            }

            if (victoryEl) {
                if (finished && victoryEl.hidden) {
                    victoryEl.hidden = false;
                    if (victoryStats) {
                        victoryStats.textContent = "Time " + formatTime(finishTime || simTime) +
                            " · " + coins + " Coins · " + deaths + (deaths === 1 ? " Death" : " Deaths");
                    }
                } else if (!finished && !victoryEl.hidden) {
                    victoryEl.hidden = true;
                }
            }

            fpsFrames++;
            fpsTimer += dt;
            if (fpsTimer >= 0.4) {
                fpsDisplay = Math.round(fpsFrames / fpsTimer);
                fpsFrames = 0;
                fpsTimer = 0;
                metrics.textContent = fpsDisplay + " FPS · " + partCount + " parts · reload #" + lastReloadCount;
            }
        }

        function bootWasm() {
            if (initialized) return;
            initialized = true;
            if (!ren) {
                loading.textContent = "WebGL is unavailable in this browser.";
                setStatus("WebGL context unavailable", true);
                return;
            }
            if (typeof window.createTorkObby !== "function") {
                loading.textContent = "Failed to load demo/obby.js.";
                setStatus("Missing demo/obby.js", true);
                return;
            }
            window.createTorkObby({
                locateFile: function (path) { return "demo/" + path + "?v=1"; }
            }).then(function (mod) {
                wasmMod = mod;
                api = {
                    init: mod.cwrap("obby_init", "number", []),
                    reload: mod.cwrap("obby_reload", "number", ["string"]),
                    input: mod.cwrap("obby_input", null, ["number", "number", "number", "number"]),
                    respawn: mod.cwrap("obby_respawn", null, []),
                    setPaused: mod.cwrap("obby_set_paused", null, ["number"]),
                    isPaused: mod.cwrap("obby_is_paused", "number", []),
                    reloadCount: mod.cwrap("obby_reload_count", "number", []),
                    error: mod.cwrap("obby_error", "number", []),
                    banner: mod.cwrap("obby_banner", "number", []),
                    bannerAlpha: mod.cwrap("obby_banner_alpha", "number", []),
                    buffer: mod.cwrap("obby_buffer", "number", []),
                    step: mod.cwrap("obby_step", "number", ["number"])
                };
                api.init();
                loading.hidden = true;
                runBtn.disabled = false;
                pauseBtn.disabled = false;
                if (respawnBtn) respawnBtn.disabled = false;
                reloadScript("Loaded " + currentPreset);
                resizeCanvas();
                if (active && !rafId) {
                    lastTime = 0;
                    rafId = requestAnimationFrame(renderFrame);
                }
            }).catch(function (err) {
                loading.textContent = "Obby Wasm error: " + err.message;
                setStatus("Wasm load failed: " + err.message, true);
            });
        }

        /* ---- Event Wiring ---- */
        srcEl.value = PRESETS.sky;
        syncEditor();

        srcEl.addEventListener("input", syncEditor);
        srcEl.addEventListener("scroll", function () {
            var pre = srcEl.previousElementSibling;
            if (pre) { pre.scrollTop = srcEl.scrollTop; pre.scrollLeft = srcEl.scrollLeft; }
            gutterEl.scrollTop = srcEl.scrollTop;
        });
        srcEl.addEventListener("keydown", function (e) {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                e.preventDefault();
                reloadScript("Hot-reloaded");
            } else if (e.key === "Tab") {
                e.preventDefault();
                var s = srcEl.selectionStart, end = srcEl.selectionEnd;
                srcEl.value = srcEl.value.slice(0, s) + "    " + srcEl.value.slice(end);
                srcEl.selectionStart = srcEl.selectionEnd = s + 4;
                syncEditor();
            }
        });

        runBtn.addEventListener("click", function () { reloadScript("Hot-reloaded"); });
        pauseBtn.addEventListener("click", function () {
            if (!api) return;
            api.setPaused(api.isPaused() ? 0 : 1);
            updatePauseUi();
        });
        sfxBtn.addEventListener("click", function () {
            sfxEnabled = !sfxEnabled;
            sfxBtn.textContent = sfxEnabled ? "SFX: On" : "SFX: Off";
            sfxBtn.setAttribute("aria-pressed", String(sfxEnabled));
        });
        expandBtn.addEventListener("click", function () {
            var full = shell.classList.toggle("is-full");
            expandBtn.textContent = full ? "Show Editor" : "Expand";
            requestAnimationFrame(resizeCanvas);
        });
        if (respawnBtn) {
            respawnBtn.addEventListener("click", function () {
                if (api) api.respawn();
                canvas.focus({ preventScroll: true });
            });
        }
        if (resetBtn) {
            resetBtn.addEventListener("click", function () {
                selectPreset(currentPreset);
                canvas.focus({ preventScroll: true });
            });
        }
        if (victoryReplay) {
            victoryReplay.addEventListener("click", function () {
                reloadScript("New Run");
                canvas.focus({ preventScroll: true });
            });
        }

        presetBtns.forEach(function (b) {
            b.addEventListener("click", function () {
                selectPreset(b.getAttribute("data-obby-preset"));
            });
        });

        /* Orbit camera drag + wheel zoom */
        canvas.addEventListener("pointerdown", function (e) {
            canvas.focus({ preventScroll: true });
            ensureAudio();
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener("pointermove", function (e) {
            if (!dragging) return;
            var dx = e.clientX - lastX;
            var dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            camYaw -= dx * 0.0075;
            camPitch = Math.max(0.14, Math.min(1.18, camPitch + dy * 0.006));
        });
        function endDrag() { dragging = false; }
        canvas.addEventListener("pointerup", endDrag);
        canvas.addEventListener("pointercancel", endDrag);
        canvas.addEventListener("wheel", function (e) {
            e.preventDefault();
            camDist = Math.max(6.5, Math.min(22.0, camDist + e.deltaY * 0.01));
        }, { passive: false });

        /* Keyboard controls (active only when Obby tab is active and editor isn't focused) */
        function isSpaceEvent(e) {
            return e.code === "Space" || e.key === " " || e.key === "Space" || e.key === "Spacebar" || e.keyCode === 32;
        }
        function isArrowEvent(e) {
            return ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.code) !== -1 ||
                   ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) !== -1;
        }
        window.addEventListener("keydown", function (e) {
            if (!active || document.activeElement === srcEl) return;
            var isJumpKey = isSpaceEvent(e);
            if (isJumpKey || isArrowEvent(e)) {
                e.preventDefault();
            }
            if (isJumpKey && !e.repeat) {
                ensureAudio();
                jumpQueued = true;
            } else if (e.code === "KeyR" && !e.metaKey && !e.ctrlKey) {
                if (api) {
                    if (victoryEl && !victoryEl.hidden) reloadScript("New Run");
                    else api.respawn();
                }
            }
            keys[e.code] = true;
        }, { capture: true, passive: false });
        window.addEventListener("keypress", function (e) {
            if (!active || document.activeElement === srcEl) return;
            if (isSpaceEvent(e)) e.preventDefault();
        }, { capture: true, passive: false });
        window.addEventListener("keyup", function (e) {
            if (active && document.activeElement !== srcEl && isSpaceEvent(e)) {
                e.preventDefault();
            }
            keys[e.code] = false;
        }, { capture: true, passive: false });

        if (window.ResizeObserver) {
            new ResizeObserver(function () {
                requestAnimationFrame(resizeCanvas);
            }).observe(canvasWrap);
        }
        window.addEventListener("resize", function () {
            requestAnimationFrame(resizeCanvas);
        });

        window.TorkObbyDemo = {
            activate: function () {
                active = true;
                bootWasm();
                requestAnimationFrame(function () {
                    resizeCanvas();
                    if (api) api.setPaused(0);
                    updatePauseUi();
                    if (!rafId) {
                        lastTime = 0;
                        rafId = requestAnimationFrame(renderFrame);
                    }
                });
            },
            deactivate: function () {
                active = false;
                keys = {};
                if (api) api.setPaused(1);
                if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
            }
        };
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
