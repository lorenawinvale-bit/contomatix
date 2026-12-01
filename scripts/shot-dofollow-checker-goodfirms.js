// Page script for capture-page.js: fills the dofollow checker with the two links read on the GoodFirms profile on
// 1 December 2026 and frames the whole tool (name, input, report) in #shot.
// node scripts/capture-page.js http://localhost:3000/tools/dofollow-link-checker <out.png> --w=1100 --h=1300 --js=scripts/shot-dofollow-checker-goodfirms.js --sel=#shot
(() => {
  const link = '<a href="https://contomatix.com/" rel="nofollow noopener" target="_blank">Visit Website</a>';
  const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const area = document.getElementById('dl-html'); area.style.minHeight = '230px'; area.style.height = '230px';
  set('dl-html', link + '\n\n' + link); set('dl-domain', 'goodfirms.co');
  const grid = document.querySelector('.llms-tool-grid');
  const shot = document.createElement('div'); shot.id = 'shot';
  shot.style.cssText = 'position:relative;z-index:99999;background:#FAF5EF;padding:28px 0 32px';
  const head = document.createElement('div'); head.className = 'container';
  head.innerHTML = '<h2 style="margin:0 0 6px;font-size:34px">Free Dofollow Link Checker</h2><p style="margin:0 0 22px;font-size:17px">The two links to contomatix.com from our GoodFirms profile, pasted in on 1 December 2026</p>';
  grid.parentNode.insertBefore(shot, grid); shot.appendChild(head); shot.appendChild(grid);
  grid.style.marginTop = '0'; grid.style.marginBottom = '0';
  // fixed bars would sit on top of the capture
  for (const e of document.querySelectorAll('body *')) { const p = getComputedStyle(e).position; if ((p === 'fixed' || p === 'sticky') && !shot.contains(e)) e.style.display = 'none'; }
  return document.getElementById('dl-output').textContent;
})()
