# Which free tools can get a "paste a link" option (audit of 6 Dec 2026)

**Status, 6 Dec 2026:** group A (8 tools) and the hreflang generator (imports the hreflang tags of a live page) are built and tested locally with real pages; the endpoint now also returns the HTTP Link header. Groups B, C and D are not started. Shared pieces: `views/partials/page-fetch.ejs` (script) and `page-fetch-field.ejs` (field), scripts `upgrade-link-option-tools-a.js`, `-a-fixes.js` and `upgrade-link-option-hreflang.js`.

The dofollow link checker was the first tool to accept a page address. It uses the guarded endpoint `POST /api/fetch-page` (lib/fetchPage.js, live since commit 244b2f2). This file lists what the other 41 tools take today and where the same endpoint would help.

Endpoint today: HTML pages only, up to 2.5 MB. Returns the page, the HTTP status and the X-Robots-Tag header. It does not yet return the Link header, and it refuses non-HTML files.

## A. Page HTML tools: same upgrade as the dofollow checker (8)
| Tool | Takes now | With a link |
|---|---|---|
| heading-checker | page HTML | outline of any page |
| internal-link-checker | page URL + page HTML | fetch fills both |
| outbound-link-checker | page HTML | fetch fills it |
| anchor-text-checker | anchor texts or page HTML | fetch fills it |
| canonical-tag-checker | page URL + HTML + HTTP Link header | needs the endpoint to also return the Link header |
| technical-seo-audit-tool | page HTML + URL | fetch fills both, plus status and headers |
| schema-markup-validator | JSON-LD or page HTML | fetch fills it |
| readability-checker | pasted text | fetch the page, take the article text |

## B. Fill fields from a page address (5)
| Tool | What a link would fill |
|---|---|
| serp-snippet-preview | title and meta description |
| og-preview-generator | og title, description and image |
| meta-description-checker | title and meta description |
| link-prospect-scorer | last-updated date and the count of external links |
| backlink-monitor-tool | "is my link still live" check from the linking page address |

## C. Files by address: needs the endpoint to accept XML and plain text (7)
| Tool | File it would fetch |
|---|---|
| robots-txt-tester | /robots.txt of a domain |
| llm-seo-checker | /robots.txt of a domain |
| sitemap-validator | a sitemap URL |
| hreflang-sitemap-validator | a sitemap URL |
| sitemap-url-extractor | a sitemap URL (may need a larger size cap) |
| html-sitemap-generator | a sitemap URL |
| sitemap-finder | check which sitemap paths really exist (today it only asks for a domain) |

## D. Small convenience only (6)
outreach-email-generator (page title from "their page URL"), keyword-mapping-tool (titles for page URLs), llms-txt-generator (titles for key pages), link-building-management-tool (page title on add), seo-proposal-generator (client homepage title), meta-tag-generator (import current tags).

## Done (1)
dofollow-link-checker.

## No link option makes sense (15)
schema-markup-generator, robots-txt-generator, utm-builder, sitemap-generator, hreflang-generator, slug-generator, geo-grid-rank-planner, seo-report-generator, link-building-cost-calculator, content-marketing-roi-calculator, log-file-analyzer, redirect-mapper, content-brief-generator, keyword-grouping-tool, invoice-generator.

## Things to remember when adding it to a tool
- Each tool page says its data stays in the browser. Reword per tool: pasted text stays in the browser; a link is fetched by our server and not saved.
- The per-IP limits (6 a minute, 40 an hour) are shared by all tools through one endpoint.
- Pages that build content with JavaScript, and sites that refuse automated visits, will still need the paste fallback.
- Suggested order: A, then B, then C.
