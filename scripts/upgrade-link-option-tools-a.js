// Group A of docs/link-option-tools.md: eight tools that read a page's HTML now also accept a page address (the guarded
// /api/fetch-page endpoint). Adds the address field, the script hook, honest privacy wording, one new FAQ each and meta text.
// usage: node scripts/upgrade-link-option-tools-a.js   (run once)
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(root, f), s);
const must = (s, a, label) => { if (!s.includes(a)) throw new Error(label + ' missing: ' + a.slice(0, 90)); };

const PRIVACY = 'It depends on how you use it. HTML or text you paste is analysed in your browser and nothing is uploaded. If you enter a link, our server downloads that one public page for you and passes it to your browser. We do not store the page or the address, but like any request to our site it appears in our hosting provider logs.';
const LINK_Q = 'Can I enter a link instead of pasting the HTML?';
const LINK_A = 'Yes. Enter the page address and press Check page. The tool downloads that one public page and runs the same check. If a site refuses automated visits, or builds its content with JavaScript, open the page in your browser and paste the HTML instead.';
const READ_Q = 'Can I check an article by its link?';
const READ_A = 'Yes. Enter the page address and press Check page. The tool downloads the page and scores its article text. If a site blocks the download, copy the text and paste it into the box instead.';

const tools = {
  'heading-checker': {
    field: { before: '        <div>\n          <label for="hc-input">Paste your page HTML</label>', id: 'hc', newLabel: ['Paste your page HTML</label>', 'Or paste your page HTML</label>'] },
    hook: [`  $('hc-input').addEventListener('input', run);`, `\n  PageFetch.attach({ input: 'hc-page', button: 'hc-fetch', note: 'hc-note', fill: function (r) { PageFetch.set('hc-input', r.html); } });`],
    text: [['Paste a page\'s HTML and this <strong>free heading checker</strong>', 'Paste a link or a page\'s HTML and this <strong>free heading checker</strong>'],
           ['Paste the HTML into the box. The check runs in your browser and nothing is uploaded.', 'Paste the HTML into the box, or enter the page address and press Check page. Pasted HTML stays in your browser.']],
    meta: [['Paste a page HTML to see its H1-H6', 'Paste a link or page HTML to see its H1-H6']]
  },
  'internal-link-checker': {
    urlInput: { id: 'il', old: `<input type="text" id="il-url" placeholder="e.g. https://example.com/blog/my-post/">` },
    hook: [`  $('il-body').addEventListener('change', run);`, `\n  PageFetch.attach({ input: 'il-url', button: 'il-fetch', note: 'il-note', fill: function (r) { PageFetch.set('il-html', r.html); } });`],
    text: [['Paste a page\'s HTML and this <strong>free internal link checker</strong>', 'Paste a link or a page\'s HTML and this <strong>free internal link checker</strong>'],
           ['Enter the page URL so the tool can tell internal links from external ones. Nothing is uploaded.', 'Enter the page URL and press Check page to load it, or paste the HTML yourself. Pasted HTML stays in your browser.'],
           ['<label for="il-html">Paste the page HTML</label>', '<label for="il-html">Or paste the page HTML</label>']],
    meta: [['Paste a page HTML to sort its links', 'Paste a link or page HTML to sort its links']]
  },
  'outbound-link-checker': {
    field: { before: '        <div>\n          <label for="ol-input">Page HTML</label>', id: 'ol', newLabel: ['>Page HTML</label>', '>Or paste the page HTML</label>'] },
    hook: [`  $('ol-domain').addEventListener('input', render);`, `\n  PageFetch.attach({ input: 'ol-page', button: 'ol-fetch', note: 'ol-note', fill: function (r) { PageFetch.set('ol-input', r.html); } });`],
    text: [['Paste the HTML of a page and this <strong>outbound link checker</strong>', 'Paste a link or the HTML of a page and this <strong>outbound link checker</strong>'],
           ['It runs in your browser: nothing is uploaded.', 'HTML you paste stays in your browser.'],
           ['Paste the HTML into the box. The check runs in your browser and nothing is uploaded.', 'Paste the HTML into the box, or enter the page address and press Check page. Pasted HTML stays in your browser.'],
           ['<h3>Outbound Link Check: Paste the HTML, Nothing Is Uploaded</h3>', '<h3>Outbound Link Check: Paste a Link or the HTML</h3>'],
           ['The tool reads only what you paste and never fetches any URL, so your page stays in your browser.', 'HTML you paste stays in your browser. If you enter a link instead, our server downloads that one public page for you and your browser does the check.']],
    meta: [['Paste a page HTML and list every external link', 'Paste a link or page HTML and list every external link']]
  },
  'anchor-text-checker': {
    field: { before: '        <div>\n          <label for="at-input">Anchor texts, or page HTML</label>', id: 'at', newLabel: ['Anchor texts, or page HTML</label>', 'Anchor texts, or page HTML (or enter a page address above)</label>'] },
    hook: [`  $('at-copy').addEventListener('click', function () {`, `  PageFetch.attach({ input: 'at-page', button: 'at-fetch', note: 'at-note', fill: function (r) { PageFetch.set('at-input', r.html); } });\n  $('at-copy').addEventListener('click', function () {`, 'before'],
    text: [[', and it runs in your browser, so nothing is sent anywhere.', '. Text and HTML you paste stay in your browser; if you enter a page link, our server downloads that one page for you.']],
    meta: []
  },
  'canonical-tag-checker': {
    urlInput: { id: 'ct', old: `<input id="ct-url" type="text" placeholder="https://example.com/blog/my-post/" autocomplete="off">` },
    hook: [`  ['ct-url', 'ct-html', 'ct-header'].forEach(function (id) { $(id).addEventListener('input', run); });`, `\n  PageFetch.attach({ input: 'ct-url', button: 'ct-fetch', note: 'ct-note', fill: function (r) { PageFetch.set('ct-header', r.link || ''); PageFetch.set('ct-html', r.html); } });`],
    text: [['Paste a page\'s URL and its HTML source and this <strong>free canonical tag checker</strong>', 'Enter a page\'s URL (or paste its HTML source) and this <strong>free canonical tag checker</strong>'],
           ['<label for="ct-html">Page HTML source (view-source, copy all, paste)</label>', '<label for="ct-html">Or paste the page HTML source (view-source, copy all, paste)</label>']],
    faqRewrite: { q: ['Why do I need to paste the source instead of entering a URL?', 'Can I enter a URL instead of pasting the source?'], a: ['Browsers block a page from reading another site\'s HTML, and fetching it through a server would mean sending your data to us. Pasting keeps everything in your browser.', 'Yes. Enter the page URL and press Check page: our server downloads that one public page and its Link header, and your browser runs the check. A browser cannot read another site\'s HTML by itself, which is why the download goes through our server. If a site blocks it, paste the source instead and it stays in your browser.'] },
    meta: [['Paste a page URL and its HTML source to find', 'Enter a page URL (or paste its HTML source) to find']]
  },
  'technical-seo-audit-tool': {
    urlInput: { id: 'ta', old: `<input type="text" id="ta-url" placeholder="https://example.com/page" autocomplete="off">` },
    hook: [`  ['ta-html', 'ta-url'].forEach(function (id) { $(id).addEventListener('input', run); });`, `\n  PageFetch.attach({ input: 'ta-url', button: 'ta-fetch', note: 'ta-note', fill: function (r) { PageFetch.set('ta-html', r.html); } });`],
    text: [['Paste a page\'s HTML and this <strong>SEO page audit</strong>', 'Paste a link or a page\'s HTML and this <strong>SEO page audit</strong>'],
           ['Paste the HTML and, if you want the canonical and hreflang checks, enter the page URL. Nothing is uploaded.', 'Enter the page URL and press Check page, or paste the HTML yourself. Pasted HTML stays in your browser.'],
           ['The check runs in your browser with JavaScript, so the HTML you paste is never sent to a server, including ours.', 'The check runs in your browser with JavaScript. HTML you paste is never sent to a server, including ours; if you enter a page link instead, our server downloads that one public page for you.'],
           ['<label for="ta-url">The page\'s URL (optional, to compare canonical and hreflang)</label>', '<label for="ta-url">The page\'s URL (press Check page to load it; it also enables the canonical and hreflang checks)</label>']],
    meta: [['paste a page HTML and check title', 'enter a link or paste page HTML and check title']]
  },
  'schema-markup-validator': {
    field: { before: '        <div>\n          <label for="sv-input">JSON-LD or page HTML (paste either)</label>', id: 'sv', newLabel: ['JSON-LD or page HTML (paste either)</label>', 'Or paste JSON-LD or page HTML</label>'] },
    hook: [`  $('sv-input').addEventListener('input', run);`, `\n  PageFetch.attach({ input: 'sv-page', button: 'sv-fetch', note: 'sv-note', fill: function (r) { PageFetch.set('sv-input', r.html); } });`],
    text: [['Paste JSON-LD or a page\'s HTML and this <strong>free schema markup validator</strong>', 'Paste JSON-LD, a link or a page\'s HTML and this <strong>free schema markup validator</strong>'],
           ['It runs in your browser and nothing is uploaded.', 'It runs in your browser: markup you paste is not uploaded, and a page link is downloaded by our server for you.']],
    meta: []
  },
  'readability-checker': {
    field: { before: '        <div>\n          <label for="rd-content">Paste your content</label>', id: 'rd', label: 'Page address (optional)', hint: 'Enter a link to an article and press Check page, or paste your text below.', newLabel: ['Paste your content</label>', 'Or paste your content</label>'] },
    hook: [`  document.getElementById('rd-keyword').addEventListener('input', build);`, `\n  PageFetch.attach({ input: 'rd-page', button: 'rd-fetch', note: 'rd-note', fill: function (r) { PageFetch.set('rd-content', PageFetch.mainText(r.html)); } });`],
    text: [['No signup, nothing leaves your browser.', 'Paste text or enter a link to an article. No signup, and text you paste stays in your browser.']],
    linkQA: [READ_Q, READ_A],
    meta: []
  }
};

const staticFixes = { // phrases that were true only for pasted input
  'anchor-text-checker': [['so your links and HTML are not uploaded', 'so links and HTML you paste are not uploaded']],
  'schema-markup-validator': [['so your markup is not uploaded', 'so markup you paste is not uploaded']]
};

let serverJs = read('server.js');
for (const [slug, cfg] of Object.entries(tools)) {
  const file = `views/pages/${slug}.ejs`; let s = read(file);
  if (s.includes('PageFetch.attach')) { for (const [a, b] of cfg.meta) if (serverJs.includes(a)) serverJs = serverJs.replace(a, () => b); console.log(slug, 'already done'); continue; }
  // include the shared script once, at the top
  s = `<%- include('../partials/page-fetch') %>\n` + s;
  // address field
  if (cfg.field) {
    must(s, cfg.field.before, slug + ' field anchor');
    const locals = { id: cfg.field.id }; if (cfg.field.label) locals.label = cfg.field.label; if (cfg.field.hint) locals.hint = cfg.field.hint;
    s = s.replace(cfg.field.before, () => `        <%- include('../partials/page-fetch-field', ${JSON.stringify(locals)}) %>\n` + cfg.field.before);
    const [a, b] = cfg.field.newLabel; must(s, a, slug + ' label'); s = s.replace(a, () => b);
  }
  if (cfg.urlInput) {
    const { id, old } = cfg.urlInput; must(s, old, slug + ' url input');
    s = s.replace(old, () => `<div class="dl-urlrow">\n            ${old}\n            <button type="button" class="btn btn-primary" id="${id}-fetch">Check page</button>\n          </div>\n          <p id="${id}-note" class="dl-fetch-note" role="status" aria-live="polite">Press Check page to load the page from its address, or paste the HTML below.</p>`);
  }
  // script hook
  const [anchor, add, mode] = cfg.hook; must(s, anchor, slug + ' hook');
  s = s.replace(anchor, () => mode === 'before' ? add : anchor + add);
  // wording
  for (const [a, b] of cfg.text) { must(s, a, slug + ' text'); s = s.split(a).join(b); }
  s = s.replace(/nothing leaves your browser/g, 'pasted text stays in your browser');
  for (const [a, b] of (staticFixes[slug] || [])) { must(s, a, slug + ' static'); s = s.split(a).join(b); }
  // FAQ: rewrite or add the link question, then fix the privacy answer (visible and schema)
  const [lq, la] = cfg.linkQA || [LINK_Q, LINK_A];
  if (cfg.faqRewrite) {
    const { q, a } = cfg.faqRewrite; must(s, q[0], slug + ' faq q'); must(s, a[0], slug + ' faq a');
    s = s.split(q[0]).join(q[1]); s = s.split(a[0]).join(a[1]);
    s = s.replace(/(name: ')Why do I need to paste the source instead of entering a URL\?(', acceptedAnswer: \{ '@type': 'Answer', text: ')[^']*(' \} \},)/, (m, p1, p2, p3) => p1 + q[1] + p2 + a[1].replace(/'/g, '’') + p3);
  } else {
    const vis = /<details>\s*<summary>Does this tool store or send my (?:data|content) anywhere\?/.exec(s); if (!vis) throw new Error(slug + ' privacy faq (visible) not found');
    s = s.slice(0, vis.index) + `<details>\n        <summary>${lq}<span class="faq-icon"></span></summary>\n        <p>${la}</p>\n      </details>\n      ` + s.slice(vis.index);
    const sch = /\{ '@type': 'Question', name: 'Does this tool store or send my (?:data|content) anywhere\?'/.exec(s); if (!sch) throw new Error(slug + ' privacy faq (schema) not found');
    s = s.slice(0, sch.index) + `{ '@type': 'Question', name: ${JSON.stringify(lq)}, acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(la)} } },\n      ` + s.slice(sch.index);
  }
  const visP = /(<summary>Does this tool store or send my (?:data|content) anywhere\?<span class="faq-icon"><\/span><\/summary>\s*<p>)[^<]*(<\/p>)/; if (!visP.test(s)) throw new Error(slug + ' privacy answer (visible) not found');
  s = s.replace(visP, (m, a, b) => a + PRIVACY + b);
  const schP = /(\{ '@type': 'Question', name: 'Does this tool store or send my (?:data|content) anywhere\?', acceptedAnswer: \{ '@type': 'Answer', text: ')[^']*(' \} \})/; if (!schP.test(s)) throw new Error(slug + ' privacy answer (schema) not found');
  s = s.replace(schP, (m, a, b) => a + PRIVACY.replace(/'/g, '’') + b);
  write(file, s);
  // meta description in server.js
  for (const [a, b] of cfg.meta) { must(serverJs, a, slug + ' meta'); serverJs = serverJs.replace(a, () => b); }
  console.log('patched', slug);
}
write('server.js', serverJs);
console.log('done');
