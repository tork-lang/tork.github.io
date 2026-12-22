/* Runs Playground programs off the page's thread, with libtork built to WebAssembly (playground/host.c).
   Each line is posted as it is printed, so output before a hang is kept; the page ends this worker when a
   program runs too long. */
"use strict";
importScripts("tork.js?v=13");

createTork({
    locateFile: function (path, prefix) { return prefix + path + "?v=13"; },
    print: function (s) { postMessage({ type: "out", lines: [["out", s]] }); },
    printErr: function (s) { postMessage({ type: "out", lines: [["err", s]] }); }
}).then(function (M) {
    var run = M.cwrap("run", "number", ["string"]);
    onmessage = function (e) {
        var t0 = performance.now();
        var status = run(e.data.src);
        postMessage({ type: "done", status: status, ms: performance.now() - t0 });
    };
    postMessage({ type: "ready" });
});
