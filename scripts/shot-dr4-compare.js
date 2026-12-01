// Page script for capture-page.js on https://detailed.com/dr-v4/ : compares one public host and frames the result in #shot.
// node scripts/capture-page.js https://detailed.com/dr-v4/ <out.png> --w=900 --h=1100 --js=scripts/shot-dr4-compare.js --sel=#shot --scale=1.4 --wait=6000
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const input = document.querySelector('main input');
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setter.call(input, 'github.io'); input.dispatchEvent(new Event('input', { bubbles: true }));
  await sleep(400);
  const button = [...document.querySelectorAll('main button')].find(b => /check/i.test(b.textContent)); button.click();
  await sleep(6000);
  const main = document.querySelector('main');
  // keep everything above the "Sample changes" list
  const sample = [...main.querySelectorAll('h2,h3')].find(h => /sample changes/i.test(h.textContent));
  if (!sample) return 'no sample heading';
  let node = sample; while (node.parentElement && node.parentElement !== main && !/Domain Rating Feedback/.test(node.parentElement.textContent.slice(0, 80))) node = node.parentElement;
  let n = node; while (n) { const next = n.nextElementSibling; n.style.display = 'none'; n = next; }
  main.id = 'shot'; main.style.background = '#fff'; main.style.paddingTop = '28px'; main.style.paddingBottom = '36px';
  // the page's decorative mascot and its link sit over the result card
  for (const m of main.querySelectorAll('img,video,canvas')) if (m.getBoundingClientRect().width > 80) m.style.visibility = 'hidden';
  for (const a of main.querySelectorAll('a,button,span')) if (/^what the/i.test(a.textContent.trim())) a.style.visibility = 'hidden';
  for (const e of document.querySelectorAll('body *')) { const p = getComputedStyle(e).position; if ((p === 'fixed' || p === 'sticky') && !main.contains(e)) e.style.display = 'none'; }
  return main.innerText.replace(/\s+/g, ' ').slice(0, 200);
})()
