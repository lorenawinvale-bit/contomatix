// Quick check inside /blog/check-backlinks-of-website: reads one linking page through /api/fetch-page
// and lists every link on it that points to the visitor's domain.
(function () {
  var f = document.getElementById('qlc-form');
  if (!f) return;
  var out = document.getElementById('qlc-out');
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var parse = function (v, base) { try { var u = new URL(base || /^https?:\/\//i.test(v) ? v : 'https://' + v, base); return /^https?:$/.test(u.protocol) ? u : null; } catch (e) { return null; } };
  var bare = function (h) { return h.toLowerCase().replace(/^www\./, ''); };
  var say = function (h) { out.innerHTML = h; };
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var page = parse(document.getElementById('qlc-page').value.trim());
    var site = parse(document.getElementById('qlc-site').value.trim());
    if (!page || !site) return say('<p>Enter a linking page address and your domain.</p>');
    var want = bare(site.hostname), btn = f.querySelector('button');
    btn.disabled = true; say('<p>Reading the page...</p>');
    fetch('/api/fetch-page', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: page.href }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) return say('<p>' + esc(String(d.error || 'The page could not be checked.').replace(/ ?Paste (the page|its) HTML[^.]*\./i, '')) + '</p>');
        if (d.status >= 400 || !d.html) return say('<p>The page answered with status ' + esc(d.status) + ', so no link could be read.</p>');
        var doc = new DOMParser().parseFromString(d.html, 'text/html');
        var robots = String(d.xRobots || '');
        doc.querySelectorAll('meta[name="robots" i], meta[name="googlebot" i]').forEach(function (m) { robots += ' ' + (m.getAttribute('content') || ''); });
        var rows = [];
        doc.querySelectorAll('a[href]').forEach(function (a) {
          var u = parse(a.getAttribute('href'), d.url);
          if (!u || (bare(u.hostname) !== want && !bare(u.hostname).endsWith('.' + want))) return;
          var rel = (a.getAttribute('rel') || '').toLowerCase();
          var kind = /sponsored/.test(rel) ? 'sponsored' : /\bugc\b/.test(rel) ? 'ugc' : /nofollow/.test(rel) || /nofollow/i.test(robots) ? 'nofollow' : 'followed';
          var text = (a.textContent || '').replace(/\(opens in a new (tab|window)\)/i, '').replace(/\s+/g, ' ').trim();
          rows.push('<tr><td style="word-break:break-all;">' + esc(u.href) + '</td><td>' + esc(text || '(no text)') + '</td><td><strong>' + kind + '</strong></td></tr>');
        });
        var note = /noindex/i.test(robots) ? '<p>Note: this page is marked noindex, so Google is asked not to show it.</p>' : '';
        if (!rows.length) return say('<p><strong>No link to ' + esc(want) + ' found</strong> in the HTML of this page.' + (d.truncated ? ' The page was too large to read fully.' : ' A link added by JavaScript may not be visible to this check.') + '</p>' + note);
        say('<p><strong>' + rows.length + ' link' + (rows.length > 1 ? 's' : '') + ' to ' + esc(want) + ' found.</strong></p><div style="overflow-x:auto;"><table class="content-table"><thead><tr><th>Links to</th><th>Anchor text</th><th>Type</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' + note);
      })
      .catch(function () { say('<p>The check failed. Wait a minute and try again.</p>'); })
      .then(function () { btn.disabled = false; });
  });
})();
