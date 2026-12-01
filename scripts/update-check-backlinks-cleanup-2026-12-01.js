// Removes the repeated answers from /blog/check-backlinks-of-website and points the post at the new images
// made by images-check-backlinks-2026-12-01.js. usage: node scripts/update-check-backlinks-cleanup-2026-12-01.js
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const root = path.join(__dirname, '..'); const fp = path.join(root, 'data', 'blog.json'); const img = path.join(root, 'public', 'images', 'blog');
const posts = JSON.parse(fs.readFileSync(fp, 'utf8')); const slug = 'check-backlinks-of-website';
const p = posts.find(x => x.slug === slug);
if (p.image.endsWith('-v2.png')) { console.log('already applied'); process.exit(0); }
let c = p.content;
const swap = (from, to) => { if (!c.includes(from)) throw new Error('not found: ' + from.slice(0, 80)); c = c.replace(from, () => to); };
const words = h => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const before = words(c);

// 1. repeated answers: keep only the two that no earlier section covers
const a = c.indexOf('<h2>More Ways to Check Backlinks, Answered</h2>'); const b = c.indexOf('<h2>Frequently Asked Questions</h2>');
if (a < 0 || b < a) throw new Error('answers section not found');
const part = c.slice(a, b);
const keep = h3 => { const i = part.indexOf(`<h3>${h3}</h3>`); if (i < 0) throw new Error('missing ' + h3); const end = part.indexOf('</p>', i); return part.slice(i, end + 4); };
c = c.slice(0, a) + '<h2>Questions About Spammy and Toxic Backlinks</h2>\n' + keep('Check Spammy Backlinks') + '\n' + keep('What a Toxic Backlink Checker Score Means') + '\n\n' + c.slice(b);
swap('so treat your total as at least this many.', 'so treat your total as at least this many.');
swap('so a high count does not tell you how much each link is worth.</p>', 'so a high count does not tell you how much each link is worth. If your report shows no external links, Google has not listed any for the property yet, which is common on a new site.</p>');
swap('A backlink profile checker or a backlinks finder is only as good as its index, and a backlinks counter shows that index, not the web.', 'Any checker is only as good as its index, so its count describes that index, not the whole web.');
swap('Our dofollow link checker works as a do follow backlink checker for pasted HTML and lists this for every link.', 'Our dofollow link checker lists this for every link in pasted HTML.');

// 2. images
const figure = (src, alt, w, h, max) => `<figure style="margin:20px 0;"><img src="${src}" alt="${alt}" width="${w}" height="${h}" style="width:100%;${max ? `max-width:${max}px;` : ''}height:auto;border-radius:8px;border:1px solid #EAE0D2;" loading="lazy"></figure>`;
const dropFigure = file => { const re = new RegExp('<figure[^>]*><img src="' + file.replace(/[.\/]/g, '\\$&') + '"[^>]*></figure>\\n?'); if (!re.test(c)) throw new Error('figure not found ' + file); c = c.replace(re, ''); };
(async () => {
  const size = async f => sharp(path.join(img, f)).metadata();
  const history = await size(`proof/${slug}-history.png`); const ga = await size(`proof/${slug}-ga4-referrals.png`); const info = await size(`infographic-${slug}.png`);

  swap('<p>The table below is from our first check on 15 October 2026, when the report showed 13 links from 4 sites. The figures under it are from 1 December 2026.</p>', '<p>These are our figures from 1 December 2026.</p>');
  dropFigure('/images/blog/proof/check-backlinks-gsc-table.png');
  dropFigure('/images/blog/proof/check-backlinks-google-quote.png');
  c = c.replace(/<figure[^>]*><img src="\/images\/blog\/proof\/dofollow-checker-goodfirms-profile\.png" alt="([^"]*)"[^>]*><\/figure>/, (m, alt) => figure('/images/blog/proof/dofollow-checker-goodfirms-result.png', alt, 534, 327, 534));
  if (!c.includes('goodfirms-result.png')) throw new Error('checker figure not swapped');
  swap('<li><strong>1 December 2026:</strong> 55 external links from 21 sites.</li>\n</ul>', '<li><strong>1 December 2026:</strong> 55 external links from 21 sites.</li>\n</ul>\n' + figure(`/images/blog/proof/${slug}-history.png`, 'Our backlink history: 13 external links from 4 sites on 15 October 2026, 38 from 13 sites on 6 November and 55 from 21 sites on 1 December', history.width, history.height));
  swap('Reading the referral rows next to the Links report taught us three things.</p>\n', 'Reading the referral rows next to the Links report taught us three things.</p>\n' + figure(`/images/blog/proof/${slug}-ga4-referrals.png`, 'GA4 referral sessions from 1 September to 30 November 2026: an SEO tool 132, search.google.com 58, hosting panel 24, a site missing from the Links report 13, Product Hunt 2, designrush.com 1, goodfirms.co 0', ga.width, ga.height) + '\n');
  swap('<p>The graphic below sums up the routine with the figures from our 15 October check.</p>', '<p>The graphic below sums up who links to us and the four ways to check.</p>');
  c = c.replace(/<figure[^>]*><img src="\/images\/blog\/infographic-check-backlinks-of-website\.png"[^>]*><\/figure>/, () => figure(`/images/blog/infographic-${slug}.png?v=20261201`, 'Infographic of our 55 external links by linking site on 1 December 2026 and four ways to check backlinks', info.width, info.height));
  if (!c.includes('?v=20261201')) throw new Error('infographic not swapped');

  if (/—|<figcaption/.test(c)) throw new Error('em dash or figcaption');
  console.log('words', before, '->', words(c));
  p.content = c; p.heroDiagram = `/images/blog/diagram-${slug}-v2.svg`; p.image = `/images/blog/illus-${slug}-v2.png`;
  fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
})().catch(e => { console.error(e.message); process.exit(1); });
