'use strict';
// Domain Rating lookups for the /tools/domain-rating-checker page, using Ahrefs' free public Domain Rating API.
// Licence: https://ahrefs.com/legal/domain-rating-license (display needs the line "Domain Rating by Ahrefs" with a link,
// no reselling, no bulk harvesting, Ahrefs may rate-limit or block). This file only asks for the few domains a visitor typed.
// The API key stays on the server (AHREFS_API_KEY). Results are cached for a few hours so repeat checks cost nothing.
const https = require('https');
const http = require('http');
const net = require('net');

const API_URL = () => process.env.AHREFS_API_URL || 'https://api.ahrefs.com/v3/public/domain-rating-free';
const MAX_DOMAINS = 10;
const CACHE_MS = 6 * 60 * 60 * 1000;
const CACHE_MAX = 5000;
const TIMEOUT_MS = 10000;
const GLOBAL_PER_MINUTE = 40; // calls to Ahrefs per minute for the whole site, so one busy hour cannot burn the key

class DrError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// "https://www.Example.com/blog?x=1", "example.com/", "EXAMPLE.COM" -> "example.com". Returns null when it is not a public host name.
function normalizeDomain(input) {
  let s = String(input || '').trim().toLowerCase();
  if (!s || s.length > 300) return null;
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  s = s.replace(/[/?#].*$/, '').replace(/^[^@]*@/, '').replace(/:\d+$/, '').replace(/\.+$/, '');
  s = s.replace(/^www\./, '');
  if (!s || net.isIP(s) || s.startsWith('[')) return null;
  try { s = new URL('http://' + s).hostname; } catch (e) { return null; }
  if (s.length > 253 || !/^[a-z0-9.-]+$/.test(s)) return null;
  const labels = s.split('.');
  if (labels.length < 2 || labels.some((l) => !l || l.length > 63 || l.startsWith('-') || l.endsWith('-'))) return null;
  const tld = labels[labels.length - 1];
  if (/^(local|localhost|internal|invalid|test|example|lan|home|corp|arpa)$/.test(tld) || /^\d+$/.test(tld) || tld.length < 2) return null;
  return s;
}

// Text box or array -> { list: [{ input, domain }], tooMany }
function parseTargets(raw) {
  const parts = Array.isArray(raw) ? raw.map(String) : String(raw || '').split(/[\s,;]+/);
  const seen = new Set(); const list = [];
  let tooMany = false;
  for (const p of parts) {
    const input = p.trim(); if (!input) continue;
    const domain = normalizeDomain(input);
    const key = domain || ('bad:' + input);
    if (seen.has(key)) continue; seen.add(key);
    if (list.length >= MAX_DOMAINS) { tooMany = true; break; }
    list.push({ input, domain });
  }
  return { list, tooMany };
}

const cache = new Map(); // "dr4|example.com" -> { dr, at }
function cacheGet(version, domain) {
  const hit = cache.get(version + '|' + domain);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_MS) { cache.delete(version + '|' + domain); return undefined; }
  return hit.dr;
}
function cacheSet(version, domain, dr) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(version + '|' + domain, { dr, at: Date.now() });
}

let windowStart = 0; let windowCalls = 0;
function takeUpstreamSlot() {
  const now = Date.now();
  if (now - windowStart > 60000) { windowStart = now; windowCalls = 0; }
  if (windowCalls >= GLOBAL_PER_MINUTE) return false;
  windowCalls++; return true;
}

function postJson(urlString, key, body) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlString);
    const lib = u.protocol === 'http:' ? http : https;
    const payload = JSON.stringify(body);
    const req = lib.request(u, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', authorization: 'Bearer ' + key, 'content-length': Buffer.byteLength(payload), 'user-agent': 'ContomatixDomainRatingChecker/1.0 (+https://contomatix.com/tools/domain-rating-checker)' },
      timeout: TIMEOUT_MS
    }, (res) => {
      const chunks = []; let size = 0;
      res.on('data', (c) => { size += c.length; if (size > 1024 * 1024) { req.destroy(new Error('too large')); return; } chunks.push(c); });
      res.on('end', () => resolve({ status: res.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end(payload);
  });
}

// One call to Ahrefs for the domains not in the cache. Returns { 'example.com': 71.2 | null }.
async function lookup(domains, version) {
  const key = process.env.AHREFS_API_KEY;
  const out = {}; const missing = [];
  for (const d of domains) { const c = cacheGet(version, d); if (c !== undefined) out[d] = c; else missing.push(d); }
  if (!missing.length) return out;
  if (!key) throw new DrError('not_configured', 'This checker is not switched on yet.');
  if (!takeUpstreamSlot()) throw new DrError('busy', 'The checker is busy. Try again in a minute.');
  let r;
  try { r = await postJson(API_URL() + '?output=json', key, { targets: missing, version }); }
  catch (e) { throw new DrError('unreachable', 'The rating service did not answer. Try again in a moment.'); }
  if (r.status === 429) throw new DrError('busy', 'The checker is busy. Try again in a minute.');
  if (r.status < 200 || r.status >= 300) throw new DrError('unavailable', 'The rating service is not available right now. Try again later.');
  let data; try { data = JSON.parse(r.text); } catch (e) { throw new DrError('unavailable', 'The rating service sent an unexpected answer.'); }
  const rows = (data && data.domain_rating && Array.isArray(data.domain_rating.targets)) ? data.domain_rating.targets : null;
  if (!rows) throw new DrError('unavailable', 'The rating service sent an unexpected answer.');
  const byHost = {};
  for (const row of rows) { const h = normalizeDomain(row && row.target); if (h && typeof row.domain_rating === 'number' && isFinite(row.domain_rating)) byHost[h] = Math.round(row.domain_rating * 10) / 10; }
  for (const d of missing) { const v = d in byHost ? byHost[d] : null; out[d] = v; if (v !== null) cacheSet(version, d, v); }
  return out;
}

// Main entry. raw = text or array, versions = ['dr4','dr3'] (any subset).
async function checkDomains(raw, versions) {
  const vs = (Array.isArray(versions) ? versions : [versions]).filter((v) => v === 'dr3' || v === 'dr4');
  if (!vs.length) throw new DrError('invalid', 'Pick DR4, DR3 or both.');
  const { list, tooMany } = parseTargets(raw);
  if (!list.length) throw new DrError('empty', 'Enter at least one domain, for example example.com.');
  const good = [...new Set(list.filter((x) => x.domain).map((x) => x.domain))];
  const got = {};
  for (const v of vs) got[v] = good.length ? await lookup(good, v) : {};
  const results = list.map((x) => {
    if (!x.domain) return { input: x.input, domain: null, error: 'Not a valid domain name.' };
    const row = { input: x.input, domain: x.domain };
    for (const v of vs) row[v] = got[v][x.domain] === undefined ? null : got[v][x.domain];
    return row;
  });
  return { versions: vs, results, tooMany, max: MAX_DOMAINS };
}

function _resetForTests() { cache.clear(); windowStart = 0; windowCalls = 0; }

module.exports = { checkDomains, normalizeDomain, parseTargets, DrError, MAX_DOMAINS, _resetForTests };
