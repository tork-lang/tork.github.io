/* The site's shared parts, built from js/nav.js: header, footer, and on docs pages the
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

    function docVersions() {
        return window.TORK_VERSIONS || [{ version: window.TORK_VERSION, root: null }];
    }
    function docVersion(name) {
        var list = docVersions();
        for (var i = 0; i < list.length; i++) if (list[i].version === name) return list[i];
        return null;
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
            if (chosen && chosen.version !== window.TORK_VERSION) location.replace(docVersionUrl(chosen, doc));
        } catch (e) { /* storage blocked: the menu still switches this visit */ }
    }

    function icon(path) {
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + "</svg>";
    }
    function link(href, text, key) {
        var on = key && key === active ? ' class="active" aria-current="page"' : "";
        return '<a href="' + href + '"' + on + ">" + text + "</a>";
    }
    /* One choice for every docs page, remembered in localStorage. */
    function versionMenu() {
        var current = window.TORK_VERSION || "";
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
                if (!v || v.version === window.TORK_VERSION) { verClose(); return; }
                location.href = docVersionUrl(v, doc);
            });
        });
        document.addEventListener("click", function (ev) { if (!ver.contains(ev.target)) verClose(); });
        document.addEventListener("keydown", function (ev) { if (ev.key === "Escape") verClose(); });
    }

    /* ---- Header and footer ---- */
    if (doc) active = "docs";
    var subnav = body.getAttribute("data-subnav") || "";
    var FEATURES = [
        { href: "features/index.html",     title: "Language & Runtime",    short: "Language",      tag: "Disasm", desc: "Swift-like syntax compiled to zero-cost primitives",         key: "lang" },
        { href: "features/agents.html",    title: "For Coding Agents",     short: "Coding Agents", tag: "Lab",    desc: "Contracts, effects, JSON checker, explain & SKILL.md",       key: "agents" },
        { href: "features/security.html",  title: "Security & Hardening",  short: "Security",      tag: "Lab",    desc: "Interactive bytecode lab: strip, mangle, profiles & ChaCha20", key: "security" },
        { href: "features/embedding.html", title: "Embedding & Footprint", short: "Embedding",     tag: "Lab",    desc: "Two-file C99 amalgamation, build configurator & C hosts",   key: "embedding" },
        { href: "features/vscode.html",    title: "VS Code Extension",     short: "VS Code",       tag: "IDE",    desc: "LSP, DAP debugger, inline eval & Test Explorer",            key: "vscode" },
        { href: "features/plugins.html",   title: "Plugins & Tooling",     short: "Plugins",       tag: "8+ CLI", desc: "AI agent skill, 8 built-in batteries, protocols & CLI",      key: "plugins" }
    ];
    var featItems = FEATURES.map(function (f) {
        var cur = active === "features" && subnav === f.key ? ' class="nav-drop-item is-current" aria-current="page"' : ' class="nav-drop-item"';
        return '<a href="' + root + f.href + '"' + cur + '>' +
            '<strong>' + esc(f.title) + '<em class="nav-drop-tag">' + esc(f.tag) + '</em></strong>' +
            '<span>' + esc(f.desc) + '</span></a>';
    }).join("");
    var featActive = active === "features" ? " active" : "";
    var docsActive = active === "docs" ? ' class="head-docs active" aria-current="page"' : ' class="head-docs"';

    var head = document.createElement("header");
    head.className = "site-head";
    head.innerHTML =
        '<div class="wrap head-in">' +
        '<a class="brand" href="' + root + 'index.html" aria-label="Tork home"><img src="' + root + 'img/gear.png" alt="" width="40" height="40">tork</a>' +
        '<nav class="nav-links" aria-label="Main">' +
        '<div class="nav-drop">' +
        '<button type="button" class="nav-drop-btn' + featActive + '" aria-haspopup="true" aria-expanded="false">' +
        'Features' + icon('<path d="m6 9 6 6 6-6"/>') + '</button>' +
        '<div class="nav-drop-menu" hidden>' + featItems + '</div></div>' +
        link(root + "playground.html", "Playground", "playground") +
        link(root + "demo.html", "Demos", "demo") +
        "</nav>" +
        '<div class="head-tools">' +
        '<a href="' + docsUrl("index") + '"' + docsActive + '>Docs</a>' +
        '<span class="head-sep" aria-hidden="true"></span>' +
        '<a class="head-github" href="' + GH + '" aria-label="Tork on GitHub" title="Tork on GitHub">' +
        // Unmodified GitHub_Invertocat_Black.svg from https://brand.github.com/GitHub_Logos.zip.
        '<img src="' + root + 'img/github.svg" alt="" width="24" height="24"></a>' +
        '<button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false">' + icon('<path d="M4 6h16M4 12h16M4 18h16"/>') + "</button>" +
        "</div></div>";
    body.insertBefore(head, body.firstChild);

    if (active === "features") {
        var subBar = document.createElement("nav");
        subBar.className = "feat-subnav";
        subBar.setAttribute("aria-label", "Features sections");
        subBar.innerHTML = '<div class="wrap feat-subnav-in">' + FEATURES.map(function (f) {
            var on = subnav === f.key ? ' class="active" aria-current="page"' : "";
            return '<a href="' + root + f.href + '"' + on + ">" + esc(f.short || f.title) + "</a>";
        }).join("") + "</div>";
        head.parentNode.insertBefore(subBar, head.nextSibling);
    }

    var footFeat = FEATURES.map(function (f) {
        return "<li>" + link(root + f.href, esc(f.title)) + "</li>";
    }).join("");
    var foot = document.createElement("footer");
    foot.className = "site-foot";
    foot.innerHTML =
        '<div class="wrap"><div class="foot-grid">' +
        '<div><a class="brand" href="' + root + 'index.html"><img src="' + root + 'img/gear-white.png" alt="" width="32" height="32">tork</a>' +
        "<p>Small to embed. Fast to run.<br>Swift-like syntax and a Lua-inspired core for games, tools, and embedded scripting.</p></div>" +
        "<div><h4>Features</h4><ul>" + footFeat + "</ul></div>" +
        "<div><h4>Explore</h4><ul>" +
        "<li>" + link(root + "playground.html", "Playground") + "</li>" +
        "<li>" + link(root + "demo.html", "Demos") + "</li>" +
        "<li>" + link(docsUrl("index"), "Documentation") + "</li>" +
        "<li>" + link(docsUrl("start/tour"), "A tour of Tork") + "</li>" +
        "<li>" + link(docsUrl("library/index"), "Standard library") + "</li></ul></div>" +
        "<div><h4>Project</h4><ul>" +
        "<li>" + link(GH, "GitHub") + "</li>" +
        "<li>" + link(GH + "/releases", "Releases") + "</li>" +
        "<li>" + link(GH + "/blob/main/skills/tork/SKILL.md", "Agent SKILL.md") + "</li>" +
        "<li>" + link(root + "llms.txt", "llms.txt") + "</li>" +
        "<li>" + link(GH + "/issues", "Issues") + "</li>" +
        "<li>" + link(GH + "/blob/main/docs/contributing.md", "Contributing") + "</li></ul></div>" +
        '</div><div class="foot-note"><span>Tork ' + window.TORK_VERSION + " · Apache License 2.0</span><span>Copyright © 2026 Erick Jung</span></div></div>";
    body.appendChild(foot);

    function onScroll() { head.classList.toggle("scrolled", window.scrollY > 4); }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    var menu = head.querySelector(".menu-btn");
    menu.addEventListener("click", function () {
        var open = head.classList.toggle("open");
        menu.setAttribute("aria-expanded", String(open));
    });
    var drop = head.querySelector(".nav-drop");
    var dropBtn = head.querySelector(".nav-drop-btn");
    var dropMenu = head.querySelector(".nav-drop-menu");
    if (drop && dropBtn && dropMenu) {
        function setDrop(open) {
            drop.classList.toggle("open", open);
            dropMenu.hidden = !open;
            dropBtn.setAttribute("aria-expanded", String(open));
        }
        dropBtn.addEventListener("click", function (ev) {
            ev.stopPropagation();
            setDrop(dropMenu.hidden);
        });
        document.addEventListener("click", function (ev) {
            if (!drop.contains(ev.target)) setDrop(false);
        });
        document.addEventListener("keydown", function (ev) {
            if (ev.key === "Escape") setDrop(false);
        });
    }

    /* ---- Docs: sidebar, breadcrumbs, outline, previous/next ---- */
    var flat = [];
    window.TORK_DOCS.forEach(function (sec) {
        (sec.groups || [{ title: null, pages: sec.pages }]).forEach(function (g) {
            g.pages.forEach(function (p) { flat.push({ path: p[0], title: p[1], keywords: p[2] || "", section: sec.title, group: g.title }); });
        });
    });
    function docHref(path) { return root + "docs/" + window.TORK_VERSION + "/" + path + ".html"; }
    function slug(text) {
        return text.toLowerCase().replace(/[^\w\- ]/g, "").trim().replace(/\s+/g, "-");
    }

    var article = document.querySelector(".docs .prose");
    if (doc && article) {
        var here = -1;
        flat.forEach(function (p, i) { if (p.path === doc) here = i; });
        var cur = flat[here] || { section: "", title: document.title };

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
            '<button class="side-toggle" type="button">Browse the docs ▾</button><div class="side-scroll">';
        window.TORK_DOCS.forEach(function (sec) {
            var open = sec.title === cur.section || sec.title === "Getting started";
            html += "<details" + (open ? " open" : "") + "><summary>" + esc(sec.title) + "</summary>";
            (sec.groups || [{ title: null, pages: sec.pages }]).forEach(function (g) {
                if (g.title) html += '<div class="side-group">' + esc(g.title) + "</div>";
                html += "<ul>";
                g.pages.forEach(function (p) {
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
        var h1 = article.querySelector(":scope > h1");
        if (h1 && cur.section) {
            var eb = document.createElement("p");
            eb.className = "doc-eyebrow";
            eb.textContent = cur.group ? cur.section + " · " + cur.group : cur.section;
            h1.parentNode.insertBefore(eb, h1);
        }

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
        }).join("") : "") + '<img class="mascot" src="' + root + 'img/reading.webp" alt="" width="200" loading="lazy">';
        article.parentNode.appendChild(toc);

        var pager = document.createElement("nav");
        pager.className = "pager";
        pager.setAttribute("aria-label", "Pages");
        var ph = "";
        if (here > 0) ph += '<a href="' + docHref(flat[here - 1].path) + '"><small>Previous</small>' + esc(flat[here - 1].title) + "</a>";
        if (here >= 0 && here + 1 < flat.length) ph += '<a class="next" href="' + docHref(flat[here + 1].path) + '"><small>Next</small>' + esc(flat[here + 1].title) + "</a>";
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
        bar.className = "code-bar";
        var title = pre.getAttribute("data-title") || { tork: "tork", shell: "shell", c: "c", json: "json", text: "" }[lang] || lang;
        bar.innerHTML = '<span class="name">' + esc(title) + '</span><span class="actions"></span>';
        var actions = bar.querySelector(".actions");
        var runBtn = null;
        if (pre.hasAttribute("data-run")) {
            runBtn = document.createElement("button");
            runBtn.type = "button";
            runBtn.className = "copy-btn run-inline-btn";
            runBtn.textContent = "▶ Run";
            actions.appendChild(runBtn);

            var pg = document.createElement("a");
            pg.className = "copy-btn run-btn";
            pg.href = root + "playground.html#code=" + share(src + "\n");
            pg.textContent = "Playground ↗";
            actions.appendChild(pg);
        }
        var copy = document.createElement("button");
        copy.type = "button";
        copy.className = "copy-btn";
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
                    runBtn.textContent = "▶ Run";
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
