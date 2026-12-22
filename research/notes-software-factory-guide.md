# Notes: the software factory guide, read for the CRT

Source: `~/src/suckless/software-factory-guide/GUIDE.html` (the owner's own material,
23 sections). Text extracted for reading by stripping tags. Section numbers below are
the guide's. The guide marks its own claims as *verified* (checked against a source),
*measured* (from its harness's event log), *reported* (from a sprint's notes, not
re-derived) or *recalled*. Those marks are kept here.

Most of the guide's measurements come from one loop: a harness of agents building a
window manager. That is one team, at a maturity level few companies have reached, so
its numbers show that a mechanism exists. They are not rates to quote for other teams.

## The guide's answer to "why software factories mostly don't work"

- **Copying an application without its assumptions** (section 1, Goldratt 2006,
  "Standing on the Shoulders of Giants"). Toyota's machinery assumes stable products,
  steady demand per product and a steady load. Hitachi Tool Engineering had none of the
  three. It tried Lean repeatedly and went back each time. A factory technique copied
  into software carries assumptions software does not meet: units do not repeat, so
  there are no part numbers, no per-part buffer and no count of output.
- **Vocabulary without measurement** (section 16). Fewer than 20% of Japanese
  manufacturers implemented Toyota's system, although Toyota published it. A team with
  a board and a WIP limit that "never measures the lead time of a single item" repeats
  Hitachi's failures.
- **Automating the current design** (section 4, Seddon, *verified*): "Automating the
  current design keeps the failure demand and makes it arrive faster." Seddon's order
  is: understand the system, then redesign it without software, then add the software.
  Adding agents to an unchanged review process runs that order backwards.
- **AI agents do not remove the queue** (section 17, *measured* on the harness): "An
  agent removes the typing. The queue stays." The constraint moves to review capacity,
  model rate and human decisions, and the harness found review first.

## Material for existing entities and links

| Guide | Claim | Bears on |
|---|---|---|
| §4 Setup time is comprehension | Before a station can work, something has to read and understand the change; the cost scales with the size of the change. | U2 → E7, E8 |
| §5 The route never changes, *measured* | Five items in one worker turn produced an 18–20 minute review that used 70% or more of the reviewer's context. One item produced a 10-minute review at the same quality. The batch enlarged the setup instead of spreading it. | U5 → U2 → E7 (one harness; shows the mechanism, not a rate) |
| §5 Output cannot be counted | A rate as an objective rewards the cheap item and the shallow review (Goodhart). Throughput = WIP ÷ lead time, so a rate shown alone hides both. | R1, U3 (already an indicator, not a UDE), and a possible link R1 → E9 |
| §5 Capacity is a choice | Adding a parallel chain to a loop below its constraint raises WIP, not output: "You bought queue, not output." | E13 → E2, C2 → E1, U9 |
| §6 Kingman, utilisation cliff | Wait ≈ ρ/(1−ρ) × (Ca² + Cs²)/2 × service time: about 1 service time at 50% load, 4 at 80%, 20 at 95%. Variability is the term nobody measures. Reinertsen: 2% of product developers measure queues. | E3 → U1 (applied 3 Dec 2026) |
| §6 Rolled throughput yield | For a review station, the first-round approval rate; review rounds are its inverse. A low yield is a process problem, not careless workers. | U13, E21 |
| §7 Failure demand, *measured* | 76 tracker items took 218 starts; 17 of the 53 that landed did so on the first start, so 4.1 starts per landing. 52 of the 55 items that needed two or more starts carry "review requested changes". | U13 and E15: change requests are failure demand, because the change reached review without what review asks for |
| §7 Adding review capacity first | "A wider review with the same failure rate buys more capacity for rework." | Injection side; also why "hire more reviewers" fails (pitch B) |
| §7 What the review reads (Tan, *verified*) | Tan's team reviews verification artifacts (a video of the flow, a property test, a proof) instead of the diff. Reported results: 11,000 PRs in a month, about 227 contributors, 0.5% cancelled merge requests. | Counter-case to E8 and R3; injection side. Tan is a frontier team. |
| §11 Control versus warning | An AI review bot that comments is a warning. A protected-branch rule is a control. "A broken device is worse than an absent one": a check that passes without checking gives "a control's confidence while doing nothing". | U6 and C13: a rubber-stamped approval is a broken device. The so-what for U6 ("a gate that does not gate") could cite this. |
| §11 Agents copy the codebase (Tan, *verified*) | Workarounds and debt look like established practice, so the next agent repeats them, and one bad pattern spreads with every change. | Missing cause: see C20 below |
| §20 Symptom table | "The same three people review everything"; "reviewers write shallow verdicts at the end of their context, and the shallow review is what ships"; "two branches, one file, a hand resolution nobody reviewed". | U8, E9, and a missing link E14 → E11 |
| §20 People adapt, so nobody complains (Liker and Ross, *verified*) | "a given level of service comes to be seen as normal" | E19, the norm entity: supports it existing |
| §20 Frustration goes to people | "A queue presents as a personality conflict, because a queue is invisible and a person is not." | Missing UDE: see U14 below |
| §20 The route has no customer | Every station has a customer in the next station; the route as a whole has none, so nobody owns its lead time. | R2 (the queue has no owner) |
| §20 Platform team (Team Topologies) | The guide's answer to "the route has no customer" is a platform team with internal customers. | Conflicts with review 1, where a platform team that must approve every infrastructure change is the worst cross-team delay (C14). A negative branch for that answer. |
| §4 Route shorter than value stream | "The question the value stream asks, and the route cannot, is whether anyone needed the thing at all." | C19 (requirements with no traced outcome) |

## Tree changes

Applied 4 December 2026, together with the conference talks (`talks/README.md`):
E15 → U13, E14 → E11, C20, U14 (with causes U1 and R2), and the evidence additions
listed. R9 was not added, because it restates R1 and R3. The talks added C21, agents
that game checks.

- **New link E15 → U13.** If a PR arrives without what review asks for (intent and how
  it was checked), the review sends it back. The rounds are failure demand. Evidence:
  §7, 52 of 55 multi-start items were sent back by review (one harness).
- **New link E14 → E11.** A conflict resolved by hand after review lands code no review
  saw (§20).
- **New condition C20**: agents copy the patterns already in the codebase, including
  workarounds and debt, so one bad pattern spreads with every change. Links C20 → E11
  and C20 → U13 (reviewers send back the copies). Source: Tan, via §7 and §11.
- **New UDE U14**: delays are blamed on people, such as slow reviewers, careless
  authors or an unhelpful team, rather than on the queue. Source: §20. Review 1's own
  words show it: "the less accommodative teams are just criminal at how long they
  take". Goldratt's rule to blame the policy and not the person (GSP 6) points the same
  way.
- **Possible new root R9**: agents were added to the existing route unchanged, with the
  same gate, the same review and the same unit of a PR. This is Seddon's order run
  backwards. It may only restate R3 and R1, so check that before adding it.
- **Evidence additions**: the §5 batch measurement on U5 → U2 and U2 → E7, the §7
  failure-demand counts on U13, the §11 broken-device argument on U6's so-what, and
  Liker and Ross on E19.

## Caution when using conference talks next to this

Speakers at AI Engineer and similar events are mostly frontier teams or vendors. A
report such as "we stopped human review" says what one team did. It does not say what
most companies do, and it does not say that it worked. For each such claim, look for
the outcome: incidents, reverts, rollback of the practice, or a later talk by the same
team.
