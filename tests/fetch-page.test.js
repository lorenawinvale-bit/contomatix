// node tests/fetch-page.test.js   (needs internet for the live cases)
const assert = require('assert');
const { fetchPage, checkUrl, isBlockedAddress, safeLookup } = require('../lib/fetchPage');
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('ok   ', name); } catch (e) { fail++; console.log('FAIL ', name, '->', e.message); } };
const rejects = async (p, code) => { try { await p; } catch (e) { assert.strictEqual(e.code, code, 'expected ' + code + ' got ' + e.code + ' (' + e.message + ')'); return; } throw new Error('expected rejection ' + code); };
const throwsCode = (fn, code) => { try { fn(); } catch (e) { assert.strictEqual(e.code, code, 'expected ' + code + ' got ' + e.code); return; } throw new Error('expected throw ' + code); };

(async () => {
  console.log('--- address rules');
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '255.255.255.255', '::1', '::', 'fe80::1', 'fc00::1', 'fd12::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1', '64:ff9b::1.2.3.4', '2002:7f00:1::1'])
    await t('blocks ' + ip, () => assert.strictEqual(isBlockedAddress(ip), true));
  for (const ip of ['8.8.8.8', '1.1.1.1', '93.184.216.34', '2606:4700:4700::1111', '::ffff:8.8.8.8'])
    await t('allows ' + ip, () => assert.strictEqual(isBlockedAddress(ip), false));

  console.log('--- url rules');
  for (const u of ['http://localhost/', 'http://127.0.0.1/', 'http://[::1]/', 'http://169.254.169.254/latest/meta-data/', 'http://2130706433/', 'http://0x7f.1/', 'http://10.0.0.5/', 'https://example.com:8080/', 'https://example.com:22/', 'http://intranet/', 'http://printer.local/', 'http://service.internal/'])
    await t('rejects ' + u, () => throwsCode(() => checkUrl(u), 'blocked'));
  for (const u of ['ftp://example.com/', 'file:///etc/passwd', 'javascript:alert(1)', 'https://user:pass@example.com/', '', 'not a url at all ###', 'http://' + 'a'.repeat(2100) + '.com'])
    await t('rejects ' + (u.length > 40 ? u.slice(0, 40) + '...' : u || '(empty)'), () => throwsCode(() => checkUrl(u), 'invalid_url'));
  await t('adds https when the scheme is missing', () => assert.strictEqual(checkUrl('example.com/page').href, 'https://example.com/page'));

  console.log('--- connect-time lookup (DNS rebinding guard)');
  await t('localhost resolves to loopback and is refused', () => new Promise((res, rej) => safeLookup('localhost', {}, (err) => err && err.code === 'blocked' ? res() : rej(new Error('lookup allowed localhost')))));
  await t('public name is allowed', () => new Promise((res, rej) => safeLookup('example.com', { all: true }, (err, list) => err ? rej(err) : (Array.isArray(list) && list.length ? res() : rej(new Error('no answers'))))));

  console.log('--- live fetches');
  await t('private hosts never connect', () => rejects(fetchPage('http://127.0.0.1:3000/'), 'blocked'));
  await t('unknown host is unreachable', () => rejects(fetchPage('https://this-host-does-not-exist-12345.example.invalid/'), 'unreachable'));
  await t('HTML page, 200', async () => { const r = await fetchPage('https://example.com/'); assert.strictEqual(r.status, 200); assert(/<html/i.test(r.html)); assert(r.bytes > 100); });
  await t('http redirects to https and reports the final URL', async () => { const r = await fetchPage('http://www.contomatix.com/blog'); assert.strictEqual(r.status, 200); assert.strictEqual(r.url, 'https://contomatix.com/blog'); assert(r.redirects.length >= 1); });
  await t('404 returns status and no html', async () => { const r = await fetchPage('https://example.com/definitely-not-a-page-xyz'); assert.strictEqual(r.status, 404); assert.strictEqual(r.html, null); });
  await t('image is refused as not html', () => rejects(fetchPage('https://contomatix.com/images/favicon.svg'), 'not_html'));
  await t('real article, gzip or brotli decoded', async () => { const r = await fetchPage('https://ultahost.com/blog/successful-link-building-what-do-you-need-to-know/'); assert.strictEqual(r.status, 200); assert(/Successful Link Building/.test(r.html)); assert(r.bytes > 50000); });
  await t('response headers surface', async () => { const r = await fetchPage('https://contomatix.com/'); assert.strictEqual(r.status, 200); assert.strictEqual(typeof r.xRobots, 'string'); });

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
