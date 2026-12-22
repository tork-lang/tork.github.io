/* Interactive bytecode hardening inspector for security.html.
   Uses real compiled bundles in window.TORK_SECURITY_DATA (js/security-data.js). */
(function () {
    "use strict";
    var DATA = window.TORK_SECURITY_DATA;
    var HL = window.TorkHighlight;
    if (!DATA) return;

    var state = { strip: false, mangle: false, profile: false, encrypt: false, filter: null };

    var REGION_META = {
        b_magic:   { name: "Bundle magic",      bucket: "header",    cls: "reg-header" },
        b_hdr:     { name: "Bundle header",     bucket: "header",    cls: "reg-header" },
        b_meta:    { name: "Bundle records",    bucket: "meta",      cls: "reg-meta" },
        c_magic:   { name: "Chunk magic",       bucket: "header",    cls: "reg-header" },
        c_hdr:     { name: "Chunk / proto hdr", bucket: "header",    cls: "reg-header" },
        c_fp:      { name: "Profile FP",        bucket: "header",    cls: "reg-fp" },
        c_nonce:   { name: "ChaCha20 nonce",    bucket: "header",    cls: "reg-nonce" },
        strings:   { name: "String pool",       bucket: "strings",   cls: "reg-strings" },
        code:      { name: "Instructions",      bucket: "code",      cls: "reg-code" },
        consts:    { name: "Constants",         bucket: "consts",    cls: "reg-consts" },
        debug:     { name: "Debug info",        bucket: "debug",     cls: "reg-debug" },
        encrypted: { name: "Ciphertext",        bucket: "encrypted", cls: "reg-enc" }
    };

    var BUCKET_ORDER = [
        { key: "header",    label: "Headers & nonce", cls: "seg-header" },
        { key: "meta",      label: "Bundle paths",    cls: "seg-meta" },
        { key: "strings",   label: "String pool",     cls: "seg-strings" },
        { key: "code",      label: "Bytecode",        cls: "seg-code" },
        { key: "consts",    label: "Constants",       cls: "seg-consts" },
        { key: "debug",     label: "Debug info",      cls: "seg-debug" },
        { key: "encrypted", label: "ChaCha20 body",   cls: "seg-enc" }
    ];

    var DOMAIN_WORDS = [
        "Sources/Game/main.tork", "CombatRule", "computeDamage",
        "baseCritRate", "armorPiercing", "attack", "armor", "isBoss", "init"
    ];

    function esc(s) {
        return HL ? HL.escape(String(s)) : String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function currentKey() {
        return (state.strip ? "1" : "0") +
               (state.mangle ? "1" : "0") +
               (state.profile ? "1" : "0") +
               (state.encrypt ? "1" : "0");
    }

    function buildCommand() {
        var parts = ["tork build"];
        if (state.strip) parts.push("--strip");
        if (state.mangle) parts.push("--mangle");
        if (state.profile) parts.push("--profile " + DATA.seed);
        if (state.encrypt) parts.push("--encrypt");
        if (state.strip || state.mangle) parts.push("--symbol-map release.map");
        if (state.profile) parts.push("--profile-out build_profile.h");
        return parts.join(" ");
    }

    function isDomainString(s) {
        if (s === "__init" || s === "__index") return false;
        for (var i = 0; i < DOMAIN_WORDS.length; i++) {
            if (s === DOMAIN_WORDS[i] || s.indexOf(DOMAIN_WORDS[i] + "(") === 0) return true;
        }
        return false;
    }

    function renderSource() {
        var el = document.getElementById("sec-source-code");
        if (!el) return;
        el.innerHTML = (HL && HL.tork) ? HL.tork(DATA.source) : esc(DATA.source);
    }

    function renderOpcodeTable() {
        var tb = document.getElementById("sec-op-table");
        if (!tb) return;
        tb.innerHTML = DATA.profile.opCompare.map(function (row) {
            var stdHex = "0x" + row.std.toString(16).toUpperCase().padStart(2, "0");
            var profHex = "0x" + row.prof.toString(16).toUpperCase().padStart(2, "0");
            return "<tr><td><code>" + esc(row.name) + "</code></td>" +
                "<td><code>" + row.std + "</code> <span class=\"sec-hex-sub\">(" + stdHex + ")</span></td>" +
                "<td class=\"sec-arrow-cell\">→</td>" +
                "<td><code class=\"sec-op-prof\">" + row.prof + "</code> <span class=\"sec-hex-sub\">(" + profHex + ")</span></td></tr>";
        }).join("");
        function spaced(h) { return h.replace(/(..)(?=.)/g, "$1 "); }
        var bcEl = document.getElementById("sec-magic-bc");
        var bnEl = document.getElementById("sec-magic-bn");
        var fpEl = document.getElementById("sec-magic-fp");
        if (bcEl) bcEl.textContent = spaced(DATA.profile.bcMagic);
        if (bnEl) bnEl.textContent = spaced(DATA.profile.bnMagic);
        if (fpEl) fpEl.textContent = DATA.profile.fp;
    }

    function renderSymbolicate() {
        var m = document.getElementById("sec-sym-map");
        var s = document.getElementById("sec-sym-stripped");
        var r = document.getElementById("sec-sym-recovered");
        if (m) m.textContent = DATA.symbolicate.map;
        if (s) s.textContent = DATA.symbolicate.stripped;
        if (r) r.textContent = DATA.symbolicate.recovered + "\n\n# Lookup 'd' in release.map:\n# S d CombatRule.computeDamage";
    }

    function updateControls() {
        ["strip", "mangle", "profile", "encrypt"].forEach(function (k) {
            var cb = document.getElementById("opt-" + k);
            var card = document.querySelector('[data-toggle="' + k + '"]');
            if (cb) cb.checked = state[k];
            if (card) card.classList.toggle("on", state[k]);
        });
        var cur = currentKey();
        document.querySelectorAll(".sec-preset").forEach(function (btn) {
            btn.classList.toggle("active", btn.getAttribute("data-preset") === cur);
        });
    }

    function renderHex(variant) {
        var host = document.getElementById("sec-hex-body");
        var status = document.getElementById("sec-hex-hover");
        if (!host) return;
        var hex = variant.hex;
        var n = hex.length / 2;
        var byteKind = new Array(n);
        var byteLabel = new Array(n);
        for (var r = 0; r < variant.regions.length; r++) {
            var reg = variant.regions[r];
            for (var b = reg[0]; b < reg[1] && b < n; b++) {
                byteKind[b] = reg[2];
                byteLabel[b] = reg[3];
            }
        }
        var rowsHtml = [];
        var perRow = 16;
        for (var off = 0; off < n; off += perRow) {
            var addr = off.toString(16).padStart(4, "0");
            var hexCells = [];
            var ascCells = [];
            for (var j = 0; j < perRow; j++) {
                var idx = off + j;
                if (idx >= n) {
                    hexCells.push('<span class="hb hb-pad">  </span>');
                    ascCells.push('<span class="ha ha-pad"> </span>');
                    continue;
                }
                var byteHex = hex.slice(idx * 2, idx * 2 + 2);
                var val = parseInt(byteHex, 16);
                var ch = (val >= 32 && val <= 126) ? esc(String.fromCharCode(val)) : ".";
                var rk = byteKind[idx] || "c_hdr";
                var meta = REGION_META[rk] || { cls: "reg-header", bucket: "header" };
                var dim = state.filter && meta.bucket !== state.filter ? " dim" : "";
                var lbl = esc(byteLabel[idx] || "");
                hexCells.push('<span class="hb ' + meta.cls + dim + '" data-b="' + idx + '" data-l="' + lbl + '">' + byteHex + '</span>');
                ascCells.push('<span class="ha ' + meta.cls + dim + '" data-b="' + idx + '" data-l="' + lbl + '">' + ch + '</span>');
            }
            rowsHtml.push(
                '<div class="hex-row"><span class="hex-off">' + addr + '</span>' +
                '<span class="hex-bytes">' + hexCells.join("") + '</span>' +
                '<span class="hex-asc">' + ascCells.join("") + '</span></div>'
            );
        }
        host.innerHTML = rowsHtml.join("");
        if (status) {
            status.textContent = "Hover any byte to inspect its exact role in Game.tkb (" + n + " bytes total).";
        }
    }

    function renderBreakdown(variant) {
        var bar = document.getElementById("sec-stack-bar");
        var leg = document.getElementById("sec-stack-legend");
        if (!bar || !leg) return;
        var total = variant.size;
        var segs = [];
        var items = [];
        BUCKET_ORDER.forEach(function (b) {
            var sz = variant.buckets[b.key] || 0;
            if (sz <= 0) return;
            var pct = (sz / total) * 100;
            var active = state.filter === b.key ? " is-filtered" : "";
            segs.push(
                '<button type="button" class="stack-seg ' + b.cls + active + '" style="width:' + pct.toFixed(2) + '%" ' +
                'data-bucket="' + b.key + '" title="' + esc(b.label + ": " + sz + " B (" + Math.round(pct) + "%)") + '"></button>'
            );
            items.push(
                '<button type="button" class="legend-item ' + active + '" data-bucket="' + b.key + '">' +
                '<i class="legend-dot ' + b.cls + '"></i>' + esc(b.label) + ' <span>' + sz + ' B</span></button>'
            );
        });
        bar.innerHTML = segs.join("");
        leg.innerHTML = items.join("");
    }

    function renderStrings(variant) {
        var host = document.getElementById("sec-strings-list");
        if (!host) return;
        if (state.encrypt) {
            host.innerHTML =
                '<div class="sec-strings-clean">' +
                '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>' +
                '<span><strong>0 readable strings.</strong> Every string literal, identifier, path, and metadata record is ChaCha20-encrypted at rest.</span></div>';
            return;
        }
        if (!variant.strings.length) {
            host.innerHTML = '<span class="muted">None</span>';
            return;
        }
        host.innerHTML = variant.strings.map(function (s) {
            var exposed = isDomainString(s);
            var cls = exposed ? "str-chip str-exposed" : "str-chip str-internal";
            return '<span class="' + cls + '">' + esc(s) + '</span>';
        }).join("");
    }

    function renderIdBadges() {
        var host = document.getElementById("sec-id-status");
        if (!host) return;
        var ids = [
            { orig: "CombatRule",    mangled: "o" },
            { orig: "baseCritRate",  mangled: "b" },
            { orig: "armorPiercing", mangled: "c" },
            { orig: "computeDamage", mangled: "d" },
            { orig: "attack / armor / isBoss", mangled: "L / r / M" }
        ];
        host.innerHTML = ids.map(function (item) {
            if (state.encrypt) {
                return '<span class="id-pill id-enc"><code>' + esc(item.orig) + '</code> → encrypted</span>';
            }
            if (state.mangle) {
                return '<span class="id-pill id-mangled"><code>' + esc(item.orig) + '</code> → <code>' + esc(item.mangled) + '</code></span>';
            }
            return '<span class="id-pill id-plain"><code>' + esc(item.orig) + '</code> exposed</span>';
        }).join("");
    }

    function render() {
        updateControls();
        var key = currentKey();
        var v = DATA.variants[key];
        var base = DATA.variants["0000"];
        if (!v) return;

        var cmdEl = document.getElementById("sec-cli-cmd");
        if (cmdEl) cmdEl.textContent = buildCommand();

        // Metrics
        var delta = v.size - base.size;
        var pct = Math.round((delta / base.size) * 100);
        var sizeEl = document.getElementById("m-size");
        var deltaEl = document.getElementById("m-size-delta");
        if (sizeEl) sizeEl.textContent = v.size + " B";
        if (deltaEl) {
            if (delta === 0) {
                deltaEl.textContent = "baseline";
                deltaEl.className = "metric-badge badge-neutral";
            } else if (delta < 0) {
                deltaEl.textContent = pct + "% smaller";
                deltaEl.className = "metric-badge badge-good";
            } else {
                deltaEl.textContent = "+" + delta + " B (header/nonce)";
                deltaEl.className = "metric-badge badge-neutral";
            }
        }

        var leakEl = document.getElementById("m-leaked");
        var leakSub = document.getElementById("m-leaked-sub");
        if (leakEl) leakEl.textContent = String(v.domainCount);
        if (leakSub) {
            if (v.domainCount === 0) {
                leakSub.textContent = state.encrypt ? "encrypted at rest" : "all domain names hidden";
                leakSub.className = "metric-badge badge-good";
            } else {
                leakSub.textContent = "identifiers in plaintext";
                leakSub.className = "metric-badge badge-warn";
            }
        }

        var entEl = document.getElementById("m-entropy");
        var entBar = document.getElementById("m-entropy-bar");
        if (entEl) entEl.textContent = v.entropy.toFixed(2) + " b/B";
        if (entBar) {
            entBar.style.width = Math.min(100, (v.entropy / 8) * 100).toFixed(1) + "%";
            entBar.className = "ent-fill " + (v.entropy >= 7 ? "ent-high" : "ent-low");
        }

        var vmEl = document.getElementById("m-vm");
        var vmSub = document.getElementById("m-vm-sub");
        if (vmEl) {
            if (state.encrypt) vmEl.textContent = "ChaCha20 + L2";
            else if (state.profile) vmEl.textContent = "Permuted + L2";
            else vmEl.textContent = "Standard (L0)";
        }
        if (vmSub) {
            if (state.encrypt) {
                vmSub.textContent = "opaque until loaded";
                vmSub.className = "metric-badge badge-good";
            } else if (state.profile) {
                vmSub.textContent = "stock tools reject magic";
                vmSub.className = "metric-badge badge-good";
            } else {
                vmSub.textContent = "stock disassembler works";
                vmSub.className = "metric-badge badge-warn";
            }
        }

        var disEl = document.getElementById("sec-disasm-code");
        var disTitle = document.getElementById("sec-disasm-title");
        if (disEl) {
            disEl.textContent = v.disasm;
            disEl.className = "sec-disasm-pre" + (state.encrypt ? " is-enc" : state.profile ? " is-prof" : "");
        }
        if (disTitle) {
            if (state.encrypt) disTitle.textContent = "Stock Loader / Disassembler (Blocked)";
            else if (state.profile) disTitle.textContent = "Stock Disassembler Output (Invalid / Garbled)";
            else if (state.mangle) disTitle.textContent = "Disassembly — computeDamage (Mangled)";
            else if (state.strip) disTitle.textContent = "Disassembly — proto #1 (Stripped)";
            else disTitle.textContent = "Disassembly — computeDamage (Plain)";
        }

        renderBreakdown(v);
        renderStrings(v);
        renderIdBadges();
        renderHex(v);
    }

    function bindEvents() {
        ["strip", "mangle", "profile", "encrypt"].forEach(function (k) {
            var cb = document.getElementById("opt-" + k);
            if (!cb) return;
            cb.addEventListener("change", function () {
                state[k] = cb.checked;
                if (k === "encrypt" && state.encrypt) state.profile = true;
                if (k === "profile" && !state.profile) state.encrypt = false;
                state.filter = null;
                render();
            });
        });

        document.querySelectorAll(".sec-preset").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var p = btn.getAttribute("data-preset") || "0000";
                state.strip = p[0] === "1";
                state.mangle = p[1] === "1";
                state.profile = p[2] === "1";
                state.encrypt = p[3] === "1";
                state.filter = null;
                render();
            });
        });

        var copyBtn = document.getElementById("sec-cli-copy");
        if (copyBtn) {
            copyBtn.addEventListener("click", function () {
                var text = buildCommand();
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(function () {
                        copyBtn.textContent = "Copied";
                        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1400);
                    });
                }
            });
        }

        var breakdown = document.getElementById("sec-breakdown");
        if (breakdown) {
            breakdown.addEventListener("click", function (ev) {
                var btn = ev.target.closest("[data-bucket]");
                if (!btn) return;
                var b = btn.getAttribute("data-bucket");
                state.filter = (state.filter === b) ? null : b;
                render();
            });
        }

        var hexBody = document.getElementById("sec-hex-body");
        var hoverBar = document.getElementById("sec-hex-hover");
        if (hexBody && hoverBar) {
            hexBody.addEventListener("mouseover", function (ev) {
                var cell = ev.target.closest("[data-b]");
                if (!cell) return;
                var off = parseInt(cell.getAttribute("data-b"), 10);
                var lbl = cell.getAttribute("data-l") || "";
                hoverBar.textContent = "Offset 0x" + off.toString(16).padStart(4, "0") + " (" + off + "): " + lbl;
            });
        }
    }

    renderSource();
    renderOpcodeTable();
    renderSymbolicate();
    bindEvents();
    render();
})();
