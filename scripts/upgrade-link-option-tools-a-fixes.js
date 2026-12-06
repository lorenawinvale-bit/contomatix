// Wording fixes after upgrade-link-option-tools-a.js: statements that were only true while no tool fetched a page.
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const patch = (slug, fn) => { const f = path.join(root, 'views', 'pages', slug + '.ejs'); let s = fs.readFileSync(f, 'utf8'); s = fn(s); fs.writeFileSync(f, s); console.log('fixed', slug); };
const need = (s, a) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 80)); };

patch('outbound-link-checker', s => {
  for (const [a, b] of [['It reads only the HTML you paste and never fetches any URL, so', 'It does not visit any of the links it lists, so'], ['It never fetches any URL, so', 'It does not visit any of the links it lists, so']]) { need(s, a); s = s.split(a).join(b); }
  return s;
});
patch('anchor-text-checker', s => {
  const a = 'view the source of a page, copy the HTML and paste it in. Nothing is sent anywhere.'; need(s, a);
  return s.replace(a, 'view the source of a page, copy the HTML and paste it in, or enter the page address and press Check page. HTML you paste is not sent anywhere.');
});
patch('canonical-tag-checker', s => {
  const re = /(name: 'Can I enter a URL instead of pasting the source\?', acceptedAnswer: \{ '@type': 'Answer', text: ')[^']*(' \})/;
  if (!re.test(s)) throw new Error('canonical schema answer not found');
  return s.replace(re, (m, a, b) => a + 'Yes. Enter the page URL and press Check page: our server downloads that one public page and its Link header, and your browser runs the check. A browser cannot read another site’s HTML by itself, which is why the download goes through our server. If a site blocks it, paste the source instead and it stays in your browser.' + b);
});
