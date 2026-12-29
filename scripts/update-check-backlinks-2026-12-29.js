// 29 Dec 2026: quick checker, comparison table, Bing method, 28 Dec figures. Run once.
const fs = require('fs'), path = require('path');
const fp = path.join(__dirname, '..', 'data', 'blog.json');
const posts = JSON.parse(fs.readFileSync(fp, 'utf8'));
const p = posts.find(x => x.slug === 'check-backlinks-of-website');
let c = p.content.replace(/\r\n/g, '\n');
const sub = (a, b) => { if (!c.includes(a)) throw new Error('missing: ' + a.slice(0, 80)); c = c.replace(a, () => b); };
const input = 'width:100%;box-sizing:border-box;padding:12px 14px;border:1px solid #D9CCBA;border-radius:10px;font:inherit;background:#fff;';

sub('<h2>How to Check Backlinks of a Website: The Short Answer</h2>', `<div style="border:2px solid #0EA5A0;border-radius:16px;padding:20px 22px;margin:22px 0;background:#fff;">
<p style="margin:0 0 4px;"><strong>Free quick check: is a page linking to you?</strong></p>
<p style="margin:0 0 14px;font-size:0.92rem;">Enter a page that should link to you and your domain. You see the link, its anchor text and whether it is followed or nofollow. No signup.</p>
<form id="qlc-form">
<p style="margin:0 0 10px;"><label for="qlc-page" style="font-size:0.88rem;">Linking page address</label><input id="qlc-page" type="text" inputmode="url" placeholder="https://example.com/article" style="${input}"></p>
<p style="margin:0 0 12px;"><label for="qlc-site" style="font-size:0.88rem;">Your domain</label><input id="qlc-site" type="text" inputmode="url" placeholder="yoursite.com" style="${input}"></p>
<button type="submit" class="btn btn-primary">Check this page</button>
</form>
<div id="qlc-out" aria-live="polite" style="margin-top:12px;"></div>
<p style="margin:10px 0 0;font-size:0.85rem;color:#6b6459;">This reads one page. It does not discover unknown links. For a whole list, use our <a href="/tools/backlink-monitor-tool">backlink management tool</a>.</p>
</div>
<script src="/js/quick-link-check.js" defer></script>

<h2>How to Check Backlinks of a Website: The Short Answer</h2>`);

sub('<p>We ran these checks on our own site.', `<div style="overflow-x:auto;"><table class="content-table">
<thead><tr><th>Free way</th><th>Best for</th><th>Works for another website?</th><th>Shows followed or nofollow?</th></tr></thead>
<tbody>
<tr><td>Search Console</td><td>Google's sample of your links</td><td>No</td><td>No</td></tr>
<tr><td>The linking page</td><td>Reading one link exactly</td><td>Yes</td><td>Yes</td></tr>
<tr><td>Google search</td><td>Brand mentions</td><td>Yes</td><td>Only after you open the page</td></tr>
<tr><td>Google Analytics</td><td>Links that send visits</td><td>No</td><td>No</td></tr>
<tr><td>Bing Webmaster Tools</td><td>Comparing with other sites</td><td>Yes, to compare</td><td>Open the linking page to confirm</td></tr>
</tbody></table></div>
<p>We ran the first four of these checks on our own site.`);

sub('This guide shows four free ways to find backlinks', 'This guide shows five free ways to find backlinks');
sub('<h2>Method 1: Search Console Links Report</h2>', '<h2>Method 1: View Your Backlinks in Search Console</h2>');

sub('<h2>How to Check Backlinks of Any Website, Including a Competitor</h2>', `<h2>Method 5: Bing Webmaster Tools</h2>
<p>Bing Webmaster Tools is free and has its own Backlinks report. Add your site and verify it; you can also import a property you already verified in Search Console. The report lists referring domains, linking pages and anchor texts as Bing sees them.</p>
<p>It also does something Search Console does not. According to <a href="https://www.bing.com/webmasters/help/backlinks-c3a334e8" target="_blank" rel="noopener">Microsoft's help page on backlinks</a>, you can put up to two other websites next to yours and see which domains link to them and not to you. The same page says the data is a representative set, not a complete profile. We have not used our own figures for this method, so what we say here comes from that documentation.</p>

<h2>How to Check Backlinks of Any Website, Including a Competitor</h2>`);

sub('keeps that log in your browser and checks a link from the page source you paste in.', 'imports that export, checks each linking page for you and keeps the log in your browser.');
sub('<a href="/tools/backlink-monitor-tool">backlink monitor tool</a>', '<a href="/tools/backlink-monitor-tool">backlink management tool</a>');
sub('<p>The Links report shows the current picture and no timeline, so the history is the one you save yourself. Ours, from three checks:</p>', '<p>The Links report shows the current picture and no timeline, so the history is the one you save yourself. Ours, from four checks:</p>');
sub('<li><strong>1 December 2026:</strong> 55 external links from 21 sites.</li>\n</ul>', '<li><strong>1 December 2026:</strong> 55 external links from 21 sites.</li>\n<li><strong>28 December 2026:</strong> 47 external links. The total fell by 8, which is why one check is never enough.</li>\n</ul>');
sub('The graphic below sums up who links to us and the four ways to check.', 'The graphic below sums up who links to us and the five ways to check.');
c = c.replace('infographic-check-backlinks-of-website.png?v=20261201', 'infographic-check-backlinks-of-website.png?v=20261229').replace('and four ways to check backlinks', 'and five ways to check backlinks');

p.content = c;
p.title = 'How to Check Backlinks of a Website: 5 Free Ways';
p.excerpt = 'Check backlinks of a website free: test one linking page here, then use Search Console, Google search, GA4 and Bing, with data from our own site.';
p.heroDiagram = '/images/blog/diagram-check-backlinks-of-website-v4.svg';
p.image = '/images/blog/illus-check-backlinks-of-website-v3.png';
p.updated = '2026-12-29';
fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
console.log('ok', p.title.length, p.excerpt.length);
// Questions from AnswerThePublic that the page did not answer yet.
if (!p.content.includes('Why Should I Check My Backlinks Regularly?')) {
  p.content = p.content.replace('<h2>Frequently Asked Questions</h2>', `<h3>Why Should I Check My Backlinks Regularly?</h3>
<p>Links change without notice. A publisher can remove your link, add nofollow to it or delete the page, and your own URL change can leave a link pointing at an error. Checking my backlinks once a month catches these while the publisher still remembers the article, which makes a fix easier to ask for.</p>
<h3>Which Backlink Monitoring Service Do I Need?</h3>
<p>Match it to the job. If you want to know whether a list of known links is still live, a free tool that rechecks linking pages is enough. If you need to discover new and lost links without keeping a list, you need a paid service with its own crawl of the web. Compare those on how often they recrawl, whether they send alerts and what the export contains.</p>

<h2>Frequently Asked Questions</h2>`);
  fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
  console.log('questions added');
}
// Grammarly punctuation fixes (29 Dec 2026).
let g = p.content;
for (const [a, b] of [
  ['it comes from Google and it is a sample', 'it comes from Google, and it is a sample'],
  ['On 1 December 2026 our Links report', 'On 1 December 2026, our Links report'],
  ['one thing, the visits say another', 'one thing; the visits say another'],
  ['On 15 October 2026 we did this', 'On 15 October 2026, we did this'],
  ['to 30 November 2026 our property', 'to 30 November 2026, our property'],
  ['On 1 December 2026 our report showed', 'On 1 December 2026, our report showed'],
  ['Get in touch</a> and we will audit', 'Get in touch</a>, and we will audit'],
  ['manipulative and you cannot get it removed', 'manipulative and you cannot get it removed'],
  ['check my backlinks on google?', 'check my backlinks on Google?']
]) { if (!g.includes(a)) console.log('not found:', a); g = g.split(a).join(b); }
p.content = g;
fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
