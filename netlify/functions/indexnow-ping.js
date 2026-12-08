// Netlify Function — pings IndexNow (Bing/Yandex) with every URL from the
// live sitemap.xml. Unlike a build plugin, this works with manual/drag-and-drop
// deploys too, because it's triggered by a dashboard "Deploy succeeded"
// outgoing webhook calling this function's own URL — not by the build process.
//
// Function URL once deployed: https://airportsplittransfer.com/.netlify/functions/indexnow-ping
//
// One-time setup (Netlify dashboard):
//   Site configuration → Build & deploy → Deploy notifications
//   → Add notification → Outgoing webhook → Event: "Deploy succeeded"
//   → URL: https://airportsplittransfer.com/.netlify/functions/indexnow-ping
//   → JWS secret token: the same value as the INDEXNOW_WEBHOOK_SECRET environment variable (see
//     checkWebhook below). Without that variable, or without the matching signature, the function answers 404.

const https = require("https");
const crypto = require("crypto");

const INDEXNOW_KEY = "840168ad3eb0472faa193afc60e9de24";
const HOST = "airportsplittransfer.com";

function getText(hostname, pathName) {
  return new Promise((resolve, reject) => {
    https
      .get({ hostname, path: pathName, timeout: 10000 }, (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve({ statusCode: res.statusCode, body: data }));
      })
      .on("error", reject)
      .on("timeout", function () {
        this.destroy(new Error("Request to " + hostname + pathName + " timed out"));
      });
  });
}

function postJSON(hostname, pathName, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = https.request(
      {
        hostname,
        path: pathName,
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Length": Buffer.byteLength(data),
        },
        timeout: 10000,
      },
      (res) => {
        let chunks = "";
        res.on("data", (c) => (chunks += c));
        res.on("end", () => resolve({ statusCode: res.statusCode, body: chunks }));
      }
    );
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("IndexNow request timed out")));
    req.write(data);
    req.end();
  });
}

// Access control. Netlify's "Deploy succeeded" outgoing webhook is a POST that carries a JWS in the header
// X-Webhook-Signature when a "JWS secret token" is set for it: HS256, signed with that secret, payload holds
// iss="netlify" and sha256 = hex SHA-256 of the request body. https://docs.netlify.com/deploy/deploy-notifications/
// The secret must also be in the Netlify environment as INDEXNOW_WEBHOOK_SECRET. The check fails closed: without
// that variable (missing, empty or blank) nothing is accepted, and neither is anything that is not a POST, has no
// well-formed three-part token, names another algorithm than HS256, carries a wrong signature or issuer, or whose
// SHA-256 does not match the body. Every refusal is the same 404 to the caller. The log only gets one fixed reason
// word, never the secret, the signature, the header or the body.
function checkWebhook(event) {
  const secret = process.env.INDEXNOW_WEBHOOK_SECRET;
  if (typeof secret !== "string" || secret.trim() === "") return "secret-not-configured";
  if (!event || String(event.httpMethod || "").toUpperCase() !== "POST") return "not-post";
  const headers = event.headers || {};
  const key = Object.keys(headers).find((k) => k.toLowerCase() === "x-webhook-signature");
  const parts = String((key && headers[key]) || "").split(".");
  if (parts.length !== 3 || parts.some((x) => x === "")) return "signature-malformed";
  const [h, c, s] = parts;
  let header;
  let claims;
  try {
    header = JSON.parse(Buffer.from(h, "base64url").toString("utf8"));
    claims = JSON.parse(Buffer.from(c, "base64url").toString("utf8"));
  } catch (err) {
    return "signature-malformed";
  }
  if (!header || header.alg !== "HS256") return "algorithm";
  const expected = crypto.createHmac("sha256", secret).update(`${h}.${c}`).digest("base64url");
  if (s.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected))) return "signature-mismatch";
  const body = Buffer.from(event.body || "", event.isBase64Encoded ? "base64" : "utf8");
  if (!claims || claims.iss !== "netlify" || claims.sha256 !== crypto.createHash("sha256").update(body).digest("hex")) return "claims-mismatch";
  return null;
}

exports.handler = async (event) => {
  const refused = checkWebhook(event);
  if (refused) {
    console.log("[indexnow-ping] Refused:", refused);
    return { statusCode: 404, body: "Not found" };
  }
  try {
    // Fetch the live sitemap rather than reading from disk — Netlify Functions
    // don't have access to the published site's static files by default, but
    // this also has the advantage of always pinging what's actually live.
    const sitemapRes = await getText(HOST, "/sitemap.xml");
    if (sitemapRes.statusCode !== 200) {
      return {
        statusCode: 200,
        body: `sitemap.xml returned ${sitemapRes.statusCode} — skipped ping.`,
      };
    }

    const urls = [...sitemapRes.body.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    if (urls.length === 0) {
      return { statusCode: 200, body: "No URLs found in sitemap.xml — skipped ping." };
    }

    const payload = {
      host: HOST,
      key: INDEXNOW_KEY,
      keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    };

    const result = await postJSON("api.indexnow.org", "/indexnow", payload);
    const message = `Pinged IndexNow with ${urls.length} URLs — status ${result.statusCode}`;
    console.log("[indexnow-ping]", message);
    return { statusCode: 200, body: message };
  } catch (err) {
    console.log("[indexnow-ping] Failed:", err.message);
    // Always return 200 — this must never look like a failure to whatever
    // triggered it (the Netlify deploy-notification webhook).
    return { statusCode: 200, body: "Skipped due to an error: " + err.message };
  }
};
