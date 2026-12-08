#!/usr/bin/env python3
"""Generate tools/critical-home.css: the CSS the homepage needs for its first paint.

The homepages (index.html and de|sv|no|hr|it/index.html) inline this file in <head> and load css/style.css,
css/home.css and css/hero-v2.css without blocking the first paint (see tools/stamp_assets.py, which does the
inlining and runs in the Netlify build). Nothing here is written by hand: the rules are taken, in their
original order, from those three files, so the cascade is the same as when they load.

  python3 tools/make_critical_css.py          rewrite tools/critical-home.css
  python3 tools/make_critical_css.py --check  exit 1 if it is out of date

Which rules: the ones whose selector matches an element inside <header>, .hv (photo and booking form),
.hv-intro (H1, rating, intro) or .hf-strip, or <html>/<body> themselves, in any state except :hover/:focus/
:active. Everything else on the page is hidden (display:none) until the full stylesheets have loaded, so no
unstyled content is ever visible (the rule for that is appended below).

Needs Playwright (development machine only; the Netlify build only inlines the generated file):
  python3 tools/make_critical_css.py
Run it again after changing css/style.css, css/home.css or css/hero-v2.css; tools/stamp_assets.py warns when
the file is stale."""
import hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SOURCES = ["css/style.css", "css/home.css", "css/hero-v2.css"]
OUT = "tools/critical-home.css"
ZONE = "header, .hv, .hv-intro, .hf-strip"
# Inside the zone but not needed for the first paint: hidden until the full stylesheets have loaded
HIDDEN_AT_FIRST = ".mobile-nav, .lang-dropdown-menu"
# Everything not styled above stays hidden until the stylesheets are in (class set in <head>, see stamp_assets.py)
GATE = (
    "html.js:not(.css-ready) body>:not(header):not(main),"
    "html.js:not(.css-ready) main>:not(.hv):not(.hv-intro):not(.hf-strip),"
    "html.js:not(.css-ready) .mobile-nav,html.js:not(.css-ready) .lang-dropdown-menu,"
    "html.js:not(.css-ready) #booking-widget-mount>*{display:none}"
)


def source_hash():
    h = hashlib.sha256()
    for f in SOURCES:
        h.update(open(f, "rb").read())
    h.update(open(__file__, "rb").read())
    return h.hexdigest()[:12]


# ---------- tiny CSS parser: top-level rules and at-rules, with nesting ----------
def strip_comments(css):
    return re.sub(r"/\*.*?\*/", "", css, flags=re.S)


def parse(css):
    """-> list of nodes (prelude, body, children). children is a list of nodes for @media/@supports, else None."""
    css = strip_comments(css)
    nodes, i, n = [], 0, len(css)
    while i < n:
        j = i
        depth_paren = 0
        while j < n and not (css[j] == "{" and depth_paren == 0) and not (css[j] == ";" and depth_paren == 0):
            if css[j] == "(":
                depth_paren += 1
            elif css[j] == ")":
                depth_paren -= 1
            j += 1
        if j >= n:
            break
        prelude = css[i:j].strip()
        if css[j] == ";":
            nodes.append((prelude, None, None))
            i = j + 1
            continue
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == "{":
                depth += 1
            elif css[k] == "}":
                depth -= 1
            k += 1
        body = css[j + 1:k - 1]
        if prelude.startswith(("@media", "@supports")):
            nodes.append((prelude, None, parse(body)))
        else:
            nodes.append((prelude, body, None))
        i = k
    return nodes


def split_selectors(prelude):
    out, depth, cur = [], 0, ""
    for ch in prelude:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            out.append(cur.strip())
            cur = ""
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return out


STATE = re.compile(r":(hover|focus|focus-visible|focus-within|active|visited|checked|disabled|target)\b")
PSEUDO_EL = re.compile(r"::?(before|after|first-line|first-letter|placeholder|selection|-webkit-[\w-]+|-moz-[\w-]+|-ms-[\w-]+|marker|backdrop)\b(\([^)]*\))?")


def match_form(sel):
    """selector as querySelectorAll should see it: pseudo-elements removed; None if it is a state selector"""
    if STATE.search(sel):
        return None
    s = PSEUDO_EL.sub("", sel).strip()
    return s or "*"


# ---------- minify ----------
def minify_decls(body):
    parts, depth, cur = [], 0, ""
    for ch in body:
        if ch in "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == ";" and depth == 0:
            parts.append(cur)
            cur = ""
        else:
            cur += ch
    parts.append(cur)
    out = []
    for d in parts:
        d = d.strip()
        if not d or ":" not in d:
            continue
        prop, val = d.split(":", 1)
        val = re.sub(r"\s+", " ", val.strip())
        val = re.sub(r"\s*,\s*", ",", val)
        out.append(prop.strip() + ":" + val)
    return ";".join(out)


def sel_min(sel):
    sel = re.sub(r"\s+", " ", sel.strip())
    sel = re.sub(r"\s*([>+~])\s*", r"\1", sel)
    return sel


def main():
    check = "--check" in sys.argv
    if check:
        if not os.path.exists(OUT):
            sys.exit(f"{OUT} is missing: run python3 tools/make_critical_css.py")
        head = open(OUT, encoding="utf-8").readline()
        if f"src:{source_hash()}" not in head:
            sys.exit(f"{OUT} is out of date: run python3 tools/make_critical_css.py")
        print("critical CSS is up to date")
        return

    import json, subprocess, tempfile

    nodes = []
    for f in SOURCES:
        nodes += parse(open(f, encoding="utf-8").read())

    # collect every selector once, ask the browser which ones match inside the zone
    selectors = set()

    def collect(ns):
        for prelude, body, children in ns:
            if children is not None:
                collect(children)
            elif body is not None and not prelude.startswith("@"):
                for s in split_selectors(prelude):
                    m = match_form(s)
                    if m:
                        selectors.add(m)
    collect(nodes)

    JS = r"""
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [root, selFile, zone, hidden] = process.argv.slice(1);
const sels = JSON.parse(fs.readFileSync(selFile, 'utf8'));
const types = {'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml'};
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({viewport:{width:390,height:844}});
  await pg.route('https://local.test/**', route => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\//,'') || 'index.html';
    for (const c of [p, p + '.html', path.join(p, 'index.html')]) {
      const f = path.join(root, c);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({status:200, body:fs.readFileSync(f), headers:{'content-type': types[path.extname(f)] || 'application/octet-stream'}});
    }
    route.fulfill({status:404, body:''});
  });
  // the booking form is inserted by JavaScript after the first paint and is styled by the full stylesheets,
  // so it is left out: its markup is not in the zone while this runs
  await pg.route('**/partials/booking-widget*', route => route.abort());
  await pg.goto('https://local.test/', {waitUntil:'load'});
  const out = await pg.evaluate(([sels, zone, hidden]) => { const o = [];
    // the state of the page while the full stylesheets are still loading: "js" is set, "css-ready" is not. The page
    // has already set css-ready itself by now (the three stylesheets finished loading), so it is taken off again,
    // otherwise every rule written for :not(.css-ready) would be left out of the generated file.
    document.documentElement.classList.add('js'); document.documentElement.classList.remove('css-ready');
    for (const s of sels) { let list; try { list = document.querySelectorAll(s); } catch (e) { continue; }
      for (const el of list) { if (el.closest(hidden)) continue;
        if (el === document.documentElement || el === document.body || el.closest(zone)) { o.push(s); break; } } }
    return o; }, [sels, zone, hidden]);
  console.log(JSON.stringify(out)); await b.close();
})();
"""
    try:
        npm_root = subprocess.check_output(["npm", "root", "-g"], text=True).strip()
    except Exception:
        sys.exit("needs Node.js with Playwright installed globally (npm i -g playwright)")
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as tf:
        json.dump(sorted(selectors), tf)
    env = dict(os.environ, NODE_PATH=npm_root)
    try:
        matched = set(json.loads(subprocess.check_output(["node", "-e", JS, ROOT, tf.name, ZONE, HIDDEN_AT_FIRST], env=env, text=True)))
    finally:
        os.unlink(tf.name)

    used_keyframes = set()

    def build(ns):
        out = []
        for prelude, body, children in ns:
            if children is not None:
                inner = build(children)
                if inner and "print" not in prelude and "(hover" not in prelude:
                    out.append(prelude + "{" + inner + "}")
            elif prelude.startswith("@font-face"):
                if "latin-wght-normal" in body:     # latin only; latin-ext (č ć š ž đ) stays in style.css
                    body = re.sub(r"url\(\.\./assets/", "url(/assets/", body)
                    out.append("@font-face{" + minify_decls(body) + "}")
            elif prelude.startswith("@"):
                continue
            else:
                keep = [s for s in split_selectors(prelude) if (match_form(s) in matched)]
                if keep:
                    d = minify_decls(body)
                    if d:
                        out.append(",".join(sel_min(s) for s in keep) + "{" + d + "}")
                        for m in re.finditer(r"animation(?:-name)?:\s*([\w-]+)", d):
                            used_keyframes.add(m.group(1))
        return "".join(out)

    css = build(nodes)
    # keyframes used by the kept rules
    kf = []
    for prelude, body, children in sum((parse(open(f, encoding="utf-8").read()) for f in SOURCES), []):
        if prelude.startswith("@keyframes") and prelude.split()[1] in used_keyframes:
            kf.append(re.sub(r"\s+", " ", prelude + "{" + body + "}").replace(" {", "{").replace("{ ", "{"))
    css += "".join(kf) + GATE
    open(OUT, "w", encoding="utf-8").write(f"/*src:{source_hash()}*/\n{css}\n")
    import gzip
    print(f"{OUT}: {len(css.encode())} bytes ({len(gzip.compress(css.encode()))} bytes gzip), {len(matched)} selectors matched")


if __name__ == "__main__":
    main()
