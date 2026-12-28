/* The bytecode lab on features/security.html.
   Every byte, string and listing comes from the real bundles in js/security-data.js. */
(function () {
    "use strict";
    var DATA = window.TORK_SECURITY_DATA;
    var HL = window.TorkHighlight;
    if (!DATA) return;
    var esc = HL.escape;
    var $ = function (id) { return document.getElementById(id); };
    var FLAGS = ["strip", "mangle", "profile", "encrypt"];
    var state = { strip: false, mangle: false, profile: false, encrypt: false, only: null };
    var KIND = {
        b_magic: "header", b_hdr: "header", c_magic: "header", c_hdr: "header", c_fp: "header", c_nonce: "header",
        b_meta: "meta", strings: "strings", code: "code", consts: "consts", debug: "debug", encrypted: "encrypted"
    };
    var REGIONS = [["header", "Headers"], ["meta", "Paths"], ["strings", "Strings"], ["debug", "Debug"],
        ["code", "Bytecode"], ["consts", "Constants"], ["encrypted", "Ciphertext"]];
    var NAMES = [["CombatRule", "o"], ["baseCritRate", "b"], ["armorPiercing", "c"], ["computeDamage", "d"],
        ["attack", "L"], ["armor", "r"], ["isBoss", "M"]];
    var OWN = ["Sources/Game/main.tork", "init"].concat(NAMES.map(function (n) { return n[0]; }));
    var hex = $("sec-hex"), read = $("sec-read"), key = $("sec-key");
    var shown = null, regionOf = [];

    function variant() { return FLAGS.map(function (f) { return state[f] ? "1" : "0"; }).join(""); }

    function command() {
        return "tork build" + (state.strip ? " --strip" : "") + (state.mangle ? " --mangle" : "") +
            (state.profile ? " --profile " + DATA.seed : "") + (state.encrypt ? " --encrypt" : "") +
            (state.strip || state.mangle ? " --symbol-map release.map" : "") +
            (state.profile ? " --profile-out build_profile.h" : "");
    }

    function renderHex(v) {
        regionOf = [];
        v.regions.forEach(function (r) { for (var i = r[0]; i < r[1]; i++) regionOf[i] = r; });
        var out = "";
        for (var i = 0; i < Math.max(v.size, DATA.variants["0000"].size); i++) {
            if (i >= v.size) { out += '<i class="b-gone"></i>'; continue; }
            var k = KIND[regionOf[i] ? regionOf[i][2] : "c_hdr"];
            out += '<i class="b-' + k + (state.only && state.only !== k ? " dim" : "") + '">' + v.hex.substr(i * 2, 2) + "</i>";
        }
        hex.innerHTML = out;
        var used = REGIONS.filter(function (r) { return v.buckets[r[0]] > 0; });
        hex.setAttribute("aria-label", v.size + " bytes: " + used.map(function (r) { return r[1] + " " + v.buckets[r[0]]; }).join(", "));
        key.innerHTML = used.map(function (r) {
            return '<button type="button" data-region="' + r[0] + '" aria-pressed="' + (state.only === r[0]) + '"><i class="b-' + r[0] + '"></i>' + r[1] + " " + v.buckets[r[0]] + " B</button>";
        }).join("");
        read.textContent = "Point at a byte to read it. Pick a region to isolate it.";
    }

    function render() {
        var id = variant(), v = shown = DATA.variants[id], base = DATA.variants["0000"].size, d = v.size - base;
        FLAGS.forEach(function (f) { $("opt-" + f).checked = state[f]; });
        document.querySelectorAll("[data-preset]").forEach(function (b) {
            var on = b.getAttribute("data-preset") === id;
            b.classList.toggle("active", on);
            b.setAttribute("aria-pressed", String(on));
        });
        $("sec-cli-cmd").innerHTML = command().split(" ").map(function (w) { return "<span>" + esc(w) + "</span>"; }).join(" ");
        renderHex(v);
        $("m-size").textContent = v.size + " B";
        $("m-size-sub").textContent = d === 0 ? "the whole bundle" : Math.abs(d) + " B " + (d < 0 ? "smaller" : "larger") + " than plain";
        $("m-leaked").textContent = v.domainCount;
        $("m-entropy").textContent = v.entropy.toFixed(2);
        $("m-vm").textContent = state.encrypt ? "Sealed" : state.profile ? "Permuted" : "Standard";
        $("m-vm-sub").textContent = state.encrypt ? "opaque until loaded" : state.profile ? "stock tools reject it" : "stock tools can read it";
        $("sec-disasm").textContent = v.disasm;
        $("sec-strings").innerHTML = state.encrypt ? "<span>Nothing. Every string and record is encrypted.</span>" :
            v.strings.map(function (s) { return OWN.indexOf(s) >= 0 ? "<b>" + esc(s) + "</b>" : "<span>" + esc(s) + "</span>"; }).join("");
        $("sec-names").innerHTML = NAMES.map(function (n) {
            return state.encrypt ? "<span>" + n[0] + ": encrypted</span>" : state.mangle ? "<span>" + n[0] + " → " + n[1] + "</span>" : "<b>" + n[0] + "</b>";
        }).join("");
    }

    FLAGS.forEach(function (f) {
        $("opt-" + f).addEventListener("change", function (e) {
            state[f] = e.target.checked;
            if (f === "encrypt" && state.encrypt) state.profile = true;
            if (f === "profile" && !state.profile) state.encrypt = false;
            state.only = null;
            render();
        });
    });
    document.querySelectorAll("[data-preset]").forEach(function (b) {
        b.addEventListener("click", function () {
            var p = b.getAttribute("data-preset");
            FLAGS.forEach(function (f, i) { state[f] = p[i] === "1"; });
            state.only = null;
            render();
        });
    });
    key.addEventListener("click", function (e) {
        var b = e.target.closest("[data-region]");
        if (!b) return;
        var r = b.getAttribute("data-region");
        state.only = state.only === r ? null : r;
        renderHex(shown);
        key.querySelector('[data-region="' + r + '"]').focus();
    });
    hex.addEventListener("pointerover", function (e) {
        var i = Array.prototype.indexOf.call(hex.children, e.target);
        if (i < 0 || i >= shown.size) return;
        var code = parseInt(shown.hex.substr(i * 2, 2), 16);
        read.textContent = "0x" + ("000" + i.toString(16)).slice(-4) + (code > 32 && code < 127 ? "  '" + String.fromCharCode(code) + "'" : "") +
            (regionOf[i] ? "  " + regionOf[i][3] : "");
    });
    $("sec-cli-copy").addEventListener("click", function () { window.TorkCopy(this, command()); });

    $("sec-source").innerHTML = HL.tork(DATA.source);
    $("sec-op-table").innerHTML = DATA.profile.opCompare.map(function (r) {
        return "<div><b>" + esc(r.name) + "</b>" + r.std + " → <em>" + r.prof + "</em></div>";
    }).join("");
    $("sec-sym-stripped").textContent = DATA.symbolicate.stripped;
    $("sec-sym-map").textContent = DATA.symbolicate.map;
    $("sec-sym-recovered").textContent = DATA.symbolicate.recovered;
    render();
})();
