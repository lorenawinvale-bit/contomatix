// Lets visitors paste a link instead of HTML in /tools/dofollow-link-checker: a server endpoint that downloads one public page
// (lib/fetchPage.js), the form and script changes, honest privacy wording, FAQ and schema. Run once after
// upgrade-dofollow-checker-verdict.js and its -fixes.js. usage: node scripts/upgrade-dofollow-checker-url.js
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const edit = (file, pairs) => {
  const fp = path.join(root, file); let s = fs.readFileSync(fp, 'utf8');
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ' missing: ' + a.slice(0, 80)); s = s.replace(a, () => b); }
  fs.writeFileSync(fp, s);
};
const ejs = 'views/pages/dofollow-link-checker.ejs';
if (fs.readFileSync(path.join(root, ejs), 'utf8').includes('id="dl-fetch"')) { console.log('already applied'); process.exit(0); }

// ---------- 1. server: endpoint, limits, robots ----------
edit('server.js', [
  [String.raw`app.post('/contact', async (req, res) => {`,
   String.raw`// ---------- Link checker: download one public page for the visitor ----------
// First server-side fetch on the site, so it is deliberately narrow: POST only, same-origin browsers only, per-IP limits,
// a cap on parallel downloads, and the address rules in lib/fetchPage.js. Nothing is stored or logged by us.
const { fetchPage, FetchError } = require('./lib/fetchPage');
const fetchTooMany = (req, res) => res.status(429).json({ ok: false, error: 'Too many checks from your connection. Wait a few minutes, or paste the page HTML instead.' });
const fetchBurstLimit = rateLimit({ windowMs: 60 * 1000, limit: 6, standardHeaders: true, legacyHeaders: false, handler: fetchTooMany });
const fetchHourLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, handler: fetchTooMany });
let activeFetches = 0;
app.post('/api/fetch-page', fetchBurstLimit, fetchHourLimit, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const origin = req.get('origin');
  if (origin) { let same = false; try { same = new URL(origin).host.replace(/^www\./, '') === String(req.get('host') || '').replace(/^www\./, ''); } catch (e) { same = false; } if (!same) return res.status(403).json({ ok: false, error: 'Not allowed from this site.' }); }
  if (activeFetches >= 6) return res.status(503).json({ ok: false, error: 'The checker is busy. Try again in a moment, or paste the page HTML instead.' });
  const url = req.body && typeof req.body.url === 'string' ? req.body.url : '';
  activeFetches++;
  try {
    const r = await fetchPage(url);
    res.json({ ok: true, url: r.url, status: r.status, contentType: r.contentType, xRobots: r.xRobots, html: r.html, bytes: r.bytes, truncated: r.truncated, redirects: r.redirects });
  } catch (e) {
    const known = e instanceof FetchError;
    res.status(known && e.code === 'invalid_url' ? 400 : 200).json({ ok: false, code: known ? e.code : 'unreachable', error: known ? e.message + (e.code === 'invalid_url' || e.code === 'blocked' ? '' : ' Paste the page HTML below instead.') : 'The page could not be checked. Paste its HTML below instead.' });
  } finally { activeFetches--; }
});

app.post('/contact', async (req, res) => {`],
  [String.raw`Disallow: /admin
`, String.raw`Disallow: /admin
Disallow: /api/
`],
  [String.raw`description: 'Paste a page HTML to see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink. Free.',`,
   String.raw`description: 'Paste a link or page HTML to see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink.',`]
]);
edit('data/tools.js', [[String.raw`summary: 'Paste a page HTML and see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink.'`,
  String.raw`summary: 'Paste a link or page HTML and see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink.'`]]);
edit('views/pages/privacy.ejs', [[String.raw`    <li><strong>Usage data:</strong>`,
  String.raw`    <li><strong>Link checker tools:</strong> when you enter a web address into a tool that checks a page, our server downloads that one public page for you and sends it back to your browser. We do not save the page or the address in our own records. Like any request to our site, it appears in our hosting provider's technical logs. Pasting HTML into a tool keeps it in your browser.</li>
    <li><strong>Usage data:</strong>`]]);

// ---------- 2. page: form, copy, FAQ, schema ----------
const privacyA = 'It depends on how you use it. If you paste HTML, it is parsed in your browser and nothing is uploaded. If you paste a link, our server downloads that one public page for you and passes it to your browser. We do not store the page or the address, but like any request to our site it appears in our hosting provider\'s technical logs.';
const linkA = 'Yes. Paste the page address at the top and press Check page. The tool downloads the page, lists its links and gives the verdict. If the site blocks the download or needs a login, open the page, view its source and paste the HTML into the box instead.';
const blockedA = 'Some sites refuse automated visits or show a different page to them, and pages that build their links with JavaScript only show those links after they load in a browser. In both cases open the page in your browser, copy the HTML from the element inspector or the page source and paste it into the HTML box.';
edit(ejs, [
  [String.raw`<p>Paste a page's HTML and this <strong>free dofollow link checker</strong> lists every link with its rel attribute: followed, nofollow, sponsored or ugc, internal or external. It also catches a page-level robots nofollow that changes every link. No signup, nothing leaves your browser.</p>`,
   String.raw`<p>Paste a link or a page's HTML and this <strong>free dofollow link checker</strong> lists every link with its rel attribute: followed, nofollow, sponsored or ugc, internal or external. It also catches a page-level robots nofollow that changes every link. No signup.</p>`],
  // address field moves to the top, with its button
  [String.raw`        <div>
          <label for="dl-page">Address of the page (optional, helps the verdict tell internal links from external ones)</label>
          <input type="text" id="dl-page" placeholder="https://example.com/blog/article" autocomplete="off">
        </div>
`, ``],
  [String.raw`        <div>
          <label for="dl-html">Page HTML (view source, copy, paste)</label>`,
   String.raw`        <div>
          <label for="dl-page">Page address</label>
          <div class="dl-urlrow">
            <input type="text" id="dl-page" placeholder="https://example.com/blog/article" autocomplete="off" inputmode="url">
            <button type="button" class="btn btn-primary" id="dl-fetch">Check page</button>
          </div>
          <p id="dl-fetch-note" class="dl-fetch-note" role="status" aria-live="polite">Paste a link and press Check page, or paste the page HTML below.</p>
        </div>
        <div>
          <label for="dl-html">Or paste the page HTML (view source, copy, paste)</label>`],
  [String.raw`<h3>Copy the page HTML</h3><p>Open the page, view its source and copy the HTML. You can also paste just the part of the page that holds the links.</p>`,
   String.raw`<h3>Paste the link</h3><p>Paste the address of the page you are checking and press Check page. If a site blocks the download, open the page, view its source and copy the HTML instead.</p>`],
  [String.raw`<h3>Paste it in</h3><p>Paste the HTML into the box. The check runs in your browser, so nothing is uploaded.</p>`,
   String.raw`<h3>We read the page</h3><p>Our server downloads that one public page and your browser checks it. A link is not saved. HTML you paste yourself never leaves your browser.</p>`],
  [String.raw`<p>This <strong>dofollow link checker online</strong> needs no extension and no account. Paste the page HTML and the report appears instantly, with each link's URL, anchor, rel value and whether it is internal or external.</p>`,
   String.raw`<p>This <strong>dofollow link checker online</strong> needs no extension and no account. Paste a link or the page HTML and the report appears in seconds, with each link's URL, anchor, rel value and whether it is internal or external.</p>`],
  // FAQ, visible
  [String.raw`        <summary>Does this tool store or send my data anywhere?<span class="faq-icon"></span></summary>
        <p>No. The HTML is parsed in your browser with JavaScript. Nothing is uploaded, logged or stored on any server, including ours.</p>
      </details>`,
   String.raw`        <summary>Can I paste a link instead of the HTML?<span class="faq-icon"></span></summary>
        <p>${linkA}</p>
      </details>
      <details>
        <summary>Why does the checker say it could not read my page?<span class="faq-icon"></span></summary>
        <p>${blockedA}</p>
      </details>
      <details>
        <summary>Does this tool store or send my data anywhere?<span class="faq-icon"></span></summary>
        <p>${privacyA}</p>
      </details>`],
  [String.raw`It is free and runs in your browser.</p>`, String.raw`It is free, with no signup.</p>`],
  // FAQ, schema
  [String.raw`      { '@type': 'Question', name: 'Does this tool store or send my data anywhere?', acceptedAnswer: { '@type': 'Answer', text: 'No. The HTML is parsed in your browser with JavaScript. Nothing is uploaded, logged or stored on any server, including ours.' } },`,
   `      { '@type': 'Question', name: 'Can I paste a link instead of the HTML?', acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(linkA)} } },
      { '@type': 'Question', name: 'Why does the checker say it could not read my page?', acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(blockedA)} } },
      { '@type': 'Question', name: 'Does this tool store or send my data anywhere?', acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(privacyA)} } },`],
  [String.raw`It is free and runs in your browser.' } },`, String.raw`It is free, with no signup.' } },`],
  [String.raw`description: 'Paste a page HTML to list every link with its rel attribute and get a short verdict on whether the page is worth a backlink. Free, no signup.',`,
   String.raw`description: 'Paste a link or a page HTML to list every link with its rel attribute and get a short verdict on whether the page is worth a backlink. Free, no signup.',`],
  // verdict: use the status and X-Robots-Tag header when the page was fetched
  [String.raw`var noindex = /noindex|none/.test(robots), pageNofollow = /nofollow|none/.test(robots);`,
   String.raw`var xr = String(o.xrobots || '').toLowerCase(), noindexHeader = /noindex|none/.test(xr);
    var noindex = /noindex|none/.test(robots) || noindexHeader, pageNofollow = /nofollow|none/.test(robots) || /nofollow|none/.test(xr);`],
  [String.raw`if (noindex) stop.push('The page asks search engines not to index it (noindex).'); else good.push('No noindex rule in the HTML.');`,
   String.raw`if (noindex) stop.push(noindexHeader ? 'The X-Robots-Tag header says noindex.' : 'The page asks search engines not to index it (noindex).'); else good.push(o.status ? 'No noindex rule in the HTML or the headers.' : 'No noindex rule in the HTML.');
    if (o.status && o.status !== 200) stop.push('The page returned HTTP ' + o.status + ' instead of 200.'); else if (o.status === 200) good.push('The page loads normally (HTTP 200).');`],
  [String.raw`verdictFor(doc, { page: ($('dl-page').value || '').trim(), mine: domainList($('dl-domain').value), rivals: domainList($('dl-rivals').value) })`,
   String.raw`verdictFor(doc, { page: ($('dl-page').value || '').trim(), mine: domainList($('dl-domain').value), rivals: domainList($('dl-rivals').value), status: lastFetch && lastFetch.status, xrobots: lastFetch && lastFetch.xrobots })`],
  // fetch logic and wiring
  [String.raw`['dl-html', 'dl-domain', 'dl-page', 'dl-rivals'].forEach(function (id) { $(id).addEventListener('input', run); });`,
   String.raw`var fetching = false, programmatic = false;
  function note(msg, kind) { var n = $('dl-fetch-note'); n.textContent = msg; n.className = 'dl-fetch-note' + (kind ? ' dl-fn-' + kind : ''); }
  function checkLink() {
    var addr = ($('dl-page').value || '').trim(), btn = $('dl-fetch');
    if (!addr) { note('Enter a web address first, or paste the page HTML below.', 'err'); return; }
    if (fetching) return;
    fetching = true; btn.disabled = true; btn.textContent = 'Checking...'; note('Downloading the page...', '');
    fetch('/api/fetch-page', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: addr }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) { lastFetch = null; note((j && j.error) || 'The page could not be checked. Paste its HTML below instead.', 'err'); return; }
        if (j.status >= 400 || !j.html) { lastFetch = null; note('The site answered HTTP ' + j.status + '. It may refuse automated visits. Open the page, view its source and paste the HTML below.', 'err'); return; }
        programmatic = true;
        $('dl-page').value = j.url; $('dl-html').value = j.html;
        lastFetch = { status: j.status, xrobots: j.xRobots || '' };
        run(); programmatic = false;
        note('Checked ' + j.url + ' (HTTP ' + j.status + ', ' + Math.max(1, Math.round(j.bytes / 1024)) + ' KB' + (j.truncated ? ', first 2.5 MB only' : '') + (j.redirects && j.redirects.length ? ', redirected' : '') + '). The page was not saved.', 'ok');
      })
      .catch(function () { lastFetch = null; note('Could not reach the checker. Paste the page HTML below instead.', 'err'); })
      .then(function () { fetching = false; programmatic = false; btn.disabled = false; btn.textContent = 'Check page'; });
  }
  ['dl-domain', 'dl-page', 'dl-rivals'].forEach(function (id) { $(id).addEventListener('input', run); });
  $('dl-html').addEventListener('input', function () { if (!programmatic) lastFetch = null; run(); });
  $('dl-fetch').addEventListener('click', checkLink);
  $('dl-page').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); checkLink(); } });`],
  [String.raw`  var text = '';
`, String.raw`  var text = '';
  var lastFetch = null;
`]
]);

// ---------- 3. styles ----------
fs.appendFileSync(path.join(root, 'public', 'css', 'tools.css'), `
/* dofollow checker: link input row */
.dl-urlrow{display:flex;gap:8px;align-items:stretch}
.dl-urlrow input{flex:1;min-width:0}
.dl-urlrow .btn{white-space:nowrap}
.dl-fetch-note{margin:6px 0 0;font-size:.82rem;color:#6b6459}
.dl-fetch-note.dl-fn-err{color:#C6393E;font-weight:600}
.dl-fetch-note.dl-fn-ok{color:#0B807C;font-weight:600}
`);
console.log('applied');
