// Internal links for page-1/2 posts (docs/page2-plan-2026-12-14.md). One short sentence each, or a wrap of existing words. Run once.
const fs = require('fs'); const path = require('path');
const file = path.join(__dirname, '..', 'data', 'blog.json');
const raw = fs.readFileSync(file, 'utf8'); const blog = JSON.parse(raw);
const a = (slug, text) => `<a href="/blog/${slug}">${text}</a>`;
const META = 'meta-keywords', INTL = 'international-link-building', DDG = 'how-duckduckgo-ai-search-works-2026', WIX = 'wix-seo-specialist', MAR = 'maritime-digital-marketing';

// [post, start of the paragraph, sentence to add at its end, target]
const add = [
  ['meta-description-length', 'Two more points matter for writing', `The keywords tag is a different story: see what Google says about ${a(META, 'meta keywords')}.`, META],
  ['international-seo-consultant-guide-2026', 'Domestic SEO optimizes one site', `Links are part of that decision too, and our guide to ${a(INTL, 'international link building')} gives a plan for one new market.`, INTL],
  ['multilingual-link-building-2026', 'A large share of Google searches', `For choosing a market and finding local sources there, see our ${a(INTL, 'international link building')} plan.`, INTL],
  ['what-is-llm-seo-2026', 'Check what the models are actually saying', `DuckDuckGo works differently again, as our look at ${a(DDG, 'DuckDuckGo AI search')} explains.`, DDG],
  ['answer-engine-optimization-aeo-guide-2026', 'An "answer engine" is any system', `DuckDuckGo runs two AI products of its own, covered in our ${a(DDG, 'DuckDuckGo AI search')} guide.`, DDG],
  ['what-is-ai-visibility-2026', 'AI visibility is how often', `Smaller engines can be worth a check too, for example ${a(DDG, 'DuckDuckGo Search Assist')}.`, DDG],
  ['is-sitemap-important-for-seo-2026', 'Your CMS probably already does it', `If your site runs on Wix and you want help beyond the sitemap, see what a ${a(WIX, 'Wix SEO specialist')} should handle.`, WIX],
  ['robots-txt-file', 'If your site is on a subdomain from a website builder', `Wix owners can also see what a ${a(WIX, 'Wix SEO specialist')} takes care of.`, WIX],
  ['b2b-telemarketing', 'It earns that cost back reliably', `Shipping and freight firms often fit this pattern, which our ${a(MAR, 'maritime digital marketing')} guide covers.`, MAR]
];

const plain = s => s.replace(/<[^>]+>/g, '');
for (const [slug, start, sentence, target] of add) {
  const post = blog.find(p => p.slug === slug); if (!post) throw new Error('no post ' + slug);
  if (post.content.includes(`/blog/${target}"`)) { console.log('already linked', slug, target); continue; }
  let done = false;
  post.content = post.content.replace(/<p>([\s\S]*?)<\/p>/g, (m, inner) => {
    if (done || !plain(inner).startsWith(start)) return m;
    done = true; return `<p>${inner} ${sentence}</p>`;
  });
  console.log(done ? 'added' : 'NOT FOUND', slug, '->', target);
}
// wrap existing words
const chk = blog.find(p => p.slug === 'on-page-seo-checklist');
if (!chk.content.includes(`/blog/${META}"`)) { chk.content = chk.content.replace('meta keyword tags', a(META, 'meta keyword tags')); console.log('wrapped on-page-seo-checklist ->', META); }

let out = JSON.stringify(blog, null, 2); if (raw.includes('\r\n')) out = out.replace(/\n/g, '\r\n'); if (raw.endsWith('\n')) out += '\n';
fs.writeFileSync(file, out);
