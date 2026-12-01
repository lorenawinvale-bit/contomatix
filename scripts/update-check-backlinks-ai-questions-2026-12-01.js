// Adds short direct answers to the AI prompts AnswerThePublic lists for "check backlinks of a website" (ChatGPT and
// Gemini, exported 1 Dec 2026), only where no earlier section already answers them. Also corrects one sentence that
// overstated the backlink monitor tool. usage: node scripts/update-check-backlinks-ai-questions-2026-12-01.js
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..'); const fp = path.join(root, 'data', 'blog.json');
const posts = JSON.parse(fs.readFileSync(fp, 'utf8')); const p = posts.find(x => x.slug === 'check-backlinks-of-website');
let c = p.content;
if (c.includes('<h2>More Questions About Checking Backlinks</h2>')) { console.log('already applied'); process.exit(0); }
const swap = (from, to) => { if (!c.includes(from)) throw new Error('not found: ' + from.slice(0, 80)); c = c.replace(from, () => to); };
const qa = (q, html) => `<h3>${q}</h3>\n<p>${html}</p>\n`;

swap('Our <a href="/tools/backlink-monitor-tool">backlink monitor tool</a> rechecks whether each logged link is still live.',
  'Our <a href="/tools/backlink-monitor-tool">backlink monitor tool</a> keeps that log in your browser and checks a link from the page source you paste in.');

const answers = [
  qa('Which Backlink Checker Gives the Most Accurate Results?', 'None can be called the most accurate for every site, because no tool sees the whole web. Search Console is Google\'s own sample for sites you own. A third-party checker is its own crawl. To choose, test two on your site, open ten links from each and see which list holds more links that really exist.'),
  qa('Can I Check Backlinks Without Creating an Account?', 'Partly. A Google search for your brand needs no account, and our <a href="/tools/dofollow-link-checker">dofollow link checker</a> reads pasted HTML without signup. Some backlink checkers show a limited preview before asking you to register. Search Console needs a Google account and a verified property.'),
  qa('What Is the Difference Between Referring Domains and Backlinks?', 'A backlink is one link; a referring domain is one site that links to you, however many links it sends. On 1 December 2026 our report showed 55 external links from 21 linking sites, so judge breadth by the second number.'),
  qa('How Do I Compare the Backlinks of Two Websites?', 'Run both through the same tool on the same day. Compare linking domains, how many of them fit your topic, which pages earn the links and the mix of followed and nofollow. Do not set a Search Console figure for your site beside a tool figure for the other one.'),
  qa('How Can I Find Backlinks My Competitors Have but I Do Not?', 'Export the linking domains for two or three competitors and for your site, then keep the domains that appear for them and not for you. Many tools call this a link gap or link intersect report. Open each page before you pitch it, and start with those that link to more than one competitor.'),
  qa('How Do I Check the Authority of Sites Linking to Me?', 'Read the page first: topic, real readers and where the link sits. Scores such as Domain Rating or Domain Authority come from tool companies, not Google, so use them to sort a list and not to judge it. If a score moved recently, see our guide to an <a href="/blog/ahrefs-domain-rating-drop">Ahrefs domain rating drop</a>.'),
  qa('How Do I Check Whether a Backlink Is Still Live?', 'Open the linking page, view its source and search for your domain. Confirm that the link is there, that it points to a working page and that its rel value has not changed. A page that now returns an error or redirects elsewhere counts as a link to follow up.'),
  qa('How Do I Export Backlinks to a Spreadsheet?', 'In Search Console open Links and press Export external links, choose More sample links or Latest links, and open the file in Google Sheets or Excel. Third-party tools have their own export buttons, and free plans may limit the rows.'),
  qa('How Do I Audit Backlinks Before a Website Redesign?', 'List every page that has an external link, starting with Top linked pages in Search Console and any tool export. Keep those addresses, or send each one to its closest new page with a permanent redirect. Our <a href="/tools/redirect-mapper">redirect mapper</a> helps pair old and new addresses. Check the same list again after launch.'),
  qa('How Do I Find Backlinks That Stopped Sending Referral Traffic?', 'In Google Analytics, open the referral rows for two periods of equal length and note the sites that fell to zero or close to it. Then open those pages: the link may be gone, moved lower or still there with fewer readers.'),
  qa('What Should a Backlink Report or Monitoring Tool Include?', 'At least the linking page, the target page, anchor text, rel value, the date first seen and whether the link is still live. Useful extras are alerts for lost links and a spreadsheet export. Our <a href="/blog/backlinks-report">backlinks report guide</a> has a template.'),
  qa('How Do I Get a Professional Backlink Audit?', 'Send the provider your site address, your Search Console export and what changed recently. Ask for the links they reviewed, the reason behind each verdict and what they would leave alone. Be wary of a report that is only a tool score. You can <a href="/contact">ask us for a review</a>.')
].join('');

swap('<h2>Questions About Spammy and Toxic Backlinks</h2>\n', '<h2>More Questions About Checking Backlinks</h2>\n' + answers);

if (/—/.test(c)) throw new Error('em dash');
const slugs = new Set(posts.map(x => x.slug)); const tools = require('../data/tools.js').map(t => t.slug);
for (const m of c.matchAll(/href="\/(blog|tools)\/([^"#?]+)"/g)) if (!(m[1] === 'blog' ? slugs.has(m[2]) : tools.includes(m[2]))) throw new Error('bad link ' + m[0]);
const words = h => h.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
console.log('words', words(p.content), '->', words(c));
p.content = c; p.updated = '2026-12-01';
fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8');
