// New images for /blog/check-backlinks-of-website with 1 Dec 2026 data: hero svg, cover, history flow, GA4 bars,
// cropped checker screenshot and the infographic. usage: node scripts/images-check-backlinks-2026-12-01.js
const { execFileSync } = require('child_process'); const fs = require('fs'); const path = require('path'); const sharp = require('sharp');
const { logoSvg, proofHtml, _h: { C, esc, lines } } = require('./diagram-lib.js');
const sc = __dirname; const img = path.join(sc, '..', 'public', 'images', 'blog'); const proof = path.join(img, 'proof');
const slug = 'check-backlinks-of-website';
const url = f => 'file:///' + f.replace(/\\/g, '/').replace(/ /g, '%20');
const cap = (html, out, w, h, sel) => execFileSync(process.execPath, [path.join(sc, 'capture-page.js'), url(html), out, `--w=${w}`, `--h=${h}`, '--sel=' + sel], { stdio: 'pipe' });
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" font-family="'Segoe UI',Arial,sans-serif"><rect width="${w}" height="${h}" fill="${C.bg}"/>${logoSvg(w, h)}${body}</svg>`;

// 1. hero: a link hub in the middle with the four methods around it, large type for the narrow hero column
const icon = {
  bars: '<path d="M17 45V32M31 45V19M45 45V26" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
  page: '<path d="M19 13h17l10 10v26a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3z" fill="none" stroke="#fff" stroke-width="4.5" stroke-linejoin="round"/><path d="M24 31h15M24 41h15" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>',
  search: '<circle cx="28" cy="28" r="13" fill="none" stroke="#fff" stroke-width="6"/><path d="M38 38l11 11" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
  globe: '<circle cx="31" cy="31" r="19" fill="none" stroke="#fff" stroke-width="4.5"/><ellipse cx="31" cy="31" rx="8.5" ry="19" fill="none" stroke="#fff" stroke-width="4"/><path d="M13 31h36" stroke="#fff" stroke-width="4"/>'
};
const card = (x, y, n, ic, grad, title, sub) => `<g transform="translate(${x} ${y})"><rect width="332" height="184" rx="24" fill="#fff" stroke="${C.line}" stroke-width="1.5" filter="url(#soft)"/><rect x="24" y="22" width="62" height="62" rx="18" fill="url(#${grad})"/><g transform="translate(24 22)">${icon[ic]}</g>`
  + `<text x="308" y="62" font-size="46" font-weight="800" fill="#E4D8C8" text-anchor="end">0${n}</text>` + lines(24, 128, [title], 29, C.ink, 800) + lines(24, 162, [sub], 21, C.mute) + '</g>';
const hero = svg(760, 640, `<defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2DD4BF"/><stop offset="1" stop-color="#0B807C"/></linearGradient><linearGradient id="ag" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBBF24"/><stop offset="1" stop-color="#EA8C0C"/></linearGradient><filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#5A4630" flood-opacity="0.12"/></filter></defs>`
  + `<circle cx="380" cy="350" r="176" fill="#0EA5A0" opacity="0.07"/><circle cx="380" cy="350" r="116" fill="#0EA5A0" opacity="0.08"/>`
  + `<path d="M380 350 C 300 350 196 330 196 272 M380 350 C 460 350 564 330 564 272 M380 350 C 300 350 196 370 196 428 M380 350 C 460 350 564 370 564 428" fill="none" stroke="#B9AE9C" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>`
  + card(30, 88, 1, 'bars', 'tg', 'Search Console', 'Links to a site you own') + card(398, 88, 2, 'page', 'ag', 'The linking page', 'Followed or nofollow?')
  + card(30, 428, 3, 'search', 'ag', 'Google search', 'Mentions of your brand') + card(398, 428, 4, 'globe', 'tg', 'Backlink checker', 'Any other website')
  + `<circle cx="380" cy="350" r="64" fill="#16192A" stroke="#fff" stroke-width="6" filter="url(#soft)"/><g transform="translate(380 350) rotate(-45)" fill="none" stroke-width="9"><rect x="-38" y="-14" width="46" height="28" rx="14" stroke="#2DD4BF"/><rect x="-8" y="-14" width="46" height="28" rx="14" stroke="#FBBF24"/></g>`);
fs.writeFileSync(path.join(img, `diagram-${slug}-v3.svg`), hero);

// 3. history flow
const checks = [['15 October 2026', '13', '4 linking sites'], ['6 November 2026', '38', '13 linking sites'], ['1 December 2026', '55', '21 linking sites']];
const history = svg(1000, 520, lines(28, 112, ['Our backlink history, saved check by check'], 36, C.ink, 800) + checks.map((c, i) => {
  const x = 28 + i * 330, last = i === 2, cx = x + 142;
  return `<rect x="${x}" y="150" width="284" height="250" rx="20" fill="${last ? C.teal : '#fff'}" stroke="${last ? C.teal : C.line}" stroke-width="2"/>`
    + lines(cx, 195, [c[0]], 22, last ? '#E6F6F4' : C.mute, 700, 'middle') + lines(cx, 292, [c[1]], 84, last ? '#fff' : C.ink, 800, 'middle')
    + lines(cx, 328, ['external links'], 22, last ? '#fff' : C.ink, 600, 'middle') + lines(cx, 374, [c[2]], 24, last ? '#fff' : C.teal, 800, 'middle')
    + (last ? '' : `<path d="M ${x + 292} 275 H ${x + 318}" stroke="${C.amber}" stroke-width="5"/><path d="M ${x + 310} 265 L ${x + 324} 275 L ${x + 310} 285 Z" fill="${C.amber}"/>`);
}).join('') + `<rect x="28" y="424" width="944" height="68" rx="14" fill="#16192A"/>` + lines(500, 466, ['Search Console shows today. Save an export each month to see the change.'], 24, '#fff', 600, 'middle'));

// 4. GA4 referral bars
const refs = [['An SEO tool', 132, 0], ['search.google.com', 58, 0], ['Our hosting panel', 24, 0], ['A site missing from the Links report', 13, 1], ['Product Hunt', 2, 1], ['designrush.com', 1, 1], ['goodfirms.co (13 links)', 0, 1]];
const ga = svg(1000, 690, lines(28, 112, ['What sent visits: GA4 referral sessions'], 36, C.ink, 800) + lines(28, 148, ['contomatix.com, 1 September to 30 November 2026'], 22, C.mute)
  + `<rect x="28" y="170" width="20" height="20" rx="5" fill="#B9AE9C"/>` + lines(58, 187, ['Tools and dashboards'], 20, C.ink, 600) + `<rect x="310" y="170" width="20" height="20" rx="5" fill="${C.teal}"/>` + lines(340, 187, ['Websites'], 20, C.ink, 600)
  + refs.map((r, i) => {
    const y = 212 + i * 58, len = r[1] ? Math.max(8, 440 * r[1] / 132) : 0;
    return `<rect x="28" y="${y}" width="944" height="50" rx="12" fill="#fff" stroke="${C.line}"/>` + lines(46, y + 33, [r[0]], 22, C.ink, 700)
      + (len ? `<rect x="450" y="${y + 13}" width="${len}" height="24" rx="8" fill="${r[2] ? C.teal : '#B9AE9C'}"/>` : '') + lines(450 + len + (len ? 14 : 0), y + 34, [String(r[1])], 24, r[1] ? C.ink : C.red, 800);
  }).join('') + lines(28, 656, ['Counts only visitors who accepted analytics cookies.'], 20, C.mute));

// 2. cover and 6. infographic are HTML pages, so they render with real fonts
const mark = `<svg width="44" height="44" viewBox="0 0 44 44" style="flex:none"><circle cx="22" cy="22" r="21" fill="#fff" stroke="#EAE0D2"/><g transform="scale(0.9167)"><path d="M 35.52 13.63 A 15.5 15.5 0 1 0 35.52 34.37" fill="none" stroke="#0EA5A0" stroke-width="4.2" stroke-linecap="round"/><line x1="35.52" y1="13.63" x2="24" y2="24" stroke="#C9BBA9" stroke-width="1.2"/><line x1="35.52" y1="34.37" x2="24" y2="24" stroke="#C9BBA9" stroke-width="1.2"/><circle cx="35.52" cy="13.63" r="3.1" fill="#F5A623"/><circle cx="35.52" cy="13.63" r="1.1" fill="#fff"/><circle cx="35.52" cy="34.37" r="3.1" fill="#14B8A6"/><circle cx="35.52" cy="34.37" r="1.1" fill="#fff"/><circle cx="24" cy="24" r="2" fill="#16192A"/></g></svg>`;
const base = (w, h, css, body) => `<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{width:${w}px;height:${h}px;background:#FAF5EF;font-family:'Segoe UI',Arial,sans-serif;color:#16192A;position:relative;overflow:hidden}.logo{position:absolute;display:flex;align-items:center;gap:10px;font-weight:700;font-size:21px}${css}</style></head><body>${body}</body></html>`;

const node = (x, y, t, col) => `<g transform="translate(${x} ${y})"><rect x="-66" y="-28" width="132" height="56" rx="14" fill="#fff" stroke="${col}" stroke-width="3"/><text y="7" text-anchor="middle" font-size="19" font-weight="700" fill="#16192A">${esc(t)}</text></g>`;
const cover = base(760, 475, `.logo{left:40px;top:32px}h1{position:absolute;left:40px;top:112px;width:400px;font-size:52px;line-height:1.08;font-weight:800;letter-spacing:-1px}h1 span{color:#0B807C}p{position:absolute;left:40px;top:322px;width:380px;font-size:23px;line-height:1.35;color:#6b6459}.pill{position:absolute;left:40px;top:402px;background:#16192A;color:#fff;font-size:19px;font-weight:700;border-radius:30px;padding:10px 22px}svg.net{position:absolute;right:0;top:0}`,
  `<svg class="net" width="320" height="475" viewBox="0 0 320 475" font-family="'Segoe UI',Arial,sans-serif"><circle cx="175" cy="238" r="172" fill="#E6F2EC"/><path d="M175 238 L92 92 M175 238 L232 128 M175 238 L96 386 M175 238 L236 352" stroke="#C9BBA9" stroke-width="3" stroke-dasharray="7 6" fill="none"/><circle cx="175" cy="238" r="62" fill="#0EA5A0"/><circle cx="168" cy="231" r="23" fill="none" stroke="#fff" stroke-width="7"/><path d="M185 248 L204 267" stroke="#fff" stroke-width="8" stroke-linecap="round"/>${node(96, 90, 'Directory', '#0EA5A0')}${node(232, 130, 'Blog', '#F5A623')}${node(98, 388, 'News site', '#F5A623')}${node(236, 350, 'Forum', '#0EA5A0')}</svg><div class="logo">${mark}Contomatix</div><h1>How to Check <span>Backlinks</span> of a Website</h1><p>Who links to a site, and which links send visitors</p><div class="pill">4 free ways</div>`);

const rows = [['goodfirms.co', 'no GA4 visit in three months', 13, '#0EA5A0'], ['designrush.com', '1 GA4 session', 8, '#14B8A6'], ['yahoo.co.jp', 'links to 3 of our pages', 6, '#FBBF24'], ['nav-ai.net', 'links to 4 of our pages', 5, '#F5A623'], ['17 other sites', '3 links or fewer each', 23, '#B9AE9C']];
const info = base(1376, 790, `.b1{position:absolute;right:-120px;top:-140px;width:440px;height:440px;border-radius:50%;background:rgba(20,184,166,.07)}.b2{position:absolute;left:-110px;bottom:-150px;width:420px;height:420px;border-radius:50%;background:rgba(249,115,22,.07)}.logo{left:56px;top:32px}h1{position:absolute;left:56px;top:76px;font-size:40px;font-weight:800;letter-spacing:-.5px}.sub{position:absolute;left:56px;top:132px;font-size:21px;color:#6b6459}.card{position:absolute;top:178px;height:446px;background:#fff;border-radius:22px;padding:26px 34px}.l{left:56px;width:780px;border:3px solid #0EA5A0}.r{right:56px;width:460px;border:3px solid #F5A623}.card h2{font-size:27px;font-weight:800;margin-bottom:4px}.l h2{color:#0B807C}.r h2{color:#B5730E}.tag{font-size:17px;color:#6b6459;margin-bottom:20px}.row{display:flex;align-items:center;gap:16px;margin-bottom:17px}.lab{width:280px;font-size:21px;font-weight:700;line-height:1.15}.lab small{display:block;font-size:15px;color:#6b6459;font-weight:400}.track{flex:1;height:30px;background:#F1EDE3;border-radius:15px;overflow:hidden}.fill{height:100%;border-radius:15px}.num{width:56px;font-size:28px;font-weight:800;text-align:right}ul{list-style:none;padding:0}li{margin-bottom:24px;font-size:22px;font-weight:700;line-height:1.25}li small{display:block;font-size:17px;color:#6b6459;font-weight:400;margin-top:2px;padding-left:24px}li:before{content:'';display:inline-block;width:12px;height:12px;border-radius:50%;background:#F5A623;margin-right:12px}.note{position:absolute;left:56px;right:56px;top:650px;height:100px;background:#16192A;color:#fff;border-radius:18px;display:flex;align-items:center;justify-content:center;gap:22px;padding:0 30px}.note b{font-size:50px;color:#5EEAD4;font-weight:800;white-space:nowrap}.note p{font-size:24px;line-height:1.35}.note em{font-style:normal;color:#FBBF24;font-weight:700}`,
  `<div class="b1"></div><div class="b2"></div><div class="logo">${mark}Contomatix</div><h1>Check Backlinks: Our Own Site as the Test</h1><div class="sub">Search Console on 1 December 2026. Google Analytics from 1 September to 30 November 2026.</div><div class="card l"><h2>Who links to us</h2><div class="tag">External links by linking site (total 55)</div>`
  + rows.map(r => `<div class="row"><div class="lab">${r[0]}<small>${r[1]}</small></div><div class="track"><div class="fill" style="width:${Math.round(100 * r[2] / 23)}%;background:${r[3]}"></div></div><div class="num">${r[2]}</div></div>`).join('')
  + `</div><div class="card r"><h2>Four ways to check</h2><div class="tag">Start free, go deeper later</div><ul><li>Search Console Links report<small>a sample, without link attributes</small></li><li>Open the linking page<small>read the anchor text and rel value</small></li><li>Search for brand mentions<small>find links and unlinked mentions</small></li><li>Use a backlink checker<small>for websites you do not own</small></li></ul></div><div class="note"><b>55 links</b><p>from 21 sites, yet <em>the site with the most links sent no GA4 visit</em>. Count first, then read.</p></div>`);

(async () => {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'cbimg-'));
  const page = (name, html) => { const f = path.join(tmp, name + '.html'); fs.writeFileSync(f, html); return f; };
  const coverPng = path.join(img, `illus-${slug}-v2.png`);
  cap(page('cover', cover), coverPng, 760, 475, 'body');
  await sharp(coverPng).webp({ quality: 86, effort: 5 }).toFile(coverPng.replace(/\.png$/, '.webp'));
  cap(page('history', proofHtml(history)), path.join(proof, `${slug}-history.png`), 1280, 900, 'body');
  cap(page('ga4', proofHtml(ga)), path.join(proof, `${slug}-ga4-referrals.png`), 1280, 1100, 'body');
  const infoFile = path.join(sc, `infographic-${slug}.html`); fs.writeFileSync(infoFile, info);
  cap(infoFile, path.join(img, `infographic-${slug}.png`), 1376, 790, 'body');
  // 5. the whole checker tool with the real links (needs the local server on port 3000)
  const toolShot = path.join(proof, 'dofollow-checker-goodfirms-full.png');
  console.log(execFileSync(process.execPath, [path.join(sc, 'capture-page.js'), 'http://localhost:3000/tools/dofollow-link-checker', toolShot, '--w=1100', '--h=1300', '--js=' + path.join(sc, 'shot-dofollow-checker-goodfirms.js'), '--sel=#shot'], { encoding: 'utf8' }));
  for (const f of [coverPng, path.join(proof, `${slug}-history.png`), path.join(proof, `${slug}-ga4-referrals.png`), path.join(img, `infographic-${slug}.png`), toolShot]) { const m = await sharp(f).metadata(); console.log(path.basename(f), m.width, m.height); }
})().catch(e => { console.error(e); process.exit(1); });
