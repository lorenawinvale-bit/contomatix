// Images for /blog/ahrefs-domain-rating-drop: hero waterfall svg, cover, six-host dumbbell chart and infographic.
// The two real captures (live comparison, API docs) are made separately. usage: node scripts/images-ahrefs-domain-rating-drop.js
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const { logoSvg, proofHtml, _h: { C, lines } } = require('./diagram-lib.js');
const sc = __dirname; const img = path.join(sc, '..', 'public', 'images', 'blog'); const proof = path.join(img, 'proof');
const slug = 'ahrefs-domain-rating-drop';
const url = f => 'file:///' + f.replace(/\\/g, '/').replace(/ /g, '%20');
const cap = (html, out, w, h) => execFileSync(process.execPath, [path.join(sc, 'capture-page.js'), url(html), out, `--w=${w}`, `--h=${h}`, '--sel=body'], { stdio: 'pipe' });
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="'Segoe UI',Arial,sans-serif"><rect width="${w}" height="${h}" fill="${C.bg}"/>${logoSvg(w, h)}${body}</svg>`;

// 1. hero: waterfall that splits one fall into its two causes (example numbers, labelled as such)
const base = 500, k = 8.2; // pixels per point
const bar = (x, v, fill, label) => `<rect x="${x}" y="${base - v * k}" width="150" height="${v * k}" rx="16" fill="${fill}"/>` + lines(x + 75, base - v * k + 62, [String(v)], 50, '#fff', 800, 'middle') + lines(x + 75, base + 36, [label[0]], 24, C.ink, 800, 'middle') + lines(x + 75, base + 66, [label[1]], 21, C.mute, 400, 'middle');
const gap = (x, from, to, text, colour, bg) => `<path d="M ${x - 75} ${base - from * k} H ${x + 75}" stroke="${C.mute}" stroke-width="2" stroke-dasharray="5 6"/><rect x="${x - 40}" y="${base - from * k}" width="80" height="${(from - to) * k}" rx="8" fill="${bg}"/>` + lines(x, base - from * k - 16, [text], 28, colour, 800, 'middle');
const hero = svg(760, 640, lines(28, 108, ['Split the drop in two'], 40, C.ink, 800) + lines(28, 142, ['Example numbers'], 21, C.mute)
  + `<path d="M 28 ${base} H 732" stroke="${C.line}" stroke-width="4"/>`
  + bar(46, 40, '#16192A', ['DR3 before', 'your saved score']) + bar(305, 36, '#0B807C', ['DR3 today', 'old model']) + bar(564, 27, '#0EA5A0', ['DR4 today', 'new model'])
  + gap(250, 40, 36, '-4', '#C97A06', '#FBD9A0') + gap(510, 36, 27, '-9', '#C6393E', '#F8C4C5')
  + `<rect x="46" y="590" width="26" height="26" rx="7" fill="#FBD9A0"/>` + lines(84, 611, ['Links and competitors'], 22, C.ink, 700) + `<rect x="420" y="590" width="26" height="26" rx="7" fill="#F8C4C5"/>` + lines(458, 611, ['Model change'], 22, C.ink, 700));
fs.writeFileSync(path.join(img, `diagram-${slug}.svg`), hero);

// 2. dumbbell chart of the six hosts checked on 1 December 2026
const hosts = [['ahrefs.com', 91, 92], ['help.ahrefs.com', 91, 75], ['blogs.microsoft.com', 96, 87], ['facebook.github.io', 94, 85], ['github.io', 94, 62], ['notion.site', 92, 29]];
const X = v => 330 + (v - 20) * 7.7;
const chart = svg(1000, 690, lines(28, 112, ['Six public hosts, old score and new score'], 36, C.ink, 800) + lines(28, 148, ['Domain Rating by Ahrefs, checked on 1 December 2026'], 22, C.mute)
  + `<circle cx="40" cy="184" r="10" fill="#B9AE9C"/>` + lines(60, 191, ['DR3'], 21, C.ink, 700) + `<circle cx="136" cy="184" r="10" fill="${C.teal}"/>` + lines(156, 191, ['DR4'], 21, C.ink, 700)
  + hosts.map((h, i) => {
    const y = 244 + i * 70, down = h[2] < h[1];
    return `<rect x="28" y="${y - 30}" width="944" height="60" rx="13" fill="#fff" stroke="${C.line}"/>` + lines(46, y + 8, [h[0]], 22, C.ink, 700)
      + `<path d="M ${X(h[1])} ${y} H ${X(h[2])}" stroke="${down ? '#F3A6A8' : '#9ADBD6'}" stroke-width="8" stroke-linecap="round"/><circle cx="${X(h[1])}" cy="${y}" r="12" fill="#B9AE9C"/><circle cx="${X(h[2])}" cy="${y}" r="12" fill="${C.teal}"/>`
      + lines(X(Math.min(h[1], h[2])) - 22, y + 8, [String(Math.min(h[1], h[2]))], 22, C.ink, 800, 'end') + lines(X(Math.max(h[1], h[2])) + 22, y + 8, [String(Math.max(h[1], h[2]))], 22, C.ink, 800);
  }).join('') + lines(28, 668, ['Hand-picked examples, not a sample of the web.'], 20, C.mute));

// 3. cover and 4. infographic as HTML
const mark = `<svg width="44" height="44" viewBox="0 0 44 44" style="flex:none"><circle cx="22" cy="22" r="21" fill="#fff" stroke="#EAE0D2"/><g transform="scale(0.9167)"><path d="M 35.52 13.63 A 15.5 15.5 0 1 0 35.52 34.37" fill="none" stroke="#0EA5A0" stroke-width="4.2" stroke-linecap="round"/><line x1="35.52" y1="13.63" x2="24" y2="24" stroke="#C9BBA9" stroke-width="1.2"/><line x1="35.52" y1="34.37" x2="24" y2="24" stroke="#C9BBA9" stroke-width="1.2"/><circle cx="35.52" cy="13.63" r="3.1" fill="#F5A623"/><circle cx="35.52" cy="13.63" r="1.1" fill="#fff"/><circle cx="35.52" cy="34.37" r="3.1" fill="#14B8A6"/><circle cx="35.52" cy="34.37" r="1.1" fill="#fff"/><circle cx="24" cy="24" r="2" fill="#16192A"/></g></svg>`;
const page = (w, h, css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;background:#FAF5EF;font-family:'Segoe UI',Arial,sans-serif;color:#16192A;position:relative;overflow:hidden}.logo{position:absolute;display:flex;align-items:center;gap:10px;font-weight:700;font-size:21px}${css}</style></head><body>${body}</body></html>`;
const cover = page(760, 475, `.logo{left:40px;top:30px}h1{position:absolute;left:40px;top:102px;width:390px;font-size:50px;line-height:1.08;font-weight:800;letter-spacing:-1px}h1 span{color:#0B807C}p{position:absolute;left:40px;top:248px;width:370px;font-size:25px;line-height:1.35;color:#6b6459}.pill{position:absolute;left:40px;top:352px;background:#16192A;color:#fff;font-size:19px;font-weight:700;border-radius:30px;padding:10px 22px}.panel{position:absolute;right:34px;top:60px;width:268px;height:356px;background:#fff;border:2px solid #EAE0D2;border-radius:26px;box-shadow:0 16px 34px rgba(90,70,48,.14);text-align:center;padding-top:24px}.k{font-size:17px;font-weight:700;color:#6b6459;letter-spacing:2px}.v{font-size:86px;font-weight:800;line-height:1.05}.a{margin:6px auto 8px;width:104px;background:#FDECEC;color:#C6393E;border-radius:22px;font-size:24px;font-weight:800;padding:5px 0}`,
  `<div class="logo">${mark}Contomatix</div><h1>Ahrefs <span>Domain Rating</span> Drop</h1><p>Is it the new DR4 model, or did you lose links?</p><div class="pill">A three-number test</div><div class="panel"><div class="k">DR3</div><div class="v" style="color:#B9AE9C">94</div><div class="a">&#8595; 32</div><div class="k">DR4</div><div class="v" style="color:#0B807C">62</div><div style="font-size:15px;color:#6b6459">github.io, 1 December 2026</div></div>`);
const li = a => a.map(x => `<li>${x[0]}<small>${x[1]}</small></li>`).join('');
const info = page(1376, 790, `.b1{position:absolute;right:-120px;top:-150px;width:440px;height:440px;border-radius:50%;background:rgba(20,184,166,.07)}.logo{left:56px;top:30px}h1{position:absolute;left:56px;top:76px;font-size:40px;font-weight:800;letter-spacing:-.5px}.sub{position:absolute;left:56px;top:132px;font-size:21px;color:#6b6459}.card{position:absolute;top:180px;width:620px;height:444px;background:#fff;border-radius:22px;padding:28px 36px}.l{left:56px;border:3px solid #0EA5A0}.r{right:56px;border:3px solid #F5A623}h2{font-size:28px;font-weight:800;margin-bottom:6px}.l h2{color:#0B807C}.r h2{color:#B5730E}.sig{display:inline-block;font-size:18px;font-weight:700;border-radius:12px;padding:8px 14px;margin-bottom:22px}.l .sig{background:#E6F6F4;color:#0B807C}.r .sig{background:#FEF3DC;color:#93600A}ul{list-style:none;padding:0}li{margin-bottom:22px;font-size:22px;font-weight:700;line-height:1.25}li small{display:block;font-size:17px;color:#6b6459;font-weight:400;margin-top:3px;padding-left:26px}li:before{content:'';display:inline-block;width:12px;height:12px;border-radius:50%;background:#F5A623;margin-right:14px}.l li:before{background:#0EA5A0}.note{position:absolute;left:56px;right:56px;top:650px;height:100px;background:#16192A;color:#fff;border-radius:18px;display:flex;align-items:center;justify-content:center;gap:24px;padding:0 30px}.note b{font-size:42px;color:#5EEAD4;font-weight:800;white-space:nowrap}.note p{font-size:23px;line-height:1.35}.note em{font-style:normal;color:#FBBF24;font-weight:700}`,
  `<div class="b1"></div><div class="logo">${mark}Contomatix</div><h1>Why Did Your Domain Rating Drop?</h1><div class="sub">Compare your saved DR3, today's DR3 and today's DR4 for the same host.</div>`
  + `<div class="card l"><h2>The model changed</h2><div class="sig">DR3 holds steady, DR4 is lower</div><ul>${li([['Smaller pool of linking sites', 'about half as many sites get a DR4 score'], ['Search traffic weighs more', 'links from sites with estimated traffic count for more'], ['Subdomains stand alone', 'no more borrowing the root domain score'], ['Spam labels bite harder', 'large falls for spam-labelled DR 30 to 70 sites']])}</ul></div>`
  + `<div class="card r"><h2>Your links changed</h2><div class="sig">DR3 itself is lower than your saved score</div><ul>${li([['Followed links were lost', 'check lost referring domains'], ['A link became nofollow', 'nofollow links pass no rating'], ['Linking sites got weaker', 'they now pass less to you'], ['Others earned more links', 'the score is relative']])}</ul></div>`
  + `<div class="note"><b>Both can apply</b><p><em>DR3 now minus DR3 before</em> is your links. <em>DR4 minus DR3 now</em> is the new model.</p></div>`);

(async () => {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'drimg-'));
  const file = (name, html) => { const f = path.join(tmp, name + '.html'); fs.writeFileSync(f, html); return f; };
  const coverPng = path.join(img, `illus-${slug}.png`);
  cap(file('cover', cover), coverPng, 760, 475);
  await sharp(coverPng).webp({ quality: 86, effort: 5 }).toFile(coverPng.replace(/\.png$/, '.webp'));
  cap(file('chart', proofHtml(chart)), path.join(proof, `${slug}-six-hosts.png`), 1280, 900);
  const infoFile = path.join(sc, `infographic-${slug}.html`); fs.writeFileSync(infoFile, info);
  cap(infoFile, path.join(img, `infographic-${slug}.png`), 1376, 790);
  await sharp(path.join(img, `diagram-${slug}.svg`)).resize(760, 640).png().toFile(path.join(tmp, 'hero.png')); fs.copyFileSync(path.join(tmp, 'hero.png'), process.argv[2] || path.join(tmp, 'hero-copy.png'));
  for (const f of [coverPng, path.join(proof, `${slug}-six-hosts.png`), path.join(img, `infographic-${slug}.png`)]) { const m = await sharp(f).metadata(); console.log(path.basename(f), m.width, m.height); }
})().catch(e => { console.error(e); process.exit(1); });
