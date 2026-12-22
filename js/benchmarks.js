/* Homepage benchmark carousel, speedup chips, and footprint micro-bars.
   All results remain visible and readable without JavaScript. */
(function () {
    "use strict";

    function parseNum(text) {
        return parseFloat(String(text || "").replace(/,/g, ""));
    }

    /* ---- 1. Interpreter run time panel ---- */
    var panel = document.querySelector(".bench-panel");
    if (panel) {
        var rows = Array.prototype.slice.call(panel.querySelectorAll(".bench-row"));
        var controls = panel.querySelector(".bench-controls");
        var position = panel.querySelector(".bench-position");
        var dotsWrap = panel.querySelector(".bench-dots");
        var allBtn = panel.querySelector(".bench-all-btn");
        var prevBtn = panel.querySelector(".bench-prev");
        var nextBtn = panel.querySelector(".bench-next");
        var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        var narrowScreen = window.matchMedia("(max-width: 560px)");

        /* Enrich each workload card with its real speedup chip vs Luau and ms suffix. */
        rows.forEach(function (row) {
            var vals = row.querySelectorAll(".bench-value");
            if (vals.length >= 2) {
                var torkMs = parseNum(vals[0].textContent);
                var luauMs = parseNum(vals[1].textContent);
                var nameEl = row.querySelector(".bench-name");
                if (nameEl && torkMs > 0 && luauMs > 0) {
                    var head = document.createElement("div");
                    head.className = "bench-row-head";
                    nameEl.parentNode.insertBefore(head, nameEl);
                    head.appendChild(nameEl);
                    var ratio = luauMs / torkMs;
                    if (ratio >= 1.015) {
                        var badge = document.createElement("span");
                        badge.className = "bench-speedup";
                        badge.textContent = ratio.toFixed(ratio >= 2 ? 1 : 2) + "× vs Luau";
                        badge.title = "Tork (" + torkMs + " ms) vs Luau (" + luauMs + " ms)";
                        head.appendChild(badge);
                    }
                }
            }
            vals.forEach(function (v) {
                if (!/ms$/.test(v.textContent.trim())) {
                    v.innerHTML = v.textContent.trim() + '<small class="bench-unit">ms</small>';
                }
            });
        });

        var page = 0;
        var showAll = false;
        var perPage = narrowScreen.matches ? 2 : 3;
        var pages = Math.ceil(rows.length / perPage);
        var interacted = false;
        var timer = null;

        function renderDots() {
            if (!dotsWrap) return;
            dotsWrap.innerHTML = "";
            for (var i = 0; i < pages; i++) {
                var btn = document.createElement("button");
                btn.type = "button";
                btn.className = "bench-dot" + (i === page ? " is-active" : "");
                btn.setAttribute("role", "tab");
                btn.setAttribute("aria-selected", i === page ? "true" : "false");
                btn.setAttribute("aria-label", "Page " + (i + 1) + " of " + pages);
                (function (idx) {
                    btn.addEventListener("click", function () {
                        interacted = true;
                        showAll = false;
                        page = idx;
                        show(true);
                        stop();
                    });
                }(i));
                dotsWrap.appendChild(btn);
            }
        }

        function show(announce) {
            panel.classList.toggle("bench-expanded", showAll);
            rows.forEach(function (row, index) {
                row.hidden = showAll ? false : Math.floor(index / perPage) !== page;
            });
            if (prevBtn) prevBtn.hidden = showAll;
            if (nextBtn) nextBtn.hidden = showAll;
            if (dotsWrap) dotsWrap.hidden = showAll;
            if (allBtn) {
                allBtn.setAttribute("aria-pressed", showAll ? "true" : "false");
                allBtn.textContent = showAll ? "Carousel" : "All " + rows.length;
            }
            if (!showAll) renderDots();
            if (position) {
                position.setAttribute("aria-live", announce ? "polite" : "off");
                position.textContent = showAll
                    ? "Showing all " + rows.length + " workloads"
                    : "Workloads " + (page * perPage + 1) + "–" + Math.min((page + 1) * perPage, rows.length) + " of " + rows.length;
            }
        }

        function stop() {
            window.clearInterval(timer);
            timer = null;
        }

        function start() {
            stop();
            if (!showAll && !interacted && !reducedMotion.matches && !panel.matches(":hover") && !panel.contains(document.activeElement) && !document.hidden) {
                timer = window.setInterval(function () {
                    page = (page + 1) % pages;
                    show(false);
                }, 6000);
            }
        }

        if (prevBtn) {
            prevBtn.addEventListener("click", function () {
                interacted = true;
                page = (page + pages - 1) % pages;
                show(true);
                start();
            });
        }
        if (nextBtn) {
            nextBtn.addEventListener("click", function () {
                interacted = true;
                page = (page + 1) % pages;
                show(true);
                start();
            });
        }
        if (allBtn) {
            allBtn.addEventListener("click", function () {
                interacted = true;
                showAll = !showAll;
                show(true);
                stop();
            });
        }
        panel.addEventListener("mouseenter", stop);
        panel.addEventListener("mouseleave", start);
        panel.addEventListener("focusin", function () {
            interacted = true;
            stop();
        });
        panel.addEventListener("focusout", function (event) {
            if (!panel.contains(event.relatedTarget)) window.setTimeout(start, 0);
        });
        document.addEventListener("visibilitychange", start);
        narrowScreen.addEventListener("change", function () {
            var first = page * perPage;
            perPage = narrowScreen.matches ? 2 : 3;
            pages = Math.ceil(rows.length / perPage);
            page = Math.floor(first / perPage);
            show(false);
            start();
        });

        panel.classList.add("bench-carousel");
        controls.hidden = false;
        show(false);
        start();
    }

    /* ---- 2. Code size & memory visual comparison bars ---- */
    var table = document.querySelector(".footprint-table");
    if (table) {
        var classes = ["b-tork", "b-luau", "b-lua"];
        table.querySelectorAll("tbody tr").forEach(function (tr) {
            var cells = Array.prototype.slice.call(tr.querySelectorAll("td"));
            if (cells.length < 3) return;
            var nums = cells.map(function (td) { return parseNum(td.textContent); });
            var max = Math.max.apply(null, nums);
            if (!(max > 0)) return;
            var torkVal = nums[0];
            var luauVal = nums[1];
            cells.forEach(function (td, i) {
                var raw = td.textContent.trim();
                var pct = Math.max(4, (nums[i] / max) * 100);
                var deltaHtml = "";
                if (i === 0 && luauVal > 0) {
                    var pctDiff = Math.round(((torkVal - luauVal) / luauVal) * 100);
                    if (pctDiff <= -2) {
                        deltaHtml = '<span class="fp-delta is-win">' + pctDiff + '% vs Luau</span>';
                    } else if (Math.abs(pctDiff) < 2) {
                        deltaHtml = '<span class="fp-delta is-even">≈ Luau</span>';
                    }
                }
                td.innerHTML =
                    '<div class="fp-cell">' +
                    '<div class="fp-num-row">' + deltaHtml + '<span class="fp-num">' + raw + '</span></div>' +
                    '<span class="fp-track" aria-hidden="true"><span class="' + classes[i] + '" style="width:' + pct.toFixed(1) + '%"></span></span>' +
                    '</div>';
            });
        });
    }
}());
