// Adds inbound links to /tools/domain-rating-checker from the most relevant posts and tools (one sentence each, idempotent).
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const A = (t) => '<a href="/tools/domain-rating-checker">' + t + '</a>';
const posts = {
  'ahrefs-domain-rating-drop': { snippet: 'The comparison page above shows both without a key.', add: ' Our free ' + A('domain rating checker') + ' also shows DR3 and DR4 side by side for up to 10 hosts, with no key.' },
  'high-authority-backlinks': { snippet: 'Domain Authority, a score created by a third-party SEO company', add: ' To see the Domain Rating of any site you are weighing up, use our free ' + A('domain rating checker') + '.' },
  'backlink-analysis-tools-2026': { snippet: 'The three most common authority metrics', add: ' You can read Ahrefs\' Domain Rating for several sites at once with our free ' + A('domain rating checker') + '.' },
  'check-backlinks-of-website': { snippet: 'Scores such as Domain Rating or Domain Authority come from tool companies', add: ' If you want the Domain Rating of the sites that link to you, paste them into our free ' + A('domain rating checker') + '.' },
  'how-to-find-competitor-backlinks-2026': { snippet: 'the tool returns only the sites linking to at least one competitor but not to you.', add: ' To compare the Domain Rating of the sites you find, paste them into our free ' + A('domain rating checker') + '.' },
  'guest-posting-vs-niche-edits-2026': { snippet: 'each additional 10 DR points adds roughly 32%', add: ' You can read a site\'s DR3 and DR4 before you pay with our free ' + A('domain rating checker') + '.' }
};
const bp = path.join(root, 'data/blog.json');
const blog = JSON.parse(fs.readFileSync(bp, 'utf8'));
let n = 0;
for (const [slug, r] of Object.entries(posts)) {
  const p = blog.find((x) => x.slug === slug); if (!p) throw new Error('missing ' + slug);
  if (p.content.includes('/tools/domain-rating-checker')) { console.log('already', slug); continue; }
  const i = p.content.indexOf(r.snippet); if (i < 0) throw new Error(slug + ': snippet not found');
  const end = p.content.indexOf('</p>', i); const open = p.content.lastIndexOf('<p', i);
  if (end < 0 || open < 0 || p.content.slice(open, i).includes('</p>')) throw new Error(slug + ': not inside a paragraph');
  p.content = p.content.slice(0, end) + r.add + p.content.slice(end); n++;
}
const raw = fs.readFileSync(bp, 'utf8'); const indent = /^\[\n(\s+)/.exec(raw) ? /^\[\n(\s+)/.exec(raw)[1] : 2;
fs.writeFileSync(bp, JSON.stringify(blog, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
console.log('posts updated', n);

// tool pages
const swap = (f, a, b) => { const fp = path.join(root, f); const s = fs.readFileSync(fp, 'utf8').replace(/\r\n/g, '\n'); if (s.includes('/tools/domain-rating-checker')) { console.log('already', f); return; } if (!s.includes(a)) throw new Error(f + ': missing'); fs.writeFileSync(fp, s.replace(a, () => b)); };
swap('views/pages/dofollow-link-checker.ejs', 'so use it as a first filter. Our <a href="/tools/link-prospect-scorer">', 'so use it as a first filter. For the authority score, use our <a href="/tools/domain-rating-checker">domain rating checker</a>. Our <a href="/tools/link-prospect-scorer">');
swap('views/pages/link-prospect-scorer.ejs', 'Authority scores come from third-party tools', 'Authority scores come from third-party tools (our free <a href="/tools/domain-rating-checker">domain rating checker</a> reads one of them)');
console.log('tools done');
