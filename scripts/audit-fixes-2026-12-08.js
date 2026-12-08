// Small fixes from the 8 Dec audit: long meta descriptions, homepage image sizes, heavy JPGs, FAQ on one post. Run once.
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const root = path.join(__dirname, '..'); const p = f => path.join(root, f);
const swap = (file, a, b) => { const s = fs.readFileSync(p(file), 'utf8'); if (!s.includes(a)) throw new Error(file + ': missing ' + a.slice(0, 60)); fs.writeFileSync(p(file), s.replace(a, () => b)); };

swap('server.js', 'with nofollow, sponsored and ugc status and flags for insecure and shortened links. Free.', 'with nofollow, sponsored and ugc status, plus flags for insecure and short links. Free.');
swap('server.js', 'to find missing, duplicate, relative or misplaced canonical tags and compare them with the page URL. Free, no signup.', 'to find missing, duplicate, relative or misplaced canonical tags and compare them with the URL. Free, no signup.');
swap('views/pages/home.ejs', '<img src="<%= p.image %>" alt="<%= p.title %>" loading="lazy"', '<img src="<%= p.image %>" alt="<%= p.title %>" width="1200" height="630" loading="lazy"');

// FAQ for the one post without it; every answer restates what the article already says
const faq = [
  ['What is Dive Deeper in Google Discover?', 'It is a button Google is testing on Discover cards. Tapping it opens a Google-hosted, AI-generated overview of the topic with small link cards underneath, instead of opening the publisher page.'],
  ['Has Google launched Dive Deeper?', 'No. When this article was published on September 21, 2026 it was an early test, with no rollout timeline, no named test markets and no opt-out for publishers.'],
  ['What should publishers do about the Dive Deeper test?', 'Check in Search Console how much of your Google traffic comes from Discover, avoid rebuilding content around a feature that has not shipped, and keep working on being the source that AI summaries name and link to.']
];
const bf = 'data/blog.json'; const raw = fs.readFileSync(p(bf), 'utf8'); const blog = JSON.parse(raw);
const post = blog.find(x => x.slug === 'google-discover-dive-deeper-ai-test');
if (!post.content.includes('post-faq')) {
  post.content = post.content.trimEnd() + '\n\n<h2>Frequently Asked Questions</h2>\n<div class="post-faq">\n' + faq.map(([q, a]) => `<h3>${q}</h3>\n<p>${a}</p>`).join('\n') + '\n</div>\n';
  let out = JSON.stringify(blog, null, 2); if (raw.includes('\r\n')) out = out.replace(/\n/g, '\r\n'); if (raw.endsWith('\n')) out += '\n';
  fs.writeFileSync(p(bf), out);
}

(async () => {
  for (const n of ['seo-expert-springfield-ma', 'maritime-digital-marketing-cover', 'seo-camden-nj', 'search-engine-optimization-murfreesboro', 'seo-agency-mansfield-tx', 'digital-marketing-agency-mexico-reforma']) {
    const f = p(`public/images/blog/${n}.jpg`); const before = fs.readFileSync(f);
    const after = await sharp(before).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
    if (after.length < before.length * 0.9) fs.writeFileSync(f, after);
    console.log(n, Math.round(before.length / 1024), '->', Math.round(after.length / 1024), 'KB');
  }
})();
