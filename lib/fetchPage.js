'use strict';
// Downloads one public web page for the link checker tool, so visitors can paste a link instead of HTML.
// Safety rules: http(s) only, ports 80/443 only, no credentials in the URL, every address the name resolves to
// (checked again at connect time, so DNS rebinding cannot swap it) must be public, redirects are re-checked at each
// hop, the download is capped in time and size, and only HTML is returned. Nothing is stored.
const http = require('http');
const https = require('https');
const dns = require('dns');
const net = require('net');
const zlib = require('zlib');

const MAX_BYTES = 2.5 * 1024 * 1024;
const IDLE_MS = 8000;
const DEADLINE_MS = 14000;
const MAX_REDIRECTS = 4;
const MAX_URL_LENGTH = 2000;
const UA = 'Mozilla/5.0 (compatible; ContomatixLinkChecker/1.0; +https://contomatix.com/tools/dofollow-link-checker)';

class FetchError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// Addresses a public web page should never live on.
const blocked = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]
].forEach(([addr, bits]) => blocked.addSubnet(addr, bits, 'ipv4'));
[
  ['::', 128], ['::1', 128], ['64:ff9b::', 96], ['100::', 64], ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]
].forEach(([addr, bits]) => blocked.addSubnet(addr, bits, 'ipv6'));

function isBlockedAddress(address) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return blocked.check(mapped[1], 'ipv4');
  const family = net.isIP(address);
  if (!family) return true;
  return blocked.check(address, family === 4 ? 'ipv4' : 'ipv6');
}

// Resolves a name for the socket and refuses it if any answer is a private address.
function safeLookup(hostname, options, callback) {
  if (typeof options === 'function') { callback = options; options = {}; }
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return callback(err);
    if (!addresses || !addresses.length) return callback(new FetchError('unreachable', 'The address did not resolve.'));
    if (addresses.some(a => isBlockedAddress(a.address))) return callback(new FetchError('blocked', 'That address is not a public web page.'));
    if (options && options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
}

// Returns a URL object, or throws FetchError.
function checkUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) throw new FetchError('invalid_url', 'Enter a web address.');
  if (raw.length > MAX_URL_LENGTH) throw new FetchError('invalid_url', 'That address is too long.');
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw); } catch (e) { throw new FetchError('invalid_url', 'That does not look like a web address.'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new FetchError('invalid_url', 'Only http and https addresses work.');
  if (u.username || u.password) throw new FetchError('invalid_url', 'Addresses with a username or password are not allowed.');
  if (u.port && u.port !== '80' && u.port !== '443') throw new FetchError('blocked', 'Only the standard web ports are allowed.');
  const host = u.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host) throw new FetchError('invalid_url', 'That does not look like a web address.');
  if (net.isIP(host)) { if (isBlockedAddress(host)) throw new FetchError('blocked', 'That address is not a public web page.'); return u; }
  if (!host.includes('.') || /\.(local|localhost|internal|lan|home|corp|intranet)$/.test(host)) throw new FetchError('blocked', 'That address is not a public web page.');
  return u;
}

function decoderFor(contentType, head) {
  let label = (/charset=["']?([\w-]+)/i.exec(contentType || '') || [])[1];
  if (!label) label = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(head) || [])[1];
  try { return new TextDecoder(label || 'utf-8'); } catch (e) { return new TextDecoder('utf-8'); }
}

function once(urlObj, deadlineAt) {
  return new Promise((resolve, reject) => {
    const lib = urlObj.protocol === 'https:' ? https : http;
    let finished = false;
    const done = (fn, value) => { if (finished) return; finished = true; clearTimeout(timer); fn(value); };
    const req = lib.request({
      protocol: urlObj.protocol, hostname: urlObj.hostname.replace(/^\[|\]$/g, ''), port: urlObj.port || undefined, path: urlObj.pathname + urlObj.search,
      method: 'GET', lookup: safeLookup, timeout: IDLE_MS,
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5', 'accept-language': 'en-US,en;q=0.8', 'accept-encoding': 'gzip, deflate, br' }
    }, res => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400 && res.headers.location) { res.resume(); return done(resolve, { redirect: res.headers.location, status }); }
      const type = String(res.headers['content-type'] || '').toLowerCase();
      const info = { status, contentType: type, xRobots: [].concat(res.headers['x-robots-tag'] || []).join(', '), link: [].concat(res.headers.link || []).join(', ') };
      if (status >= 400) { res.resume(); return done(resolve, Object.assign(info, { html: null })); }
      if (type && !/text\/html|application\/xhtml\+xml/.test(type)) { res.resume(); return done(reject, new FetchError('not_html', 'That address is not an HTML page (' + (type.split(';')[0] || 'unknown type') + ').')); }
      let stream = res;
      const enc = String(res.headers['content-encoding'] || '').toLowerCase();
      if (enc === 'gzip' || enc === 'x-gzip') stream = res.pipe(zlib.createGunzip());
      else if (enc === 'deflate') stream = res.pipe(zlib.createInflate());
      else if (enc === 'br') stream = res.pipe(zlib.createBrotliDecompress());
      const chunks = []; let size = 0, truncated = false;
      stream.on('data', chunk => {
        if (truncated) return;
        size += chunk.length;
        if (size > MAX_BYTES) { chunks.push(chunk.subarray(0, chunk.length - (size - MAX_BYTES))); truncated = true; req.destroy(); stream.destroy(); finish(); return; }
        chunks.push(chunk);
      });
      const finish = () => {
        const buf = Buffer.concat(chunks);
        const html = decoderFor(type, buf.subarray(0, 2048).toString('latin1')).decode(buf);
        done(resolve, Object.assign(info, { html, bytes: buf.length, truncated }));
      };
      stream.on('end', finish);
      stream.on('error', () => { if (!truncated) done(reject, new FetchError('unreachable', 'The page could not be read.')); });
    });
    const timer = setTimeout(() => { req.destroy(); done(reject, new FetchError('timeout', 'The site took too long to answer.')); }, Math.max(1000, deadlineAt - Date.now()));
    req.on('timeout', () => { req.destroy(); done(reject, new FetchError('timeout', 'The site took too long to answer.')); });
    req.on('error', err => done(reject, err instanceof FetchError ? err : (err && err.code === 'blocked' ? err : new FetchError(err && err.cause instanceof FetchError ? err.cause.code : 'unreachable', err && err.cause instanceof FetchError ? err.cause.message : 'The site could not be reached.'))));
    req.end();
  });
}

async function fetchPage(input) {
  let urlObj = checkUrl(input);
  const deadlineAt = Date.now() + DEADLINE_MS;
  const redirects = [];
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const r = await once(urlObj, deadlineAt);
    if (r.redirect) {
      let next; try { next = new URL(r.redirect, urlObj); } catch (e) { throw new FetchError('unreachable', 'The site sent a broken redirect.'); }
      checkUrl(next.href); // every hop must pass the same rules
      redirects.push(next.href); urlObj = next; continue;
    }
    return { ok: true, url: urlObj.href, status: r.status, contentType: r.contentType, xRobots: r.xRobots, link: r.link, html: r.html, bytes: r.bytes || 0, truncated: !!r.truncated, redirects };
  }
  throw new FetchError('too_many_redirects', 'The address redirects too many times.');
}

module.exports = { fetchPage, FetchError, checkUrl, isBlockedAddress, safeLookup, MAX_BYTES };
