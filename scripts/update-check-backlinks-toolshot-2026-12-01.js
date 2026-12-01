// Points /blog/check-backlinks-of-website at the redesigned hero and the full dofollow checker screenshot,
// and records that the GoodFirms links were read again on 1 December 2026. Run after images-check-backlinks-2026-12-01.js.
const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const root = path.join(__dirname, '..'); const fp = path.join(root, 'data', 'blog.json'); const slug = 'check-backlinks-of-website';
const posts = JSON.parse(fs.readFileSync(fp, 'utf8')); const p = posts.find(x => x.slug === slug);
if (p.heroDiagram.endsWith('-v3.svg')) { console.log('already applied'); process.exit(0); }
let c = p.content;
const swap = (from, to) => { if (!c.includes(from)) throw new Error('not found: ' + from.slice(0, 80)); c = c.replace(from, () => to); };
(async () => {
  const m = await sharp(path.join(root, 'public', 'images', 'blog', 'proof', 'dofollow-checker-goodfirms-full.png')).metadata();
  const re = /<figure[^>]*><img src="\/images\/blog\/proof\/dofollow-checker-goodfirms-result\.png"[^>]*><\/figure>/;
  if (!re.test(c)) throw new Error('checker figure not found');
  c = c.replace(re, () => `<figure style="margin:20px 0;"><img src="/images/blog/proof/dofollow-checker-goodfirms-full.png" alt="Dofollow link checker with the two GoodFirms profile links pasted in: 2 web links, 0 followed, 2 nofollow" width="${m.width}" height="${m.height}" style="width:100%;height:auto;border-radius:8px;border:1px solid #EAE0D2;" loading="lazy"></figure>`);
  swap('which reported the result below.', 'which reported 0 followed and 2 nofollow. We read the page again on 1 December 2026 and found the same two values; the screenshot below is from that second check.');
  swap('The attribute check covers one linking page, opened in full on 15 October 2026.', 'The attribute check covers one linking page, opened on 15 October and again on 1 December 2026.');
  p.content = c; p.heroDiagram = `/images/blog/diagram-${slug}-v3.svg`;
  fs.writeFileSync(fp, JSON.stringify(posts, null, 2), 'utf8'); console.log('updated', m.width, m.height);
})().catch(e => { console.error(e.message); process.exit(1); });
