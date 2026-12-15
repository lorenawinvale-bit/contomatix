// node tests/domain-rating.test.js   (no internet needed: a local mock stands in for the Ahrefs API)
const assert = require('assert');
const http = require('http');
const dr = require('../lib/domainRating');
let pass = 0, fail = 0;
const t = async (name, fn) => { try { await fn(); pass++; console.log('ok   ', name); } catch (e) { fail++; console.log('FAIL ', name, '->', e.message); } };
const rejects = async (p, code) => { try { await p; } catch (e) { assert.strictEqual(e.code, code, 'expected ' + code + ' got ' + e.code); return; } throw new Error('expected rejection ' + code); };

(async () => {
  console.log('--- normalizing');
  const ok = { 'example.com': 'example.com', 'https://www.Example.com/blog?x=1#a': 'example.com', 'EXAMPLE.COM.': 'example.com', 'http://user:pw@blog.example.co.uk:8080/x': 'blog.example.co.uk', 'www.example.com/': 'example.com', 'münchen.de': 'xn--mnchen-3ya.de' };
  for (const [i, o] of Object.entries(ok)) await t('accepts ' + i, () => assert.strictEqual(dr.normalizeDomain(i), o));
  for (const i of ['', 'localhost', '127.0.0.1', '10.0.0.1', '[::1]', 'intranet', 'server.local', 'a b.com', 'exa_mple.com', '-bad.com', 'bad-.com', 'x.c', 'foo.123', 'http://', '..', 'a'.repeat(70) + '.com'])
    await t('rejects ' + JSON.stringify(i).slice(0, 40), () => assert.strictEqual(dr.normalizeDomain(i), null));

  console.log('--- parsing a list');
  await t('splits on spaces, commas, lines and removes duplicates', () => { const { list } = dr.parseTargets('a.com, b.com\nhttps://www.a.com/x  c.org;b.com'); assert.deepStrictEqual(list.map((x) => x.domain), ['a.com', 'b.com', 'c.org']); });
  await t('keeps invalid entries so they can be reported', () => { const { list } = dr.parseTargets('a.com nonsense'); assert.deepStrictEqual(list.map((x) => x.domain), ['a.com', null]); });
  await t('caps the list at ' + dr.MAX_DOMAINS, () => { const raw = Array.from({ length: 25 }, (_, i) => 'site' + i + '.com').join(' '); const r = dr.parseTargets(raw); assert.strictEqual(r.list.length, dr.MAX_DOMAINS); assert.strictEqual(r.tooMany, true); });

  console.log('--- against a mock Ahrefs API');
  let calls = []; let mode = 'ok';
  const srv = http.createServer((req, res) => {
    let body = ''; req.on('data', (c) => body += c); req.on('end', () => {
      calls.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(body || '{}') });
      if (mode === '429') { res.statusCode = 429; return res.end('{}'); }
      if (mode === '500') { res.statusCode = 500; return res.end('oops'); }
      if (mode === 'junk') return res.end('not json');
      if (mode === 'shape') return res.end('{"hello":1}');
      const v = JSON.parse(body).version;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ domain_rating: { license: 'x', targets: JSON.parse(body).targets.map((x) => ({ target: x, domain_rating: x === 'unknown.com' ? 'n/a' : (v === 'dr4' ? 40.44 : 55.26) })) } }));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  process.env.AHREFS_API_URL = 'http://127.0.0.1:' + srv.address().port + '/v3/public/domain-rating-free';

  delete process.env.AHREFS_API_KEY;
  await t('no key: says not switched on, and sends nothing', async () => { dr._resetForTests(); calls = []; await rejects(dr.checkDomains('a.com', ['dr4']), 'not_configured'); assert.strictEqual(calls.length, 0); });
  process.env.AHREFS_API_KEY = 'test-key-123';
  await t('empty input', () => rejects(dr.checkDomains('  ', ['dr4']), 'empty'));
  await t('bad version', () => rejects(dr.checkDomains('a.com', ['dr9']), 'invalid'));
  await t('only invalid names: no upstream call', async () => { dr._resetForTests(); calls = []; const r = await dr.checkDomains('localhost 127.0.0.1', ['dr4']); assert.strictEqual(calls.length, 0); assert(r.results.every((x) => x.error)); });
  await t('looks up DR4 and DR3, sends the bearer key, rounds to 1 decimal', async () => {
    dr._resetForTests(); calls = [];
    const r = await dr.checkDomains('https://www.a.com/x b.org', ['dr4', 'dr3']);
    assert.strictEqual(calls.length, 2);
    assert.strictEqual(calls[0].auth, 'Bearer test-key-123');
    assert(calls[0].url.startsWith('/v3/public/domain-rating-free'));
    assert.deepStrictEqual(calls[0].body.targets, ['a.com', 'b.org']);
    assert.deepStrictEqual(r.results[0], { input: 'https://www.a.com/x', domain: 'a.com', dr4: 40.4, dr3: 55.3 });
  });
  await t('second identical check comes from the cache', async () => { calls = []; await dr.checkDomains('a.com b.org', ['dr4', 'dr3']); assert.strictEqual(calls.length, 0); });
  await t('only the new domains are sent when some are cached', async () => { calls = []; await dr.checkDomains('a.com c.net', ['dr4']); assert.strictEqual(calls.length, 1); assert.deepStrictEqual(calls[0].body.targets, ['c.net']); });
  await t('a score Ahrefs cannot give comes back as null and is not cached', async () => { dr._resetForTests(); calls = []; const r = await dr.checkDomains('unknown.com', ['dr4']); assert.strictEqual(r.results[0].dr4, null); await dr.checkDomains('unknown.com', ['dr4']); assert.strictEqual(calls.length, 2); });
  await t('429 from Ahrefs becomes busy', async () => { dr._resetForTests(); mode = '429'; await rejects(dr.checkDomains('a.com', ['dr4']), 'busy'); mode = 'ok'; });
  await t('500 from Ahrefs becomes unavailable (no detail leaked)', async () => { dr._resetForTests(); mode = '500'; try { await dr.checkDomains('a.com', ['dr4']); assert.fail('no throw'); } catch (e) { assert.strictEqual(e.code, 'unavailable'); assert(!/oops|test-key/.test(e.message)); } mode = 'ok'; });
  await t('junk or wrong-shaped answers are refused', async () => { dr._resetForTests(); mode = 'junk'; await rejects(dr.checkDomains('a.com', ['dr4']), 'unavailable'); mode = 'shape'; await rejects(dr.checkDomains('b.com', ['dr4']), 'unavailable'); mode = 'ok'; });
  await t('site-wide cap on calls to Ahrefs per minute', async () => { dr._resetForTests(); calls = []; let busy = false; for (let i = 0; i < 60 && !busy; i++) { try { await dr.checkDomains('cap' + i + '.com', ['dr4']); } catch (e) { busy = e.code === 'busy'; } } assert(busy, 'never became busy'); assert(calls.length <= 40, 'too many calls: ' + calls.length); });
  await t('unreachable API', async () => { dr._resetForTests(); process.env.AHREFS_API_URL = 'http://127.0.0.1:1/x'; await rejects(dr.checkDomains('a.com', ['dr4']), 'unreachable'); });

  srv.close();
  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
