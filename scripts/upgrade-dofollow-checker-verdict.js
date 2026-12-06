// Adds a "worth a backlink?" verdict to /tools/dofollow-link-checker (same rules as the Link Prospect Checker extension,
// computed from the pasted HTML in the browser), plus page copy, FAQ and schema. Safe to run once.
// usage: node scripts/upgrade-dofollow-checker-verdict.js
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const edit = (file, pairs) => {
  const fp = path.join(root, file); let s = fs.readFileSync(fp, 'utf8');
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(file + ' missing: ' + a.slice(0, 70)); s = s.replace(a, () => b); }
  fs.writeFileSync(fp, s);
};
const ejs = 'views/pages/dofollow-link-checker.ejs';
if (fs.readFileSync(path.join(root, ejs), 'utf8').includes('id="dl-verdict"')) { console.log('already applied'); process.exit(0); }

// ---------- 1. form fields and verdict box ----------
edit(ejs, [
  [`          <label><input type="checkbox" id="dl-only"> Show only external links</label>
        </div>`,
   `          <label for="dl-page">Address of the page (optional, helps the verdict tell internal links from external ones)</label>
          <input type="text" id="dl-page" placeholder="https://example.com/blog/article" autocomplete="off">
        </div>
        <div>
          <label for="dl-rivals">Competitor domains (optional, the verdict warns if the page links to them)</label>
          <input type="text" id="dl-rivals" placeholder="competitor-one.com, competitor-two.com" autocomplete="off">
        </div>
        <div>
          <label><input type="checkbox" id="dl-only"> Show only external links</label>
        </div>`],
  [`      <pre id="dl-output" class="llms-output"`, `      <div id="dl-verdict" class="dl-verdict" hidden></div>
      <pre id="dl-output" class="llms-output"`]
]);

// ---------- 2. verdict logic ----------
const logic = `
  var SOCIAL = /(^|\\.)(twitter|x|facebook|linkedin|pinterest|instagram|youtube|youtu|reddit|whatsapp|t|wa)\\.(com|me|be|co|link)$/i;
  var COMMERCIAL = /\\b(services?|agency|agencies|company|companies|pricing|prices?|cost|costs|buy|best|top|tools?|software|platform|solutions?|providers?|hire|consult\\w*|quote|plans?|packages?|vendors?|marketplace)\\b/i;
  var EXCL = 'nav,aside,footer,form,script,style,noscript,[class*="share"],[class*="social"],[class*="related"],[class*="author"],[class*="comment"],[class*="sidebar"],[class*="breadcrumb"],[class*="newsletter"],[id*="comments"],[id*="sidebar"]';
  function domainList(v) { return String(v || '').split(/[\\s,;]+/).map(hostOf).filter(Boolean); }
  function matchDomain(h, list) { return list.some(function (d) { return h === d || h.endsWith('.' + d); }); }
  function clean(s) { return String(s || '').replace(/\\s+/g, ' ').trim(); }
  function excluded(el, root) { var hit = el.closest ? el.closest(EXCL) : null; return !!hit && root.contains(hit) && hit !== root; }
  function findMain(doc) {
    var sels = ['[itemprop="articleBody"]', '.entry-content', '.post-content', '.post-body', '.article-content', '.article-body', '.single-content', '.blog-content', '.prose', 'article', 'main', '[role="main"]'], best = null, bestLen = 0;
    for (var i = 0; i < sels.length; i++) { var list = doc.querySelectorAll(sels[i]); for (var j = 0; j < list.length; j++) { var len = clean(list[j].textContent).length; if (len >= 1500) return list[j]; if (len > bestLen) { best = list[j]; bestLen = len; } } }
    return best || doc.body;
  }
  function textIndex(doc, root) {
    var map = new Map(), total = 0, w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      var p = n.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName) || !n.nodeValue.trim() || excluded(p, root)) continue;
      map.set(n, total); total += n.nodeValue.length;
    }
    return { map: map, total: total };
  }
  function startOf(doc, el, idx) { var w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), n; while ((n = w.nextNode())) if (idx.map.has(n)) return idx.map.get(n); return null; }
  function pct(start, idx) { return start == null || !idx.total ? null : Math.round(100 * start / idx.total); }
  function metaContent(doc, name) { var m = doc.querySelector('meta[property="' + name + '"],meta[name="' + name + '"],meta[itemprop="' + name + '"]'); return m ? m.getAttribute('content') : null; }
  function jsonLdDates(doc) {
    var out = { published: null, modified: null };
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      var j; try { j = JSON.parse(s.textContent); } catch (e) { return; }
      var stack = [].concat(j);
      while (stack.length) { var o = stack.pop(); if (!o || typeof o !== 'object') continue; if (o.datePublished && !out.published) out.published = o.datePublished; if (o.dateModified && !out.modified) out.modified = o.dateModified; Object.keys(o).forEach(function (k) { if (o[k] && typeof o[k] === 'object') stack.push(o[k]); }); }
    });
    return out;
  }
  function toDate(v) { var d = v ? new Date(v) : null; return d && !isNaN(d) ? d : null; }
  function normUrl(u) { try { var x = new URL(u); return (x.origin + x.pathname.replace(/\\/+$/, '')).toLowerCase(); } catch (e) { return ''; } }

  // "Is this page worth a backlink?" Uses only what the pasted HTML shows (no HTTP status, no traffic, no authority score).
  function verdictFor(doc, o) {
    var robots = ((metaContent(doc, 'robots') || '') + ' ' + (metaContent(doc, 'googlebot') || '')).toLowerCase();
    var canonEl = doc.querySelector('link[rel="canonical"]'), canonical = canonEl ? canonEl.getAttribute('href') || '' : '', ogUrl = metaContent(doc, 'og:url') || '';
    var pageUrl = o.page || ogUrl || canonical, pageHost = hostOf(pageUrl);
    var main = findMain(doc), idx = textIndex(doc, main);
    var words = 0; main.querySelectorAll('*').length; words = clean(Array.from(idx.map.keys()).map(function (n) { return n.nodeValue; }).join(' ')).split(' ').filter(Boolean).length;
    var ld = jsonLdDates(doc), pub = toDate(ld.published || metaContent(doc, 'article:published_time') || metaContent(doc, 'datePublished') || (doc.querySelector('time[datetime]') || { getAttribute: function () { return null; } }).getAttribute('datetime'));
    var mod = toDate(ld.modified || metaContent(doc, 'article:modified_time') || metaContent(doc, 'dateModified')), latest = mod || pub, ageDays = latest ? Math.floor((Date.now() - latest.getTime()) / 86400000) : null;
    var noindex = /noindex|none/.test(robots), pageNofollow = /nofollow|none/.test(robots);
    var canonicalState = 'none'; if (canonical) { var abs = canonical; canonicalState = !pageUrl || !normUrl(pageUrl) ? 'unknown' : (normUrl(abs) === normUrl(pageUrl) ? 'self' : 'other'); }
    var links = [];
    main.querySelectorAll('a[href]').forEach(function (a) {
      if (excluded(a, main)) return;
      var href = (a.getAttribute('href') || '').trim(); if (!/^(https?:)?\\/\\//i.test(href)) return;
      var h = hostOf(href.replace(/^\\/\\//, '')); if (!h || (pageHost && h === pageHost)) return;
      var rel = (a.getAttribute('rel') || '').toLowerCase().split(/\\s+/).filter(Boolean), kinds = rel.filter(function (r) { return r === 'nofollow' || r === 'sponsored' || r === 'ugc'; });
      var anchor = clean(a.textContent).slice(0, 80);
      links.push({ href: href, host: h, anchor: anchor, kinds: kinds, followed: !kinds.length && !pageNofollow, social: SOCIAL.test(h), commercial: !!anchor && COMMERCIAL.test(anchor), position: pct(startOf(doc, a, idx), idx), rival: matchDomain(h, o.rivals), mine: matchDomain(h, o.mine) });
    });
    var editorial = links.filter(function (l) { return !l.social; }), followedLinks = editorial.filter(function (l) { return l.followed; });
    var domains = {}; followedLinks.forEach(function (l) { domains[l.host] = 1; });
    var nDomains = Object.keys(domains).length, share = followedLinks.length ? followedLinks.filter(function (l) { return l.commercial; }).length / followedLinks.length : 0;
    var per1000 = words ? Math.round(10 * followedLinks.length * 1000 / words) / 10 : 0;
    var mine = links.filter(function (l) { return l.mine; }), rivals = links.filter(function (l) { return l.rival; });
    var stop = [], check = [], good = [];
    if (noindex) stop.push('The page asks search engines not to index it (noindex).'); else good.push('No noindex rule in the HTML.');
    if (canonicalState === 'other') stop.push('The canonical tag points to a different address.'); else if (canonicalState === 'self') good.push('The canonical tag points to this page.'); else if (canonicalState === 'none') check.push('No canonical tag found.'); else check.push('A canonical tag is present; add the page address above to compare it.');
    if (pageNofollow) stop.push('A page-level robots rule makes every link on the page nofollow.');
    if (nDomains >= 8 && per1000 >= 4 && share >= 0.3) stop.push('Many followed links to other businesses (' + nDomains + ' sites, ' + per1000 + ' per 1,000 words): the page may sell link placements.');
    else if (nDomains >= 6) check.push(nDomains + ' followed links to other sites in the article: open them and see who they are.');
    if (rivals.length) { var rh = {}; rivals.forEach(function (l) { rh[l.host] = 1; }); stop.push('The page already links to a competitor you listed (' + Object.keys(rh).join(', ') + ').'); }
    if (latest == null) check.push('No publish or update date found.'); else if (ageDays > 365) check.push('Last updated about ' + Math.round(ageDays / 30) + ' months ago.'); else good.push('Updated within the last year.');
    if (words < 600) check.push('Short article (' + words + ' words) or the article body was not found.');
    if (mine.length) good.push('Your domain is already linked ' + mine.length + ' time' + (mine.length > 1 ? 's' : '') + ' on this page.');
    return { verdict: stop.length ? 'skip' : (check.length ? 'check' : 'ok'), stop: stop, check: check, good: good, words: words, date: latest ? latest.toISOString().slice(0, 10) : null, ageDays: ageDays, followed: followedLinks.length, domains: nDomains, share: Math.round(share * 100), per1000: per1000, mine: mine, rivals: rivals };
  }
  var VERDICT_TITLE = { ok: 'Looks fine', check: 'Check by hand', skip: 'Skip it' };
  function renderVerdict(v) {
    var box = $('dl-verdict'); box.hidden = false; box.className = 'dl-verdict dl-v-' + v.verdict; box.textContent = '';
    var t = document.createElement('p'); t.className = 'dl-v-title'; t.textContent = 'Worth a backlink? ' + VERDICT_TITLE[v.verdict]; box.appendChild(t);
    var facts = document.createElement('p'); facts.className = 'dl-v-facts';
    facts.textContent = (v.date ? 'Updated ' + v.date + ' · ' : '') + v.words.toLocaleString() + ' words · ' + v.followed + ' followed links out to ' + v.domains + ' sites · ' + v.share + '% business-style anchors'; box.appendChild(facts);
    var ul = document.createElement('ul');
    v.stop.map(function (x) { return ['stop', x]; }).concat(v.check.map(function (x) { return ['check', x]; }), v.good.map(function (x) { return ['good', x]; })).forEach(function (p) { var li = document.createElement('li'); li.className = 'dl-v-' + p[0]; li.textContent = p[1]; ul.appendChild(li); });
    box.appendChild(ul);
    var lines = ['WORTH A BACKLINK? ' + VERDICT_TITLE[v.verdict].toUpperCase(), facts.textContent];
    v.stop.forEach(function (x) { lines.push('  ! ' + x); }); v.check.forEach(function (x) { lines.push('  ? ' + x); }); v.good.forEach(function (x) { lines.push('  + ' + x); });
    v.mine.forEach(function (l) { lines.push('  Your link: ' + (l.position == null ? '' : l.position + '% into the article, ') + (l.followed ? 'followed' : (l.kinds.join('+') || 'nofollow')) + ', anchor: ' + (l.anchor || '(no text)')); });
    return lines.join('\\n');
  }
`;
edit(ejs, [
  [`  function hostOf(h) { return String(h || '').toLowerCase().replace(/^https?:\\/\\//, '').replace(/^www\\./, '').replace(/[\\/?#].*$/, ''); }
`, `  function hostOf(h) { return String(h || '').toLowerCase().replace(/^https?:\\/\\//, '').replace(/^www\\./, '').replace(/[\\/?#].*$/, ''); }
` + logic],
  // empty input clears the verdict
  [`if (!src.trim()) { out.textContent = 'Paste HTML to list its links.'; status.textContent = 'Waiting for input'; return; }`,
   `if (!src.trim()) { out.textContent = 'Paste HTML to list its links.'; status.textContent = 'Waiting for input'; $('dl-verdict').hidden = true; return; }`],
  // verdict text goes first in the copied report
  [`    text = L.join('\\n');
    out.textContent = text;`,
   `    var verdictText = '';
    try { verdictText = renderVerdict(verdictFor(doc, { page: ($('dl-page').value || '').trim(), mine: domainList($('dl-domain').value), rivals: domainList($('dl-rivals').value) })); } catch (e) { $('dl-verdict').hidden = true; }
    text = (verdictText ? verdictText + '\\n\\n' : '') + L.join('\\n');
    out.textContent = text;`],
  [`['dl-html', 'dl-domain'].forEach(`, `['dl-html', 'dl-domain', 'dl-page', 'dl-rivals'].forEach(`]
]);

// ---------- 3. page copy, FAQ and schema ----------
const faqA = 'The verdict reads what the pasted HTML shows: whether a noindex or page-level nofollow rule is present, what the canonical tag says, when the page was published or updated, how many links the article sends to other sites and how many of them are followed. It marks a page "Skip it" when a hard problem shows up, "Check by hand" when something needs a look and "Looks fine" when none of its checks fire.';
const faqB = 'No. It cannot see traffic, domain authority or spam scores, because they are not in the HTML. It also cannot see the HTTP status of the page. Treat the verdict as a first filter, then check authority and traffic in a tool you trust.';
edit(ejs, [
  [`    <h2>How to Use the Report</h2>`,
   `    <h2>Is This Page Worth a Backlink? The Verdict at the Top</h2>
    <p>Paste a page you might ask for a link on and the report now starts with a short verdict. It applies the checks a link builder does by hand and shows the reasons beside the result:</p>
    <ul class="service-points">
      <li><strong>Indexing and canonical.</strong> A noindex rule, a canonical tag pointing elsewhere or a page-level nofollow means a link there will not do what you want.</li>
      <li><strong>Freshness.</strong> The publish or update date from the page's structured data or meta tags. A page untouched for over a year gets a "check by hand" note.</li>
      <li><strong>Outbound links.</strong> How many followed links the article sends to other sites, per 1,000 words, and how many look like business or service anchors. A long run of followed links to different companies can mean placements are sold.</li>
      <li><strong>Your link and rivals.</strong> Enter your domain to see whether the page already links to you and where in the article. List competitor domains to be warned if the page links to them.</li>
    </ul>
    <p>The verdict uses the HTML only. It cannot see the HTTP status, traffic or authority scores, so use it as a first filter. Our <a href="/tools/link-prospect-scorer">link prospect scorer</a> turns the rest of your checks into a pursue, hold or skip decision.</p>

    <h2>How to Use the Report</h2>`],
  [`<p>Run it on a page that links out to a partner,`, `<p>Run it on a page that links out to a partner,`],
  [`      <details>
        <summary>Does this tool store or send my data anywhere?<span class="faq-icon"></span></summary>`,
   `      <details>
        <summary>How does the checker decide whether a page is worth a backlink?<span class="faq-icon"></span></summary>
        <p>${faqA}</p>
      </details>
      <details>
        <summary>Does the verdict check traffic or domain authority?<span class="faq-icon"></span></summary>
        <p>${faqB}</p>
      </details>
      <details>
        <summary>Does this tool store or send my data anywhere?<span class="faq-icon"></span></summary>`],
  [`      { '@type': 'Question', name: 'Does this tool store or send my data anywhere?'`,
   `      { '@type': 'Question', name: 'How does the checker decide whether a page is worth a backlink?', acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(faqA)} } },
      { '@type': 'Question', name: 'Does the verdict check traffic or domain authority?', acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(faqB)} } },
      { '@type': 'Question', name: 'Does this tool store or send my data anywhere?'`],
  [`description: 'Paste a page HTML and list every link with its rel attribute: followed, nofollow, sponsored or ugc, internal or external. Free, no signup.',`,
   `description: 'Paste a page HTML to list every link with its rel attribute and get a short verdict on whether the page is worth a backlink. Free, no signup.',`]
]);
edit('server.js', [[`description: 'Paste a page HTML and see every link marked followed, nofollow, sponsored or ugc, internal or external. Catches page-level nofollow. Free, no signup.',`,
  `description: 'Paste a page HTML to see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink. Free.',`]]);
edit('data/tools.js', [[`summary: 'Paste a page HTML and see every link marked followed, nofollow, sponsored or ugc, internal or external, including page-level nofollow.'`,
  `summary: 'Paste a page HTML and see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink.'`]]);

// ---------- 4. styles ----------
fs.appendFileSync(path.join(root, 'public', 'css', 'tools.css'), `
/* dofollow checker: "worth a backlink?" verdict */
.dl-verdict{border:2px solid var(--line,#EAE0D2);border-radius:12px;padding:12px 14px;margin:0 0 12px;background:#fff}
.dl-verdict[hidden]{display:none}
.dl-verdict .dl-v-title{margin:0 0 2px;font-size:1.15rem;font-weight:800}
.dl-verdict .dl-v-facts{margin:0 0 8px;font-size:.85rem;color:#6b6459}
.dl-verdict ul{list-style:none;margin:0;padding:0}
.dl-verdict li{display:flex;gap:8px;margin:4px 0;font-size:.9rem}
.dl-verdict li:before{content:"";flex:none;width:9px;height:9px;border-radius:50%;margin-top:7px;background:#0EA5A0}
.dl-verdict li.dl-v-stop:before{background:#C6393E}.dl-verdict li.dl-v-check:before{background:#F5A623}
.dl-v-ok{border-color:#0EA5A0;background:#E6F6F4}.dl-v-ok .dl-v-title{color:#0B807C}
.dl-v-check{border-color:#F5A623;background:#FEF3DC}.dl-v-check .dl-v-title{color:#93600A}
.dl-v-skip{border-color:#C6393E;background:#FDECEC}.dl-v-skip .dl-v-title{color:#C6393E}
`);
console.log('applied');
