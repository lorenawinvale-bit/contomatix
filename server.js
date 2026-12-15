const fs = require('fs');
const express = require('express');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');

const serviceExtras = require('./data/service-extras');
const serviceUi = require('./data/service-extras-ui');
const services = require('./data/services').map(s => { const ui = serviceUi[s.slug] || {}; const ex = serviceExtras[s.slug] || {}; const m = Object.assign({}, s, ex, ui); m.moreFaqs = (ex.moreFaqs || []).concat(ui.moreFaqs || []); return m; });
const tools = require('./data/tools');
const locations = require('./data/locations');
const blogStore = require('./lib/blogStore');
const team = require('./data/team');
const site = require('./data/site');
const { sendContactEmail, smtpConfigured } = require('./lib/mailer');
const { checkLogin, requireAdmin } = require('./lib/adminAuth');
const multer = require('multer');
const rateLimit = require('express-rate-limit');

const BLOG_IMAGES_DIR = path.join(__dirname, 'public', 'images', 'blog');
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, BLOG_IMAGES_DIR),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = path.basename(file.originalname, ext)
        .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      let name = `${base}${ext}`;
      let i = 1;
      while (fs.existsSync(path.join(BLOG_IMAGES_DIR, name))) {
        name = `${base}-${i}${ext}`;
        i++;
      }
      cb(null, name);
    }
  }),
  fileFilter: (req, file, cb) => cb(null, /\.(jpe?g|png|webp|gif|svg)$/i.test(file.originalname)),
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Only render a member's <img> if the photo file actually exists, so a
// missing upload falls back to the initials avatar instead of a broken image.
// Pull the Q&A pairs out of a post's <div class="post-faq"> block so the page can
// emit FAQPage structured data. The FAQ markup lives inside the post content, so
// this parses it back out rather than duplicating the copy in two places.
function extractFaqs(html) {
  const block = html.match(/<div class="(?:post-faq|faq-list)"[^>]*>([\s\S]*?)<\/div>/);
  if (!block) return [];
  const faqs = [];
  const re = /<summary[^>]*>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g;
  let m;
  while ((m = re.exec(block[1])) !== null) {
    const strip = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    faqs.push({ q: strip(m[1]), a: strip(m[2]) });
  }
  return faqs;
}

function withPhotoCheck(member) {
  return {
    ...member,
    hasPhoto: Boolean(member.photo && fs.existsSync(path.join(__dirname, 'public', member.photo))),
    slug: blogStore.slugify(member.name)
  };
}

const app = express();

// WebP twin of an image, if it is on disk; otherwise the original path.
const _webp = {};
app.locals.webpOf = src => (src in _webp) ? _webp[src] : (_webp[src] = fs.existsSync(path.join(__dirname, 'public', src.replace(/\.(png|jpe?g)$/i, '.webp'))) ? src.replace(/\.(png|jpe?g)$/i, '.webp') : src);

const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Hostinger terminates TLS in front of this app, without this, req.secure and
// req.protocol always read "http" even on a real https:// request, which would
// break the https redirect below and mark secure cookies as never-sendable.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Canonical host + protocol: fold www / http / mixed-case paths onto one
// canonical URL before any route runs, so the site never serves the same
// content at two different addresses (a duplicate-content SEO issue).
app.use((req, res, next) => {
  const host = (req.headers.host || '').toLowerCase();
  const canonicalHost = host.replace(/^www\./, '');
  const wantsHttps = isProd && req.protocol !== 'https';
  const hasUpperPath = req.path !== req.path.toLowerCase() && !req.path.startsWith('/admin');
  const hasTrailingSlash = req.path.length > 1 && req.path.endsWith('/');
  if (host !== canonicalHost || wantsHttps || hasUpperPath || hasTrailingSlash) {
    const targetHost = canonicalHost || host;
    let targetPath = hasUpperPath ? req.path.toLowerCase() : req.path;
    if (hasTrailingSlash) targetPath = targetPath.replace(/\/+$/, '');
    const targetProtocol = isProd ? 'https' : req.protocol;
    const qs = req.url.slice(req.path.length);
    return res.redirect(301, `${targetProtocol}://${targetHost}${targetPath}${qs}`);
  }
  next();
});

// Permanent redirects for merged or retired URLs (e.g. two blog posts that
// competed for the same keyword, folded into one). Keeps any query string.
const permanentRedirects = require('./data/redirects.json');
app.use((req, res, next) => {
  const target = permanentRedirects[req.path];
  if (target) return res.redirect(301, target + req.url.slice(req.path.length));
  next();
});

// Security headers (no extra dependency needed for a handful of static values).
app.use((req, res, next) => {
  if (isProd) res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// None of the public pages are personalized (no per-visitor content), so a
// short, CDN-cacheable window is safe. Admin (session-gated) and every
// non-GET request (the /contact submit handler) are excluded, those must
// never be served from a shared cache.
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/admin')) {
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600, stale-while-revalidate=86400');
  }
  next();
});

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'partials/layout');
app.locals.toolChrome = require('./lib/tool-chrome');
app.locals.toolCats = require('./data/tool-categories');

// Static assets
app.use(express.static(path.join(__dirname, 'public'), {
  // Images, SVGs and other static assets change rarely and are referenced by
  // stable URLs, a 30-day cache keeps repeat views fast (flagged by PSI).
  maxAge: '30d',
  setHeaders: (res, filePath) => {
    // Some hosting/CDN layers drop the charset param from static responses,
    // which can make browsers mis-decode non-ASCII bytes (e.g. em-dashes in
    // CSS comments) and silently break CSS parsing. Force it explicitly.
    if (filePath.endsWith('.css')) res.setHeader('Content-Type', 'text/css; charset=utf-8');
    if (filePath.endsWith('.js')) res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    // Every CSS/JS request already carries a ?v=<assetVersion> query string
    // (see data/site.js), bumped on every edit, so a long cache is normally
    // safe, the URL itself changes on deploy. Deliberately NOT `immutable`
    // and capped at a week rather than a year: a transient host/CDN hiccup
    // (seen once already) can get a bad response cached under this exact
    // versioned URL, and a shorter, revalidatable cache limits how long that
    // stays stuck before self-healing, instead of locking it in for a year.
    if (filePath.endsWith('.css') || filePath.endsWith('.js')) res.setHeader('Cache-Control', 'public, max-age=604800');
  }
}));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
// A missing SESSION_SECRET in production should never take the whole site
// down, but a fresh random secret on every restart logs every admin session
// out each time the process restarts. Persist a generated one to a local,
// gitignored file instead, so it only changes if that file is ever removed.
// Adding a real SESSION_SECRET to the host's env vars is still preferable, 
// this is just a safety net for when that hasn't been done.
function getOrCreateSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (!isProd) return 'dev-only-insecure-secret';
  const secretFile = path.join(__dirname, '.session-secret');
  try {
    return fs.readFileSync(secretFile, 'utf8').trim();
  } catch {
    const generated = require('crypto').randomBytes(32).toString('hex');
    try {
      fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    } catch (err) {
      console.warn('[server] Could not persist a generated SESSION_SECRET to disk, a new one will be generated on every restart:', err.message);
    }
    console.warn('[server] SESSION_SECRET is not set, generated and saved one to .session-secret. Set a real SESSION_SECRET in the environment when convenient.');
    return generated;
  }
}
const sessionSecret = getOrCreateSessionSecret();
app.use(session({
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 8 // 8 hours
  }
}));

// Helper: pass common data to every view
app.use((req, res, next) => {
  res.locals.services = services;
  res.locals.counts = { posts: blogStore.getPublished().length, tools: tools.length };
  res.locals.tools = tools;
  res.locals.currentPath = req.path;
  res.locals.siteName = 'Contomatix';
  res.locals.site = site;
  // Fallbacks so views that don't pass these (e.g. 404) still render.
  res.locals.description = 'Contomatix, link building and SEO services.';
  next();
});

// ---------- Routes ----------

function sitemapUrls() {
  const today = new Date().toISOString().slice(0, 10);
  const staticPaths = ['/', '/about', '/team', '/contact', '/blog', '/services', '/privacy-policy', '/terms', '/tools', '/tools/llms-txt-generator', '/tools/schema-markup-generator', '/tools/serp-snippet-preview', '/tools/readability-checker', '/tools/robots-txt-generator', '/tools/utm-builder', '/tools/og-preview-generator', '/tools/meta-tag-generator', '/tools/sitemap-generator', '/tools/hreflang-generator', '/tools/sitemap-validator', '/tools/hreflang-sitemap-validator', '/tools/slug-generator', '/tools/heading-checker', '/tools/geo-grid-rank-planner', '/tools/seo-proposal-generator', '/tools/internal-link-checker', '/tools/keyword-mapping-tool', '/tools/canonical-tag-checker', '/tools/redirect-mapper', '/tools/sitemap-url-extractor', '/tools/robots-txt-tester', '/tools/dofollow-link-checker', '/tools/domain-rating-checker', '/tools/technical-seo-audit-tool', '/tools/seo-report-generator', '/tools/outreach-email-generator', '/tools/html-sitemap-generator', '/tools/link-building-cost-calculator', '/tools/sitemap-finder', '/tools/content-marketing-roi-calculator', '/tools/link-prospect-scorer', '/tools/anchor-text-checker', '/tools/outbound-link-checker', '/tools/backlink-monitor-tool', '/tools/link-building-management-tool', '/tools/log-file-analyzer', '/tools/keyword-grouping-tool', '/tools/meta-description-checker', '/tools/content-brief-generator', '/tools/schema-markup-validator', '/tools/llm-seo-checker', '/tools/invoice-generator'];
  const urls = [
    ...staticPaths.map(u => ({ loc: u, lastmod: today })),
    ...services.map(s => ({ loc: `/services/${s.slug}`, lastmod: today })),
    ...locations.map(l => ({ loc: `/services/${l.slug}`, lastmod: today })),
    ...blogStore.getPublished().map(p => ({ loc: `/blog/${p.slug}`, lastmod: p.updated || p.date })),
    ...team.filter(m => blogStore.getPublished().some(p => p.author === m.name)).map(m => ({ loc: `/team/${blogStore.slugify(m.name)}`, lastmod: today }))
  ];

  return urls;
}

app.get('/sitemap.xml', (req, res) => {
  const urls = sitemapUrls();

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${site.baseUrl}${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>`;

  res.type('application/xml').send(xml);
});

function robotsTxt() {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/

Sitemap: ${site.baseUrl}/sitemap.xml`;
}

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(robotsTxt());
});

// Facts about our own site for the homepage inspection sheet, read from the same code that serves them.
function selfCheck(title, description) {
  const robots = robotsTxt();
  const bots = ['GPTBot', 'ClaudeBot', 'PerplexityBot'];
  const wholeSiteBlocked = /^Disallow:\s*\/\s*$/m.test(robots);
  return {
    title,
    description,
    pages: sitemapUrls().length,
    bots,
    botsAllowed: !wholeSiteBlocked && !bots.some(b => robots.includes(b)),
    date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  };
}

// llms.txt: a plain-language summary for AI assistants and LLM crawlers,
// separate from robots.txt (which only governs crawl permissions). Purely
// additive/descriptive, doesn't change what's crawled or indexed.
app.get('/llms.txt', (req, res) => {
  const serviceLines = services.map(s => `- [${s.title}](${site.baseUrl}/services/${s.slug}): ${s.summary}`).join('\n');
  const toolLines = require('./data/tools').map(t => '- [' + t.title + '](' + site.baseUrl + '/tools/' + t.slug + '): ' + t.summary).join('\n');
  const guides = ['check-backlinks-of-website', 'ahrefs-domain-rating-drop', 'keyword-mapping', 'backlinks-example', '301-redirect-not-working', 'answer-engine-optimization-aeo-guide-2026', 'how-duckduckgo-ai-search-works-2026'];
  const guideLines = blogStore.getPublished().filter(p => guides.includes(p.slug)).map(p => '- [' + p.title + '](' + site.baseUrl + '/blog/' + p.slug + '): ' + p.excerpt).join('\n');
  res.type('text/plain').send(`# Contomatix

> Contomatix is a white-hat link building and SEO agency. We help brands grow organic traffic through link building, guest posting, on-page SEO, off-page SEO, and keyword research.

## Services
${serviceLines}

## Free SEO tools
${toolLines}

## Guides
${guideLines}

## Company
- [About](${site.baseUrl}/about)
- [Team](${site.baseUrl}/team)
- [Contact](${site.baseUrl}/contact)

## Content
- [Blog](${site.baseUrl}/blog): SEO strategy, link building tactics, and hand-verified local-agency guides.
- [Sitemap](${site.baseUrl}/sitemap.xml)
`);
});

// Reads a hero diagram's SVG viewBox so the <img> width/height match its real aspect ratio (prevents layout shift when it loads).
const _heroDimCache = {};
function heroDims(src) {
  if (!src) return { w: 700, h: 620 };
  if (_heroDimCache[src]) return _heroDimCache[src];
  let d = { w: 700, h: 620 };
  try {
    const head = require('fs').readFileSync(require('path').join(__dirname, 'public', src), 'utf8').slice(0, 600);
    const m = head.match(/viewBox="[\d.]+\s+[\d.]+\s+([\d.]+)\s+([\d.]+)"/);
    if (m) d = { w: Math.round(parseFloat(m[1])), h: Math.round(parseFloat(m[2])) };
  } catch (e) { /* keep default */ }
  return (_heroDimCache[src] = d);
}

// internal page used only to record the homepage tools video (not linked, noindex)
app.get('/_demo/tools-frame', (req, res) => res.render('pages/_demo-tools', { layout: false }));

app.get('/', (req, res) => {
  const allPosts = blogStore.getPublished();
  const latestPosts = [...allPosts]
    .reverse()
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 6);
  const homeTitle = 'Contomatix: Link Building & SEO Services';
  const homeDescription = 'Contomatix helps brands grow organic traffic and AI search visibility through link building, technical & on-page SEO, and AI SEO.';
  res.render('pages/home', {
    title: homeTitle,
    description: homeDescription,
    self: selfCheck(homeTitle, homeDescription),
    pageClass: 'page-home',
    postCount: allPosts.length,
    marketCount: allPosts.filter(p => p.slug.startsWith('best-seo-companies-in-')).length,
    latestPosts
  });
});

app.get('/services', (req, res) => {
  res.render('pages/services', {
    title: 'SEO & Link Building Services: Contomatix',
    description: 'Link building, guest posting, on-page, off-page, technical, and AI SEO, white-label SEO, and keyword research, one connected strategy.',
    pageClass: 'page-services'
  });
});

app.get('/services/:slug', (req, res) => {
  const loc = locations.find(l => l.slug === req.params.slug);
  if (loc) {
    return res.render('pages/service-location', {
      title: `${loc.title}: Contomatix`,
      description: loc.summary,
      pageClass: 'page-service',
      loc
    });
  }
  const service = services.find(s => s.slug === req.params.slug);
  if (!service) return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  res.render('pages/service', {
    title: service.metaTitle || `${service.title} Services: Contomatix`,
    description: service.metaDescription || service.summary,
    pageClass: 'page-service',
    service
  });
});

app.get('/tools', (req, res) => {
  res.render('pages/tools', {
    title: 'Free SEO Tools & Generators: Contomatix',
    description: 'Free, no-signup SEO and AI-search tools from Contomatix, starting with a free llms.txt generator, with more tools on the way.',
    pageClass: 'page-tools'
  });
});

app.get('/tools/llms-txt-generator', (req, res) => {
  res.render('pages/llms-txt-generator', {
    title: 'Free llms.txt Generator | Contomatix',
    description: 'Generate a valid llms.txt file for free in seconds, a plain-language site summary some AI tools may read. Google Search does not need it.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/schema-markup-generator', (req, res) => {
  res.render('pages/schema-markup-generator', {
    title: 'Free Schema Markup Generator | Contomatix',
    description: 'Generate valid FAQ, HowTo, Local Business, or Article JSON-LD schema markup for free, ready to paste into your site, no signup required.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/serp-snippet-preview', (req, res) => {
  res.render('pages/serp-snippet-preview', {
    title: 'Free SERP Snippet Checker & Preview Tool | Contomatix',
    description: 'See exactly how your title and meta description will look in Google search results, with live character-count warnings, for free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/readability-checker', (req, res) => {
  res.render('pages/readability-checker', {
    title: 'Free Readability & Content Score Checker | Contomatix',
    description: 'Check your content\'s Flesch Reading Ease score, word/sentence counts, keyword density, and passive voice usage for free, instantly.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/robots-txt-generator', (req, res) => {
  res.render('pages/robots-txt-generator', {
    title: 'Free Robots.txt Generator | Contomatix',
    description: 'Generate a valid robots.txt file for free, control crawler access, block AI bots, and reference your sitemap, all in your browser.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/utm-builder', (req, res) => {
  res.render('pages/utm-builder', {
    title: 'Free UTM Tag Generator & Campaign URL Builder | Contomatix',
    description: 'Build properly tagged UTM campaign URLs for Google Analytics in seconds, for free, with no more guessing parameter names or values.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/og-preview-generator', (req, res) => {
  res.render('pages/og-preview-generator', {
    title: 'Free Social Share Preview Generator: OG Tags | Contomatix',
    description: 'See how your link looks on Facebook, LinkedIn and X, and generate the Open Graph tags to fix it, for free, before you publish the page.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/meta-tag-generator', (req, res) => {
  res.render('pages/meta-tag-generator', {
    title: 'Free Meta Tag Generator | Contomatix',
    description: 'Generate a complete, ready-to-paste HTML head block of meta tags, title, description, canonical, robots, and more, for free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/sitemap-generator', (req, res) => {
  res.render('pages/sitemap-generator', {
    title: 'Free XML Sitemap Generator: From a URL List | Contomatix',
    description: 'Turn a plain list of URLs into a valid sitemap.xml file in seconds, for free, with no crawler or software to install, then upload it to your site.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/hreflang-generator', (req, res) => {
  res.render('pages/hreflang-generator', {
    title: 'Free Hreflang Generator: Hreflang Tag Generator | Contomatix',
    description: 'Free hreflang generator: build hreflang tags for HTML, XML sitemaps or HTTP headers, or load them from a live page, with x-default and code checks.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/sitemap-validator', (req, res) => {
  res.render('pages/sitemap-validator', {
    title: 'Free Sitemap Validator: Check Sitemap Errors | Contomatix',
    description: 'Check a sitemap.xml file for structural errors, invalid URLs, duplicates and limit violations, for free, in seconds, before you submit it.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/hreflang-sitemap-validator', (req, res) => {
  res.render('pages/hreflang-sitemap-validator', {
    title: 'Free Hreflang Sitemap Validator: Find Errors | Contomatix',
    description: 'Check the hreflang annotations in a sitemap.xml for missing self-references, missing return links, invalid codes and namespace errors, for free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/slug-generator', (req, res) => {
  res.render('pages/slug-generator', {
    title: 'Free URL Slug Generator: Clean SEO Slugs | Contomatix',
    description: 'Turn any page title into a clean, lowercase, hyphen-separated URL slug. Strips accents, removes stop words, caps length. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/heading-checker', (req, res) => {
  res.render('pages/heading-checker', {
    title: 'Free Heading Checker: H1-H6 Outline Tool | Contomatix',
    description: 'Paste a link or page HTML to see its H1-H6 heading outline and flag skipped levels, empty headings, a missing H1 and repeated text. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/geo-grid-rank-planner', (req, res) => {
  res.render('pages/geo-grid-rank-planner', {
    title: 'Free GMB Rank Checker Grid: Geo-Grid Planner | Contomatix',
    description: 'Build a geo-grid of Google Maps check points around your business, enter the ranks you see, and get an average, top-3 coverage and heatmap. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/seo-proposal-generator', (req, res) => {
  res.render('pages/seo-proposal-generator', {
    title: 'Free SEO Proposal Generator: Client Template | Contomatix',
    description: 'Build a structured SEO proposal with scope, timeline, reporting and terms. Uses only the fee and dates you enter. Copy, download or print. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/internal-link-checker', (req, res) => {
  res.render('pages/internal-link-checker', {
    title: 'Free Internal Link Checker: Audit Page Links | Contomatix',
    description: 'Paste a link or page HTML to sort its links into internal, external and non-crawlable, and flag empty, generic and nofollowed anchors. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/robots-txt-tester', (req, res) => {
  res.render('pages/robots-txt-tester', {
    title: 'Free Robots.txt Tester: Is a URL Blocked? | Contomatix',
    description: 'Paste your robots.txt, choose a crawler and test URLs with Google matching rules. See which rule allows or blocks each URL. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/schema-markup-validator', (req, res) => {
  res.render('pages/schema-markup-validator', {
    title: 'Free Schema Markup Validator: Check JSON-LD | Contomatix',
    description: 'Paste JSON-LD or page HTML and validate syntax plus the required and recommended properties Google documents for FAQ, Breadcrumb and Article markup. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/technical-seo-audit-tool', (req, res) => {
  res.render('pages/technical-seo-audit-tool', {
    title: 'Free SEO Page Audit: Technical SEO Audit Tool | Contomatix',
    description: 'Run a free SEO page audit: enter a link or paste page HTML and check title, meta description, headings, canonical, robots, hreflang, schema, images and links.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/seo-report-generator', (req, res) => {
  res.render('pages/seo-report-generator', {
    title: 'Free SEO Report Generator: Monthly Template | Contomatix',
    description: 'Enter Search Console clicks, impressions and position for two periods and get a plain-language SEO report with CTR, changes and next steps. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/outreach-email-generator', (req, res) => {
  res.render('pages/outreach-email-generator', {
    title: 'Free Link Building Outreach Email Generator | Contomatix',
    description: 'Write a short link building outreach email, subject lines and a follow-up for resource pages, broken links, link insertions and guest pitches. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/html-sitemap-generator', (req, res) => {
  res.render('pages/html-sitemap-generator', {
    title: 'Free HTML Sitemap Generator: URL List to Page | Contomatix',
    description: 'Paste URLs or an XML sitemap and get a grouped HTML sitemap page for visitors. Copy the HTML or download the page. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/link-building-cost-calculator', (req, res) => {
  res.render('pages/link-building-cost-calculator', {
    title: 'Free Link Building Cost Calculator: Per Link | Contomatix',
    description: 'Enter per-link prices, a retainer or your own time and get the total cost, cost per live link after losses and cost per target page. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/sitemap-finder', (req, res) => {
  res.render('pages/sitemap-finder', {
    title: 'Free Sitemap Finder: Find a Website XML Sitemap | Contomatix',
    description: 'Enter a domain to see where its XML sitemap lives, open each location in one click, and check the Sitemap lines of a pasted robots.txt. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/content-marketing-roi-calculator', (req, res) => {
  res.render('pages/content-marketing-roi-calculator', {
    title: 'Free Content Marketing ROI Calculator | Contomatix',
    description: 'Work out content marketing ROI, payback, cost per lead and break-even from your own costs, leads, close rate and revenue. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/link-prospect-scorer', (req, res) => {
  res.render('pages/link-prospect-scorer', {
    title: 'Free Link Prospect Scorer: Pursue, Hold or Skip | Contomatix',
    description: 'Score a link prospect out of 100 on relevance, audience, freshness and placement, and get a pursue, hold or skip verdict. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/anchor-text-checker', (req, res) => {
  res.render('pages/anchor-text-checker', {
    title: 'Free Anchor Text Checker: Find Generic Anchors | Contomatix',
    description: 'Paste anchor texts or page HTML and sort every link text into branded, exact match, partial match, naked URL, generic or too long. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/outbound-link-checker', (req, res) => {
  res.render('pages/outbound-link-checker', {
    title: 'Free Outbound Link Checker: List External Links | Contomatix',
    description: 'Paste a link or page HTML and list every external link grouped by domain, with nofollow, sponsored and ugc status, and flags insecure or short links. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/backlink-monitor-tool', (req, res) => {
  res.render('pages/backlink-monitor-tool', {
    title: 'Free Backlink Monitor Tool: Log and Check | Contomatix',
    description: 'Log your backlinks, check a link is still live by pasting the linking page HTML, and see live rate, referring domains and cost per live link. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/link-building-management-tool', (req, res) => {
  res.render('pages/link-building-management-tool', {
    title: 'Free Link Building Management Tool | Contomatix',
    description: 'Track link building prospects from first email to live link with stages, follow-up dates, reply and win rates, and CSV export. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/log-file-analyzer', (req, res) => {
  res.render('pages/log-file-analyzer', {
    title: 'Free Log File Analyzer: What Googlebot Crawls | Contomatix',
    description: 'Paste or open an Apache or Nginx access log and see which URLs Googlebot and other crawlers request, with status codes and problem URLs. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/meta-description-checker', (req, res) => {
  res.render('pages/meta-description-checker', {
    title: 'Free Meta Description Checker: Length & Preview | Contomatix',
    description: 'Check a meta description for length, estimated pixel width and snippet preview, with title and keyword checks and a bulk mode. Free, in your browser.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/keyword-grouping-tool', (req, res) => {
  res.render('pages/keyword-grouping-tool', {
    title: 'Free Keyword Grouping Tool: Group by Topic | Contomatix',
    description: 'Paste a keyword list and group it by shared words, with a primary keyword, intent tag and combined volume for each group. Free, runs in your browser.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/content-brief-generator', (req, res) => {
  res.render('pages/content-brief-generator', {
    title: 'Free Content Brief Generator: Writer Briefs | Contomatix',
    description: 'Enter a keyword, intent, audience and research and get a structured content brief with outline, FAQ, sources, internal links and meta draft. Free.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/dofollow-link-checker', (req, res) => {
  res.render('pages/dofollow-link-checker', {
    title: "Free Dofollow Link Checker for Any Page's HTML | Contomatix",
    description: 'Paste a link or page HTML to see every link marked followed, nofollow, sponsored or ugc, plus a verdict on whether the page is worth a backlink.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/domain-rating-checker', (req, res) => {
  res.render('pages/domain-rating-checker', {
    title: 'Free Domain Rating Checker: DR4 and DR3 | Contomatix',
    description: 'Free domain rating checker: see the Ahrefs DR4 and DR3 of up to 10 websites at once, online and in bulk. No signup. Domain Rating by Ahrefs.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/sitemap-url-extractor', (req, res) => {
  res.render('pages/sitemap-url-extractor', {
    title: 'Free Sitemap URL Extractor: List All URLs | Contomatix',
    description: 'Pull every URL out of a sitemap.xml into a clean list or CSV, with last-modified dates and a path filter. Reads sitemap index files too. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/redirect-mapper', (req, res) => {
  res.render('pages/redirect-mapper', {
    title: 'Free Redirect Mapper: Match Old to New URLs | Contomatix',
    description: 'Match old URLs to new URLs for a site move, flag weak matches and redirect chains, and export Apache or Nginx 301 rules and a CSV. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/canonical-tag-checker', (req, res) => {
  res.render('pages/canonical-tag-checker', {
    title: 'Free Canonical Tag Checker: Find Errors | Contomatix',
    description: 'Enter a page URL (or paste its HTML source) to find missing, duplicate, relative or misplaced canonical tags and compare them with the URL. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/keyword-mapping-tool', (req, res) => {
  res.render('pages/keyword-mapping-tool', {
    title: 'Free Keyword Mapping Tool: Match to Pages | Contomatix',
    description: 'Match your keywords to your page URLs, flag keywords that need a new page and group near-duplicate keywords. Export to CSV. Free, no signup.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/llm-seo-checker', (req, res) => {
  res.render('pages/llm-seo-checker', {
    title: 'Free LLM SEO Checker: AI Crawler Access Audit | Contomatix',
    description: 'Check which AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended, Applebot-Extended) your robots.txt allows or blocks, for free, in seconds.',
    pageClass: 'page-tool'
  });
});

app.get('/tools/invoice-generator', (req, res) => {
  res.render('pages/invoice-generator', {
    title: 'Free Invoice Generator & Invoice Template | Contomatix',
    description: 'A free, ready-to-use freelance invoice template, fill it in, download as a PDF in seconds. No signup, nothing leaves your browser.',
    pageClass: 'page-tool'
  });
});

app.get('/blog', (req, res) => {
  const blogPosts = blogStore.getPublished();
  const categoryNames = [...new Set(blogPosts.map(p => p.category))];
  const categoryBySlug = new Map(categoryNames.map(c => [blogStore.slugify(c), c]));
  const requestedSlug = (req.query.category || 'all').toLowerCase();
  const category = requestedSlug === 'all' ? 'All' : (categoryBySlug.get(requestedSlug) || 'All');
  const activeCategorySlug = category === 'All' ? 'all' : requestedSlug;
  const search = (req.query.q || '').trim();
  const categories = ['All', ...categoryNames].map(name => ({
    name,
    slug: name === 'All' ? 'all' : blogStore.slugify(name)
  }));
  // Newest first. Posts are appended to data/blog.js as they're written, so
  // without this the most recent work ends up on the last page of the listing.
  const byNewest = [...blogPosts].reverse().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  let filtered = category === 'All' ? byNewest : byNewest.filter(p => p.category === category);
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(p => p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q));
  }
  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));

  const rawPage = req.query.page;
  const parsedPage = parseInt(rawPage, 10);
  if (rawPage !== undefined && (!Number.isInteger(parsedPage) || parsedPage < 1 || parsedPage > totalPages)) {
    return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  }
  const page = parsedPage || 1;
  // Filtered/searched views are combinatorial and not meant to be indexed
  // individually; a bare paginated page (no filter) is real, unique content
  // and gets its own self-referencing canonical instead of pointing at page 1.
  const isFiltered = category !== 'All' || Boolean(search);
  const noIndex = isFiltered;
  const canonicalPath = page > 1 ? `/blog?page=${page}` : '/blog';
  const posts = filtered.slice((page - 1) * perPage, page * perPage).map(p => {
    const wordCount = p.content.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
    const authorMember = team.find(m => m.name === p.author);
    return {
      ...p,
      readMinutes: Math.max(1, Math.round(wordCount / 200)),
      authorInfo: authorMember ? withPhotoCheck(authorMember) : { name: p.author, hasPhoto: false }
    };
  });
  res.render('pages/blog', {
    title: page > 1 ? `Blog: Page ${page}, Contomatix` : 'Blog: SEO & Link Building Insights | Contomatix',
    description: 'Read the Contomatix blog for SEO strategy, link building tactics and content marketing insights, backed by data from our own site and tests.',
    pageClass: 'page-blog',
    totalPosts: blogPosts.length,
    catCounts: Object.fromEntries(categoryNames.map(c => [c, blogPosts.filter(p => p.category === c).length])),
    resultCount: filtered.length,
    posts,
    categories,
    activeCategory: category,
    activeCategorySlug,
    search,
    page,
    totalPages,
    noIndex,
    canonicalPath
  });
});

app.get('/blog/:slug', (req, res) => {
  const post = blogStore.getBySlug(req.params.slug);
  if (!post) return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  // A scheduled (future-dated) post stays 404 for the public until its date
  // arrives; an admin can still open the link directly to preview it.
  if (!blogStore.isPublished(post) && !(req.session && req.session.isAdmin)) {
    return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  }
  const author = post.author ? team.find(m => m.name === post.author) : null;
  const wordCount = post.content.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
  const readMinutes = Math.max(1, Math.round(wordCount / 200));
  res.render('pages/blog-post', {
    heroDims: heroDims(post.heroDiagram),
    title: post.title,
    description: post.excerpt,
    pageClass: 'page-blog-post',
    image: post.image,
    ogType: 'article',
    articlePublishedTime: post.date + 'T00:00:00Z',
    post,
    categorySlug: blogStore.slugify(post.category),
    author: author ? withPhotoCheck(author) : null,
    readMinutes,
    faqs: extractFaqs(post.content),
    relatedPosts: blogStore.getRelated(post.slug, 3)
  });
});

app.get('/team', (req, res) => {
  const published = blogStore.getPublished();
  const members = team.map(withPhotoCheck).map(m => {
    const mine = published.filter(p => p.author === m.name).sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));
    const cats = {};
    mine.forEach(p => { cats[p.category] = (cats[p.category] || 0) + 1; });
    return { ...m, postCount: mine.length, topCats: Object.entries(cats).sort((x, y) => y[1] - x[1]).slice(0, 3).map(e => e[0]), latest: mine.slice(0, 2).map(p => ({ slug: p.slug, title: p.title, date: p.date })) };
  });
  res.render('pages/team', {
    title: 'Meet the Contomatix Team: SEO & Link Building Experts',
    description: 'Meet the SEO strategists and link building specialists behind Contomatix, the people who plan and run every campaign for our clients.',
    pageClass: 'page-team',
    totalPosts: published.length,
    team: members
  });
});

// Author archive: every published post by one team member, newest first.
app.get('/team/:slug', (req, res) => {
  const member = team.map(withPhotoCheck).find(m => m.slug === req.params.slug);
  if (!member) return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  const mine = blogStore.getPublished()
    .filter(p => p.author === member.name)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  if (!mine.length) return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  const perPage = 12;
  const totalPages = Math.max(1, Math.ceil(mine.length / perPage));
  const rawPage = req.query.page;
  const parsedPage = parseInt(rawPage, 10);
  if (rawPage !== undefined && (!Number.isInteger(parsedPage) || parsedPage < 1 || parsedPage > totalPages)) {
    return res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
  }
  const page = parsedPage || 1;
  const posts = mine.slice((page - 1) * perPage, page * perPage).map(p => {
    const wordCount = p.content.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).length;
    return { ...p, readMinutes: Math.max(1, Math.round(wordCount / 200)), authorInfo: member };
  });
  res.render('pages/author', {
    title: page > 1 ? `Posts by ${member.name}: Page ${page}, Contomatix` : `Posts by ${member.name}, Contomatix`,
    description: `${member.name}, ${member.role} at Contomatix. Read all ${mine.length} articles written by ${member.name} on SEO, link building, and content.`,
    pageClass: 'page-author',
    member,
    posts,
    postCount: mine.length,
    page,
    totalPages,
    canonicalPath: page > 1 ? `/team/${member.slug}?page=${page}` : `/team/${member.slug}`
  });
});

app.get('/about', (req, res) => {
  const blogPosts = blogStore.getPublished();
  res.render('pages/about', {
    title: 'About Contomatix: White-Hat SEO & Link Building Agency',
    description: 'Learn what Contomatix does, how the team works, and how we help brands rank higher through white-hat SEO and manual link building.',
    pageClass: 'page-about',
    team: team.map(withPhotoCheck),
    services,
    postCount: blogPosts.length,
    marketCount: blogPosts.filter(p => p.slug.startsWith('best-seo-companies-in-')).length
  });
});

app.get('/privacy-policy', (req, res) => {
  res.render('pages/privacy', {
    title: 'Privacy Policy | Contomatix.com SEO Agency',
    description: 'How Contomatix collects, uses and protects your information across our website and services, and the choices you have over your data.',
    pageClass: 'page-legal'
  });
});

app.get('/terms', (req, res) => {
  res.render('pages/terms', {
    title: 'Terms of Service: Contomatix.com',
    description: 'The terms that govern use of contomatix.com and Contomatix\'s link building and SEO services. Read them before you start a project with us.',
    pageClass: 'page-legal'
  });
});

app.get('/contact', (req, res) => {
  res.render('pages/contact', {
    title: 'Contact Contomatix: Get a Free SEO Audit',
    description: 'Get in touch with Contomatix for link building and SEO services. Ask for a free audit by form, email or WhatsApp and expect a reply within 24 hours.',
    pageClass: 'page-contact',
    submitted: false,
    error: null,
    form: {}
  });
});

// ---------- Link checker: download one public page for the visitor ----------
// First server-side fetch on the site, so it is deliberately narrow: POST only, same-origin browsers only, per-IP limits,
// a cap on parallel downloads, and the address rules in lib/fetchPage.js. Nothing is stored or logged by us.
const { fetchPage, FetchError } = require('./lib/fetchPage');
const fetchTooMany = (req, res) => res.status(429).json({ ok: false, error: 'Too many checks from your connection. Wait a few minutes, or paste the page HTML instead.' });
const fetchBurstLimit = rateLimit({ windowMs: 60 * 1000, limit: 6, standardHeaders: true, legacyHeaders: false, handler: fetchTooMany });
const fetchHourLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false, handler: fetchTooMany });
let activeFetches = 0;
app.post('/api/fetch-page', fetchBurstLimit, fetchHourLimit, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const origin = req.get('origin');
  if (origin) { let same = false; try { same = new URL(origin).host.replace(/^www\./, '') === String(req.get('host') || '').replace(/^www\./, ''); } catch (e) { same = false; } if (!same) return res.status(403).json({ ok: false, error: 'Not allowed from this site.' }); }
  if (activeFetches >= 6) return res.status(503).json({ ok: false, error: 'The checker is busy. Try again in a moment, or paste the page HTML instead.' });
  const url = req.body && typeof req.body.url === 'string' ? req.body.url : '';
  activeFetches++;
  try {
    const r = await fetchPage(url);
    res.json({ ok: true, url: r.url, status: r.status, contentType: r.contentType, xRobots: r.xRobots, link: r.link, html: r.html, bytes: r.bytes, truncated: r.truncated, redirects: r.redirects });
  } catch (e) {
    const known = e instanceof FetchError;
    res.status(known && e.code === 'invalid_url' ? 400 : 200).json({ ok: false, code: known ? e.code : 'unreachable', error: known ? e.message + (e.code === 'invalid_url' || e.code === 'blocked' ? '' : ' Paste the page HTML below instead.') : 'The page could not be checked. Paste its HTML below instead.' });
  } finally { activeFetches--; }
});

// ---------- Domain rating checker: asks Ahrefs' free Domain Rating API for the few domains a visitor typed ----------
// Same guard style as /api/fetch-page: POST only, same-origin browsers only, per-IP limits. The key never leaves the server;
// lib/domainRating.js adds a cache and a site-wide cap on calls to Ahrefs.
const { checkDomains, DrError } = require('./lib/domainRating');
const drTooMany = (req, res) => res.status(429).json({ ok: false, error: 'Too many checks from your connection. Wait a few minutes and try again.' });
const drBurstLimit = rateLimit({ windowMs: 60 * 1000, limit: 8, standardHeaders: true, legacyHeaders: false, handler: drTooMany });
const drHourLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, handler: drTooMany });
app.post('/api/domain-rating', drBurstLimit, drHourLimit, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const origin = req.get('origin');
  if (origin) { let same = false; try { same = new URL(origin).host.replace(/^www\./, '') === String(req.get('host') || '').replace(/^www\./, ''); } catch (e) { same = false; } if (!same) return res.status(403).json({ ok: false, error: 'Not allowed from this site.' }); }
  const body = req.body || {};
  const raw = typeof body.domains === 'string' || Array.isArray(body.domains) ? body.domains : '';
  const versions = Array.isArray(body.versions) ? body.versions : ['dr4', 'dr3'];
  try {
    const r = await checkDomains(raw, versions);
    res.json({ ok: true, versions: r.versions, results: r.results, tooMany: r.tooMany, max: r.max });
  } catch (e) {
    if (!(e instanceof DrError)) return res.status(500).json({ ok: false, error: 'Something went wrong. Try again in a moment.' });
    const status = e.code === 'empty' || e.code === 'invalid' ? 400 : e.code === 'busy' ? 429 : 503;
    res.status(status).json({ ok: false, code: e.code, error: e.message });
  }
});

app.post('/contact', async (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const message = (req.body.message || '').trim();

  // Honeypot: a real visitor never sees or fills this field (hidden off-screen).
  // A bot that fills every input trips it, pretend success without sending.
  if ((req.body.website || '').trim()) {
    return res.render('pages/contact', {
      title: 'Contact Contomatix: Get a Free SEO Audit',
      description: 'Get in touch with Contomatix for link building and SEO services. Ask for a free audit by form, email or WhatsApp and expect a reply within 24 hours.',
      pageClass: 'page-contact',
      submitted: true,
      error: null,
      form: {}
    });
  }

  const renderContact = (state) => res.render('pages/contact', {
    title: 'Contact Contomatix: Get a Free SEO Audit',
    description: 'Get in touch with Contomatix for link building and SEO services. Ask for a free audit by form, email or WhatsApp and expect a reply within 24 hours.',
    pageClass: 'page-contact',
    submitted: false,
    error: null,
    form: { name, email, message },
    ...state
  });

  if (!name || !email || !message) {
    return renderContact({ error: 'Please fill in your name, email, and message.' });
  }

  try {
    const result = await sendContactEmail({ name, email, message });
    if (!result.sent) {
      // SMTP not configured, keep the lead in the server log rather than losing it.
      console.warn('[contact] SMTP not configured, submission logged only:', { name, email, message });
    }
    return renderContact({ submitted: true, form: {} });
  } catch (err) {
    console.error('[contact] Failed to send email:', err);
    return renderContact({ error: 'Sorry, something went wrong sending your message. Please try again, or reach us on WhatsApp or email instead.' });
  }
});

// ---------- Admin dashboard ----------

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many login attempts. Please try again in 15 minutes.',
  handler: (req, res) => res.status(429).render('admin/login', {
    title: 'Log in', layout: 'admin/layout', hideNav: true,
    error: 'Too many login attempts. Please try again in 15 minutes.'
  })
});

app.get('/admin/login', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  res.render('admin/login', { title: 'Log in', layout: 'admin/layout', hideNav: true, error: null });
});

app.post('/admin/login', adminLoginLimiter, (req, res) => {
  const { username, password } = req.body;
  if (checkLogin(username, password)) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  res.render('admin/login', { title: 'Log in', layout: 'admin/layout', hideNav: true, error: 'Incorrect username or password.' });
});

app.get('/admin/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/admin/login'));
});

app.get('/admin', requireAdmin, (req, res) => {
  const posts = [...blogStore.getAll()].reverse().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  res.render('admin/dashboard', {
    title: 'Posts',
    layout: 'admin/layout',
    posts,
    today: new Date().toISOString().slice(0, 10),
    success: req.query.success || null,
    error: req.query.error || null
  });
});

app.get('/admin/posts/new', requireAdmin, (req, res) => {
  const posts = blogStore.getAll();
  res.render('admin/post-form', {
    title: 'New Post',
    layout: 'admin/layout',
    isEdit: false,
    post: {},
    categories: [...new Set(posts.map(p => p.category))].sort(),
    authors: [...new Set(posts.map(p => p.author))].sort(),
    error: null
  });
});

app.post('/admin/posts/new', requireAdmin, (req, res) => {
  const { title, slug, category, author, date, image, excerpt, content } = req.body;
  const cleanSlug = blogStore.slugify(slug);
  const posts = blogStore.getAll();
  try {
    blogStore.create({ slug: cleanSlug, title, category, excerpt, date, author, image: image || '', content });
    const msg = blogStore.isPublished({ date }) ? 'Post published.' : `Post scheduled, goes live automatically on ${date}.`;
    res.redirect('/admin?success=' + encodeURIComponent(msg));
  } catch (err) {
    res.render('admin/post-form', {
      title: 'New Post',
      layout: 'admin/layout',
      isEdit: false,
      post: { title, slug: cleanSlug, category, author, date, image, excerpt, content },
      categories: [...new Set(posts.map(p => p.category))].sort(),
      authors: [...new Set(posts.map(p => p.author))].sort(),
      error: err.message
    });
  }
});

app.get('/admin/posts/:slug/edit', requireAdmin, (req, res) => {
  const post = blogStore.getBySlug(req.params.slug);
  if (!post) return res.redirect('/admin?error=' + encodeURIComponent('Post not found.'));
  const posts = blogStore.getAll();
  res.render('admin/post-form', {
    title: 'Edit Post',
    layout: 'admin/layout',
    isEdit: true,
    post,
    categories: [...new Set(posts.map(p => p.category))].sort(),
    authors: [...new Set(posts.map(p => p.author))].sort(),
    error: null
  });
});

app.post('/admin/posts/:slug/edit', requireAdmin, (req, res) => {
  const { title, slug, category, author, date, image, excerpt, content } = req.body;
  const cleanSlug = blogStore.slugify(slug);
  const posts = blogStore.getAll();
  try {
    blogStore.update(req.params.slug, { slug: cleanSlug, title, category, excerpt, date, author, image: image || '', content });
    const msg = blogStore.isPublished({ date }) ? 'Changes saved.' : `Changes saved, scheduled to go live automatically on ${date}.`;
    res.redirect('/admin?success=' + encodeURIComponent(msg));
  } catch (err) {
    res.render('admin/post-form', {
      title: 'Edit Post',
      layout: 'admin/layout',
      isEdit: true,
      post: { title, slug: cleanSlug, category, author, date, image, excerpt, content },
      categories: [...new Set(posts.map(p => p.category))].sort(),
      authors: [...new Set(posts.map(p => p.author))].sort(),
      error: err.message
    });
  }
});

app.post('/admin/posts/:slug/delete', requireAdmin, (req, res) => {
  try {
    blogStore.remove(req.params.slug);
    res.redirect('/admin?success=' + encodeURIComponent('Post deleted.'));
  } catch (err) {
    res.redirect('/admin?error=' + encodeURIComponent(err.message));
  }
});

// 404
app.use((req, res) => {
  res.status(404).render('pages/404', { title: 'Page not found', pageClass: 'page-404' });
});

app.listen(PORT, () => {
  console.log(`Contomatix site running at http://localhost:${PORT}`);
});
