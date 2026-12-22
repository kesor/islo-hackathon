# Review Wait Radar

Measure where pull requests spend time in review. **T1** covers the wait from the first review request to the first action by a non-author human. **T2** covers the time from that action to the first human approval. The CLI and dashboard report at the queue or repository level and display aggregate counts and durations.

## Run locally

Use Node.js 18 or later for the CLI and tests. Open [index.html](index.html) directly in a modern browser for the offline dashboard.

```sh
node tools/review-wait-radar/cli.mjs --demo
node tools/review-wait-radar/cli.mjs --demo --json
node tools/review-wait-radar/cli.mjs --input timelines.json --json
cat timelines.json | node tools/review-wait-radar/cli.mjs --input -
node tools/review-wait-radar/cli.mjs --help
node --test tools/review-wait-radar/test.mjs
```

The demo compares an overloaded queue with a queue where work is released at the review station’s pace. The synthetic fixtures illustrate the measurement and use different windows.

| Metric | Overloaded | Paced |
| --- | ---: | ---: |
| T1 median / p90 | 47 h / 53 h | 1 h / 2 h |
| T2 median / p90 | 19 h / 50.4 h | 1 h / 3 h |
| Mean request to approval | 62.78 h | 2.82 h |
| Heavy-tail share | 38.5% (5/13) | 8.3% (1/12) |
| Rolled Throughput Yield | 55.6% (5/9) | 81.8% (9/11) |

In the dashboard, **Import JSON** accepts a pasted dataset or a local JSON file. A two-dataset JSON array displays a comparison in the supplied order. Select a queue to switch the Little’s Law table. Use **D** for Demo, **I** for Import, **?** for shortcuts, and **Esc** to close a dialog. The arrow keys adjust the focused simulator slider.

## Timeline input

Export one queue or repo into a dataset with an inclusive start and exclusive end. Include earlier requests that may still be active at the start. Keep timestamps in ISO 8601 with a time zone. The CLI returns a report object for `--input` and an array of two reports for `--demo`. Undefined metrics appear as `null` in JSON.

```json
{
  "queue": "Repository review queue",
  "window": {"start": "2026-01-05T00:00:00Z", "end": "2026-01-12T00:00:00Z"},
  "prs": [
    {
      "id": 42,
      "additions": 32,
      "deletions": 9,
      "events": [
        {"type": "review_requested", "at": "2026-01-05T09:00:00Z"},
        {"type": "comment", "actor": "bot", "at": "2026-01-05T09:05:00Z"},
        {"type": "changes_requested", "actor": "human", "at": "2026-01-05T10:00:00Z"},
        {"type": "approved", "actor": "human", "at": "2026-01-06T11:00:00Z"}
      ]
    }
  ]
}
```

- `queue` is an optional label. Each PR has a unique `id`, optional `additions` and `deletions` as a pair, and an optional `closedAt` for the first close or merge in the measured cycle. Supply closure timestamps to keep closed PRs out of open inventory.
- Use `review_requested` for explicit requests, including team requests. Use `comment`, `review_comment`, `reviewed`, `changes_requested`, and `approved` for activity. Use `reviewed` for a submitted review without an approval or changes-requested decision. Classify the actor from source metadata as `author`, `bot`, `human` (a non-author human), or `unknown`. Extra fields and event types are ignored. The tool sorts by timestamp and uses input order to resolve ties.
- The first request opens the measured cycle. Repeat requests keep the original clock. The first eligible approval or closure ends that cycle, with approval accepted at the same timestamp as closure. PRs without a request contribute zero observations.

### Export from GitHub

With an authenticated GitHub CLI, this example reads paginated PR records, review requests, submitted reviews, and comments. Substitute your repository and observation window. It classifies actors from API metadata and writes a timeline file with role labels. For large repositories, use a local PR activity export or cached API data as the source.

```sh
node --input-type=module - kesor/islo-hackathon 2026-12-21T00:00:00Z 2026-12-28T00:00:00Z > timelines.json <<'JS'
import {execFileSync} from 'node:child_process';

const [repo, start, end] = process.argv.slice(2);
const base = 'repos/' + repo;
const gh = (...args) => execFileSync('gh', ['api', ...args], {encoding: 'utf8'});
const pages = endpoint => gh('--paginate', endpoint, '--jq', '.[] | @json')
  .trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
const role = (user, author) => {
  if (!user) return 'unknown';
  if (user.type === 'Bot' || user.login?.endsWith('[bot]')) return 'bot';
  if (user.id === author?.id) return 'author';
  return user.type === 'User' ? 'human' : 'unknown';
};

const prs = [];
for (const pr of pages(base + '/pulls?state=all&per_page=100')) {
  if (Date.parse(pr.created_at) >= Date.parse(end)) continue;
  if (pr.closed_at && Date.parse(pr.closed_at) < Date.parse(start)) continue;

  const timeline = pages(base + '/issues/' + pr.number + '/timeline?per_page=100');
  const requests = timeline.filter(row => row.event === 'review_requested' && row.created_at);
  if (!requests.length) continue;
  const firstRequest = Math.min(...requests.map(row => Date.parse(row.created_at)));
  const closedAt = timeline.filter(row => ['closed', 'merged'].includes(row.event) &&
      Date.parse(row.created_at) >= firstRequest)
    .map(row => row.created_at).sort()[0] ?? pr.closed_at;
  const pull = base + '/pulls/' + pr.number;
  const {additions, deletions} = JSON.parse(gh(pull));
  const reviewTypes = {APPROVED: 'approved', CHANGES_REQUESTED: 'changes_requested', COMMENTED: 'reviewed'};
  const events = requests.map(row => ({type: 'review_requested', at: row.created_at}));
  for (const row of timeline.filter(row => row.event === 'commented' && row.created_at)) {
    events.push({type: 'comment', at: row.created_at, actor: role(row.user, pr.user)});
  }
  for (const row of pages(pull + '/reviews?per_page=100')) {
    const type = reviewTypes[row.state];
    if (type && row.submitted_at) events.push({type, at: row.submitted_at, actor: role(row.user, pr.user)});
  }
  for (const row of pages(pull + '/comments?per_page=100')) {
    events.push({type: 'review_comment', at: row.created_at, actor: role(row.user, pr.user)});
  }
  prs.push({id: pr.number, additions, deletions, closedAt, events});
}
console.log(JSON.stringify({queue: repo, window: {start, end}, prs}, null, 2));
JS
```

The export uses the API’s current diff counts and visible review states. For historical decisions that were later dismissed, supply a historical event export that retains the original submission.

## Read the metrics

- **T1 and T2** report elapsed clock hours and use linear interpolation for medians and p90s. The latency cohort consists of PRs first requested in the window. T1 uses those with a qualifying action before the cutoff. T2 uses those approved before the cutoff. A first action that is itself an approval gives T2 of zero. Open and closed-without-approval counts show the effects of incomplete observations. The stacked chart uses the means of both durations across the same approved PRs, so the segments add to mean request-to-approval time.
- **Heavy-tail share** counts PRs whose additions plus deletions exceed 200, divided by the request cohort with known diff sizes. This threshold makes the large-change tail visible. Minh et al. (2026) identified a secondary agent-PR size regime averaging roughly 240 lines. [Repository research notes](../../research/branches.md#2-what-drives-pr-size)
- **Rolled Throughput Yield** is the first-round approval share among the approved request cohort. A PR passes on the first round if its first qualifying approval had zero preceding qualifying changes-requested decisions. Ordinary comments can involve iteration, so treat this as a proxy for formal rework.
- **Little’s Law** integrates open PR-hours within the window and divides by the window duration to get time-weighted average WIP, `L`. Exits per day give `λ`, and `L / λ` gives implied hours after converting units. Observed time is the mean duration for items exiting in the window, including earlier arrivals. T1 inventory ends at first action or closure. T2 inventory ends at approval or closure. The full review interval runs from request to approval or closure. Carry-in and carry-out count open items immediately before each boundary. The relationship describes long-run averages when flow is stable. Backlog growth and long carry-in or carry-out can make finite-window estimates diverge.
- **Utilisation simulator** uses an illustrative M/M/1 queue with Poisson arrivals, exponential service times, and one server. With utilisation `ρ` and mean service time `s`, expected wait before service is `s × ρ / (1 − ρ)` for `ρ < 1`. At or above capacity the model has no finite steady-state wait. The sliders model assumed rates independently of the measured timelines.

## CRT and customer value

- **U1a, E2, E3, R2, U14.** High T1 sends the team to demand, routing, reviewer capacity, and queue ownership. Inspect the shared queue and compare carry-in and carry-out before changing how work is released. Sadowski et al. measured initial feedback and total review separately. Microsoft’s Nudge trial measured an average PR lifetime reduction of 60.62%. [CRT timing research](../../research/branches.md#1-where-the-wait-goes)
- **U1b, E7, E8, U13, E15.** High T2 can reflect reviewer reconstruction, author response, repeat queues, or review iterations. Compare it with first-round yield and the diff-size tail. Repeated requests for intent, blast radius, or verification evidence consume constraint capacity as failure demand. [Factory guide, measured review loops](../../GUIDE.html#measured)
- **TOC and customer throughput.** When review is the constraint, Drum-Buffer-Rope releases full-kit work at the rate the review station can absorb. Faster review can shorten customer-request-to-release lead time when approved changes reach customers. Link PRs to the customer request, release, and observed outcome to see whether more value demand was delivered and whether defect or rework demand fell. [Factory guide, flow arithmetic](../../GUIDE.html#arithmetic) · [Throughput versus PR volume](../../research/notes-throughput-vs-prs.md)

The standalone page embeds the calculations from `metrics.mjs` and both fixture files. If they change, refresh the shared metrics block and demo JSON in `index.html`. The test suite checks that the embedded copies match.
