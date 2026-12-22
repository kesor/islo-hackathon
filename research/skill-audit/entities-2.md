# Entity audit, round 2: entity-formulation and split-symptom-by-cause

Audit of 7 December 2026 against the working tree (commit 2f533 plus uncommitted changes;
`/tmp/crt-dump.json` regenerated: 68 entities, 126 links). Skills:
`.agents/skills/entity-formulation/SKILL.md` and
`.agents/skills/split-symptom-by-cause/SKILL.md`. Round 1: `entities.md`.

## Summary

Since 179c3, entity text changed in three places: C8 (reworded), C25 and C26 (new). Every
other entity change is in the evidence field only (C2, C5, E1, E16, E17, E18, E21, R10,
U11). The full skills were applied to C8, C25 and C26, and to the 8 entities the change
touches: C15 (new inbound C8 > C15), U1 (new inbound C26), E22 (new inbound C25), U4 and
C9 (C9 > U4 narrowed to channels), C11 (same measure as C26), R2 (shares want 1 and the
review moment with C25) and E21 (its evidence changed). The links C8 > U4 and C8 > E22
were checked against the new C8 text. No entity names the old cloud.

Round-1 findings: 38 still open, 0 fixed, 0 obsolete. 2f533 changed evidence fields only,
and none of the 38 texts or types changed. The round-1 note that C8 is worded as an
absence (handbook defect 7) is narrowed: the first clause of C8 now states what exists,
and the second clause is still an absence.

New findings: 15 (8 `fix`, 6 `consider`, 1 `question`). The three most important:

1. **N:C11 and N:C26 contradict each other, and one measurement falsifies one or the
   other.** C11 says requests go "to a team or a channel, not to a named person"; C26 says
   they go "by direct message to one person". Both are untagged and both feed U1. C11's
   falsifier fails if team requests are as fast as named ones; C26's fails if named ones
   are as fast as team ones.
2. **N:C25 is a chosen norm typed as a condition, and its falsifier cannot tell it from
   R2.** "No excess at the start of the day" is the effect R2 > E22 and E22 > U1 already
   predict. Its second clause ("nobody is expected to drop work in progress") is want 1,
   which the page assigns to R2.
3. **N:C8 still holds two claims, and two of its three outbound links use the old text.**
   C8 > E22 says "nothing tells a person that a pull request is waiting on them", which
   the new C8 ("GitHub and GitLab do list the reviews a person owes") denies.

## Round-1 status

All 38 are still open; proposed text as in `entities.md`.

- N:U13 split into rounds and wait per round: still open.
- N:U1 level against trend: still open.
- N:U2 split into tail and median: still open.
- N:U3 retype as indicator: still open.
- N:U4 split first request from reminders: still open; widened below.
- N:U5 count commit kinds apart: still open.
- N:U6 "read the changed lines" not observable: still open.
- N:U7 conflict work not in the measure: still open.
- N:U8 per-person data on a named group: still open.
- N:U9 four claims: still open.
- N:U10 two claims: still open.
- N:U11 rate against count: still open.
- N:U12 level-0 cause missing: still open. U9 > U12 evidence changed; the finding does not
  depend on it.
- N:E2 split ratio from volume: still open; owner's answers on E1 > E2 and C5 > E2 pending.
- N:E3 duplicates U1's measure: still open.
- N:E7 evidence measures elapsed time: still open.
- N:E8 falsifier thresholds: still open.
- N:E9 "level needed" undefined: still open.
- N:E10 no threshold: still open.
- N:E11 same falsifier as U11: still open.
- N:E12 true on any team: still open.
- N:E13 level tag cuts the main loop: still open.
- N:E15 effect plus policy: still open.
- N:E16 "often" and duplicate in C2: still open. Evidence numbers corrected; finding
  unaffected.
- N:E17 same stock as C5: still open.
- N:E18 restates E13, E24, E23: still open.
- N:E19 two norms: still open.
- N:E20 counterfactual: still open.
- N:E21 cause after colon, level: still open; a new point below.
- N:E23 three claims: still open.
- N:C1 "nearly every" against "under half": still open.
- N:C6 approval clause restates R3, R6, R7: still open.
- N:C7 type: still open.
- N:C12 procurement absence: still open.
- N:C23 falsifier tests what the text dropped: still open.
- N:R2 absence clause: still open; a new point below.
- N:R3 typed root with inbound links: still open.
- N:R7 evidence in the falsifier: still open.

## New findings

### N:C26

**`fix`.** Rule 2: "A reader who has never met the team should be able to tell what to
count, what threshold applies, and where the data is." Rule 1: "One state per entity."
The text says "often" twice with no count. It holds three claims: requests go by direct
message; the recipient is often the team leader; nobody else sees them. The third follows
from the definition of a direct message, and C26 > U1's "because" already says it. Rule 8:
the falsifier's second half ("a pull request whose only reviewer is one named person gets
its first review as fast as one requested from a team") tests the link C26 > U1, not
whether C26 is present. Its first half uses "most", while the text says "often".
Direct messages are not in code-host data, and counting them from a chat export means
reading private messages. That leaves a survey.

Proposed text: "More than half of the review requests and reminders sent in chat are
direct messages to one person rather than posts in a team channel." Move "often the team
leader" to the evidence. C26 > U1's "sufficient" field relies on it.
Proposed evidence measure: "Anonymous survey: where did you send your last three review
requests or reminders: team channel, direct message, or the code host only? Report team
counts."
Proposed falsifier: "Half or fewer of the chat review requests and reminders in that
survey are direct messages." The one-half threshold is a proposal. Move the
code-host comparison to C26 > U1, where the open reservation already holds it.

**`consider`.** Rule 9: "If a policy is caused by an external requirement, it is not a
root; say so." C26 is typed condition with no inbound link. Its evidence gives a cause:
team leaders say the team channel is too noisy to read. C26 > U1's "additional cause"
field names another one: "C8 and channel noise push the request into a private message".
Where to send a request is chosen by the author, so it is not given.
Proposed: retype C26 as an effect. Add C8 > C26 and a condition for channel volume, for
example "Team chat channels carry more messages a day than the team leader reads". The
owner should supply the threshold.

### N:C11

**`fix`.** Rule 7, "Do not duplicate one fact", applied to two entities that state
opposite facts. C11: "Review requests are addressed to a team or a channel, not to a
named person." C26: requests go "by direct message to one person". Both are untagged, so
both claim to hold at every level, and both feed U1. Their falsifiers use the same
code-host comparison with opposite predictions:
- C11 is false if team requests are picked up as fast as named ones;
- C26 is false if named requests are picked up as fast as team ones.

One result removes one of the two links. They can both hold only on different layers: a
code-host request to the team, plus a chat message to the team leader.
Proposed C11: "In the code host, review requests are addressed to a team (a team reviewer
or a CODEOWNERS team), not to a named person." Add to both evidence fields: "A pull
request can carry a code-host request to the team and a chat direct message to one person
at once. The code-host comparison cannot tell these apart, so split pull requests by the
chat route from the survey under C26 before comparing."

### N:C25

**`fix`.** Rule 9: "a policy is chosen, a condition is given". C25 is a norm the team
holds ("a norm, not a written rule"). The page calls it the second want of the core
conflict. R2, the first want's entity, is typed root.
Proposed: retype C25 as a root (policy). The ID becomes R11 if the prefix follows the
type.

**`fix`.** Rule 1, rule 7 and rule 8. The second clause, "nobody is expected to drop work
in progress for a review that just arrived", is want 1. The page assigns want 1 to R2
("want 1 is R2"). The falsifier, "no excess at the start of the day or after an
engineer's own pull request is opened or merged", is the effect already predicted by
R2 > E22 ("review decisions cluster at the start of the day, after lunch and after
meetings") and E22 > U1 ("first decisions cluster at gap times"). So the falsifier fails
under R2 alone and cannot show that C25 is absent. The moment that tells C25 from R2 is
the start of a new agent session within a task. The code host does not record that
moment.
Proposed text: "Engineers are expected to do pending reviews before they start new work
or a new agent session." Drop the second clause.
Proposed falsifier: "Asked without names, fewer than half of the engineers say they check
pending reviews before starting new work or a new agent session. Or, from agent-tool
session logs and code-host timestamps reported as team totals, first reviews show no
excess in the 30 minutes after agent session starts." The one-half and 30-minute
thresholds are proposals.

### N:R2

**`question`.** Rule 7: "Do not duplicate one fact." R2 says "Review is scheduled after
project work" and C25 says "do pending reviews before they start new work". At the end of
a task these are the same moment: after project work is before new work. They differ only
at session starts within a task, which is the case the new cloud turns on. The owner's
rewording of R2 is still pending.
Proposed R2, for the owner to accept or replace: "Engineers stay on their current task
until it is done; pending reviews wait until then." Round 1 proposed dropping R2's second
clause ("its queue has no owner and no stated turnaround"). The cloud's assumption table
cites that clause ("Nobody owns the review queue (R2)"). If it is dropped, that cell
should cite C11 instead.

### N:C8

**`fix`.** Rule 1: "If it contains 'and' joining two independent claims, split it." Rule
4: "No absence of a solution." C8 holds two claims:
- the owed reviews are listed among irrelevant activity (a state);
- "nothing in those views shows how long a request has waited or escalates it" (the
  absence of a reminder feature).

C8 > C15 uses the first claim. C8 > U4 ("If the review tool shows no wait time and no
escalation") and C8 > E22 use the second. Rule 2: "drowned" has no count. Rule 8: the
falsifier ("Requests left in the tool are picked up as fast as requests made in chat, and
nobody on the team re-asks in a channel") tests C15 and U4, the effects. It also misses
direct messages (C26).
Proposed C8: "In the code host's review views, review requests addressed to a person or
their team are under a fifth of the items listed; the rest are CI results, bot comments,
dependency-update pull requests, other teams' pull requests and mentions." Falsifier:
"Over one week, review requests addressed to team members are a fifth or more of the
items in their notification inboxes, counted as a team total without names." The
one-fifth threshold is a proposal.
Proposed second condition, stated as what exists: "The code host's review views list
pull requests newest first or by last update, so a request that has waited three days
sits below newer activity." Check this against the current GitHub and GitLab defaults
before using it. Re-point C8 > U4 to this condition.

### L:C8>E22 and L:C8>U4

**`fix`.** These two links were not reworded with C8. C8 > E22's "if" says "If nothing
tells a person that a pull request is waiting on them". Its "because" says "the tool shows
no age, no whose-turn and no escalation". The new C8 opens with "GitHub and GitLab do list
the reviews a person owes".
Proposed C8 > E22 "if": "If the owed reviews are listed among a large amount of
irrelevant activity, then a person checking at a free moment misses them, and the request
waits for a later gap." In the "because", drop "no whose-turn".
Proposed C8 > U4 "if": "If the code host lists an owed review among irrelevant activity
and does not raise it as it ages, then authors who want an answer re-ask in chat."

### N:C15

**`fix`.** Rule 9: "The useful distinction is control: a policy is chosen, a condition is
given". C15 now has an inbound link (C8 > C15) whose "if" explains it: people "stop
opening those views and check chat between tasks instead". An entity with a cause in the
tree is not a given condition. C15 also says "the review tool's notification list" while
C8 and C8 > C15 now define "review views" (inbox, review-requested filter, pull request
lists).
Proposed: retype C15 as an effect. Text: "Engineers check chat between tasks and open the
code host's review views less than once a working day."

### N:U4

**`consider`.** Split-symptom test, widening the round-1 U4 finding. C9 > U4 now holds
only where requests go to a channel. C26 says many go by direct message. U4's two kinds of
chat message now have different causes: C9 acts on channel posts, and channel noise (C26's
evidence) acts on direct messages. U4's evidence measure is "Channel export", which cannot
count direct messages. Where C26 holds, U4 is undercounted by the share of direct
messages.
Proposed evidence: "Channel export for requests posted in team channels. For direct
messages, the anonymous survey under C26. Report team counts." If the round-1 split is
taken, both halves need this measure.

### N:C9

**`consider`.** Rule 2, and handbook defect 15 (attitude), which this adds to. C9's text
is a general claim about commitment, taken from Cialdini. It holds on any team. The
narrowing to channels went into C9 > U4's "additional cause" field, not into the entity.
As written, C9 cannot be absent on a team where C26 holds. Its falsifier cannot fail for
that reason either.
Proposed: "Review requests on the team are posted in a team channel, and whoever takes one
says so there." Falsifier: "Most chat review requests are direct messages (C26)." State in
both C9 and C26 that a team mostly has one pattern or the other.

### N:E22

**`consider`.** Split-symptom test: "For each inbound link, ask which part of the measured
interval or quantity it acts on." E22 covers every hand-off on a pull request.
- R2, C25 and C8 act on the reviewer's side: when a request or re-review request is
  picked up.
- E13 acts on the author's side: a pull request handed back waits behind the author's new
  branch.
- E24 acts on both.

The new link C25 > E22 makes the reviewer side carry a cause that does not act on the
author. E22 > U1 uses only the reviewer side.
Proposed: "E22a: A review request or re-review request waits for a gap in the reviewer's
own work." Inbound: R2, C25, C8, E24. Outbound: U1, U13, E3. "E22b: A change request
waits for a gap in the author's own work before the next push." Inbound: E13, E24.
Outbound: U13. Diagnostic: from code-host timestamps, compare re-review request to next
decision (reviewer side) with change request to next push (author side). The longer one
says which branch carries T2. This lines up with the round-1 U13/U15 split.

### N:E21

**`consider`.** Rule 2, and the evidence change in 2f533. The reviewer report in E21's
evidence now reads "a misconfigured agent reviewer 'can nitpick ad infinitum'". The text
still says "an agent reviewer finds something in every round", for any agent reviewer.
E22 > U13 already scopes it ("an agent reviewer that always finds something (E21) and is
not filtered").
Proposed, building on the round-1 text: "On pull requests reviewed by an agent whose
findings are not filtered, change-request rounds per PR are higher than on pull requests
reviewed by humans alone."

### L:C26>U1

**`consider`.** Owner's standing position: "no diagnostic may score individual people."
The "predicted effect" field compares "pull requests whose only requested reviewer is the
team leader" with team requests. A team usually has one leader, so that number is one
named person's turnaround. The open reservation's test pools any single named reviewer
and does not have this problem.
Proposed predicted effect: "If this holds, pull requests whose only requested reviewer is
one person wait longer for a first review than those requested from the team, pooled
across the team and reported without names."

```json
[
{"skill":"entity-formulation","key":"N:C26","severity":"fix","rule":"A reader who has never met the team should be able to tell what to count, what threshold applies, and where the data is. / One state per entity.","finding":"'often' twice with no count; three claims (DM, team leader, nobody else sees); falsifier's second half tests C26>U1, first half uses 'most'; DMs are not in code-host data.","proposed":"Text: 'More than half of the review requests and reminders sent in chat are direct messages to one person rather than posts in a team channel.' Move 'often the team leader' to evidence. Evidence measure: anonymous survey of the last three requests (team channel, direct message, code host only), team counts. Falsifier: 'Half or fewer of the chat review requests and reminders in that survey are direct messages.' Move the code-host comparison to C26>U1.","source":""},
{"skill":"entity-formulation","key":"N:C26","severity":"consider","rule":"Type it. ... a policy is chosen, a condition is given.","finding":"Typed condition with no inbound link, but its evidence (channel too noisy) and C26>U1 'ad' (C8 and channel noise) name causes; the choice of route is the author's.","proposed":"Retype C26 as effect; add C8>C26 and a condition for channel volume, e.g. 'Team chat channels carry more messages a day than the team leader reads' (owner supplies threshold).","source":""},
{"skill":"entity-formulation","key":"N:C11","severity":"fix","rule":"Do not duplicate one fact.","finding":"C11 (requests to a team or channel, not a named person) and C26 (DM to one person) state opposite facts, both untagged, both into U1; the same code-host comparison falsifies one or the other.","proposed":"C11: 'In the code host, review requests are addressed to a team (a team reviewer or a CODEOWNERS team), not to a named person.' Add to C11 and C26 evidence: a PR can carry a code-host team request and a chat DM at once; split PRs by chat route (C26 survey) before comparing.","source":""},
{"skill":"entity-formulation","key":"N:C25","severity":"fix","rule":"a policy is chosen, a condition is given","finding":"A team norm, described by the page as the second want; R2 (first want) is typed root.","proposed":"Retype C25 as root (policy); ID R11 if the prefix follows the type.","source":""},
{"skill":"entity-formulation","key":"N:C25","severity":"fix","rule":"One state per entity. / Do not duplicate one fact. / falsifier: the observation that would show it is absent","finding":"Second clause ('nobody is expected to drop work in progress') is want 1, assigned to R2. Falsifier ('no excess at the start of the day or after own PR') is the effect R2>E22 and E22>U1 already predict, so it cannot show C25 absent. The distinguishing moment (agent session start within a task) is not in code-host data.","proposed":"Text: 'Engineers are expected to do pending reviews before they start new work or a new agent session.' Falsifier: 'Asked without names, fewer than half of the engineers say they check pending reviews before starting new work or a new agent session. Or, from agent-tool session logs and code-host timestamps reported as team totals, first reviews show no excess in the 30 minutes after agent session starts.'","source":""},
{"skill":"entity-formulation","key":"N:R2","severity":"question","rule":"Do not duplicate one fact.","finding":"'Review is scheduled after project work' and C25 'pending reviews before new work' are the same moment at task end; they differ only at session starts within a task. Owner's R2 rewording pending. Cloud table cites R2's second clause ('Nobody owns the review queue (R2)').","proposed":"R2: 'Engineers stay on their current task until it is done; pending reviews wait until then.' If round-1's drop of the second clause is taken, the cloud table cell cites C11 instead.","source":"index.html (CLOUD assumption table)"},
{"skill":"entity-formulation","key":"N:C8","severity":"fix","rule":"One state per entity. / No absence of a solution.","finding":"Two claims: noise (used by C8>C15) and 'nothing shows how long a request has waited or escalates it' (absence, used by C8>U4 and C8>E22). 'Drowned' has no count. Falsifier tests the effects C15 and U4 and ignores DMs.","proposed":"C8: 'In the code host's review views, review requests addressed to a person or their team are under a fifth of the items listed; the rest are CI results, bot comments, dependency-update pull requests, other teams' pull requests and mentions.' Falsifier: 'Over one week, review requests addressed to team members are a fifth or more of the items in their notification inboxes, counted as a team total without names.' New condition: 'The code host's review views list pull requests newest first or by last update, so a request that has waited three days sits below newer activity' (check current GitHub and GitLab defaults); re-point C8>U4 to it.","source":""},
{"skill":"entity-formulation","key":"L:C8>E22","severity":"fix","rule":"Read every entity alone ... (link text must match the reworded entity)","finding":"ifText 'nothing tells a person that a pull request is waiting on them' and because 'no whose-turn' contradict new C8 'GitHub and GitLab do list the reviews a person owes'.","proposed":"ifText: 'If the owed reviews are listed among a large amount of irrelevant activity, then a person checking at a free moment misses them, and the request waits for a later gap.' Drop 'no whose-turn' from because.","source":""},
{"skill":"entity-formulation","key":"L:C8>U4","severity":"fix","rule":"Read every entity alone ... (link text must match the reworded entity)","finding":"ifText still uses the old C8 wording ('shows no wait time and no escalation').","proposed":"ifText: 'If the code host lists an owed review among irrelevant activity and does not raise it as it ages, then authors who want an answer re-ask in chat.'","source":""},
{"skill":"entity-formulation","key":"N:C15","severity":"fix","rule":"The useful distinction is control: a policy is chosen, a condition is given","finding":"New inbound C8>C15 explains C15, so it is an effect. Text says 'notification list' while C8 and C8>C15 now define 'review views'.","proposed":"Retype C15 as effect. Text: 'Engineers check chat between tasks and open the code host's review views less than once a working day.'","source":""},
{"skill":"split-symptom-by-cause","key":"N:U4","severity":"consider","rule":"For each inbound link, ask which part of the measured interval or quantity it acts on.","finding":"C9>U4 now covers channel posts only; C26 says many go by DM, caused by channel noise. U4's measure (channel export) cannot count DMs, so U4 is undercounted where C26 holds.","proposed":"Evidence: 'Channel export for requests posted in team channels. For direct messages, the anonymous survey under C26. Report team counts.' Applies to both halves if the round-1 split is taken.","source":""},
{"skill":"entity-formulation","key":"N:C9","severity":"consider","rule":"Measurable by two readers.","finding":"Text is a general claim from Cialdini, true on any team; the narrowing to channels went into C9>U4 'ad' only, so C9 cannot be absent where C26 holds. Adds to handbook defect 15.","proposed":"'Review requests on the team are posted in a team channel, and whoever takes one says so there.' Falsifier: 'Most chat review requests are direct messages (C26).' State in C9 and C26 that a team mostly has one pattern or the other.","source":"research/notes-toc-handbook/part2-thinking-processes.md"},
{"skill":"split-symptom-by-cause","key":"N:E22","severity":"consider","rule":"If the answers fall into two groups, split the entity.","finding":"R2, C25, C8 act on reviewer-side pickup; E13 on the author's return; E24 on both. E22>U1 uses only the reviewer side.","proposed":"E22a: 'A review request or re-review request waits for a gap in the reviewer's own work.' (R2, C25, C8, E24; out U1, U13, E3). E22b: 'A change request waits for a gap in the author's own work before the next push.' (E13, E24; out U13). Diagnostic: compare re-review request to next decision with change request to next push, from code-host timestamps.","source":""},
{"skill":"entity-formulation","key":"N:E21","severity":"consider","rule":"Measurable by two readers.","finding":"Evidence now says 'a misconfigured agent reviewer can nitpick ad infinitum'; text claims every agent reviewer finds something in every round. E22>U13 already scopes it to an unfiltered reviewer.","proposed":"'On pull requests reviewed by an agent whose findings are not filtered, change-request rounds per PR are higher than on pull requests reviewed by humans alone.'","source":""},
{"skill":"entity-formulation","key":"L:C26>U1","severity":"consider","rule":"Owner: no diagnostic may score individual people.","finding":"Predicted effect compares PRs requested from 'the team leader', one named person per team.","proposed":"pe: 'If this holds, pull requests whose only requested reviewer is one person wait longer for a first review than those requested from the team, pooled across the team and reported without names.'","source":""},
{"key":"N:U13","status":"still open","round1":true},
{"key":"N:U1","status":"still open","round1":true},
{"key":"N:U2","status":"still open","round1":true},
{"key":"N:U3","status":"still open","round1":true},
{"key":"N:U4","status":"still open","round1":true},
{"key":"N:U5","status":"still open","round1":true},
{"key":"N:U6","status":"still open","round1":true},
{"key":"N:U7","status":"still open","round1":true},
{"key":"N:U8","status":"still open","round1":true},
{"key":"N:U9","status":"still open","round1":true},
{"key":"N:U10","status":"still open","round1":true},
{"key":"N:U11","status":"still open","round1":true},
{"key":"N:U12","status":"still open","round1":true},
{"key":"N:E2","status":"still open","round1":true},
{"key":"N:E3","status":"still open","round1":true},
{"key":"N:E7","status":"still open","round1":true},
{"key":"N:E8","status":"still open","round1":true},
{"key":"N:E9","status":"still open","round1":true},
{"key":"N:E10","status":"still open","round1":true},
{"key":"N:E11","status":"still open","round1":true},
{"key":"N:E12","status":"still open","round1":true},
{"key":"N:E13","status":"still open","round1":true},
{"key":"N:E15","status":"still open","round1":true},
{"key":"N:E16","status":"still open","round1":true},
{"key":"N:E17","status":"still open","round1":true},
{"key":"N:E18","status":"still open","round1":true},
{"key":"N:E19","status":"still open","round1":true},
{"key":"N:E20","status":"still open","round1":true},
{"key":"N:E21","status":"still open","round1":true},
{"key":"N:E23","status":"still open","round1":true},
{"key":"N:C1","status":"still open","round1":true},
{"key":"N:C6","status":"still open","round1":true},
{"key":"N:C7","status":"still open","round1":true},
{"key":"N:C12","status":"still open","round1":true},
{"key":"N:C23","status":"still open","round1":true},
{"key":"N:R2","status":"still open","round1":true},
{"key":"N:R3","status":"still open","round1":true},
{"key":"N:R7","status":"still open","round1":true}
]
```
