/* The site's shared parts, built from js/nav.js: header, install band, footer, and on docs pages the
   sidebar, breadcrumbs, outline and previous/next links. Also code blocks (highlighting, Copy, Run). */
(function () {
    "use strict";
    var body = document.body;
    var root = body.getAttribute("data-root") || "";
    var active = body.getAttribute("data-nav") || "";
    var doc = body.getAttribute("data-doc");
    var HL = window.TorkHighlight;
    var esc = HL.escape;
    var GH = "https://github.com/tork-lang/tork";
    var DOC_VERSION_KEY = "tork-docs-version";

    /* The version this page belongs to: a docs page's folder, or the newest. */
    var pageVersion = (doc && (location.pathname.match(/\/docs\/(\d[^/]*)\//) || [])[1]) || window.TORK_VERSION;

    function docVersions() {
        return window.TORK_VERSIONS || [{ version: window.TORK_VERSION, root: null }];
    }
    function docVersion(name) {
        var list = docVersions();
        for (var i = 0; i < list.length; i++) if (list[i].version === name) return list[i];
        return null;
    }
    /* Whether a version has a page of nav.js: versions are listed newest first. */
    function hasPage(version, page) {
        var names = docVersions().map(function (v) { return v.version; }), found = false;
        window.TORK_DOCS.forEach(function (sec) {
            (sec.groups || [sec]).forEach(function (g) {
                g.pages.forEach(function (p) {
                    if (p[0] === page) found = !p[3] || names.indexOf(version) <= names.indexOf(p[3]);
                });
            });
        });
        return found;
    }
    function docVersionBase(v) {
        return v && v.root ? v.root.replace(/\/?$/, "/") : "";
    }
    /* docs/<version>/<page>.html, from this page's site root. One version for every docs page. */
    function docVersionUrl(v, page) {
        return docVersionBase(v) + root + "docs/" + v.version + "/" + page + ".html";
    }
    function docsUrl(page) {
        var version = window.TORK_VERSION;
        try {
            var saved = localStorage.getItem(DOC_VERSION_KEY);
            if (saved && docVersion(saved)) version = saved;
        } catch (e) {}
        return root + "docs/" + version + "/" + page + ".html";
    }
    if (doc) {
        try {
            var chosen = docVersion(localStorage.getItem(DOC_VERSION_KEY));
            if (chosen && chosen.version !== pageVersion && hasPage(chosen.version, doc)) location.replace(docVersionUrl(chosen, doc));
        } catch (e) { /* storage blocked: the menu still switches this visit */ }
    }

    function icon(path) {
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
    }
    /* One choice for every docs page, remembered in localStorage. */
    function versionMenu() {
        var current = pageVersion || "";
        var items = docVersions().map(function (v) {
            var here = v.version === current;
            return "<li><button type=\"button\" data-version=\"" + esc(v.version) + "\" role=\"option\" aria-selected=\"" + (here ? "true" : "false") + "\">" +
                esc(v.version) + (here ? '<span class="cur">Current</span>' : "") + "</button></li>";
        }).join("");
        return '<div class="ver-menu">' +
            '<button class="ver-btn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="Documentation version ' + esc(current) + '">' +
            "<strong>" + esc(current) + "</strong>" +
            icon('<path d="m6 9 6 6 6-6"/>') + "</button>" +
            '<ul class="ver-list" role="listbox" aria-label="Documentation version" hidden>' + items + "</ul></div>";
    }
    function bindVersion(ver) {
        var verBtn = ver.querySelector(".ver-btn");
        var verList = ver.querySelector(".ver-list");
        function verClose() {
            verList.hidden = true;
            verBtn.setAttribute("aria-expanded", "false");
        }
        verBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            var open = verList.hidden;
            verList.hidden = !open;
            verBtn.setAttribute("aria-expanded", String(open));
        });
        verList.querySelectorAll("button").forEach(function (b) {
            b.addEventListener("click", function () {
                var name = b.getAttribute("data-version");
                var v = docVersion(name);
                try { localStorage.setItem(DOC_VERSION_KEY, name); } catch (e) {}
                if (!v || v.version === pageVersion) { verClose(); return; }
                location.href = docVersionUrl(v, hasPage(name, doc) ? doc : "index");
            });
        });
        document.addEventListener("click", function (ev) { if (!ver.contains(ev.target)) verClose(); });
        document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") verClose(); });
    }

    window.TorkCopy = function (btn, text) {
        if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
        btn.textContent = "Copied";
        window.setTimeout(function () { btn.textContent = "Copy"; }, 1300);
    };

    /* ---- Header and footer ---- */
    var here = doc ? "docs" : active === "features" ? body.getAttribute("data-subnav") : active;
    if (here === "vscode") here = "plugins";
    var NAV = [
        ["features/index.html", "Language", "lang"],
        ["features/aot.html", "Native", "aot"],
        ["features/embedding.html", "Embedding", "embedding"],
        ["features/security.html", "Security", "security"],
        ["features/agents.html", "Agents", "agents"],
        ["features/plugins.html", "Tooling", "plugins"],
        ["playground.html", "Playground", "playground"],
        ["demo.html", "Demos", "demo"]
    ].map(function (n) { return [root + n[0], n[1], n[2]]; });
    NAV.push([docsUrl("index"), "Docs", "docs"], [GH, "GitHub", ""]);

    var head = document.createElement("header");
    head.className = "site-head";
    head.innerHTML = '<div class="head-in"><a class="brand" href="' + root + 'index.html" aria-label="Tork home"><span class="gear" aria-hidden="true"></span>tork</a>' +
        '<button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>' +
        '<nav class="nav" id="site-nav" aria-label="Main">' + NAV.map(function (n) {
            return '<a href="' + n[0] + '"' + (n[2] && n[2] === here ? ' aria-current="page"' : "") + ">" + n[1] + "</a>";
        }).join("") + "</nav></div>";
    body.insertBefore(head, body.firstChild);
    var menu = head.querySelector(".menu-btn");
    function setMenu(open) {
        head.classList.toggle("open", open);
        menu.setAttribute("aria-expanded", String(open));
        menu.textContent = open ? "Close" : "Menu";
        document.documentElement.style.overflow = open ? "hidden" : "";
    }
    menu.addEventListener("click", function () { setMenu(!head.classList.contains("open")); });
    document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") setMenu(false); });

    /* Reading pages end with the install command. The playground and demos are apps, and fill the window. */
    var INSTALL = "curl -fsSL https://raw.githubusercontent.com/tork-lang/tork/main/scripts/install.sh | sh";
    if (!doc && (active === "features" || active === "home")) {
        var end = document.createElement("section");
        end.className = "end";
        end.innerHTML = '<span class="gear" aria-hidden="true"></span><div class="wrap end-in"><h2>Install it. Run it.</h2>' +
            '<div class="cmd"><code>' + esc(INSTALL) + '</code><button type="button">Copy</button></div>' +
            '<div class="btns"><a class="btn" href="' + docsUrl("start/first-program") + '">Write your first program</a>' +
            '<a class="btn btn-ghost" href="' + docsUrl("start/install") + '">Windows and other ways to install</a></div></div>';
        end.querySelector("button").addEventListener("click", function () { window.TorkCopy(this, INSTALL); });
        body.appendChild(end);
    }
    if (active !== "playground" && active !== "404") {
        var foot = document.createElement("footer");
        foot.className = "site-foot";
        foot.innerHTML = '<div class="wrap"><span>Tork ' + window.TORK_VERSION + ", Apache License 2.0. © 2026 Erick Jung</span><nav aria-label=\"Project\">" + [
            [GH + "/releases", "Releases"], [GH + "/issues", "Issues"],
            [root + "features/vscode.html", "VS Code"], [GH + "/blob/main/skills/tork/SKILL.md", "SKILL.md"], [root + "llms.txt", "llms.txt"]
        ].map(function (n) { return '<a href="' + n[0] + '">' + n[1] + "</a>"; }).join("") + "</nav></div>";
        body.appendChild(foot);
    }

    /* ---- Docs: sidebar, breadcrumbs, outline, previous/next ---- */
    var flat = [];
    window.TORK_DOCS.forEach(function (sec) {
        (sec.groups || [{ title: null, pages: sec.pages }]).forEach(function (g) {
            g.pages.forEach(function (p) { if (hasPage(pageVersion, p[0])) flat.push({ path: p[0], title: p[1], keywords: p[2] || "", section: sec.title, group: g.title }); });
        });
    });
    function docHref(path) { return root + "docs/" + pageVersion + "/" + path + ".html"; }
    function slug(text) {
        return text.toLowerCase().replace(/[^\w\- ]/g, "").trim().replace(/\s+/g, "-");
    }

    var article = document.querySelector(".docs .prose");
    if (doc && article) {
        var at = -1;
        flat.forEach(function (p, i) { if (p.path === doc) at = i; });
        var cur = flat[at] || { section: "", title: document.title };

        var side = document.createElement("aside");
        side.className = "docs-side";
        side.setAttribute("aria-label", "Documentation");
        var html = versionMenu() +
            '<div class="docs-search">' +
            '<svg class="docs-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
            '<input type="search" placeholder="Filter docs…" aria-label="Filter documentation pages" autocomplete="off">' +
            '<span class="docs-search-kbd" aria-hidden="true">/</span>' +
            "</div>" +
            '<div class="docs-search-results" role="region" aria-label="Search results" hidden></div>' +
            '<button class="side-toggle" type="button">Browse the docs</button><div class="side-scroll">';
        window.TORK_DOCS.forEach(function (sec) {
            var open = sec.title === cur.section || sec.title === "Getting started";
            if (!flat.some(function (p) { return p.section === sec.title; })) return;
            html += "<details" + (open ? " open" : "") + "><summary>" + esc(sec.title) + "</summary>";
            (sec.groups || [{ title: null, pages: sec.pages }]).forEach(function (g) {
                if (g.title) html += '<div class="side-group">' + esc(g.title) + "</div>";
                html += "<ul>";
                g.pages.forEach(function (p) {
                    if (!hasPage(pageVersion, p[0])) return;
                    var on = p[0] === doc ? ' class="on" aria-current="page"' : "";
                    html += '<li><a href="' + docHref(p[0]) + '"' + on + ">" + esc(p[1]) + "</a></li>";
                });
                html += "</ul>";
            });
            html += "</details>";
        });
        html += "</div>";
        side.innerHTML = html;
        bindVersion(side.querySelector(".ver-menu"));
        var searchInput = side.querySelector(".docs-search input");
        var searchRes = side.querySelector(".docs-search-results");
        if (searchInput && searchRes) {
            function runSearch() {
                var q = searchInput.value.trim().toLowerCase();
                if (!q) { searchRes.hidden = true; searchRes.innerHTML = ""; return; }
                var terms = q.split(/\s+/);
                var matches = flat.filter(function (p) {
                    var hay = (p.title + " " + p.section + " " + (p.group || "") + " " + p.keywords).toLowerCase();
                    for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
                    return true;
                }).slice(0, 12);
                searchRes.hidden = false;
                if (!matches.length) {
                    searchRes.innerHTML = '<div class="docs-search-empty">No matching docs for "' + esc(searchInput.value.trim()) + '"</div>';
                } else {
                    searchRes.innerHTML = matches.map(function (m) {
                        var sub = m.group ? m.section + " · " + m.group : m.section;
                        return '<a class="docs-search-hit" href="' + docHref(m.path) + '"><strong>' + esc(m.title) + "</strong><span>" + esc(sub) + "</span></a>";
                    }).join("");
                }
            }
            searchInput.addEventListener("input", runSearch);
            searchInput.addEventListener("keydown", function (ev) {
                if (ev.key === "Escape") {
                    searchInput.value = "";
                    runSearch();
                    searchInput.blur();
                } else if (ev.key === "Enter") {
                    var first = searchRes.querySelector("a.docs-search-hit");
                    if (first) location.href = first.href;
                }
            });
            document.addEventListener("keydown", function (ev) {
                if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
                    var tag = document.activeElement && document.activeElement.tagName;
                    if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
                        ev.preventDefault();
                        side.classList.remove("collapsed");
                        searchInput.focus();
                    }
                }
            });
        }
        article.parentNode.insertBefore(side, article);
        side.classList.add("collapsed");
        side.querySelector(".side-toggle").addEventListener("click", function () { side.classList.toggle("collapsed"); });
        var onLink = side.querySelector("a.on");
        var scroller = side.querySelector(".side-scroll");
        if (onLink && scroller && window.innerWidth > 900) {
            var sb = onLink.getBoundingClientRect(), box = scroller.getBoundingClientRect();
            if (sb.bottom > box.bottom || sb.top < box.top) scroller.scrollTop = sb.top - box.top - box.height / 2;
        }

        var crumbs = document.createElement("nav");
        crumbs.className = "crumbs";
        crumbs.setAttribute("aria-label", "Breadcrumb");
        crumbs.innerHTML = '<a href="' + docHref("index") + '">Docs</a><span>/</span>' +
            (cur.group ? "<span>" + esc(cur.section) + "</span><span>/</span><span>" + esc(cur.group) + "</span>" : "<span>" + esc(cur.section) + "</span>") +
            "<span>/</span><span>" + esc(cur.title) + "</span>";
        article.insertBefore(crumbs, article.firstChild);
        /* Headings get anchors; h2 and h3 make the outline. */
        var outline = [];
        article.querySelectorAll(":scope > h2, :scope > h3, :scope > .under-hood > h2").forEach(function (h) {
            if (!h.id) h.id = slug(h.textContent);
            var a = document.createElement("a");
            a.className = "anchor";
            a.href = "#" + h.id;
            a.setAttribute("aria-label", "Link to this section");
            a.textContent = "#";
            h.appendChild(a);
            outline.push({ id: h.id, text: h.textContent.replace(/#$/, ""), level: h.tagName === "H3" ? 3 : 2 });
        });
        var toc = document.createElement("aside");
        toc.className = "docs-toc";
        var showH3 = outline.filter(function (o) { return o.level === 2; }).length < 4;
        toc.innerHTML = (outline.length ? "<h4>On this page</h4>" + outline.filter(function (o) { return o.level === 2 || showH3; }).map(function (o) {
            return '<a href="#' + o.id + '" class="lv' + o.level + '">' + esc(o.text) + "</a>";
        }).join("") : "");
        article.parentNode.appendChild(toc);

        var pager = document.createElement("nav");
        pager.className = "pager";
        pager.setAttribute("aria-label", "Pages");
        var ph = "";
        if (at > 0) ph += '<a href="' + docHref(flat[at - 1].path) + '"><small>Previous</small>' + esc(flat[at - 1].title) + "</a>";
        if (at >= 0 && at + 1 < flat.length) ph += '<a class="next" href="' + docHref(flat[at + 1].path) + '"><small>Next</small>' + esc(flat[at + 1].title) + "</a>";
        pager.innerHTML = ph;
        article.appendChild(pager);

        if ("IntersectionObserver" in window) {
            var byId = {}, current = null;
            toc.querySelectorAll("a[href^='#']").forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
            var obs = new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    if (en.isIntersecting && byId[en.target.id]) {
                        if (current) current.classList.remove("on");
                        current = byId[en.target.id];
                        current.classList.add("on");
                    }
                });
            }, { rootMargin: "-90px 0px -70% 0px" });
            Object.keys(byId).forEach(function (id) { var h = document.getElementById(id); if (h) obs.observe(h); });
        }
    }

    /* ---- Code blocks ----
       <pre class="code" data-lang="tork" data-title="file.tork" data-run> is a code block; data-run adds an
       inline WebAssembly Run button plus a Playground link. A <pre class="output"> right after one is its output. */
    function share(text) {
        var bytes = new TextEncoder().encode(text), bin = "";
        for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
    var docWorker = null;
    var docWorkerReady = false;
    var docRunJob = null;
    function runTorkInline(src, onDone) {
        if (docRunJob) return;
        docRunJob = { src: src, lines: [], cb: onDone, timer: null };
        function finish(isErr, text, label) {
            var job = docRunJob;
            if (!job) return;
            window.clearTimeout(job.timer);
            docRunJob = null;
            job.cb(isErr, text, label);
        }
        function dispatch() {
            if (!docRunJob || !docWorker) return;
            docRunJob.lines = [];
            docRunJob.timer = window.setTimeout(function () {
                if (docWorker) { docWorker.terminate(); docWorker = null; docWorkerReady = false; }
                finish(true, "Stopped after 3 s (infinite loop guard).", "Timed out");
            }, 3000);
            docWorker.postMessage({ src: docRunJob.src });
        }
        if (!docWorker) {
            try {
                docWorker = new Worker(root + "playground/worker.js?v=13");
            } catch (e) {
                finish(true, "WebAssembly worker unavailable (serve over HTTP to run inline).", "Offline");
                return;
            }
            docWorker.onmessage = function (ev) {
                var m = ev.data;
                if (m.type === "ready") {
                    docWorkerReady = true;
                    dispatch();
                } else if (m.type === "out" && docRunJob) {
                    m.lines.forEach(function (pair) { docRunJob.lines.push(pair); });
                } else if (m.type === "done" && docRunJob) {
                    var errs = docRunJob.lines.filter(function (p) { return p[0] === "err"; }).map(function (p) { return p[1]; });
                    var outs = docRunJob.lines.filter(function (p) { return p[0] === "out"; }).map(function (p) { return p[1]; });
                    if (m.status !== 0 || errs.length) {
                        finish(true, errs.concat(outs).join("\n") || "Error (exit " + m.status + ")", "Error · " + m.ms.toFixed(1) + " ms");
                    } else {
                        finish(false, outs.length ? outs.join("\n") : "(no output)", "Output · ran in " + m.ms.toFixed(1) + " ms (wasm)");
                    }
                }
            };
            docWorker.onerror = function () {
                docWorker = null;
                docWorkerReady = false;
                finish(true, "Could not load playground/tork.wasm.", "Error");
            };
        } else if (docWorkerReady) {
            dispatch();
        }
    }
    document.querySelectorAll("pre.code").forEach(function (pre) {
        var lang = pre.getAttribute("data-lang") || "tork";
        var src = pre.textContent.replace(/^\n/, "").replace(/\s+$/, "");
        var code = document.createElement("code");
        code.innerHTML = lang === "tork" ? HL.tork(src) : lang === "shell" ? HL.shell(src) : esc(src);
        pre.textContent = "";
        pre.appendChild(code);

        var block = document.createElement("div");
        block.className = "codeblock lang-" + lang;
        pre.parentNode.insertBefore(block, pre);
        var bar = document.createElement("div");
        bar.className = "pane-bar";
        var title = pre.getAttribute("data-title") || { tork: "tork", shell: "shell", c: "c", json: "json", text: "" }[lang] || lang;
        bar.innerHTML = '<span class="name">' + esc(title) + '</span><span class="actions"></span>';
        var actions = bar.querySelector(".actions");
        var runBtn = null;
        if (pre.hasAttribute("data-run")) {
            runBtn = document.createElement("button");
            runBtn.type = "button";
            runBtn.className = "go";
            runBtn.textContent = "Run";
            actions.appendChild(runBtn);

            var pg = document.createElement("a");
            pg.className = "act";
            pg.href = root + "playground.html#code=" + share(src + "\n");
            pg.textContent = "Playground";
            actions.appendChild(pg);
        }
        var copy = document.createElement("button");
        copy.type = "button";
        copy.textContent = "Copy";
        copy.addEventListener("click", function () {
            navigator.clipboard.writeText(src).then(function () {
                copy.textContent = "Copied";
                setTimeout(function () { copy.textContent = "Copy"; }, 1400);
            });
        });
        actions.appendChild(copy);
        block.appendChild(bar);
        block.appendChild(pre);
        var outPre = null;
        var next = block.nextElementSibling;
        if (next && next.tagName === "PRE" && next.classList.contains("output")) {
            outPre = next;
            block.appendChild(outPre);
        }
        if (runBtn) {
            runBtn.addEventListener("click", function () {
                runBtn.disabled = true;
                runBtn.textContent = "Running…";
                runTorkInline(src, function (isErr, text, label) {
                    runBtn.disabled = false;
                    runBtn.textContent = "Run";
                    if (!outPre) {
                        outPre = document.createElement("pre");
                        outPre.className = "output";
                        block.appendChild(outPre);
                    }
                    outPre.className = "output " + (isErr ? "is-err" : "is-live");
                    outPre.setAttribute("data-label", label);
                    outPre.textContent = text;
                });
            });
        }
    });
    document.querySelectorAll("code.language-tork").forEach(function (c) { c.innerHTML = HL.tork(c.textContent); });
})();
