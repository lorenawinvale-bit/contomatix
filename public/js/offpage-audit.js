// Self-audit inside /blog/offpage-seo: turns the visitor's own numbers into a short report. Nothing is sent anywhere.
(function () {
  var f = document.getElementById('opa-form');
  if (!f) return;
  var out = document.getElementById('opa-out'), dl = document.getElementById('opa-dl'), text = '';
  var num = function (id) { var v = parseInt(document.getElementById(id).value, 10); return isNaN(v) || v < 0 ? null : v; };
  var on = function (id) { return document.getElementById(id).checked; };
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var sites = num('opa-sites'), links = num('opa-links'), home = num('opa-home'), mentions = num('opa-mentions');
    var todo = [], facts = [];
    if (links !== null) facts.push('External links: ' + links);
    if (sites !== null) facts.push('Linking sites: ' + sites);
    if (links && home !== null) {
      var share = Math.round(100 * Math.min(home, links) / links);
      facts.push('Share of links to the home page: ' + share + '%');
      if (share > 50) todo.push('Most links go to the home page. Give one inner page something worth citing, such as data or a free tool.');
    }
    if (links && sites && links / sites >= 4) todo.push('A few sites send many links each. Count linking sites, not links, and look for new sites.');
    if (mentions) todo.push('Ask for a link on your ' + mentions + ' unlinked mention' + (mentions > 1 ? 's' : '') + '.');
    else if (mentions === null) todo.push('Search your brand name and count the pages that mention you without a link.');
    if (!on('opa-anchor')) todo.push('Sort your anchor text into branded, descriptive, generic and repeated keyword phrases.');
    if (!on('opa-rel')) todo.push('Open your most important linking pages and read the rel value of each link.');
    if (!on('opa-profile')) todo.push('Make your business name, address, description and website link match on every profile.');
    if (!on('opa-review')) todo.push('Ask real customers for an honest review, and reply to the reviews you have.');
    if (!on('opa-paid')) todo.push('List every link you paid for and mark each one rel="sponsored" or nofollow.');
    var done = ['opa-anchor', 'opa-rel', 'opa-profile', 'opa-review', 'opa-paid'].filter(on).length;
    var head = 'Checks completed: ' + done + ' of 5';
    out.innerHTML = '<p><strong>' + head + '</strong></p>' + (facts.length ? '<p>' + facts.join('<br>') + '</p>' : '') +
      (todo.length ? '<p>Do next:</p><ol>' + todo.map(function (t) { return '<li>' + t.replace(/"/g, '&quot;') + '</li>'; }).join('') + '</ol>' : '<p>Nothing open. Repeat next quarter and compare.</p>');
    text = 'Off-page SEO audit, ' + new Date().toISOString().slice(0, 10) + '\n' + head + '\n' + facts.join('\n') + '\n\nDo next:\n' + todo.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n') + '\n';
    dl.hidden = false;
  });
  dl.addEventListener('click', function () {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    a.download = 'off-page-seo-audit.txt';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
})();
