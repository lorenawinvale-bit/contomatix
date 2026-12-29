// Page script for capture-page.js: fills the off-page audit with the 28 December 2026 link figures and frames it.
(async () => {
  document.getElementById('opa-links').value = 47; document.getElementById('opa-home').value = 26;
  for (const id of ['opa-anchor', 'opa-rel']) document.getElementById(id).checked = true;
  document.getElementById('opa-form').requestSubmit();
  for (const e of document.querySelectorAll('body *')) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') e.style.display = 'none'; }
  return document.getElementById('opa-out').textContent;
})()
