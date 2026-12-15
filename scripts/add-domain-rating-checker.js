// Registers /tools/domain-rating-checker and /api/domain-rating. Run once.
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'); const p = f => path.join(root, f);
const swap = (file, a, b) => { const s = fs.readFileSync(p(file), 'utf8').replace(/\r\n/g, '\n'); if (!s.includes(a)) throw new Error(file + ': missing ' + a.slice(0, 70)); if (s.includes(b)) { console.log('already in', file); return; } fs.writeFileSync(p(file), s.replace(a, () => b)); };

// 1. API route, placed after the page-fetch route
swap('server.js', "app.post('/contact', async (req, res) => {", `// ---------- Domain rating checker: asks Ahrefs' free Domain Rating API for the few domains a visitor typed ----------
// Same guard style as /api/fetch-page: POST only, same-origin browsers only, per-IP limits. The key never leaves the server;
// lib/domainRating.js adds a cache and a site-wide cap on calls to Ahrefs.
const { checkDomains, DrError } = require('./lib/domainRating');
const drTooMany = (req, res) => res.status(429).json({ ok: false, error: 'Too many checks from your connection. Wait a few minutes and try again.' });
const drBurstLimit = rateLimit({ windowMs: 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, handler: drTooMany });
const drHourLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, handler: drTooMany });
app.post('/api/domain-rating', drBurstLimit, drHourLimit, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const origin = req.get('origin');
  if (origin) { let same = false; try { same = new URL(origin).host.replace(/^www\\./, '') === String(req.get('host') || '').replace(/^www\\./, ''); } catch (e) { same = false; } if (!same) return res.status(403).json({ ok: false, error: 'Not allowed from this site.' }); }
  const body = req.body || {};
  const raw = typeof body.domains === 'string' || Array.isArray(body.domains) ? body.domains : '';
  const versions = Array.isArray(body.versions) ? body.versions : ['dr4', 'dr3'];
  try {
    const r = await checkDomains(raw, versions);
    res.json({ ok: true, versions: r.versions, results: r.results, tooMany: r.tooMany, max: r.max });
  } catch (e) {
    if (!(e instanceof DrError)) return res.status(500).json({ ok: false, error: 'Something went wrong. Try again in a moment.' });
    const status = e.code === 'empty' || e.code === 'invalid' ? 400 : e.code === 'busy' ? 429 : 503;
    res.status(status).json({ ok: false, code: e.code, error: e.message });
  }
});

app.post('/contact', async (req, res) => {`);

// 2. page route
swap('server.js', "app.get('/tools/sitemap-url-extractor', (req, res) => {", `app.get('/tools/domain-rating-checker', (req, res) => {
  res.render('pages/domain-rating-checker', {
    title: 'Free Domain Rating Checker: DR4 and DR3 | Contomatix',
    description: 'Check the Ahrefs Domain Rating of up to 10 websites at once and compare DR4 with DR3. Free, no signup. Domain Rating by Ahrefs.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/sitemap-url-extractor', (req, res) => {`);

// 3. sitemap
swap('server.js', "'/tools/dofollow-link-checker', '/tools/technical-seo-audit-tool'", "'/tools/dofollow-link-checker', '/tools/domain-rating-checker', '/tools/technical-seo-audit-tool'");

// 4. tools directory and category
swap('data/tools.js', "  {\n    slug: 'log-file-analyzer',", `  {
    slug: 'domain-rating-checker',
    title: 'Domain Rating Checker',
    summary: 'Check the Ahrefs Domain Rating of up to 10 sites at once and compare DR4 with DR3, with a plain note on what each score does and does not tell you.'
  },
  {
    slug: 'log-file-analyzer',`);
swap('data/tool-categories.js', "'dofollow-link-checker', 'anchor-text-checker'", "'dofollow-link-checker', 'domain-rating-checker', 'anchor-text-checker'");

// 5. privacy policy
swap('views/pages/privacy.ejs', "Pasting HTML into a tool keeps it in your browser.</li>", "Pasting HTML into a tool keeps it in your browser.</li>\n    <li><strong>Domain rating checker:</strong> the domain names you enter are sent to our server and from there to Ahrefs, which returns the Domain Rating. We keep each score in memory for a few hours so repeat checks are quick, and we do not store the list you typed. Like any request to our site, it appears in our hosting provider's technical logs.</li>");
console.log('done');
