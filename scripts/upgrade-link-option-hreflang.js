// /tools/hreflang-generator: enter a page address and load the hreflang tags (link tags and HTTP Link header) it already has
// into the rows. Same guarded endpoint as the other tools. usage: node scripts/upgrade-link-option-hreflang.js (run once)
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
const file = 'views/pages/hreflang-generator.ejs'; const fp = path.join(root, file);
let s = fs.readFileSync(fp, 'utf8');
if (s.includes('PageFetch.attach')) { console.log('already done'); process.exit(0); }
const must = (a, label) => { if (!s.includes(a)) throw new Error(label + ' missing: ' + a.slice(0, 80)); };
const swap = (a, b, label) => { must(a, label || 'text'); s = s.split(a).join(b); };

const PRIVACY = 'It depends on how you use it. HTML or text you paste is analysed in your browser and nothing is uploaded. If you enter a link, our server downloads that one public page for you and passes it to your browser. We do not store the page or the address, but like any request to our site it appears in our hosting provider logs.';
const LINK_Q = 'Can I load the hreflang tags from an existing page?';
const LINK_A = 'Yes. Enter the page address and press Check page. The tool downloads that one public page, reads its hreflang link tags and any hreflang in the HTTP Link header, and fills the rows. It does not read hreflang that is only in an XML sitemap or that JavaScript adds after the page loads.';

s = `<%- include('../partials/page-fetch') %>\n` + s;
const rowsDiv = '        <div>\n          <label for="hf-rows">Language versions';
must(rowsDiv, 'rows field');
s = s.replace(rowsDiv, () => `        <%- include('../partials/page-fetch-field', { id: 'hf', label: 'Start from an existing page (optional)', hint: 'Enter a page address and press Check page to load the hreflang tags it already has, or type the rows below.' }) %>\n` + rowsDiv);
swap('No signup, nothing leaves your browser.', 'No signup. Type your versions, or enter a page address to load the hreflang tags it already has. Text you type stays in your browser.', 'hero');
swap('<p>Add the URL of each language or regional version of the page.</p>', '<p>Add the URL of each language or regional version of the page, or enter a page address to load the tags it already has.</p>', 'step');
swap('so your URLs are not uploaded.', 'so URLs you type are not uploaded.', 'free faq');

// FAQ: new link question before the privacy one (visible and schema), then the privacy answer itself
const vis = /<details>\s*<summary>Does this tool store or send my (?:data|content) anywhere\?/.exec(s); if (!vis) throw new Error('privacy faq (visible) not found');
s = s.slice(0, vis.index) + `<details>\n        <summary>${LINK_Q}<span class="faq-icon"></span></summary>\n        <p>${LINK_A}</p>\n      </details>\n      ` + s.slice(vis.index);
const sch = /\{ '@type': 'Question', name: 'Does this tool store or send my (?:data|content) anywhere\?'/.exec(s); if (!sch) throw new Error('privacy faq (schema) not found');
s = s.slice(0, sch.index) + `{ '@type': 'Question', name: ${JSON.stringify(LINK_Q)}, acceptedAnswer: { '@type': 'Answer', text: ${JSON.stringify(LINK_A)} } },\n      ` + s.slice(sch.index);
const visP = /(<summary>Does this tool store or send my (?:data|content) anywhere\?<span class="faq-icon"><\/span><\/summary>\s*<p>)[^<]*(<\/p>)/; if (!visP.test(s)) throw new Error('privacy answer (visible) not found');
s = s.replace(visP, (m, a, b) => a + PRIVACY + b);
const schP = /(\{ '@type': 'Question', name: 'Does this tool store or send my (?:data|content) anywhere\?', acceptedAnswer: \{ '@type': 'Answer', text: ')[^']*(' \} \})/; if (!schP.test(s)) throw new Error('privacy answer (schema) not found');
s = s.replace(schP, (m, a, b) => a + PRIVACY.replace(/'/g, '’') + b);

// script hook, before the copy button handler
const hook = "  document.getElementById('hf-copy').addEventListener('click', function () {";
must(hook, 'hook');
s = s.replace(hook, () => `  PageFetch.attach({ input: 'hf-page', button: 'hf-fetch', note: 'hf-note', fill: function (r) {
    var doc = new DOMParser().parseFromString(r.html, 'text/html'), found = [], seen = {}, xdef = '';
    function add(code, href) {
      try { href = new URL(href, r.url).href; } catch (e) { return; }
      code = String(code || '').trim(); if (!code || !href) return;
      if (code.toLowerCase() === 'x-default') { if (!xdef) xdef = href; return; }
      var key = code.toLowerCase() + '|' + href; if (seen[key]) return; seen[key] = 1; found.push({ code: code, href: href });
    }
    doc.querySelectorAll('link[rel~="alternate"][hreflang]').forEach(function (l) { add(l.getAttribute('hreflang'), l.getAttribute('href')); });
    String(r.link || '').split(/,\\s*(?=<)/).forEach(function (part) {
      var m = /^\\s*<([^>]+)>/.exec(part), h = /hreflang="?([^";\\s]+)"?/i.exec(part);
      if (m && h && /rel="?alternate"?/i.test(part)) add(h[1], m[1]);
    });
    if (!found.length && !xdef) return 'No hreflang tags were found on that page, so the rows below are unchanged.';
    if (xdef) found.sort(function (a, b) { return (b.href === xdef) - (a.href === xdef); });
    var ta = document.getElementById('hf-rows');
    ta.value = found.map(function (f) { return f.code + ' | ' + f.href; }).join('\\n');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    return 'Loaded ' + found.length + ' hreflang row' + (found.length === 1 ? '' : 's') + (xdef ? ' (x-default was ' + xdef + (found.length && found[0].href === xdef ? ', now the first row' : ', which is not one of the rows') + ')' : '') + '. Check them, then pick an output format.';
  } });
` + hook);
fs.writeFileSync(fp, s);

// meta description
const srv = path.join(root, 'server.js'); let sv = fs.readFileSync(srv, 'utf8');
const oldMeta = "description: 'Free hreflang generator: build hreflang tags for HTML, XML sitemaps or HTTP headers, with self-references, x-default and code checks. No signup.',";
if (!sv.includes(oldMeta)) throw new Error('hreflang meta missing');
sv = sv.replace(oldMeta, () => "description: 'Free hreflang generator: build hreflang tags for HTML, XML sitemaps or HTTP headers, or load them from a live page, with x-default and code checks.',");
fs.writeFileSync(srv, sv);
console.log('patched hreflang-generator');
