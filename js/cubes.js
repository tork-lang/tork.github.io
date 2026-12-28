/* The cube scene of the home page and of demo.html. Tork (demo/engine.wasm, built
   from examples/embed-game-engine) says where every cube goes and moves it there;
   this file draws the result with WebGL 2 and passes the pointer on. */
(function () {
    "use strict";
    var MAX = 12000, FLOOR = "-2.2";
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var HEAD = "#version 300 es\nprecision highp float;\n" +
        "uniform mat4 camera; uniform vec3 eye, cube, glow, sky, right, up; uniform float reach;\n" +
        "vec3 ground(vec2 p) { return mix(sky, cube, .3 * exp(-dot(p, p) * .055)); }\n";

    var FLOOR_VS = HEAD + "layout(location=0) in vec3 corner; out vec2 at;\n" +
        "void main() { at = corner.xz * 40.; gl_Position = camera * vec4(at.x, " + FLOOR + ", at.y, 1.); }";
    var FLOOR_FS = HEAD + "in vec2 at; out vec4 o; void main() { o = vec4(ground(at), 1.); }";

    var SHADOW_VS = HEAD + "layout(location=0) in vec3 corner; layout(location=2) in vec3 pos; layout(location=3) in vec2 look;\n" +
        "out vec2 at;\n" +
        "void main() { vec3 p = pos + corner * look.y; at = vec2(p.x + (p.y - (" + FLOOR + ")) * .22, p.z);\n" +
        "gl_Position = camera * vec4(at.x, " + FLOOR + ", at.y, 1.); }";
    var SHADOW_FS = HEAD + "in vec2 at; out vec4 o; void main() { o = vec4(ground(at) * .5, 1.); }";

    var CUBE_VS = HEAD + "layout(location=0) in vec3 corner; layout(location=1) in vec3 normal;\n" +
        "layout(location=2) in vec3 pos; layout(location=3) in vec2 look; out vec3 color;\n" +
        "void main() { vec3 p = pos + corner * look.y;\n" +
        "float light = dot(normal, normalize(vec3(-.45, .9, .35))) * .5 + .5;\n" +
        "vec3 base = mix(cube, glow, look.x);\n" +
        "vec3 lit = mix(base * .38, mix(base, vec3(1.), .16), light);\n" +
        "lit = mix(lit, base * 1.1, look.x * .6);\n" +
        "color = mix(lit, sky, clamp((distance(p, eye) - reach + 2.) / 11., 0., .6));\n" +
        "gl_Position = camera * vec4(p, 1.); }";
    var CUBE_FS = HEAD + "in vec3 color; out vec4 o; void main() { o = vec4(color, 1.); }";

    /* Hot cubes get a soft halo that adds light to what is behind it. */
    var HALO_VS = HEAD + "layout(location=0) in vec3 corner; layout(location=2) in vec3 pos; layout(location=3) in vec2 look;\n" +
        "out vec2 at; out float heat;\n" +
        "void main() { heat = smoothstep(.3, 1., look.x); at = corner.xz; float size = heat > 0. ? look.y * 5.5 : 0.;\n" +
        "gl_Position = camera * vec4(pos + (right * corner.x + up * corner.z) * size, 1.); }";
    var HALO_FS = HEAD + "in vec2 at; in float heat; out vec4 o;\n" +
        "void main() { float d = max(0., 1. - dot(at, at)); o = vec4(mix(cube, glow, .5) * d * d * heat * .06, 1.); }";

    function box() {
        var out = [];
        for (var axis = 0; axis < 3; axis++) [-1, 1].forEach(function (side) {
            [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) {
                var c = [0, 0, 0], n = [0, 0, 0];
                c[axis] = side; c[(axis + 1) % 3] = q[0] * side; c[(axis + 2) % 3] = q[1];
                n[axis] = side;
                out.push.apply(out, c.concat(n));
            });
        });
        return new Float32Array(out);
    }

    function painter(canvas, heap, posAt, lookAt, viewAt) {
        var gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
        if (!gl) return null;
        function program(vs, fs) {
            var p = gl.createProgram();
            [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
                var sh = gl.createShader(s[0]);
                gl.shaderSource(sh, s[1]); gl.compileShader(sh);
                if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
                gl.attachShader(p, sh);
            });
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
            var u = {};
            ["camera", "eye", "reach", "cube", "glow", "sky", "right", "up"].forEach(function (n) { u[n] = gl.getUniformLocation(p, n); });
            return { p: p, u: u };
        }
        var floor = program(FLOOR_VS, FLOOR_FS), shadow = program(SHADOW_VS, SHADOW_FS),
            cubes = program(CUBE_VS, CUBE_FS), halo = program(HALO_VS, HALO_FS);
        function buffer(data, mode) {
            var b = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, mode);
            return b;
        }
        function attr(i, size, stride, from, each) {
            gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, from); gl.vertexAttribDivisor(i, each);
        }
        var places = buffer(MAX * 12, gl.DYNAMIC_DRAW), looks = buffer(MAX * 8, gl.DYNAMIC_DRAW);
        function mesh(data, stride) {
            var vao = gl.createVertexArray();
            gl.bindVertexArray(vao);
            buffer(data, gl.STATIC_DRAW); attr(0, 3, stride, 0, 0);
            if (stride === 24) attr(1, 3, 24, 12, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, places); attr(2, 3, 0, 0, 1);
            gl.bindBuffer(gl.ARRAY_BUFFER, looks); attr(3, 2, 0, 0, 1);
            return vao;
        }
        var cubeMesh = mesh(box(), 24);
        var quadMesh = mesh(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1]), 12);

        function use(pass, v) {
            gl.useProgram(pass.p);
            gl.uniformMatrix4fv(pass.u.camera, false, v.subarray(0, 16));
            gl.uniform3fv(pass.u.eye, v.subarray(16, 19)); gl.uniform1f(pass.u.reach, v[19]);
            gl.uniform3fv(pass.u.cube, v.subarray(20, 23)); gl.uniform3fv(pass.u.glow, v.subarray(23, 26));
            gl.uniform3fv(pass.u.sky, v.subarray(26, 29));
            gl.uniform3fv(pass.u.right, v.subarray(29, 32)); gl.uniform3fv(pass.u.up, v.subarray(32, 35));
        }
        return function draw(n) {
            var F = heap(), v = F.subarray(viewAt, viewAt + 35);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.bindBuffer(gl.ARRAY_BUFFER, places); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, posAt, n * 3);
            gl.bindBuffer(gl.ARRAY_BUFFER, looks); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F, lookAt, n * 2);
            gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
            gl.clearColor(v[26], v[27], v[28], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.bindVertexArray(quadMesh);
            use(floor, v); gl.drawArrays(gl.TRIANGLES, 0, 6);
            gl.bindVertexArray(cubeMesh);
            use(shadow, v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
            gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
            use(cubes, v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, n);
            gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
            gl.bindVertexArray(quadMesh);
            use(halo, v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
            gl.depthMask(true);
        };
    }

    /* Starts the engine on a canvas. `on` may have tick(scene), failed(message) and touched(). */
    window.TorkCubes = function (canvas, on) {
        on = on || {};
        return window.createTorkEngine({
            locateFile: function (path, prefix) { return prefix + path + "?v=5"; },
            print: function () {}, printErr: function () {}
        }).then(function (M) {
            function fn(name, ret, args) { return M.cwrap("engine_" + name, ret, args || []); }
            var n = "number", most = window.innerWidth < 700 ? 8000 : MAX;
            var load = fn("load", n, ["string", "string"]), native = fn("native", n, ["string"]),
                frame = fn("frame", n, [n, n, n]), still_ = fn("still", null, [n, n, n]),
                pointer = fn("pointer", null, [n, n, n]), shock = fn("shock", null, [n, n]), hold = fn("hold", null, [n]),
                drag = fn("drag", null, [n, n]), zoom = fn("zoom", null, [n]), setCount = fn("set_count", null, [n]),
                count = fn("count", n), cost = fn("cost", n), error = fn("error", "string");
            fn("init", null, [n])(most);
            var draw = painter(canvas, function () { return M.HEAPF32; },
                fn("positions", n)() >> 2, fn("looks", n)() >> 2, fn("view", n)() >> 2);
            if (!draw) throw new Error("This browser has no WebGL 2, so the cubes can't be drawn here.");

            var running = false, paused = still, last = 0, told = 0, loop = 0, broken = false, isNative = false, slow = 0;

            function fit() {
                var b = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
                var w = Math.round(b.width * dpr), h = Math.round(b.height * dpr);
                if (!w || !h) return false;
                if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
                return true;
            }
            function picture(settle) {
                if (!fit()) return;
                still_(settle ? 1 : 0, canvas.width, canvas.height);
                draw(count());
            }
            function step(now) {
                loop = 0;
                if (!running || paused || document.hidden) return;
                loop = window.requestAnimationFrame(step);
                var dt = Math.min(last ? (now - last) / 1000 : 0, 0.04);
                last = now;
                if (!fit()) return;
                if (!frame(dt, canvas.width, canvas.height) && !broken) {
                    broken = true;
                    if (on.failed) on.failed(error());
                }
                draw(count());
                /* A slow machine gets fewer cubes, never a slow picture. */
                if (!isNative && cost() > 11) {
                    if (++slow > 40 && count() > 3000) { setCount(Math.round(count() * 0.8)); slow = 0; }
                } else slow = 0;
                if (now - told > 250) { told = now; if (on.tick) on.tick(scene); }
            }
            function wake() {
                last = 0;
                if (running && !paused && !document.hidden && !loop) loop = window.requestAnimationFrame(step);
            }

            var scene = {
                load: function (src) {
                    if (!load(src, "=scene.tork")) return false;
                    broken = false;
                    if (paused) picture(true);
                    return true;
                },
                error: error, count: count, cost: cost,
                native: function (shape) {
                    isNative = !!native(shape || "") && !!shape;
                    setCount(most); slow = 0;
                    return isNative;
                },
                isNative: function () { return isNative; },
                isPaused: function () { return paused; },
                pause: function (yes) { paused = yes; if (yes) picture(false); wake(); },
                run: function (yes) { running = yes; if (yes && paused) picture(true); wake(); },
                resetView: function () { fn("reset_view", null)(); if (paused) picture(false); }
            };

            var from = null, far = 0;
            function spot(e) {
                var b = canvas.getBoundingClientRect();
                return [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2];
            }
            canvas.addEventListener("pointerdown", function (e) {
                if (e.button !== 0) return;
                from = [e.clientX, e.clientY]; far = 0;
                if (on.touched) on.touched();
                hold(1); pointer(0, 0, 0);
                canvas.setPointerCapture(e.pointerId);
            });
            canvas.addEventListener("pointermove", function (e) {
                var p = spot(e);
                if (!from) { if (e.pointerType === "mouse") pointer(p[0], p[1], 1); return; }
                var dx = e.clientX - from[0], dy = e.clientY - from[1];
                far += Math.abs(dx) + Math.abs(dy);
                from = [e.clientX, e.clientY];
                drag(dx * 0.008, dy * 0.008);
                if (paused) picture(false);
            });
            function release(e) {
                if (!from) return;
                from = null; hold(0);
                if (e.type === "pointerup" && far < 6 && !paused) { var p = spot(e); shock(p[0], p[1]); }
            }
            canvas.addEventListener("pointerup", release);
            canvas.addEventListener("pointercancel", release);
            canvas.addEventListener("pointerleave", function () { pointer(0, 0, 0); });
            if (on.wheel) canvas.addEventListener("wheel", function (e) {
                e.preventDefault();
                zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.002));
                if (paused) picture(false);
            }, { passive: false });
            new ResizeObserver(function () { if (paused && running) picture(false); }).observe(canvas);
            document.addEventListener("visibilitychange", wake);
            return scene;
        });
    };

    /* "4.9 ms": the time that all the calls of one frame take. */
    window.TorkCubes.time = function (ms) { return ms < 1 ? ms.toFixed(2) : ms.toFixed(1); };
})();
