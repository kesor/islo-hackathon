# Product as the constraint: research of 16 December 2026

Question from the owner: engineering receives work from product and delivers to product, so
is product, and not code review, the bottleneck once AI speeds up engineering?

Two claims have to be kept apart, because the evidence for them differs:

1. **Product cannot specify work fast enough** (C27). Several independent accounts, and one
   survey that asks a related question.
2. **Product cannot check finished features fast enough** (E37, E38). The owner's
   observation and second-hand accounts. No source found measures the queue or the wait.

## Sources used in the tree

| Source | What it says | Used on | Limit |
|---|---|---|---|
| Atlassian blog, Peter Morris, 6 May 2026, [link](https://www.atlassian.com/blog/how-we-build/the-bottleneck-keeps-shifting-what-ai-is-changing-about-how-we-build) | "Product Managers and Designers can't keep up with the productivity gains Engineers are making." Jon Noronha, Gamma: "If your engineers just got two or three times more productive, I don't think the PMs did"; 1:4 against a rule of thumb of 1:10 | C27, C45, E37 | Vendor of planning tools; opinion |
| Madrona survey, 22 June 2026, `text/sources/madrona-next-bottleneck.txt` | Where bottlenecks shifted: 57% code review queue time, 49% spec or requirements clarity | C27 | Number of respondents not given; clarity is not capacity |
| Reversim podcast 497 (21:15) and 502 (20:35), Ori Lahav, `reversim/podcast/` | The bottleneck moves to the edges of development. From his own experience: developers with only maintenance to do because features do not arrive, and the business saying "stop, we cannot go to market with the number of features you are putting out on us" | C27, C46 | One person's account; he says it happened before AI too |
| Lenny's Podcast, Cat Wu, 2026, 15:43 and 16:15, [transcript](https://podcastshelf.com/en/podcasts/lennys-podcast/how-anthropics-product-team-moves/transcript) | Host on Amol Avasare's view: "PMs and designers are squeezed ... it's hard to keep up". Wu: engineers ship "with almost no product involvement" | E37, limits C43 | Anthropic, maturity far above typical; second-hand |
| Hacker News, kj4211cash, 5 May 2026, [comment](https://news.ycombinator.com/item?id=48030134) | "Even good product can't keep up with how fast AI allows you to go." | E37 | Anonymous comment |
| State of AI in Product 2026, [link](https://www.productcircle.co/state-of-ai-2026) | 309 respondents: high AI impact in engineering 50.2%, in planning and roadmapping 17.5% | C45 | Network sample; perceived impact |
| Fullstory survey, July 2026, [link](https://www.fullstory.com/blog/ai-product-development-survey/) | 719 US professionals: 80% say AI increased the time spent reviewing and verifying outputs before they ship | E37 | Vendor; mixed roles, no split for product |
| NBER 35275, section 8.2.4, `text/sources/nber-w35275-paper.txt` | App releases accelerated, usage per cohort did not rise | C46 | App marketplaces; the authors cannot rule out limited user attention |
| Andrew Ng, AI Dev 26, 2026, [notes with quotes](https://businessdatasolutions.github.io/ai-wiki/sources/2026-05-20-ng-deeplearningai-ai-dev-26-sf-future-of-software-engineering) | "deciding what to build or the product management work becomes the new bottleneck"; ratios from 1:8 towards 1:2 and 1:1 | Against C45 | His own teams and peers; read from a third party's notes |

## Evidence against

- Rachel Laycock, Thoughtworks CTO (`talks/notes/notes-leaddev.md`, zECLHcSnIoI 00:27:21),
  puts code review first and "what to build and who decides" after it.
- Madrona's respondents named code review more often than requirements.
- Wu's team removes the dependency on product instead of adding product people.

## Found and left out

- The Product Space blog quotes an unnamed CTO: "The slowest part of our org is no longer
  engineering - it's product." The speaker is not named, and the article is about testing
  AI features.
- VentureBeat, Forbes Council, Lovex, ProductMap, Stonewall and Pathmode argue the same
  point with no data of their own.
- Pendo 2019 (80% of features rarely or never used) and Kohavi 2013 (one third of ideas
  improve their metric at Microsoft) bear on C19, whether the features are worth building.
  Both were seen only in search results and are not cited in the tree.

## Executives on large token budgets without a visible gain (U12)

The owner remembered a Wall Street Journal article in which a CEO or CFO said large
"tokenmaxxing" budgets brought no benefit. The closest match is "Corporate America Is
Starting to Ration AI as Cost Skyrockets" (WSJ, 29 May 2026, Bradley Olson),
[link](https://www.wsj.com/tech/ai/corporate-america-is-starting-to-ration-ai-as-cost-skyrockets-1eb99d7a).
It is paywalled and was read only through
[The Media Copilot](https://mediacopilot.ai/corporate-america-rationing-ai-costs/) and
[The Outpost](https://theoutpost.ai/news-story/uber-president-says-ai-spending-is-getting-harder-to-justify-as-returns-remain-unclear-26616/).
No CEO or CFO quote of that kind was found in that coverage.

The matching quote is from Uber's president and COO, Andrew Macdonald, on the Rapid
Response podcast (22 May 2026), in
[Fortune](https://fortune.com/2026/05/26/uber-coo-ai-spending-tokens-claude-code/) and
[Kotaku](https://kotaku.com/uber-boss-cant-tell-if-the-ai-was-worth-it-after-blowing-2026-token-budget-in-just-four-months-2000699537):
"That link is not there yet, right? I think maybe implicitly there is more that is getting
shipped, but it's very hard to draw a line between one of those stats and, 'Okay, now we're
actually producing 25 percent more useful consumer features.'" He does not say why.

Two other WSJ pieces, also not opened: "Why Some Companies Say AI 'Tokenmaxxing' Is Key to
Survival" (14 April 2026), and a CIO Journal piece from July 2026 in which, per
[Gizmodo](https://gizmodo.com/tokenmaxxing-didnt-die-it-mutated-2000787516), Twilio's CEO
asks "Are we truly driving ROI".

## What would settle it

For each feature released last quarter, from timestamps that already exist in the tracker,
the code host and the feature-flag history: days from request to first commit, from first
commit to merge, and from last merge to enabled for customers. Report medians per team. The
longest part shows where the constraint is.
