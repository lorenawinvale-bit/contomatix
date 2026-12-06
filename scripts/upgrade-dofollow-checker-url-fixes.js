// Clearer message when the fetched page answers with an error status (a missing page is not "blocking automated visits").
const fs = require('fs'); const path = require('path');
const fp = path.join(__dirname, '..', 'views', 'pages', 'dofollow-link-checker.ejs'); let s = fs.readFileSync(fp, 'utf8');
const a = String.raw`if (j.status >= 400 || !j.html) { lastFetch = null; note('The site answered HTTP ' + j.status + '. It may refuse automated visits. Open the page, view its source and paste the HTML below.', 'err'); return; }`;
const b = String.raw`if (j.status >= 400 || !j.html) {
          lastFetch = null;
          note(j.status === 404 || j.status === 410 ? 'That page was not found (HTTP ' + j.status + '). Check the address.' : (j.status === 401 || j.status === 403 || j.status === 429 ? 'The site answered HTTP ' + j.status + ' and may refuse automated visits. Open the page, view its source and paste the HTML below.' : 'The site answered HTTP ' + j.status + '. Try again later, or paste the page HTML below.'), 'err');
          return;
        }`;
if (!s.includes(a)) throw new Error('missing message line'); s = s.replace(a, () => b);
fs.writeFileSync(fp, s); console.log('fixed');
