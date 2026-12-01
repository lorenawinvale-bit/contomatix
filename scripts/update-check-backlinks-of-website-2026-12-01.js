// 1 Dec 2026 update of /blog/check-backlinks-of-website: answer-first intro, any-website, GA4, specific-page and
// backlink-history sections, and fresh first-party numbers (Search Console Links report on 1 Dec 2026, GA4 1 Sep to 30 Nov 2026).
// Queries come from this page's Search Console performance report (3 months, 477 queries, 0 clicks, average position 71.4).
// usage: node scripts/update-check-backlinks-of-website-2026-12-01.js   (safe to run twice)
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'); const fp = path.join(root, 'data', 'blog.json');
const posts = JSON.parse(fs.readFileSync(fp, 'utf8'));
const p = posts.find(x => x.slug === 'check-backlinks-of-website');
if (p.updated === '2026-12-01') { console.log('already applied'); process.exit(0); }
let c = p.content;
const swap = (from, to) => { if (!c.includes(from)) throw new Error('not found: ' + from.slice(0, 80)); c = c.replace(from, () => to); };
// replace everything from the start marker up to (not including) the end marker
const section = (start, end, to) => { const a = c.indexOf(start); const b = c.indexOf(end, a + start.length); if (a < 0 || b < 0) throw new Error('section not found: ' + start); c = c.slice(0, a) + to + c.slice(b); };

swap('Last updated: October 2026', 'Last updated: December 2026');

section('<p>To <strong>check backlinks of a website</strong>', '<h2>Method 1', `<p>To <strong>check backlinks of a website</strong> you own, open Google Search Console and click Links. For a website you do not own, enter its domain or page address into a backlink checker. Then open a few linking pages to see how each link is marked, because the total on its own says little.</p>

<h2>How to Check Backlinks of a Website: The Short Answer</h2>
<ul>
<li><strong>Your own website:</strong> the Links report in Search Console. It is free, it comes from Google and it is a sample.</li>
<li><strong>Someone else's website:</strong> a backlink checker that has its own index of the web.</li>
<li><strong>One specific page:</strong> open it under Top linked pages, or enter its exact address in a checker.</li>
<li><strong>Links that send visitors:</strong> the referral rows in Google Analytics.</li>
</ul>
<p>We ran these checks on our own site. On 1 December 2026 our Links report showed 55 external links from 21 sites, and 13 of them came from one directory. Google Analytics recorded no visit from that directory between 1 September and 30 November 2026. The headline number says one thing, the visits say another.</p>
<p>This guide shows four free ways to find backlinks to a website, how to read what you find and a monthly routine that takes about twenty minutes. If you want the report layout afterwards, our <a href="/blog/backlinks-report">backlinks report guide</a> covers it, and the <a href="/blog/backlinks-example">backlinks example</a> guide sorts our own links by type.</p>

`);

swap('alt="Table of our Search Console Links report: goodfirms.co 7 links, designrush.com 3, saasrankly.com 2"', 'alt="Table of our first Search Console Links check on 15 October 2026: goodfirms.co 7 links, designrush.com 3, saasrankly.com 2"');
swap('<figure style="margin:20px 0;"><img src="/images/blog/proof/check-backlinks-gsc-table.png"', '<p>The table below is from our first check on 15 October 2026, when the report showed 13 links from 4 sites. The figures under it are from 1 December 2026.</p>\n<figure style="margin:20px 0;"><img src="/images/blog/proof/check-backlinks-gsc-table.png"');
section('<li><strong>Total external links:</strong> 13.', '</ul>', `<li><strong>Total external links:</strong> 55. This is the count of links from outside the property that Google lists for it.</li>
<li><strong>Top linked pages:</strong> 18 pages have at least one link. The homepage has 25, and two free tools, the internal link checker and the LLM SEO checker, have 5 each.</li>
<li><strong>Top linking sites:</strong> goodfirms.co with 13, designrush.com with 8 and yahoo.co.jp with 6. Google trims values to the root domain and groups them.</li>
<li><strong>Top linking text:</strong> the list starts with "visit website", an empty anchor, "contomatix", "llms txt generator" and "ai powered seo tools".</li>
`);
swap('so treat your total as at least this many.', 'so treat your total as at least this many.');

swap('<h2>Method 2: Open the Linking Page and Read the Link</h2>', '<h2>Method 2: Check Backlinks Manually on the Linking Page</h2>');
swap('We did this for the largest linking site. The GoodFirms profile page contains two links to our homepage.', 'On 15 October 2026 we did this for our largest linking site. The GoodFirms profile page contained two links to our homepage.');
swap('Both carry <code>rel="nofollow noopener"</code> and open in a new tab. They were pasted into our', 'Both carried <code>rel="nofollow noopener"</code> and opened in a new tab. We pasted them into our');
swap('which reports the result below.', 'which reported the result below.');
swap('That changes how we read the report. The 7 links from the top site do not pass what a followed editorial link would. They still have value as a listing that people can click, but the real count of followed links from that site is zero.', 'That changes how we read the report. A nofollow link from a directory is not the same as a followed editorial link. It still has value as a listing that people can click, but on the page we opened, the count of followed links to us was zero.');

swap('<h2>Free Versus Paid Backlink Checkers</h2>', `<h2>How to Check Backlinks of Any Website, Including a Competitor</h2>
<p>Search Console only shows data for properties you have verified, so another company's links need a third-party checker. The steps are the same with most of them:</p>
<ol>
<li>Enter the domain to see the whole site, or one full address to see a single page.</li>
<li>Read the number of linking domains before the number of links, because one site can send hundreds.</li>
<li>Sort by the linking sites that are closest to your topic and open those pages.</li>
<li>Check the anchor text and the rel attribute on each page you open.</li>
<li>Note the pages that link to several similar sites, since they are the likeliest to consider yours.</li>
</ol>
<p>Free versions usually limit how many links or searches you get, so write down the date and the tool next to every number. Our guide on <a href="/blog/how-to-find-competitor-backlinks-2026">how to find competitor backlinks</a> turns the list into an outreach plan.</p>

<h2>Free Versus Paid Backlink Checkers</h2>`);

section('<h2>What About Google Analytics?</h2>', '<h2>How to Read What You Find</h2>', `<h2>How to Check Backlinks in Google Analytics (GA4)</h2>
<p>Google Analytics has no list of backlinks. What it shows is referral traffic: visits from people who clicked a link on another site. To see it:</p>
<ol>
<li>Open Reports and go to the Traffic acquisition report. In our property it sits under the Generate leads collection; many properties list it under Acquisition.</li>
<li>Change the table's main dimension to Session source / medium.</li>
<li>Type <code>referral</code> in the search box above the table.</li>
<li>Set the date range to at least three months, because small sites get few referral visits.</li>
</ol>
<h3>What Our GA4 Referrals Showed</h3>
<p>From 1 September to 30 November 2026 our property recorded 495 sessions. Reading the referral rows next to the Links report taught us three things.</p>
<ul>
<li><strong>The biggest referral rows were not earned links.</strong> An SEO tool's domain (132 sessions), search.google.com (58) and our hosting panel (24) add up to 214 sessions. None of the three is among our 21 linking sites, so we leave them out.</li>
<li><strong>A busy referrer was missing from Search Console.</strong> Another website sent 13 sessions, more than any other referrer apart from those three, yet it is not in our Links report.</li>
<li><strong>The most links did not mean the most visits.</strong> goodfirms.co has 13 links in the report and no session in GA4 for the period. Product Hunt sent 2 sessions and designrush.com sent 1.</li>
</ul>
<p>Our analytics only loads after a visitor accepts cookies, so real visits are likely higher than these counts. The report also names the referring domain rather than the article, so finding the exact page usually means searching that site for your brand.</p>
<h3>Is There a Google Analytics Backlink Checker?</h3>
<p>No. Analytics can only record a link that somebody clicked, so a backlink nobody uses never appears. Use it to find the links that bring people, and use the Links report or a backlink tool to find the rest.</p>

`);

swap('We have 13 links, but 4 linking sites. One site sending seven links is one relationship.', 'We have 55 links, but 21 linking sites. One site sending 13 links is still one relationship.');
swap('Our links point mostly at the homepage. That leaves our guides and services without external links, which is a content and outreach gap, not a technical one.', 'Our homepage takes 25 of the 55 links. The rest are spread thinly across tools, a few guides and one service page, which is a content and outreach gap, not a technical one.');
swap('alt="Infographic of our Search Console Links report by linking site and four ways to check backlinks"', 'alt="Infographic of our Search Console Links report on 15 October 2026 by linking site and four ways to check backlinks"');
swap('<figure style="margin:20px 0;"><img src="/images/blog/infographic-check-backlinks-of-website.png"', '<p>The graphic below sums up the routine with the figures from our 15 October check.</p>\n<figure style="margin:20px 0;"><img src="/images/blog/infographic-check-backlinks-of-website.png"');

section('<h2>How to Find Backlinks to Website Pages One at a Time</h2>', '<h2>Reading Anchor Text Across Your Links</h2>', `<h2>How to Find Backlinks to a Specific Page</h2>
<p>For a page on your own site:</p>
<ol>
<li>Open Links in Search Console and click More under Top linked pages.</li>
<li>Click the page you care about to see the sites that link to it.</li>
<li>Click a linking site to see the pages on that site that carry the link.</li>
</ol>
<p>For a page on another site, paste its exact address into a backlink checker and choose the single page option, not the whole domain. In our own report on 1 December 2026, the homepage had links from 6 sites and the LLM SEO checker from 3. This guide was not on the list at all, which means Search Console showed no external link to it. A page that matters to you and is missing from Top linked pages is a clear target for outreach.</p>

<h2>Backlink History: How to Track Backlinks Over Time</h2>
<p>The Links report shows the current picture and no timeline, so the history is the one you save yourself. Ours, from three checks:</p>
<ul>
<li><strong>15 October 2026:</strong> 13 external links from 4 sites.</li>
<li><strong>6 November 2026:</strong> 38 external links from 13 sites.</li>
<li><strong>1 December 2026:</strong> 55 external links from 21 sites.</li>
</ul>
<p>To keep that record, use the Export external links button each month. It offers More sample links and Latest links; save both files with the date in the name. Compare the lists of linking sites to see which are new and which have gone, then open the missing ones before assuming they are lost, because the report is a sample. Our <a href="/tools/backlink-monitor-tool">backlink monitor tool</a> rechecks whether each logged link is still live. History from before your first export is only available in tools that were already crawling those links.</p>

`);

section('<p>Look at the top linking text as a set.', '<h2>What to Do With What You Find</h2>', `<p>Look at the top linking text as a set. Ours mixes "visit website", our brand name, page and tool names, bare addresses and links with no text at all. That is a very ordinary profile for a young site, built mostly from directory buttons and brand mentions. If most of your anchors were exact-match commercial phrases, Google's link spam guidance on links with optimized anchor text would be the thing to review. A healthy mix is mostly brand, URL and descriptive text, with only an occasional keyword-based anchor placed by an editor.</p>

`);

swap('so our 13 is a minimum.', 'so our 55 is a minimum.');
swap('<li>We opened one linking page in full. The other linking sites blocked our fetch or were not opened, so their attributes are not stated.</li>', '<li>The attribute check covers one linking page, opened in full on 15 October 2026. We state no attributes for the others.</li>\n<li>Our GA4 figures count only visitors who accepted analytics cookies.</li>');
swap('<li>One site, one day. Your numbers will differ.</li>', '<li>All figures come from one small site. Your numbers will differ.</li>');

swap('On our own property on 6 November 2026 it showed 38 external links from 13 sites, which is the data behind our <a href="/blog/backlinks-example">backlinks example</a> guide.', 'On our own property on 1 December 2026 it showed 55 external links from 21 sites.');
swap('Ours shows 38 external links and 13,560 internal links on 6 November 2026, which is why the external number is the one to watch.', 'Ours showed 55 external links and 21,725 internal links on 1 December 2026, which is why the external number is the one to watch.');

swap('<details>\n<summary>How often should I check my backlinks?</summary>', `<details>
<summary>How do I find backlinks to a specific page?</summary>
<p>For your own page, open Top linked pages in the Search Console Links report and click the page. For any other page, enter its exact address in a backlink checker.</p>
</details>
<details>
<summary>Can I see old or lost backlinks?</summary>
<p>Search Console shows no history, so compare the exports you saved in earlier months. Some paid backlink tools keep their own record of new and lost links.</p>
</details>
<details>
<summary>How often should I check my backlinks?</summary>`);

if (/—/.test(c)) throw new Error('em dash');
const slugs = new Set(posts.map(x => x.slug)); const tools = require('../data/tools.js').map(t => t.slug);
for (const m of c.matchAll(/href="\/(blog|tools)\/([^"#?]+)"/g)) if (!(m[1] === 'blog' ? slugs.has(m[2]) : tools.includes(m[2]))) throw new Error('bad link ' + m[0]);

const words = h => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
console.log('words', words(p.content), '->', words(c));
p.content = c;
p.title = 'How to Check Backlinks of a Website: 4 Free Ways';
p.excerpt = 'How to check backlinks of a website for free: Search Console, the linking page, a Google search and GA4 referrals, shown with data from our own site.';
p.updated = '2026-12-01';
console.log('title', p.title.length, 'excerpt', p.excerpt.length);
fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
