# Notes: do more PRs raise Throughput? CodeRabbit and Greptile as a test case

Owner's hypothesis (20 December 2026): an engineering organisation that raises its PR rate
does the wrong thing faster. In Goldratt's terms it does not raise Throughput (money
coming in through sales, minus truly variable costs). It raises operating expense (AI
tokens, CI) and overproduces. Product cannot explain so many changes, customers have no
time to learn them, fewer customer requests get answered, and customers leave. Counting
PRs is a local measure.

This file tests the hypothesis against public data on CodeRabbit, which reports going from
about 350 to just over 10,000 merged PRs a week (March to December 2026,
`text/sources/coderabbit-2026-we-went-28x.txt`), and against its competitor Greptile.

## Result in short

- **Supported:** PR output and customer-visible change are far apart. Revenue growth did
  not speed up after PR output went up 28x. Operating expense from AI and CI rose to millions
  of dollars a month.
- **Not supported by public data:** that CodeRabbit is losing money or customers. Revenue
  went from $10 million to $100 million ARR in just over a year, with 20,000 customers.
  Churn and net revenue retention are not disclosed, so the churn part cannot be tested
  from outside.
- **What the data suggests instead:** the revenue grew with the market for AI review, not
  with CodeRabbit's own PR count. The 28x is a cost that the revenue did not need.

## Evidence

### Customer-visible change against PR output

CodeRabbit's public changelog (`text/sources/coderabbit-changelog-2026-12-20.txt`, 314
dated entries since September 2023). Entries per month, counted from the page on 20
December 2026:

| Period | Entries per month |
|---|---|
| 2024 | 1 to 3 |
| 2025 | 1 to 6 |
| January 2026 | 2 |
| February to April 2026 | 14 to 16 |
| May 2026 | 24 |
| June 2026 (peak) | 38 |
| July to September 2026 | 25 to 35 |
| October and November 2026 | 15 and 24 |
| 1 to 20 December 2026 | 10 |

PR output in the same period: about 350 a week in March, 5,000 a week in late October
(Harjot Gill on X, 26 October 2026, quoted by The Pragmatic Engineer), just over 10,000 a
week in mid-December. In March that is about 1,500 PRs and 14 entries in the month, about
100 PRs per entry. In December it is about 43,000 PRs a month against 10 entries in 20
days (about 15 a month), about 2,900 PRs per entry. A changelog entry is an editorial unit and can
bundle many changes, so this ratio shows the gap, not an exact count. Gill says
"Janitorial work formed a large part of his 5,000 PRs last month" (Orosz, 18 November
2026).

### Revenue growth rate before and after the PR increase

| Date | Revenue figure | Source |
|---|---|---|
| September 2025 | over $15M ARR, "growing 20% a month", 8,000+ paying organisations | TechCrunch, 16 September 2025, via ARR Club |
| March 2026 | revenue doubled within six months of the Series B | company statement, via ARR Club |
| August 2026 | revenue up more than 5x year over year, $143M Series C at $1.5B | ARR Club |
| October 2026 | "north of 60 to 65 million", growing 15–20% a month | Gill, via ARR Club, no primary link |
| 12 November 2026 | $100M ARR, "from $10 million to $100 million in just over a year", 20,000 customers | CodeRabbit press release (BusinessWire, via Yahoo Finance) |

Monthly growth was about 20% before the PR ramp began in March 2026 and 15–20% in October
2026, when PR output was about 14 times March's. If PRs drove revenue, the rate should
have risen. It did not, by the company's own figures. The October and November figures
disagree (60–65M in October, 100M a month later); trackers do not explain it. The press
release credits the market: "As the agentic generation of new code explodes, it has
boosted both the volume and complexity of changes". In the same release, weekly PRs among
a tracked cohort of CodeRabbit's customers "rose 128% year over year", and customers put
"more than 3 million pull requests through CodeRabbit every week".

### Operating expense

- "CodeRabbit spends millions of dollars per month on AI, with a team of 40 engineers"
  (Gergely Orosz, The Pragmatic Engineer, 18 November 2026).
- Gill: "he shipped over 5,000 pull requests last month, spending on AI at a monthly run
  rate of $250,000"; Orosz also writes "a PR costs him around $150 in a personal spend of
  around $250-$275K per month". The two do not agree ($250,000 / 5,000 is $50 a PR). Theo
  (t3.gg, 7 October 2026) disputed Gill's token arithmetic.
- CI: quoted $13M a year by a vendor for their PR output; they built their own at about 50%
  less (Orosz).
- Gross margin "near 50%", Gill on a podcast in October 2026, reported secondhand by AI
  Bacon; ARR Club calls it indicative, not audited. Cheaper tokens did not widen the margin
  because they buy more agents per review (ARR Club).

These are operating expense in Goldratt's terms when spent on building the product, and
truly variable cost when spent on serving a customer's review. The public figures do not
separate the two.

### Pricing: both vendors moved to charging per review in 2026

CodeRabbit (`text/sources/coderabbit-pricing-snapshots.txt`, archive.org):

| Snapshot | Price |
|---|---|
| November 2024 | Pro $12 a month annually ($15 monthly) per developer (PR authors), unlimited reviews |
| March and September 2025 | Lite $12, Pro $24 annually ($15 and $30 monthly), unlimited reviews |
| January and April 2026 | Pro $24 annually ($30 monthly), "Unlimited PR reviews" |
| July 2026 | Pro $24, Pro Plus $48 per user a month annually; agent $0.50 a minute |
| September 2026 | Essentials $24, Team $48, Advanced $72; "PR reviews per developer per hour" 5, 8, 10, 12; continued reviews $0.25 per reviewed file |
| November 2026 | same tiers; agent $0.40 a minute |
| 16 December 2026 and live | "1 Carrot = $1", Essentials 1 Carrot a review, Advanced 3; existing seat plans keep their prices |

Greptile (`text/sources/greptile-pricing-snapshots.txt`):

| Snapshot | Price |
|---|---|
| April 2024 | Pro $20, Business $40 a seat a month (codebase chat) |
| May 2025 | review $0.45 a file, capped at $50 a developer a month |
| October 2025 and February 2026 | $30 per active developer a month, unlimited reviews |
| April 2026 | $30 a seat with 50 reviews included, $1 per additional review |
| July 2026 | free Starter with 50 credits; Pro $30 a seat with 50 credits, $1 per extra credit |
| November 2026 and live | $1 a credit, "Unlimited developers and agents, no seat fees"; Base 1 credit, Plus 3, Apex 10 |

Greptile raised a $50M Series B at a $750M valuation in October 2026. No revenue figure
was found.

What the move means for the tree: under seat pricing a vendor's cost rose with each PR its
customers opened while its revenue did not, so the flood hurt the vendor. Under per-review
pricing the customer pays for each PR, so the customer's review spend rises with its PR
count, and the vendor's revenue rises with its customers' PR count. The vendor now gains
from the measure the owner calls a local optimum. CodeRabbit's "28x" post was published 10
days after its switch to per-review pricing. That timing is a fact; that the post markets
the new pricing is my inference.

### Customers absorbing features (general evidence, not CodeRabbit)

- Thompson, Hamilton and Rust, "Feature Fatigue", Journal of Marketing Research 42(4),
  2005, three lab studies: before use, people prefer the model with more features; after
  use, satisfaction falls and the ranking flips. Their HBR follow-up (2006) says extra
  features raise first sales and lower repeat purchases and long-term customer value.
  Paywalled; read through abstracts and the University of Maryland summary.
- Pendo, 2019 Feature Adoption Report: 615 customer subscriptions over three months; 80% of
  features in the average product are "rarely or never used"; 12% of features generate 80%
  of daily usage. Vendor data, before AI coding tools.
- Demirer, Musolff and Yang (NBER 35275, 2026), already in the tree on C46: app releases
  accelerated while first-quarter usage per cohort did not rise.

### Seddon

Seddon defines failure demand as "a demand caused by a failure to do something or do
something right for the customer", and puts it at 40% to 60% of demand in a typical call
centre and up to 80% to 90% in some utilities (Vanguard and Seddon's own papers, via search
results). I found no place where Seddon says that a flood of output causes customers to
leave. The owner's claim that fewer customer needs get answered is Seddon's argument about
value demand applied to software; it needs a measure (share of shipped changes that answer
a customer request) rather than a citation.

### The build-your-own threat

Open-source and first-party alternatives exist: PR-Agent (Qodo), Alibaba's Open Code
Review, Anthropic's Claude Code GitHub Action and its Code Review for Team and Enterprise
plans, GitHub Copilot code review. One developer reports about $0.09 a review in model
fees for a home-built reviewer (search result, not verified). No data was found on
CodeRabbit customers leaving for these. CodeRabbit's customer count rose from 8,000 to
20,000 in the same period.

## What cannot be answered from outside

The owner's key question, how many customer requests and complaints all these PRs
answered, needs each change linked to the request it serves. Neither CodeRabbit nor any
other vendor in `research/` publishes that. It is the measure a tool for "making more
money, not more PRs" would have to produce (see `frt-candidates.md`).

## Sources

- CodeRabbit, "We went 28x", 18 December 2026: https://www.coderabbit.ai/blog/we-went-28x-building-trust-while-shipping-fast
- CodeRabbit press release, 12 November 2026: https://finance.yahoo.com/technology/ai/articles/coderabbit-tops-100m-annual-recurring-140500316.html
- Orosz, "Software factories and code reviews with Harjot Gill", 18 November 2026: https://newsletter.pragmaticengineer.com/p/software-factories-and-code-reviews
- ARR Club, "How CodeRabbit went from $10M to $100M ARR": https://www.arr.club/research/how-coderabbit-went-from-10m-to-100m-arr
- Sacra, CodeRabbit: https://sacra.com/c/coderabbit/
- PricingSaaS, CodeRabbit diffs: https://pricingsaas.com/companies/coderabbit/diffs/2026D342
- CodeRabbit changelog: https://docs.coderabbit.ai/changelog
- archive.org CDX for coderabbit.ai/pricing and greptile.com/pricing
- Greptile Series B: https://www.llms.blog/posts/greptile-raises-50m-at-a-750m-valuation-what-the-ai-code-reviewer-does-and-what-it-costs
- Thompson, Hamilton, Rust 2005: https://pure.eur.nl/en/publications/feature-fatigue-when-product-capabilities-become-too-much-of-a-go/
- Pendo 2019: https://www.pendo.io/resources/the-2019-feature-adoption-report/
- Seddon on failure demand: https://beyondcommandandcontrol.com/wp-content/uploads/2020/07/ni-14-avoidable-contact.pdf
