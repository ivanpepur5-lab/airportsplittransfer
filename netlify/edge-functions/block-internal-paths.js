// Netlify Edge Function: answers 404 for the project's internal files and folders,
// whatever capital letters or encoding the visitor uses in the address.
//
// Why it exists: Netlify serves static files without regard to upper/lower case
// (/Tools/check_prices.py works), but the rules in _redirects match case-sensitively,
// so a rule for /tools/* does not catch /Tools/*, /TOOLS/*, /%54ools/ or /tools%2f...
// The build (netlify.toml) removes these files from the published copy; this function is
// the second layer, and the only one for netlify/ itself, which Netlify needs for the
// functions and edge functions and so cannot be removed from the build.
//
// Edge functions run before redirects and before static files, and a function that
// returns a Response ends the request chain. Requests that are not for an internal name
// return nothing and carry on unchanged. The addresses of the Netlify Functions
// (/.netlify/functions/...) begin with ".netlify", which is not in the list.

const INTERNAL = new Set([
  "claude.md",
  "content-pipeline",
  "marketing",
  "tools",
  "netlify",
  "email-templates",
  "skills-lock.json",
  "indexnow-ping.sh",
  ".claude",
  ".agents",
]);

// "/%54ools//./x/../Tools/a" -> ["tools", "tools", "a"]; decoded up to 5 times so that
// double encoding (%2554ools) is also seen through, then dot segments and empty
// segments are resolved the way a file system would.
function segmentsOf(pathname) {
  let p = pathname;
  for (let i = 0; i < 5; i++) {
    const next = p.replace(/%([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    if (next === p) break;
    p = next;
  }
  const out = [];
  for (const raw of p.replace(/\\/g, "/").split("/")) {
    const name = raw.split(";")[0]; // ";x=1" path parameters are not part of the name
    if (name === "" || name === ".") continue;
    if (name === "..") {
      out.pop();
      continue;
    }
    out.push(name.replace(/[. ]+$/, "").toLowerCase()); // trailing dots and spaces are not part of the name
  }
  return out;
}

export default async (request) => {
  const segments = segmentsOf(new URL(request.url).pathname);
  if (segments.length > 0 && INTERNAL.has(segments[0])) {
    return new Response("Not Found", {
      status: 404,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
        "x-robots-tag": "noindex, nofollow",
      },
    });
  }
  // nothing returned: the request continues to the next function, the redirects and the files
};

export const config = { path: "/*" };
