"""Stamp every stylesheet and script URL with a hash of the file's content.

    python3 tools/stamp_assets.py

css/style.css and js/*.js are not fingerprinted by the host, and a CDN or the
browser can keep serving an old copy after a deploy (the HTML is new, the CSS
is old). Giving each URL ?v=<hash of the file> makes the URL change exactly
when the file changes, so a deploy can never run new HTML against old CSS/JS.
Safe to run any number of times. netlify.toml runs it at the start of every
build, and it is also run before committing.

It also fills the critical-CSS block of the six homepages: everything between
<!--critical-css--> and <!--/critical-css--> in <head> is replaced by the small script that
flags "js" / "css-ready" on <html> plus the <style> built from tools/critical-home.css
(generated from css/style.css, css/home.css and css/hero-v2.css by tools/make_critical_css.py).
The full stylesheets load without blocking the first paint (media="print" + onload, with a
<noscript> fallback); see the comments in tools/make_critical_css.py.
"""
import glob, hashlib, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = ("tools/", "content-pipeline/", "marketing/", "email-templates/", "node_modules/", ".git/")


HOMEPAGES = ["index.html"] + [f"{l}/index.html" for l in ("de", "sv", "no", "hr", "it")]
CRIT_BLOCK = re.compile(r"<!--critical-css-->.*?<!--/critical-css-->", re.S)
# Flags <html class="js"> at once (the gate and the skeleton in the critical CSS only apply with JavaScript) and
# "css-ready" when the 3 full stylesheets have loaded; a timer sets it anyway after 3.5 s so nothing stays hidden.
HEAD_JS = ("(function(d){d.className+=' js';var n=3,t=setTimeout(r,3500);function r(){clearTimeout(t);"
           "if(d.className.indexOf('css-ready')<0)d.className+=' css-ready'}"
           "window.__cl=function(l){l.media='all';if(--n<1)r()}})(document.documentElement)")


def critical_block():
    path = "tools/critical-home.css"
    if not os.path.exists(path):
        print(f"warning: {path} is missing: run python3 tools/make_critical_css.py", file=sys.stderr)
        return None
    raw = open(path, encoding="utf-8").read()
    first, _, css = raw.partition("\n")
    sys.path.insert(0, os.path.join(ROOT, "tools"))
    import make_critical_css
    if f"src:{make_critical_css.source_hash()}" not in first:
        print("warning: tools/critical-home.css is older than css/style.css, css/home.css, css/hero-v2.css "
              "or its generator: run python3 tools/make_critical_css.py", file=sys.stderr)
    return f"<!--critical-css--><script>{HEAD_JS}</script><style>{css.strip()}</style><!--/critical-css-->"


def digest(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()[:10]


def main():
    os.chdir(ROOT)
    hashes = {"css/style.css": digest("css/style.css")}
    for extra in ("css/home.css", "css/hero-v2.css"):
        if os.path.exists(extra):
            hashes[extra] = digest(extra)
    for p in glob.glob("js/*.js"):
        hashes[p.replace(os.sep, "/")] = digest(p)
    pat = re.compile(r'((?:href|src)=")((?:\.\./)*)((?:css/style\.css|css/home\.css|css/hero-v2\.css|js/[A-Za-z0-9_.-]+\.js))(\?v=[^"]*)?(")')

    def sub(m):
        h = hashes.get(m.group(3))
        if not h:
            return m.group(0)
        return f"{m.group(1)}{m.group(2)}{m.group(3)}?v={h}{m.group(5)}"

    block = critical_block()
    changed = total = 0
    for p in glob.glob("**/*.html", recursive=True):
        if p.startswith(SKIP):
            continue
        s = open(p, encoding="utf-8").read()
        s2 = pat.sub(sub, s)
        if block and p in HOMEPAGES and CRIT_BLOCK.search(s2):
            s2 = CRIT_BLOCK.sub(lambda m: block, s2, count=1)
        total += 1
        if s2 != s:
            open(p, "w", encoding="utf-8").write(s2)
            changed += 1
    print(f"stamped {changed} of {total} pages ({len(hashes)} assets)")


if __name__ == "__main__":
    sys.exit(main())
