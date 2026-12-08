// Tests netlify/functions/indexnow-ping.js (the webhook guard) with the network replaced by a recorder:
// NO real IndexNow or sitemap request is made, and the test secret is random and never printed.
//   node tools/test_indexnow_ping.js
const https = require('https'), crypto = require('crypto'), { EventEmitter } = require('events');
let out = [];
https.get = (o, cb) => { out.push('GET ' + o.hostname + o.path); const res = new EventEmitter(); res.statusCode = 200; setImmediate(() => { cb(res); res.emit('data', '<urlset><url><loc>https://airportsplittransfer.com/</loc></url></urlset>'); res.emit('end'); }); return new EventEmitter(); };
https.request = (o, cb) => { const q = new EventEmitter(); q.write = b => out.push('POST ' + o.hostname + o.path + ' urls=' + JSON.parse(b).urlList.length); q.destroy = () => {}; q.end = () => { const res = new EventEmitter(); res.statusCode = 200; setImmediate(() => { cb(res); res.emit('end'); }); }; return q; };
const logs = []; const origLog = console.log; console.log = (...a) => logs.push(a.join(' '));
const SECRET = 'unit-test-secret-value-' + crypto.randomBytes(6).toString('hex');
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
// builds a token whose signature is a VALID HMAC-SHA256 over header.payload for the given secret, so only the checked property differs
const token = (body, { secret = SECRET, header = { alg: 'HS256', typ: 'JWT' }, claims, tamper } = {}) => { const h = b64(header), c = b64(claims || { iss: 'netlify', sha256: crypto.createHash('sha256').update(body).digest('hex') }); const s = crypto.createHmac('sha256', secret).update(`${h}.${c}`).digest('base64url'); return tamper ? tamper({ h, c, s }) : `${h}.${c}.${s}`; };
const body = JSON.stringify({ id: 'deploy-1', state: 'ready', name: 'site' });
const ev = (over = {}, sig) => ({ httpMethod: 'POST', headers: { 'content-type': 'application/json', ...(sig === undefined ? { 'x-webhook-signature': token(body) } : sig === null ? {} : { 'x-webhook-signature': sig }) }, body, isBase64Encoded: false, ...over });
let fails = 0, total = 0;
const run = async (label, env, event, expectPing) => { total++; out = []; logs.length = 0; if (env === undefined) delete process.env.INDEXNOW_WEBHOOK_SECRET; else process.env.INDEXNOW_WEBHOOK_SECRET = env; delete require.cache[require.resolve(FILE)]; const r = await require(FILE).handler(event); const pinged = out.some(x => x.startsWith('POST')); const refused = r.statusCode === 404 && r.body === 'Not found'; const ok = expectPing ? (r.statusCode === 200 && pinged) : (refused && out.length === 0); if (!ok) fails++; origLog(`${ok ? 'ok  ' : 'FAIL'} ${label}: ${r.statusCode} | outbound calls: ${out.length}${logs.length ? ' | log: ' + logs.filter(l => !l.startsWith('[indexnow-ping] Pinged')).join(' / ') : ''}`); allLogs.push(...logs); };
const allLogs = []; const FILE = process.argv[2] || require('path').join(__dirname, '..', 'netlify', 'functions', 'indexnow-ping.js');
(async () => {
  origLog('ACCEPT');
  await run('valid Netlify webhook (POST, HS256, iss=netlify, body hash ok)', SECRET, ev(), true);
  await run('valid, body delivered base64', SECRET, ev({ body: Buffer.from(body).toString('base64'), isBase64Encoded: true }), true);
  await run('valid, header name in other case', SECRET, ev({ headers: { 'X-Webhook-Signature': token(body) } }), true);
  await run('valid, method written "post"', SECRET, ev({ httpMethod: 'post' }), true);
  origLog('REFUSE: secret');
  await run('secret variable missing (request validly signed by someone)', undefined, ev(), false);
  await run('secret variable empty', '', ev(), false);
  await run('secret variable only spaces', '   ', ev({}, token(body, { secret: '   ' })), false);
  await run('wrong secret', SECRET, ev({}, token(body, { secret: 'another-secret' })), false);
  origLog('REFUSE: method');
  for (const m of ['GET', 'PUT', 'DELETE', 'HEAD', 'OPTIONS', undefined]) await run(`valid signature but method ${m}`, SECRET, ev({ httpMethod: m }), false);
  await run('GET without signature (anyone with curl)', SECRET, ev({ httpMethod: 'GET' }, null), false);
  await run('POST without signature', SECRET, ev({}, null), false);
  origLog('REFUSE: algorithm');
  for (const alg of ['none', 'HS512', 'HS384', 'RS256', 'hs256', '', null, undefined]) await run(`header alg=${JSON.stringify(alg)} (HMAC-SHA256 signature itself valid)`, SECRET, ev({}, token(body, { header: alg === undefined ? { typ: 'JWT' } : { alg, typ: 'JWT' } })), false);
  await run('header is JSON null', SECRET, ev({}, token(body, { header: null })), false);
  origLog('REFUSE: malformed / invalid / tampered');
  await run('invalid signature (random bytes)', SECRET, ev({}, token(body, { tamper: ({ h, c }) => `${h}.${c}.${crypto.randomBytes(32).toString('base64url')}` })), false);
  await run('signature shorter than expected', SECRET, ev({}, token(body, { tamper: ({ h, c, s }) => `${h}.${c}.${s.slice(0, 10)}` })), false);
  await run('empty signature part', SECRET, ev({}, token(body, { tamper: ({ h, c }) => `${h}.${c}.` })), false);
  await run('two parts only', SECRET, ev({}, token(body, { tamper: ({ h, c }) => `${h}.${c}` })), false);
  await run('four parts', SECRET, ev({}, token(body, { tamper: ({ h, c, s }) => `${h}.${c}.${s}.x` })), false);
  await run('header part not base64 JSON', SECRET, ev({}, token(body, { tamper: ({ c, s }) => `!!!.${c}.${s}` })), false);
  await run('payload part not JSON', SECRET, ev({}, 'a.b.c'), false);
  await run('body changed after signing', SECRET, ev({ body: body + ' ' }), false);
  await run('body empty', SECRET, ev({ body: '' }), false);
  await run('body missing', SECRET, ev({ body: undefined }), false);
  await run('payload swapped, signature kept', SECRET, ev({}, token(body, { tamper: ({ h, s }) => `${h}.${b64({ iss: 'netlify', sha256: crypto.createHash('sha256').update('x').digest('hex') })}.${s}` })), false);
  await run('issuer is not netlify', SECRET, ev({}, token(body, { claims: { iss: 'evil', sha256: crypto.createHash('sha256').update(body).digest('hex') } })), false);
  await run('issuer missing', SECRET, ev({}, token(body, { claims: { sha256: crypto.createHash('sha256').update(body).digest('hex') } })), false);
  await run('sha256 claim missing', SECRET, ev({}, token(body, { claims: { iss: 'netlify' } })), false);
  await run('sha256 claim is of another body', SECRET, ev({}, token(body, { claims: { iss: 'netlify', sha256: crypto.createHash('sha256').update('other').digest('hex') } })), false);
  await run('payload is JSON null (signature valid over it)', SECRET, ev({}, token(body, { tamper: ({ h }) => { const c = b64('null'); return `${h}.${c}.${crypto.createHmac('sha256', SECRET).update(`${h}.${c}`).digest('base64url')}`; } })), false);
  await run('event without headers', SECRET, { httpMethod: 'POST', body }, false);
  await run('event is empty object', SECRET, {}, false);
  await run('event undefined', SECRET, undefined, false);
  // logging
  const joined = allLogs.join('\n'); const allowed = /^\[indexnow-ping\] (Refused: (secret-not-configured|not-post|signature-malformed|algorithm|signature-mismatch|claims-mismatch)|Pinged IndexNow with \d+ URLs — status \d+)$/;
  const odd = allLogs.filter(l => !allowed.test(l)); const leaks = [SECRET, 'another-secret', token(body), body.slice(2, 14)].filter(x => joined.includes(x));
  origLog(`LOGS: ${allLogs.length} refusal lines, only fixed reason words: ${odd.length === 0}; secret/signature/body found in logs: ${leaks.length}`);
  if (odd.length || leaks.length) fails++;
  origLog(fails ? `${fails} FAILED of ${total}` : `all ${total} scenarios as expected`); process.exit(fails ? 1 : 0); })();
