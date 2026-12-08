// Part 3: WebP hero images for JPG posts, fuller llms.txt, /services copy and FAQ. Run once.
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const root = path.join(__dirname, '..'); const p = f => path.join(root, f);
const swap = (file, a, b) => { const s = fs.readFileSync(p(file), 'utf8').replace(/\r\n/g, '\n'); if (!s.includes(a)) throw new Error(file + ': missing ' + a.slice(0, 60)); fs.writeFileSync(p(file), s.split(a).join(b)); };

// serve a WebP source only when the file really exists
swap('server.js', String.raw`src.replace(/.(png|jpe?g)$/i, '.webp')`, String.raw`src.replace(/\.(png|jpe?g)$/i, '.webp')`);
swap('views/pages/blog-post.ejs', String.raw`post.image.replace(/\.png$/, '.webp')`, 'webpOf(post.image)');
swap('views/pages/blog-post.ejs', String.raw`p.image.replace(/\.png$/, '.webp')`, 'webpOf(p.image)');

// llms.txt with tools and main guides
swap('server.js', "  res.type('text/plain').send(`# Contomatix", String.raw`  const toolLines = require('./data/tools').map(t => '- [' + t.title + '](' + site.baseUrl + '/tools/' + t.slug + '): ' + t.summary).join('\n');
  const guides = ['check-backlinks-of-website', 'ahrefs-domain-rating-drop', 'keyword-mapping', 'backlinks-example', '301-redirect-not-working', 'answer-engine-optimization-aeo-guide-2026', 'how-duckduckgo-ai-search-works-2026'];
  const guideLines = blogStore.getPublished().filter(p => guides.includes(p.slug)).map(p => '- [' + p.title + '](' + site.baseUrl + '/blog/' + p.slug + '): ' + p.excerpt).join('\n');
` + "  res.type('text/plain').send(`# Contomatix");
swap('server.js', '## Company\n- [About]', '## Free SEO tools\n${toolLines}\n\n## Guides\n${guideLines}\n\n## Company\n- [About]');

// /services: how to choose + FAQ (visible and schema)
const faqs = [
  ['Which SEO service should I start with?', 'Start with whatever is holding the site back. If pages are not indexed or load badly, start with technical SEO. If pages are indexed but rank on page two or lower for terms they cover well, links usually come next. If you do not know which pages should rank for which terms, start with keyword research.'],
  ['What is the difference between link building and guest posting?', 'Guest posting is one way to build links: we write a new article that another blog publishes with a link to you. Link building is the wider service, which also includes link insertions in existing articles and other outreach.'],
  ['What is the difference between on-page, off-page and technical SEO?', 'On-page SEO improves the content and structure of your own pages. Off-page SEO covers links, mentions and citations on other sites. Technical SEO covers crawling, indexing, speed and structured data.'],
  ['Do you work with agencies?', 'Yes. White-label SEO covers audits, link building, content and reporting delivered under your agency brand.']
];
const block = `<section>
  <div class="container" style="max-width:820px">
    <h2>How to choose the right service</h2>
    <p>Most sites do not need everything at once. Look at where the problem is. A page that Google has not indexed needs <a href="/services/technical-seo">technical SEO</a>. A page that is indexed but does not match what searchers want needs <a href="/services/keyword-research">keyword research</a> and <a href="/services/on-page-seo">on-page SEO</a>. A good page that is stuck below stronger sites usually needs <a href="/services/link-building">link building</a>, through <a href="/services/guest-posting">guest posts</a> and wider <a href="/services/off-page-seo">off-page work</a>. If you want to be named in AI answers as well as search results, add <a href="/services/ai-seo">AI SEO</a>. Agencies can hand the delivery to our <a href="/services/white-label-seo">white-label team</a>.</p>
    <p>You can check many of these things yourself first with our <a href="/tools">free SEO tools</a>.</p>
    <h2>Questions about our services</h2>
    <div class="faq-list">
${faqs.map(([q, a]) => `      <details>\n        <summary>${q}<span class="faq-icon"></span></summary>\n        <p>${a}</p>\n      </details>`).join('\n')}
    </div>
  </div>
</section>

<section class="cta">`;
swap('views/pages/services.ejs', '<section class="cta">', block);
const schema = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
fs.appendFileSync(p('views/pages/services.ejs'), '\n<script type="application/ld+json">\n  <%- JSON.stringify(' + JSON.stringify(schema) + ') %>\n</script>\n');

(async () => {
  const f = p('public/images/blog/maritime-digital-marketing-cover.jpg'); const w = f.replace(/jpg$/, 'webp');
  if (!fs.existsSync(w)) await sharp(f).webp({ quality: 78 }).toFile(w);
  console.log('webp', Math.round(fs.statSync(w).size / 1024), 'KB');
})();
