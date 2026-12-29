// 29 Dec 2026: techniques, steps, AI answers, self-audit tool, fresh figures. Run once.
const fs = require('fs'), path = require('path');
const fp = path.join(__dirname, '..', 'data', 'blog.json');
const posts = JSON.parse(fs.readFileSync(fp, 'utf8'));
const p = posts.find(x => x.slug === 'offpage-seo');
let c = p.content.replace(/\r\n/g, '\n');
const sub = (a, b) => { if (!c.includes(a)) throw new Error('missing: ' + a.slice(0, 80)); c = c.replace(a, () => b); };
const inp = 'width:100%;box-sizing:border-box;padding:11px 13px;border:1px solid #D9CCBA;border-radius:10px;font:inherit;background:#fff;';
const num = (id, label) => `<p style="margin:0;"><label for="${id}" style="font-size:0.86rem;">${label}</label><input id="${id}" type="number" min="0" inputmode="numeric" style="${inp}"></p>`;
const box = (id, label) => `<p style="margin:0 0 6px;"><label><input id="${id}" type="checkbox"> ${label}</label></p>`;
const img = (src, alt, w, h) => `<figure style="margin:20px 0;"><img src="${src}" alt="${alt}" width="${w}" height="${h}" style="width:100%;height:auto;border-radius:8px;border:1px solid #EAE0D2;" loading="lazy"></figure>`;

sub('Last updated: October 2026', 'Last updated: December 2026');

sub('<h2>What Off-Page SEO Means</h2>', `<h2 id="free-audit-tool">Free Off-Page SEO Audit Tool</h2>
<p>Take your numbers from the Links report in Search Console, tick what you have already done and get a to-do list. It runs in your browser, so nothing you type is sent to us. It is a self-audit and not a ranking score.</p>
<div style="border:2px solid #0EA5A0;border-radius:16px;padding:20px 22px;margin:18px 0;background:#fff;">
<form id="opa-form">
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-bottom:14px;">
${num('opa-links', 'External links')}${num('opa-sites', 'Linking sites')}${num('opa-home', 'Links to your home page')}${num('opa-mentions', 'Mentions without a link')}
</div>
${box('opa-anchor', 'I have sorted my anchor text')}${box('opa-rel', 'I have checked the rel value on key links')}${box('opa-profile', 'My profiles and listings match')}${box('opa-review', 'I ask customers for honest reviews')}${box('opa-paid', 'Paid links are marked sponsored or nofollow')}
<p style="margin:14px 0 0;"><button type="submit" class="btn btn-primary">Build my to-do list</button></p>
</form>
<div id="opa-out" aria-live="polite" style="margin-top:12px;"></div>
<button type="button" id="opa-dl" class="btn" hidden>Download as text</button>
</div>
<script src="/js/offpage-audit.js" defer></script>

<h2>What Off-Page SEO Means</h2>`);

sub('<h2>The Main Off-Page Activities, Ranked by Control</h2>', `<h2>Off-Page SEO Techniques That Are Worth Your Time</h2>
<p>On 29 December 2026 we read 8 pages from the first two Google result pages for "off page seo". All 8 cover links and guest posting, 7 cover content worth linking to and digital PR, 5 cover broken link building and only 3 cover AI answers. These are the techniques we would use, each with a way to prove it worked.</p>
<div style="overflow-x:auto;"><table class="content-table">
<thead><tr><th>Technique</th><th>What you do</th><th>How you know it worked</th></tr></thead>
<tbody>
<tr><td>Linkable assets</td><td>Publish original data, a free tool or a template</td><td>A site you never contacted links to it</td></tr>
<tr><td>Digital PR and journalist requests</td><td>Answer a reporter's question with a fact or a quote</td><td>A published article names you</td></tr>
<tr><td>Unlinked mentions</td><td>Ask a publisher to link the name they already use</td><td>The mention becomes a link</td></tr>
<tr><td>Broken link building</td><td>Offer your page in place of a dead link</td><td>The editor swaps the link</td></tr>
<tr><td>Guest posts and interviews</td><td>Write or speak for a site your buyers read</td><td>Referral visits, not only a link</td></tr>
<tr><td>Reviews and local listings</td><td>Ask customers, keep name and address the same</td><td>New reviews and matching profiles</td></tr>
<tr><td>Communities and podcasts</td><td>Answer questions where your buyers already are</td><td>Brand searches and direct visits grow</td></tr>
</tbody></table></div>
<p>Guest posting written only to place links sits close to Google's link spam rules, so choose hosts for their readers. Our guides cover <a href="/blog/find-broken-backlinks">broken backlinks</a> and <a href="/blog/link-reclamation">unlinked mentions</a> in detail.</p>
${img('/images/blog/offpage-seo-control.png', 'Off-page SEO techniques grouped by how much control you have over each one', 1376, 790)}

<h2>How to Do Off-Page SEO Step by Step</h2>
<ol>
<li><strong>Measure.</strong> Run the audit above and save the numbers.</li>
<li><strong>Pick one page to promote.</strong> Choose the page that gives a stranger the clearest reason to cite it.</li>
<li><strong>Collect the easy wins.</strong> Unlinked mentions, partners, suppliers and profiles you already qualify for.</li>
<li><strong>Pitch a short list.</strong> Ten relevant sites, each with a reason that fits that site, beat a hundred copies of one email.</li>
<li><strong>Record every result.</strong> Live link or mention, its address, its rel value and the date. The <a href="/tools/backlink-monitor-tool">backlink management tool</a> rechecks the links for you.</li>
<li><strong>Review each quarter.</strong> Keep what produced links, visits or enquiries and drop the rest.</li>
</ol>

<h2>Off-Page SEO and AI Answers</h2>
<p>People now ask ChatGPT, Gemini and Google's AI Overview for recommendations, and those answers often point to third-party pages. That gives off-page work a second job: being described correctly on other sites. We cannot show you a ranking formula for this, and we do not claim one. What you can do is practical. Ask each assistant the questions your buyers ask, note which sites it cites, and check whether you appear on them and whether the description is right.</p>

<h2>The Main Off-Page Activities, Ranked by Control</h2>`);

sub('<p>The audit points to three jobs:', '<p>By 28 December 2026 the Links report showed 47 external links, 26 of them to the home page and 18 from one directory, goodfirms.co. The total had grown from 24, but most of it still sits in listings.</p>\n<p>The audit points to three jobs:');

sub('<h2>Frequently Asked Questions</h2>', `<h3>How Do I Build Backlinks to a New Website?</h3>
<p>Start with links you can justify today: accurate business profiles, partners, suppliers and associations. Then publish one page with something others lack and tell a short list of relevant sites about it. Do not buy links for ranking; Google lists that as link spam.</p>
<h3>Which Tools Track Backlinks and Referring Domains?</h3>
<p>The Links report in Search Console is free for your own site. Paid backlink tools add other websites, history and alerts. To recheck a list of known links, our free <a href="/tools/backlink-monitor-tool">backlink management tool</a> reads each linking page, and our guide shows <a href="/blog/check-backlinks-of-website">five ways to check backlinks</a>.</p>
<h3>How Can I Tell Whether a Backlink Is Helping?</h3>
<p>You cannot isolate one link with certainty. Look for signs: the linking page is indexed, the link is followed, people click it, and the linked page gains impressions over the next weeks while nothing else on it changed.</p>
<h3>Is Off-Page SEO Still Relevant?</h3>
<p>Yes. Google's documentation still describes systems that use links, and other sites remain where people and AI assistants learn what others say about you. What has aged badly is bulk link building.</p>

<h2>Frequently Asked Questions</h2>`);

p.content = c;
p.title = 'Off-Page SEO: Techniques, Steps and a Free Audit Tool';
p.excerpt = 'Off-page SEO explained with a free audit tool, proven techniques, a step by step plan, AI answer checks and our own link numbers from December 2026.';
p.updated = '2026-12-29';
fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
console.log('ok', p.title.length, p.excerpt.length);
const shot = '/images/blog/proof/offpage-seo-audit-tool.png';
if (!p.content.includes(shot)) {
  const m = require('fs').existsSync(path.join(__dirname, '..', 'public', shot));
  if (m) {
    const buf = fs.readFileSync(path.join(__dirname, '..', 'public', shot));
    p.content = p.content.replace('<h2>What Off-Page SEO Means</h2>', `<p>Here is the tool filled in with our own figures from 28 December 2026, with two checks ticked.</p>
${img(shot, 'Off-page SEO audit tool filled with 47 external links and the to-do list it produced', buf.readUInt32BE(16), buf.readUInt32BE(20))}

<h2>What Off-Page SEO Means</h2>`);
    fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
    console.log('screenshot added');
  }
}
// Grammarly fixes (29 Dec 2026). Run with the steps above on a clean file.
let g = p.content;
g = g.replace(/((?:On|By) \d{1,2} (?:October|December) 2026) (?=we |our |the )/g, '$1, ')
  .replace(/Only 1 of 8 name /g, 'Only 1 of 8 names ')
  .replace(/in a sheet and repeat/g, 'in a sheet, and repeat')
  .replace(/<h3>Off Page SEO/g, '<h3>Off-Page SEO').replace(/<h3>SEO Offpage Audit/g, '<h3>Off-Page SEO Audit')
  .replace(/<h3>On Page and Off Page SEO/g, '<h3>On-Page and Off-Page SEO')
  .replace(/Off site SEO is/g, 'Off-site SEO is').replace(/an off page SEO tool/g, 'an off-page SEO tool').replace(/A short off page SEO checklist/g, 'A short off-page SEO checklist');
p.content = g;
fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
