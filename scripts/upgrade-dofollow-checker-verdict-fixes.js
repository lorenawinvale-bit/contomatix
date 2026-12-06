// Two fixes to the verdict added by upgrade-dofollow-checker-verdict.js:
// 1. canonical was compared with itself when no page address was given; now it is only compared with the page address or og:url.
// 2. the verdict is shown once on screen (box) and the copied report still starts with it.
const fs = require('fs'); const path = require('path');
const fp = path.join(__dirname, '..', 'views', 'pages', 'dofollow-link-checker.ejs'); let s = fs.readFileSync(fp, 'utf8');
const swap = (a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 80)); s = s.replace(a, () => b); };

swap(String.raw`var pageUrl = o.page || ogUrl || canonical, pageHost = hostOf(pageUrl);`,
     String.raw`var pageUrl = o.page || ogUrl, pageHost = hostOf(pageUrl || canonical);`);
swap(String.raw`var canonicalState = 'none'; if (canonical) { var abs = canonical; canonicalState = !pageUrl || !normUrl(pageUrl) ? 'unknown' : (normUrl(abs) === normUrl(pageUrl) ? 'self' : 'other'); }`,
     String.raw`var canonicalState = 'none'; if (canonical) { canonicalState = !pageUrl || !normUrl(pageUrl) || !normUrl(canonical) ? 'unknown' : (normUrl(canonical) === normUrl(pageUrl) ? 'self' : 'other'); }`);
swap(String.raw`    text = (verdictText ? verdictText + '\n\n' : '') + L.join('\n');
    out.textContent = text;`,
     String.raw`    var report = L.join('\n');
    text = (verdictText ? verdictText + '\n\n' : '') + report; // the copied report starts with the verdict; the box above already shows it
    out.textContent = report;`);
fs.writeFileSync(fp, s); console.log('fixed');
