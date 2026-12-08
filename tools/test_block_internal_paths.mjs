// Tests netlify/edge-functions/block-internal-paths.js: every spelling of an internal path answers 404,
// everything else (pages, assets, /.netlify/functions/...) is passed on untouched.
//   node tools/test_block_internal_paths.mjs
import fn from "../netlify/edge-functions/block-internal-paths.js";

const BLOCK = [
  "/claude.md", "/Claude.md", "/CLAUDE.MD", "/cLaUdE.Md", "/%43laude.md", "/%2543laude.md",
  "/content-pipeline", "/content-pipeline/", "/Content-Pipeline/README.md", "/CONTENT-PIPELINE/x", "/Content-Pipeline%2fREADME.md",
  "/marketing/photo-sources.md", "/Marketing/", "/MARKETING/PHOTO-SOURCES.MD",
  "/tools/check_prices.py", "/Tools/check_prices.py", "/TOOLS/", "/%54ools/check_prices.py", "/tools%2fcheck_prices.py", "/Tools//check_prices.py",
  "/Tools/./check_prices.py", "/x/../Tools/check_prices.py", "/x/%2e%2e/Tools/check_prices.py", "//Tools/check_prices.py", "/Tools./check_prices.py", "/Tools;x=1/check_prices.py",
  "/netlify", "/netlify/", "/Netlify/", "/NETLIFY/FUNCTIONS/README.MD", "/Netlify/Functions/submission-created.js", "/%4eetlify/functions/README.md",
  "/netlify%2ffunctions/lib/booking.js", "/Netlify/Edge-Functions/geo-consent.js", "/Netlify/functions/README.md?v=1",
  "/email-templates/README.md", "/Email-Templates/", "/EMAIL-TEMPLATES/README.MD",
  "/skills-lock.json", "/Skills-Lock.json", "/SKILLS-LOCK.JSON", "/indexnow-ping.sh", "/Indexnow-Ping.sh", "/INDEXNOW-PING.SH",
  "/.claude/skills/x", "/.Claude/skills/x", "/.agents/skills/x", "/.AGENTS/skills/x",
];
const PASS = [
  "/", "/index.html", "/hr/", "/de/index.html", "/about", "/fleet", "/destinations/dubrovnik", "/blog/flight-delay-guide",
  "/js/pricing.js", "/css/style.css", "/partials/booking-widget.html", "/assets/img/x.jpg", "/robots.txt", "/sitemap.xml", "/llms.txt",
  "/840168ad3eb0472faa193afc60e9de24.txt", "/.netlify/functions/submission-created", "/.netlify/functions/booking-email-status?token=x",
  "/.Netlify/functions/x", "/toolset", "/tools-and-more.html", "/marketing-tips", "/netlifyx", "/claude.md.html", "/blog/tools/x", "/hr/tools/x",
];

let failed = 0;
for (const [list, want] of [[BLOCK, 404], [PASS, "pass"]]) {
  for (const p of list) {
    const r = await fn(new Request("https://airportsplittransfer.com" + p));
    const got = r instanceof Response ? r.status : "pass";
    const ok = got === want;
    if (!ok) failed++;
    console.log(`${ok ? "ok  " : "FAIL"} expected ${want}  actual ${got}  ${p}`);
  }
}
console.log(failed ? `${failed} FAILED` : `all ${BLOCK.length + PASS.length} paths as expected`);
process.exit(failed ? 1 : 0);
