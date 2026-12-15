// Rebuilds the explainer + FAQ of views/pages/domain-rating-checker.ejs with the Ahrefs low-volume keyword map and the gap list.
const fs = require('fs'); const path = require('path');
const view = path.join(__dirname, '..', 'views/pages/domain-rating-checker.ejs');
const explainer = fs.readFileSync(process.argv[2], 'utf8').replace(/\r\n/g, '\n').replace('Paid networks that sell cheap followed links are exactly what spam filters now catch.', 'Cheap followed links sold in bulk are the quickest way to pay for links that do nothing.');
let s = fs.readFileSync(view, 'utf8').replace(/\r\n/g, '\n');

// 1. FAQ list (also feeds the FAQPage schema)
const faqs = [
  ['What is Domain Rating?', 'Domain Rating (DR) is a score from 0 to 100 that Ahrefs gives a website. It is based on how many different websites link to it and how strong those linking sites are. Ahrefs says it does not take traffic, spam or the age of the site into account. It is an Ahrefs metric, not a Google one.'],
  ['How is Domain Rating calculated?', 'Ahrefs does not publish the full formula. It says the score comes from the number and strength of the sites linking to a domain. A linking site shares its strength among all the domains it links to, only followed links count, and the scale is logarithmic, so each extra point is harder to earn than the last.'],
  ['What is a good Domain Rating?', 'There is no fixed number, because DR is relative. Compare your score with the sites that rank for your keyword in your country. A DR of 30 can be strong for a local service business and weak for a software review site.'],
  ['Is a DR of 69 good?', 'It can be, but only against a benchmark. If the businesses ranking for your keyword sit around 40 to 60, a 69 is ahead. If they sit above 80, it is behind. Paste your domain and the top five real businesses into this tool and compare.'],
  ['What is the difference between DR4 and DR3?', 'DR3 is the older calculation and DR4 is the newer one that Ahrefs moved into its standard interface on 1 December 2026. DR4 gives more weight to links from sites with search traffic, scores subdomains on their own and scores spam-labelled domains lower. The same site can have a different number in each.'],
  ['Is Domain Rating the same as Domain Authority?', 'No. Domain Rating comes from Ahrefs and Domain Authority comes from Moz. Each uses a different link index and formula, so the same site can score differently in each. Neither is a Google ranking factor.'],
  ['Does Google use Domain Rating?', 'No. Google has no Domain Rating and does not use scores from tool companies. DR is a rough way to compare how strong two sites look from the outside, based on links alone.'],
  ['How do I increase my Domain Rating?', 'Ahrefs says the way to raise it is to earn followed links from more unique referring domains. Links from relevant sites that rank and get traffic carry the most weight under DR4. Recover lost links first, then look at the sites that link to your competitors but not to you.'],
  ['Why did my Domain Rating drop?', 'Check DR3 and DR4 for the same host. If only DR4 is lower, the new model explains it. If DR3 fell too, look for lost followed links, links that became nofollow, or linking sites that lost rating. Because DR is relative, other sites gaining links can also push yours down.'],
  ['Can I check the Domain Rating of a subdomain?', 'Yes, type the exact subdomain, for example blog.example.com. Under DR4 subdomains have their own scores, so the result can differ a lot from the root domain. The tool removes only "www." and keeps any other subdomain.'],
  ['Why does a domain show "no score"?', 'Ahrefs did not return a rating for that name. It may be very new, may have no known links, may not be in Ahrefs data, or may be mistyped. Check the spelling and try again later.'],
  ['How many domains can I check at once?', 'Up to 10 per check, which makes this a free bulk domain rating checker for short lists. Each connection has a limit on checks per minute and per hour to keep the tool free for everyone.'],
  ['How often is Domain Rating updated?', 'We did not find a published update schedule in the Ahrefs documents we read, so we do not state one. This tool reuses a score for up to six hours. To track changes, check the same hosts on the same day each month and keep the CSV.'],
  ['Does this tool store or send my data anywhere?', 'The domain names you enter are sent to our server and from there to Ahrefs, which returns the score. We keep each score in memory for a few hours so repeat checks are quick, and we do not store the list you typed. Like any request to our site, it appears in our hosting provider logs.'],
  ['Is Contomatix connected to Ahrefs?', 'No. Scores come from the free Domain Rating service that Ahrefs offers to the public, and we show the credit it asks for. Ahrefs does not endorse this tool.']
];
const a = s.indexOf('var faqs = ['); const b = s.indexOf('];', a) + 2;
if (a < 0) throw new Error('faqs array not found');
s = s.slice(0, a) + 'var faqs = ' + JSON.stringify(faqs, null, 2) + ';' + s.slice(b);

// 2. Explainer section: from the first llms-explainer section up to the first ld+json script
const e1 = s.indexOf('<section>\n  <div class="container llms-explainer">');
const e2 = s.indexOf('<script type="application/ld+json">');
if (e1 < 0 || e2 < 0) throw new Error('markers not found');
s = s.slice(0, e1) + explainer.trim() + '\n\n' + s.slice(e2);

// 3. Schema: dates + about on the WebApplication block
s = s.replace("description: 'Check the Ahrefs Domain Rating of up to 10 websites at once and compare DR4 with DR3. Free, no signup.',",
  "description: 'Check the Ahrefs Domain Rating of up to 10 websites at once and compare DR4 with DR3. Free, no signup.',\n    datePublished: '2026-12-15',\n    dateModified: '2026-12-15',\n    inLanguage: 'en',\n    isAccessibleForFree: true,\n    featureList: ['Up to 10 domains per check', 'DR4 and DR3 side by side', 'Copy results as CSV', 'No signup'],");
fs.writeFileSync(view, s);
console.log('ok', s.length);
