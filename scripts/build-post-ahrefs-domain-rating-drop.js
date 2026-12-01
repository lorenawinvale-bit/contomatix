// Builds /blog/ahrefs-domain-rating-drop into data/blog.json and links to it from two related posts.
// Facts: Ahrefs DR4 announcement, two Ahrefs help articles and the free DR API docs (read 1 Dec 2026); live DR3/DR4
// pairs from the comparison page the announcement links; questions from AnswerThePublic's AI prompt export.
// Keywords: ../keyword-research/h2-keywords-ahrefs-domain-rating-drop.md. usage: node scripts/build-post-ahrefs-domain-rating-drop.js
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const root = path.join(__dirname, '..'); const fp = path.join(root, 'data', 'blog.json'); const img = path.join(root, 'public', 'images', 'blog');
const slug = 'ahrefs-domain-rating-drop';
const ext = (href, text) => `<a href="${href}" target="_blank" rel="nofollow noopener">${text}</a>`;
const ANN = 'https://ahrefs.com/blog/domain-rating-dr4/';
const CALC = 'https://help.ahrefs.com/ahrefs-terminology/site-explorer/what-is-ahrefs-domain-rating-and-how-is-it-calculated';
const WHY = 'https://help.ahrefs.com/ahrefs-terminology/why-has-there-been-a-drop-in-my-domain-rating-dr-recently-did-your-crawl-algorithm-change';
const API = 'https://docs.ahrefs.com/en/api/reference/public/get-domain-rating-free';
const CMP = 'https://detailed.com/dr-v4/';

(async () => {
  const fig = async (rel, alt, max) => { const m = await sharp(path.join(img, rel)).metadata(); return `<figure style="margin:20px 0;"><img src="/images/blog/${rel}" alt="${alt}" width="${m.width}" height="${m.height}" style="width:100%;${max ? `max-width:${max}px;` : ''}height:auto;border-radius:8px;border:1px solid #EAE0D2;" loading="lazy"></figure>`; };
  const info = await fig(`infographic-${slug}.png`, 'Infographic: if DR3 holds and DR4 is lower the model changed; if DR3 fell your links changed');
  const six = await fig(`proof/${slug}-six-hosts.png`, 'DR3 and DR4 on 1 December 2026: ahrefs.com 91 and 92, help.ahrefs.com 91 and 75, blogs.microsoft.com 96 and 87, facebook.github.io 94 and 85, github.io 94 and 62, notion.site 92 and 29');
  const shot = await fig(`proof/${slug}-live-check.png`, 'Live comparison for github.io on 1 December 2026 showing DR3 94 and DR4 62, a fall of 32 points', 640);
  const docs = await fig(`proof/${slug}-api-docs.png`, 'Documentation for the free Domain Rating API endpoint with the target, version and output parameters');

  const content = `<p class="article-updated" style="color: #6b6459; font-size: 0.85rem; font-style: italic; margin: -8px 0 20px;">Published: 1 December 2026</p>

<p>An <strong>Ahrefs domain rating drop</strong> around 1 December 2026 most often has one new cause: Ahrefs moved from DR3 to a new model called DR4. It is not the only cause. Your links can change in the same week. You can separate the two with three numbers, and this guide shows how.</p>
<p>We read Ahrefs' announcement, its help articles and its API documentation on rollout day, and compared old and new scores for six public hosts. Where Ahrefs does not publish something, we say so instead of guessing.</p>

<h2>Ahrefs Domain Rating Drop: The Short Answer</h2>
<p>Take your old saved score, then get today's DR3 and today's DR4 for exactly the same host.</p>
<ul>
<li><strong>DR3 is unchanged, DR4 is lower:</strong> the new model explains the fall.</li>
<li><strong>DR3 is lower than your saved score:</strong> something changed in your links or in the wider link graph.</li>
<li><strong>Both moved:</strong> you have two causes, and each can be measured.</li>
</ul>
<p>DR is a score Ahrefs calculates. A fall in it is not, by itself, a fall in Google rankings or visits, so check Search Console before you change anything.</p>
${info}

<h2>What Changed on 1 December: Ahrefs DR3 to DR4</h2>
<p>Ahrefs published a preview of DR4 on 5 November 2026 and scheduled it to reach its standard interface on 1 December. According to the announcement, the model changes in these ways:</p>
<ul>
<li><strong>A smaller pool of sites can influence the score.</strong> The number of sites with a DR4 rating is around half of those with DR3.</li>
<li><strong>Search traffic carries weight.</strong> Links from sites that Ahrefs estimates get organic search traffic count for more.</li>
<li><strong>Subdomains get their own scores.</strong> They no longer inherit the rating of the root domain.</li>
<li><strong>Spam-labelled domains score lower.</strong> Those with a DR3 score between 30 and 70 saw the largest falls, a median of about 15 to 20 points. Median changes for other domains were generally close to zero.</li>
</ul>
<p>Ahrefs also shared how the 1,000 domains with the most estimated traffic moved: 64.3% went up, 15.8% stayed the same and 19.9% went down. Among those that fell, the median fall was 4 points.</p>
<h3>Is DR4 Closer to Google Rankings?</h3>
<p>Partly. Ahrefs compared both scores with ranking positions across 10 million domains and hosts. For all hosts, the correlation with top three positions rose from 0.128 to 0.332. For subdomains it rose from 0.126 to 0.225. For root domains on their own, the same table shows it falling from 0.382 to 0.295. So the headline gain is real in Ahrefs' figures, but it does not apply to every kind of site. All of these are correlations, not proof that the score moves rankings.</p>

<h2>What Six Public Hosts Showed on Rollout Day</h2>
<p>We entered six public hosts into the comparison page that Ahrefs links from its announcement on 1 December 2026. These are hand-picked examples, so they show what can happen and not how often.</p>
${six}
<p>The pattern is clear in this small set. The main company site barely moved. The hosts that share a large platform fell the most, with github.io down 32 points and notion.site down 63. Not every subdomain collapsed: blogs.microsoft.com still scores 87 on its own, 9 points lower than before. Scores are Domain Rating by Ahrefs.</p>
${shot}

<h2>How to Tell DR4 From Lost Backlinks</h2>
<p>This is the part most reactions skip. One before and after number cannot tell you why a score moved, because it mixes two things. Three numbers can.</p>
<ol>
<li><strong>Your saved DR3:</strong> from an old report, an invoice, a spreadsheet or a screenshot, with its date.</li>
<li><strong>DR3 today:</strong> the old model, measured now.</li>
<li><strong>DR4 today:</strong> the new model, measured now.</li>
</ol>
<p>DR3 today minus your saved DR3 is the change that happened under the old rules. DR4 today minus DR3 today is the effect of the new model. Here is an example with made-up numbers: you saved 40, DR3 now reads 36 and DR4 reads 27. Four points belong to links or competitors, and nine points belong to the model. The total fall is 13.</p>
<h3>Where to Get DR3 and DR4 Today</h3>
<p>Ahrefs says DR3 stays available through its API for a short period after the switch and gives no end date, so record it now. Its free Domain Rating endpoint takes a target and a version. The default is DR3, and adding <code>version=dr4</code> returns the new score. It needs a free API key and does not consume API units, according to the documentation. The comparison page above shows both without a key.</p>
${docs}
<p>Use the same host every time. A root domain, a www version and a blog subdomain can now return different scores. If you have no saved score at all, you can still measure the model effect today, but you cannot date the rest. Look at lost referring domains for the past few months instead.</p>

<h2>Why Is My Ahrefs Domain Rating Dropping if DR3 Fell Too?</h2>
<p>If the old score also fell, the new model is not the whole story. The Ahrefs help centre lists four reasons a rating goes down:</p>
<ul>
<li><strong>Other sites gained more links.</strong> The score is relative, so others moving up can push you down.</li>
<li><strong>You lost strong followed links.</strong> Check lost referring domains and the pages that carried them.</li>
<li><strong>A followed link became nofollow.</strong> Nofollow links do not pass rating.</li>
<li><strong>Your referring domains lost rating.</strong> They then pass less to you.</li>
</ul>
<p>Open the lost links one by one. Some pages were deleted, some redirected and some edited. Our guides to <a href="/blog/check-backlinks-of-website">checking the backlinks of a website</a> and <a href="/blog/find-broken-backlinks">finding broken backlinks</a> cover that work, and our <a href="/tools/dofollow-link-checker">dofollow link checker</a> reads the rel value from pasted HTML.</p>

<h2>How Is Ahrefs Domain Rating Calculated?</h2>
<p>Domain Rating is a score from 0 to 100 for the strength of a site's link profile compared with others in Ahrefs' database. It does not measure content quality or domain age. Three rules explain most surprises:</p>
<ul>
<li><strong>A linking site shares its strength.</strong> Its rating is split among all the domains it links to. Ahrefs notes that a DR 26 site linking to five domains can pass more than a DR 73 site linking to 5,000.</li>
<li><strong>Only followed links count.</strong> Nofollow links may bring visitors, but they do not raise DR.</li>
<li><strong>The scale is logarithmic.</strong> Moving from 84 to 85 is harder than moving from 54 to 55.</li>
</ul>
<p>DR4 keeps the link-based idea and changes which links weigh how much. Ahrefs does not publish the full formula.</p>

<h2>Ahrefs DR Dropped Significantly: Where Big Falls Come From</h2>
<p>A fall of a few points can come from ordinary movement. A fall of twenty or more usually deserves one of these checks.</p>
<ul>
<li><strong>Is your site a subdomain?</strong> Free platforms are the clearest case. In Ahrefs' own examples, one sample hostingersite.com subdomain went from 92 to 1.9 and one sample notion.site subdomain from 92 to 0.</li>
<li><strong>Does your site carry the spam label?</strong> Ahrefs applies it with a machine learning model since January 2026, and you can filter for it in its backlink reports.</li>
<li><strong>Were your links mostly from sites with no search traffic?</strong> Those carry less weight now.</li>
<li><strong>Did one source supply most of your strength?</strong> A single large platform or network that lost standing can move many sites at once.</li>
</ul>
<p>Do not remove or disavow links only because a third-party score fell. The Google disavow tool affects how Google treats links, not how Ahrefs scores them. Our <a href="/blog/google-disavow-backlinks">disavow guide</a> explains when it is worth using.</p>

<h2>Domain Rating Dropped to 1, or DR Showing 0</h2>
<p>A reading near zero looks like a penalty, but check the plain explanations first.</p>
<ul>
<li>You typed a subdomain that used to borrow the root domain's score and now stands alone.</li>
<li>Far fewer sites receive a DR4 rating than a DR3 rating, so a thin profile may no longer register much.</li>
<li>The links you had came from pages that carry nofollow, or from sites that no longer count for much.</li>
<li>You checked a different host from the one you checked before.</li>
</ul>
<p>Run the root domain and the exact subdomain separately and write both down. If DR3 is also near zero, the profile was already thin.</p>

<h2>DR Fell but Traffic Did Not: What That Means</h2>
<p>Ahrefs added a section to its announcement on 18 November saying that Domain Rating and search traffic will not always move in the same direction. Links are one factor among many. Open Search Console and compare clicks, impressions and average position for the weeks before and after the change. If they held steady, you have a reporting problem to explain. If they fell too, look for causes on your own site and in Google's updates, because the score change alone does not explain it.</p>

<h2>What to Tell a Client or a Manager</h2>
<p>Send the three numbers with a plain sentence. For example: "Ahrefs changed how it calculates Domain Rating on 1 December. Under the old method our score is 36, and under the new one it is 27. The gap comes from the method. Four earlier points come from link changes that we are checking." Add two or three competitors measured on the same day, which Ahrefs also recommends, and show Search Console clicks beside the score.</p>
<p>Change any target written as a DR number. A contract that promised "DR 40" was written for a different ruler.</p>

<h2>How to Judge Linking Sites After DR4</h2>
<p>If you buy, earn or pitch links, a single DR threshold is now a weaker filter. Check these instead:</p>
<ol>
<li><strong>The exact host.</strong> Score the subdomain where your link will live, not only the root.</li>
<li><strong>Search traffic.</strong> Look for a site that people reach from search, and look at the trend as well as one month.</li>
<li><strong>Relevance.</strong> The page should make sense to someone interested in your topic.</li>
<li><strong>The link itself.</strong> Followed, nofollow, sponsored or ugc, and where it sits on the page.</li>
<li><strong>The page.</strong> A real article with a reason to link beats a list that links to anyone.</li>
</ol>
<p>Our <a href="/tools/link-prospect-scorer">link prospect scorer</a> turns checks like these into a pursue, hold or skip decision, and the guide to <a href="/blog/relevant-backlinks">relevant backlinks</a> goes further on fit.</p>

<h2>How to Increase Ahrefs Domain Rating After the Drop</h2>
<p>Work on the links, and let the score follow.</p>
<ol>
<li>Reclaim links you lost to deleted or moved pages with redirects or a short note to the publisher.</li>
<li>Publish something others have a reason to cite: your own data, a free tool or a clear reference page.</li>
<li>Pitch sites in your field that have real readers.</li>
<li>Ask partners, associations and suppliers who already mention you to add a link.</li>
<li>Skip packages that promise a DR number. A model change can erase a bought score overnight.</li>
</ol>

<h2>DR, URL Rating and Domain Authority</h2>
<ul>
<li><strong>Domain Rating (DR)</strong> rates a whole host's link profile, by Ahrefs.</li>
<li><strong>URL Rating (UR)</strong> rates a single page. The Ahrefs help centre says UR correlates with Google rankings better than DR. The DR4 announcement does not mention any change to UR.</li>
<li><strong>Domain Authority (DA)</strong> is a different company's score with its own data and formula, so a DA number and a DR number cannot be compared directly.</li>
</ul>
<p>None of the three is a Google score. Our guide to <a href="/blog/high-authority-backlinks">high authority backlinks</a> explains what Google itself says about links.</p>

<h2>Common Mistakes After a Domain Rating Drop</h2>
<ul>
<li>Comparing last month's DR3 with today's DR4 and calling the whole gap lost links.</li>
<li>Checking a different host version from the one in your old report.</li>
<li>Removing links in a hurry because a score moved.</li>
<li>Buying cheap links to push the number back up.</li>
<li>Reporting your score without competitors measured the same day.</li>
</ul>

<h2>Limits of This Guide</h2>
<ul>
<li>We read the documentation on 1 December 2026. Scores and pages can change after that.</li>
<li>Our six hosts are hand-picked and prove nothing about averages.</li>
<li>Ahrefs does not publish the full formula, so no outside guide can recalculate your score.</li>
<li>The announcement gives no end date for DR3 access.</li>
</ul>

<h2>Key Takeaways</h2>
<ul>
<li>Record DR3 and DR4 for the exact host, today.</li>
<li>DR3 against your old score shows link changes; DR4 against DR3 shows the model.</li>
<li>Subdomains, spam-labelled sites and profiles built on no-traffic links are the places to look for big falls.</li>
<li>Check Search Console before treating a score as a business problem.</li>
</ul>

<h2>Related Questions About a DR of 4</h2>
<p>"Ahrefs DR4" means version 4 of the model. "A DR of 4" means a score of 4 out of 100. AI tools often mix the two, so here are direct answers about the score.</p>
<h3>What Does an Ahrefs DR of 4 Mean?</h3>
<p>A DR of 4 means Ahrefs sees a very small link profile compared with other sites in its database. It says nothing directly about content quality or technical health.</p>
<h3>Is a DR of 4 Low for a New Website?</h3>
<p>It is low on the scale and ordinary for a new site, which has had little time to earn followed links. There is no official good score, so compare with sites that compete for the same searches.</p>
<h3>How Can I Increase My Ahrefs DR From 4?</h3>
<p>Earn followed links from more separate sites. Start with the easy, genuine ones: partners, suppliers, memberships and profiles that already know you. Then publish one thing worth citing, such as your own data or a free tool, and tell the people who write about your topic.</p>
<h3>How Does a DR of 4 Compare With a Domain Authority of 4?</h3>
<p>They cannot be compared directly. DR comes from Ahrefs and Domain Authority from Moz, with different link data and formulas. A 4 on one scale does not mean the same strength as a 4 on the other.</p>
<h3>Can a Website With DR 4 Still Rank on Google?</h3>
<p>Yes, it can. DR is not a Google score. A low-DR site has its best chance on specific queries where its page answers the question better than the others.</p>
<h3>Why Might My DR Stay at 4 After Gaining Backlinks?</h3>
<p>The new links may be nofollow, may come from sites that link to thousands of domains, or may carry little weight under DR4 because the linking site gets no search traffic. Ahrefs also has to find the links before they can count.</p>
<h3>What Backlinks Help a Site Move Beyond DR 4?</h3>
<p>Followed links from separate, relevant sites that have real search traffic help most. Ten links from ten good sites are a broader base than ten links from one site.</p>
<h3>How Long Does It Take to Improve a Low Domain Rating?</h3>
<p>No one can give an honest date. It depends on how many sites link to you, how strong they are and how fast the rest of the web gains links. Track it monthly and judge the trend.</p>
<h3>How Do I Check a Low-DR Site for Spammy Backlinks?</h3>
<p>List the referring domains, filter for the spam label if your tool offers one, and open the pages. Look for links on automated, hacked or unrelated pages. For your own site, the Search Console links report adds Google's sample.</p>
<h3>Which Tools Compare Backlink Profiles for Small Sites?</h3>
<p>Search Console is free for sites you own. For other sites you need a backlink tool with its own index. Pick one source for comparisons, because totals from different tools do not match.</p>
<h3>What Should a Link Building Service Promise for a Low-DR Site?</h3>
<p>It should show where links will come from, how they are earned, how paid links are marked and what each host's traffic looks like. A guaranteed DR number is a poor promise. For an audit or cleanup service, ask to see which links it would act on and why before anything is removed. See how we approach <a href="/services/link-building">link building</a>.</p>

<h2>Sources</h2>
<ul>
<li>${ext(ANN, 'Ahrefs: preview of DR4, published 5 November 2026')}</li>
<li>${ext(CALC, 'Ahrefs help centre: what Domain Rating is and how it is calculated')}</li>
<li>${ext(WHY, 'Ahrefs help centre: why a Domain Rating drops')}</li>
<li>${ext(API, 'Ahrefs API documentation: the free Domain Rating endpoint')}</li>
<li>${ext(CMP, 'DR3 and DR4 comparison page linked from the announcement')}</li>
</ul>

<h2>Frequently Asked Questions</h2>
<div class="post-faq">
<details>
<summary>Why did my Domain Rating drop on 1 December 2026?</summary>
<p>Ahrefs moved to DR4 that day. If your DR3 is unchanged and DR4 is lower, the new model is the reason. If DR3 fell too, check your links.</p>
</details>
<details>
<summary>What is Ahrefs DR4?</summary>
<p>It is the fourth version of Domain Rating. It uses a smaller pool of linking sites, gives more weight to sites with estimated search traffic and scores subdomains separately.</p>
</details>
<details>
<summary>Can I still see my old DR3 score?</summary>
<p>For a short period. Ahrefs says DR3 can still be compared through its API after the switch, and gives no end date.</p>
</details>
<details>
<summary>How often is Ahrefs Domain Rating updated?</summary>
<p>The pages we read give no fixed schedule. The score changes as Ahrefs finds new and lost links, so record the date with every reading.</p>
</details>
<details>
<summary>Can I see Ahrefs historical Domain Rating?</summary>
<p>Keep your own dated record. The free API endpoint returns the current score and its documentation lists no date setting.</p>
</details>
<details>
<summary>Does a DR drop hurt my Google rankings?</summary>
<p>The score itself does not, because Ahrefs calculates it. Lost links can matter, so check which links changed and what Search Console shows.</p>
</details>
<details>
<summary>What is a good Domain Rating after DR4?</summary>
<p>There is no official threshold. Measure your competitors on DR4 the same day and compare with them.</p>
</details>
<details>
<summary>Should I disavow links after a DR drop?</summary>
<p>Not for the score. Disavowing affects Google, not Ahrefs, and is meant for serious cases of manipulative links.</p>
</details>
</div>
`;

  // checks before writing
  if (/—/.test(content)) throw new Error('em dash');
  const posts = JSON.parse(fs.readFileSync(fp, 'utf8')); const slugs = new Set(posts.map(p => p.slug)); const tools = require('../data/tools.js').map(t => t.slug);
  for (const m of content.matchAll(/href="\/(blog|tools)\/([^"#?]+)"/g)) if (!(m[1] === 'blog' ? slugs.has(m[2]) : tools.includes(m[2]))) throw new Error('bad link ' + m[0]);
  if (content.search(/href="https?:/) < content.length * 0.1) throw new Error('external link too early');
  const post = {
    slug, title: 'Ahrefs Domain Rating Drop: DR4 or Lost Links? Quick Test', category: 'Link Building', author: 'Muhammad Reyan Nizami', date: '2026-12-01',
    excerpt: 'Ahrefs domain rating drop after DR4? Compare three numbers to split the new model from lost links, with live DR3 and DR4 examples and clear answers.',
    heroDiagram: `/images/blog/diagram-${slug}.svg`, image: `/images/blog/illus-${slug}.png`, content
  };
  const at = posts.findIndex(p => p.slug === slug); if (at >= 0) posts[at] = post; else posts.push(post);

  // inbound links from the two closest posts
  const link = (target, anchorText, sentence) => {
    const p = posts.find(x => x.slug === target); if (p.content.includes(`/blog/${slug}"`)) return;
    const i = p.content.indexOf(anchorText); if (i < 0) throw new Error('anchor spot missing in ' + target);
    p.content = p.content.slice(0, i) + sentence + '\n\n' + p.content.slice(i); p.updated = '2026-12-01';
  };
  link('high-authority-backlinks', '<h2>Frequently Asked Questions</h2>', `<p>Ahrefs changed its score on 1 December 2026. If yours moved, see how to read an <a href="/blog/${slug}">Ahrefs domain rating drop</a>.</p>`);
  link('check-backlinks-of-website', '<h2>Common Mistakes When You Check Backlinks</h2>', `<p>If a third-party score fell while you were checking, our guide to an <a href="/blog/${slug}">Ahrefs domain rating drop</a> separates the DR4 model change from lost links.</p>`);

  fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
  console.log('words', content.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, '| title', post.title.length, '| excerpt', post.excerpt.length);
})().catch(e => { console.error(e.message); process.exit(1); });
