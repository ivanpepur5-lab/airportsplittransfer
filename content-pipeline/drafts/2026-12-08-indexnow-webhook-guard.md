# APPLIED LOCALLY, NOT YET PUBLISHED (2026-12-08): guard for `/.netlify/functions/indexnow-ping`

Status: applied to `netlify/functions/indexnow-ping.js` in the working tree (uncommitted, not deployed). Ivan reported on 2026-12-08 that the
Netlify dashboard is set up (one "Deploy succeeded" outgoing webhook, JWS secret token set, same value in `INDEXNOW_WEBHOOK_SECRET`);
Claude cannot see the dashboard, so this is Ivan's statement, not a check. The guard is live only after the next deploy. It fails closed: if `INDEXNOW_WEBHOOK_SECRET` is missing in that deploy, the webhook gets 404.

## What was found

- The function ignores its input. Any request (GET or POST, from anyone) makes it fetch the live `sitemap.xml` and POST every URL to
  `api.indexnow.org`. The IndexNow key is public by design (`/<key>.txt`).
- Callers inside the repository: **none.** No page, script, workflow or scheduled routine calls it. `indexnow-ping.sh` is a manual
  script that posts to `api.indexnow.org` directly and does not use the function. The scheduled tasks on the account (article drafts,
  Google Business Profile posts, partner outreach, the other site's article routine) do not mention it.
- Callers seen in Netlify's request log (only the last 24 hours are kept): one `POST` from an AWS address with no User-Agent, no query
  string, at the time of the deploy (the "Deploy succeeded" webhook), and one `GET` from `curl/8.5.0`, which was a test probe by Claude on
  2026-12-08 (it really did trigger a ping).
- The webhook itself is configured in the Netlify dashboard. It cannot be read from the repository or from the available Netlify tools.

## Change (one file: 42 lines added, 1 changed; fails closed)

The function accepts a request only if all of these hold, otherwise it answers 404 "Not found" and pings nothing:
`INDEXNOW_WEBHOOK_SECRET` is set and not blank; the method is POST; `X-Webhook-Signature` is a three-part token whose header says
`alg: HS256` exactly; the HMAC-SHA256 signature matches; `iss` is `netlify`; the payload's `sha256` equals the SHA-256 of the body.
Without the variable nothing is accepted (it is not an off switch any more), so the variable must exist before the deploy that carries this code.
The log gets one fixed reason word per refusal (`secret-not-configured`, `not-post`, `signature-malformed`, `algorithm`,
`signature-mismatch`, `claims-mismatch`), never the secret, the signature, the headers or the body.
Tested with the network replaced by a recorder (44 scenarios) and through the Netlify CLI's function runtime in a network-less
namespace (12 scenarios, real event shape, no way to reach the internet).

```diff
diff --git a/netlify/functions/indexnow-ping.js b/netlify/functions/indexnow-ping.js
index 49e8843b..dbfb1254 100644
--- a/netlify/functions/indexnow-ping.js
+++ b/netlify/functions/indexnow-ping.js
@@ -9,8 +9,11 @@
 //   Site configuration → Build & deploy → Deploy notifications
 //   → Add notification → Outgoing webhook → Event: "Deploy succeeded"
 //   → URL: https://airportsplittransfer.com/.netlify/functions/indexnow-ping
+//   → JWS secret token: the same value as the INDEXNOW_WEBHOOK_SECRET environment variable (see
+//     checkWebhook below). Without that variable, or without the matching signature, the function answers 404.
 
 const https = require("https");
+const crypto = require("crypto");
 
 const INDEXNOW_KEY = "840168ad3eb0472faa193afc60e9de24";
 const HOST = "airportsplittransfer.com";
@@ -57,7 +60,45 @@ function postJSON(hostname, pathName, body) {
   });
 }
 
-exports.handler = async () => {
+// Access control. Netlify's "Deploy succeeded" outgoing webhook is a POST that carries a JWS in the header
+// X-Webhook-Signature when a "JWS secret token" is set for it: HS256, signed with that secret, payload holds
+// iss="netlify" and sha256 = hex SHA-256 of the request body. https://docs.netlify.com/deploy/deploy-notifications/
+// The secret must also be in the Netlify environment as INDEXNOW_WEBHOOK_SECRET. The check fails closed: without
+// that variable (missing, empty or blank) nothing is accepted, and neither is anything that is not a POST, has no
+// well-formed three-part token, names another algorithm than HS256, carries a wrong signature or issuer, or whose
+// SHA-256 does not match the body. Every refusal is the same 404 to the caller. The log only gets one fixed reason
+// word, never the secret, the signature, the header or the body.
+function checkWebhook(event) {
+  const secret = process.env.INDEXNOW_WEBHOOK_SECRET;
+  if (typeof secret !== "string" || secret.trim() === "") return "secret-not-configured";
+  if (!event || String(event.httpMethod || "").toUpperCase() !== "POST") return "not-post";
+  const headers = event.headers || {};
+  const key = Object.keys(headers).find((k) => k.toLowerCase() === "x-webhook-signature");
+  const parts = String((key && headers[key]) || "").split(".");
+  if (parts.length !== 3 || parts.some((x) => x === "")) return "signature-malformed";
+  const [h, c, s] = parts;
+  let header;
+  let claims;
+  try {
+    header = JSON.parse(Buffer.from(h, "base64url").toString("utf8"));
+    claims = JSON.parse(Buffer.from(c, "base64url").toString("utf8"));
+  } catch (err) {
+    return "signature-malformed";
+  }
+  if (!header || header.alg !== "HS256") return "algorithm";
+  const expected = crypto.createHmac("sha256", secret).update(`${h}.${c}`).digest("base64url");
+  if (s.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return "signature-mismatch";
+  const body = Buffer.from(event.body || "", event.isBase64Encoded ? "base64" : "utf8");
+  if (!claims || claims.iss !== "netlify" || claims.sha256 !== crypto.createHash("sha256").update(body).digest("hex")) return "claims-mismatch";
+  return null;
+}
+
+exports.handler = async (event) => {
+  const refused = checkWebhook(event);
+  if (refused) {
+    console.log("[indexnow-ping] Refused:", refused);
+    return { statusCode: 404, body: "Not found" };
+  }
   try {
     // Fetch the live sitemap rather than reading from disk — Netlify Functions
     // don't have access to the published site's static files by default, but
```

## Checklist (steps 1 to 3 reported done by Ivan; steps 4 to 6 remain)

1. Project configuration, Notifications, Deploy notifications. List every entry. Expected: one **Outgoing webhook**, event
   **Deploy succeeded**, URL exactly `https://airportsplittransfer.com/.netlify/functions/indexnow-ping`. Write down any other entry
   that points at this URL (other events, other URLs). If there is a second caller, tell Claude before anything is applied.
2. Open that webhook and set **JWS secret token** to a new long random value (at least 32 characters). Save.
3. Project configuration, Environment variables: add `INDEXNOW_WEBHOOK_SECRET` with the **same** value (it must exist before the deploy that carries the guard), scope Functions
   (and Builds if the dashboard asks for it), all deploy contexts. Do not put the value in the repository or in chat.
4. Ask Claude to apply the patch, commit and publish (needs "objavi"). The variable takes effect with that deploy.
5. Check after the deploy: the next "Deploy succeeded" call must show status 200 and the log line "Pinged IndexNow with N URLs" in the
   function log; a plain `curl https://airportsplittransfer.com/.netlify/functions/indexnow-ping` must now answer 404 "Not found"
   (do not run it before the patch is live: it would trigger a real ping).
6. Rollback: revert the commit and redeploy (the function is then open again, as before). Deleting the variable does NOT roll back: the function
   would then refuse every request, the webhook included, and IndexNow would simply stop being pinged after deploys (nothing else breaks).
