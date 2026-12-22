# CLR audit of links, round 2: EDGES index 0 to 62

Skill: `clr-audit` (.agents/skills/clr-audit/SKILL.md). Data: /tmp/crt-dump.json regenerated from the working tree on 7 December 2026 (HEAD 2f533 plus uncommitted edits), compared field by field with a dump of 179c3. Round 1: research/skill-audit/links-a.md.

Range: 63 links, R6>R3 to C2>E18. The three new links (C8>C15, C26>U1, C25>E22) sit at index 112 to 114, outside this range. Since 179c3, five links in range changed: the OPEN entries of C3>E11 and E1>E11, ad of C9>U4, en of C2>E16 and en of U9>U12. No link was added to or removed from the range.

Checked: all 63 links and their 22 OPEN entries for wording of the old cloud (none found) and for figures corrected on C2, C5, E1, E16, E17 and E18 (one stale figure found, on C2>E17). In full, all ten fields plus OPEN, 15 links: the five changed ones; C8>U4 (C8 reworded); U1>U4 and C9>U4 (into U4, with C26 new); E3>U1 (into U1, with C26>U1 new); U1>E13, R1>E13 and E13>E18 against the new cloud's need 1 (one task from start to finish); C2>E1, C2>E18 and E1>U3, which cite the corrected Octoverse and Anthropic figures.

Round-1 findings: 55. Fixed: 1 (C3>E11). Still open: 54, of which E1>E11 is partly fixed (OPEN.me corrected; cl and ca unchanged). Obsolete: 0.

New findings: 12, of which 5 fix, 7 consider, 0 question. The three that matter most:

1. C8>U4 still states the old C8. ifText says the tool "shows no wait time and no escalation", and because and ca rest on a message seen "in front of the team", which the owner's direct-message position and C26 contradict.
2. C9>U4's new scope limit (holds only where requests go to a channel) sits in ad, the field for other causes. It belongs in su, and the link has no OPEN entry recording the limit.
3. C2>E17 en still says AI assistance "cut quiz scores by 17%". The correct figure is 17 percentage points (about 50% against 67%), a 25% relative drop. Commit 2f533 corrected the trial's figures on four other items and missed this one.

The new cloud adds no finding in this range. No link text names the old cloud. U1>E13 ("nobody sits idle for two days") describes how need 1 is broken, and need 1 does not contradict it.

## Round-1 status

Proposed text for still-open findings is in links-a.md under the same key.

- N:E3 (fix): still open. Round 1: E3 has join "joint" (E2, R2, E22 all required).
- N:E8 (fix): still open. Round 1: E8 has join "joint" over four causes (E15, C3, E16, C24).
- PAGE:EDGES (fix): still open. Round 1: Nine edge literals still carry their own `open` and `me` fields (E3>U1, U1>U5, U5>U2, E9>E10, E1>E11, E11>E12, E7>U8, E1>U3, E10>U10).
- PAGE:loop names (fix): still open. Round 1: Link texts name loops "L1" and "L2" (E3>U1 ad and rv, U2>E7 rv, U1>E13 rv, U1>E14 ad and rv).
- L:E3>E9 (consider): still open. Round 1: Five rv texts cite a reinforcing loop through E12 (E3>E9, E9>E11, C3>E11, E1>E11, E11>E12; E11>E12 rv calls it "the third reinforcing loop, noted on the tree but not d...
- L:E9>E10 (consider): still open. Round 1: rv says "both directions run" or "a small loop", but no reverse arrow is drawn, on E9>E10, E9>U6, E13>E14, E14>U7, E14>U9, E12>U9, E10>U10 and C12>E20.
- L:R6>R3 (consider): still open. Round 1: pe ("the approval record exists for every production change ...
- L:R7>R3 (consider): still open. Round 1: pe predicts "the configuration contains no rule that varies by file or change type".
- L:C1>E1 (fix): still open. Round 1: ad names headcount growth as a third cause of E1, but E1 is output per engineer "from the same headcount"; more engineers do not raise it.
- L:C2>E1 (fix): still open. Round 1: Same two defects as C1>E1: ad says "look for headcount growth" for a per-engineer measure, and rv rejects the reverse with an unsourced team fact ("agent access was ro...
- L:R1>E1 (fix): still open. Round 1: en cites "DORA 2025: 90% of respondents use AI at work", which is evidence for C1, not for a leadership expectation.
- L:E20>E1 (consider): still open. Round 1: rv: "Real as a loop through E13".
- L:C12>E20 (question): still open. Round 1: E20 says tools are built "in the same repositories", but C12>E20 pe and OPEN.me count new repositories per quarter, and E20>E1 OPEN.me separates "tool repositories".
- L:R8>E20 (fix): still open. Round 1: pe ("the same team buys for needs it cannot maintain and builds for needs it can") predicts that the team does cost ownership, which is the opposite of R8.
- L:E1>E2 (fix): still open. Round 1: ifText still says "review demand per day exceeds the team daily review capacity".
- L:C5>E2 (fix): still open. Round 1: ifText says "then review demand exceeds capacity", not E2's area wording.
- L:R3>E2 (fix): still open. Round 1: ifText "then review demand per day exceeds capacity" does not match E2 as reworded.
- L:R2>E3 (fix): still open. Round 1: ifText ("unfunded work with no cap on open PRs"), cl ("No cap means no limit on open PRs per engineer") and ca ("Without a cap ...") describe a cap that R2 does not st...
- L:E3>U1 (consider): still open. Round 1: ad names only E7 ("a slower service rate also doubles the wait with no queue growth"), but the E7 route runs through E2 and E3, which is queue growth.
- L:U1>U5 (fix): still open. Round 1: ad keeps Cialdini's social-proof norm as "a second-order amplifier" of U5.
- L:U5>U2 (fix): still open. Round 1: ifText says "the typical change set grows", but U2 was reworded to the tail (review 1 R4, "careful using averages, medians").
- L:R4>U2 (fix): still open. Round 1: cl says "the author sees no delay ...
- L:C2>U2 (consider): still open. Round 1: ad says none of the causes "alone explains the whole 2x"; U2 states no 2x and the cited figure is a 154% rise in average size (Faros 2025).
- L:U2>E7 (question): still open. Round 1: Review 1 R23 says reviewer minutes per PR fell where agents review; that objection is open on E7>U13 but not on U2>E7, whose claim it contradicts directly.
- L:E15>E8 (fix): still open. Round 1: ad says agents "make this worse without causing it", but C2>E15 in the same tree says an agent causes E15 ("Sufficient for agent-started PRs").
- L:C3>E8 (consider): still open. Round 1: OPEN.me says "If trust is the driver, the gap survives the controls".
- L:U2>E9 (consider): still open. Round 1: rv: "it is the loop with R4 and U5".
- L:E9>E10 (consider): still open. Round 1: ad names tool noise as a second cause without saying it is drawn as C6>E10.
- L:C3>E11 (fix): fixed. OPEN.me now says E1 > E11 carries an equal rate and this link drops. Round 1: OPEN.me: "If the rate per line is equal, the rise is volume and this arrow should carry the whole weight." An equal rate means volume (E1>E11) carries the rise and C3>...
- L:E1>E11 (fix): still open. OPEN.me ending fixed as proposed; cl and ca unchanged. Round 1: OPEN.me ends "If the rate per line is flat, volume is the whole story and this link drops." A flat rate confirms this link (volume) and drops E9>E11 and C3>E11.
- L:U1>E13 (fix): still open. Round 1: su: "It does not require a policy; it is what a person does when a task cannot progress." This contradicts the owner's position, the handbook notes, and the drawn link...
- L:R1>E13 (consider): still open. Round 1: su says R1 is "not sufficient: without a wait (U1) there is nothing to fill", and U1>E13 says U1 is sufficient alone; E13 is "contrib".
- L:E13>E14 (fix): still open. Round 1: E14 was reworded to "An open branch stays open for longer before it merges", but because ("more branches on the same files means more overlap"), cl ("Conflict means .....
- L:U1>E14 (fix): still open. Round 1: cl still defines "Conflict", which E14 no longer contains; su ("will conflict if it touches active files") argues the same.
- L:E14>U7 (fix): still open. Round 1: With E14 now branch age only, a longer-lived branch causes rework only if main changes the same files meanwhile.
- L:E14>U9 (fix): still open. Round 1: because, cl and pe argue through conflict resolution, which E14 no longer states.
- L:E12>U7 (fix): still open. Round 1: ca: "That is the definition of churn." rv: "Same fact, stated from the other end." cl adds "plus fix PR counts" to a ratio, while U7 is now a share of lines.
- L:E7>U8 (fix): still open. Round 1: OPEN.me "Log senior hours from the calendar" and U8>E17 (OPEN.me, en, cl: "read from calendars") measure named people's calendars.
- L:U8>E17 (fix): still open. Round 1: OPEN.me, en and cl use calendar hours of the top three approvers.
- L:R3>U8 (fix): still open. Round 1: ifText adds "with a small set of approvers", which is C5, not R3.
- L:C5>U8 (fix): still open. Round 1: rv ends "That is why a review rotation is one possible injection, but this tab does not choose one", which puts a solution in the tree.
- L:U1>U4 (fix): still open. Round 1: su: "A published turnaround would remove most reminders without changing the queue." That is a solution inside the tree.
- L:C9>U4 (fix): still open. su and ad unchanged; ad gained a C26 sentence (see new finding). Round 1: su says C9 "needs a tool that cannot do the same (C8)", a joint reading, while U4 is "contrib" since review 1 R19 changed it to a sum.
- L:E1>U3 (fix): still open. Round 1: su, rv and ta refer to "the R1 arrow" and "both arrows into U3", but E1>U3 is the only link into U3.
- L:U2>U6 (consider): still open. Round 1: cl measures U6 as "no substantive comment".
- L:E9>U6 (fix): still open. Round 1: ta says "U6 has two causes in the tree"; five are drawn (U2, E9, C13, U13, E19).
- L:U1>U10 (fix): still open. Round 1: ad omits E23 (engineers write less of the code themselves), the cause the owner gave for U10 (review 1 R11: "Engineers have lost the rewarding parts once they outsourc...
- L:E11>U11 (fix): still open. Round 1: en uses CircleCI's 70.8% main-branch success rate, the same figure E9>E11 uses for E11 and U11>U12 uses for U11, so one number is the evidence for both cause and effect.
- L:U9>U12 (consider): still open. Round 1: cl defines gain as "lead time, deployment frequency, main-branch throughput"; U12 and U11>U12 cl use lead time, change failure rate and main-branch throughput.
- L:U11>U12 (fix): still open. Round 1: rv: "A spend with no visible gain can make managers ask for more features, which is C19 to U12." C19>U12 runs from requirements without a traced outcome to U12; it is ...
- L:E17>C5 (fix): still open. Round 1: E17 was reworded to "The number of engineers who have built context to judge changes in an area falls", and cl defines "can judge" by the same query as C5 (authored or...
- L:C2>E17 (consider): still open. Round 1: ca still argues through junior hiring, which E17 no longer contains.
- L:C2>E16 (fix): still open. Round 1: OPEN.me asks five authors to explain each changed file without the diff open, which tests named people's comprehension.
- L:R4>E15 (question): still open. Round 1: ifText rewrites R4 as "the cost of reviewing is paid by the reviewer"; R4 says "the cost of a larger change set".
- L:E13>E18 (fix): still open. Round 1: rv calls the direct reverse ("authors who check less start more threads") "the loop".

## New findings by item

### L:E3>U1 (fix)

Rule: "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not."

C26>U1 is drawn since 7 December 2026, so U1 has five drawn causes: E3, C11, E22, C22, C26. ad still names only E7, and E7 reaches U1 through E3. Round 1 asked for E22, C22 and C11 to be named; C26 is the new one.

Proposed ad: "Other causes of the wait, all drawn: E22 (each hand-off waits for the other person's next gap), C22 (different hours), C11 (requests addressed to a team), C26 (requests and reminders sent by direct message to one person, often the team leader, wait on that one person). Review 2 (6 December 2026) puts most of the wait on E22."

Source: index.html:816, index.html:627

### L:C8>U4 (fix)

Rule: "Clarity: Would two readers measure it the same way?"

C8 now says GitHub and GitLab do list owed reviews, buried among irrelevant activity. The link still states the old C8:

- ifText says "shows no wait time and no escalation".
- cl defines "Looks the same", a phrase that appears in neither the ifText nor C8.
- because and ca rest on a message to a named person "in front of the team" / "in a channel". The owner's position (in many organisations review pings are direct messages) and C26 contradict this.

Proposed:
- ifText: "If the review views in GitHub or GitLab show owed reviews among a large amount of irrelevant activity, with nothing showing how long a request has waited, then review requests and reminders move to chat."
- because: "a request in the tool's views cannot be made to stand out from the noise or to show its age, while a chat message to a named person is seen by that person."
- cl: "Review views and irrelevant activity as defined on C8 > C15. No wait time: no view sorts or marks a request by how long it has waited."
- ca: "A notification among many irrelevant items creates no obligation, because it is not seen. A chat message to a named person, in a channel or by direct message (C26), is seen and is addressed to them. When the tool's views bury the request, the requester uses the place that is read."

Source: index.html:1127, index.html:534

### L:C8>U4 (consider, tautology)

Rule: "Tautology: Two different measurements from two different systems."

C8's evidence now includes the owner's report that nobody uses the review views and people ping a teammate in chat instead. Pinging in chat is U4. If that report is the evidence for C8, then C8 and U4 rest on the same observation. en has no measure of the noise itself.

Proposed en, add: "Measure C8 apart from U4: from the GitHub notifications API, the share of each reviewer's weekly notifications with reason review_requested, per team, reported without names. A low share shows the request is buried; chat volume does not show it."

### L:C8>U4 (consider, predicted effect)

Rule: "Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause."

C9 and C15 also produce what pe predicts: chat requests that link the PR, a PR thread that stays empty, and a decision announced in chat.

Proposed pe: "If C8 holds, teams whose reviewers get a larger share of review_requested notifications (smaller organisations, filtered inboxes) send fewer chat requests per PR than teams with a crowded inbox."

### L:C9>U4 (fix)

Rule: "Insufficiency: what else must be present for the effect."

The sentence added on 7 December ("Holds only where requests go to a channel; in many organisations they go by direct message (C26), and then no public commitment is made") names a condition this cause needs. It sits in ad, the field for other causes of U4. su still reads C9 as joint with C8, which is round-1 finding L:C9>U4 and still open.

Proposed su: "Contributing, and only where requests are posted in a team channel: a request answered there is acted on sooner than one left in the tool. Where requests go by direct message to one person (C26), no public commitment is made and this link does not hold. C8, C15 and U1 add to the move to chat on their own." Proposed ad: "Engineers read chat between tasks and rarely open the tool's list: drawn as C15 > U4."

Source: index.html:1115

### O:C9>U4 (consider)

Rule: "A reservation that cannot be closed is not a failure. Record it: the category, the objection in one sentence, the measurement that would close it."

The link now holds only where requests are public, and the owner says many organisations send them by direct message. The link has no OPEN entry, so the review tab does not show the limit.

Proposed: add OPEN['C9>U4'] = {keys:['su'], weak:false, me:'From a chat export, count review requests and reminders posted in team channels and sent by direct message, per team, reported without names. Where most go by direct message, this link does not apply to that team; if that holds for most teams checked, mark the link weak.'}

### L:C9>U4 (consider, predicted effect)

Rule: "Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause."

C8 and C15 also predict pe's first half: a channel request that names a person is picked up faster than one left in the tool, because chat is read and the tool is not. With C26 drawn, there is a comparison only C9 predicts: a channel message against a direct message, both in chat.

Proposed pe: "If this holds, a request in a team channel that names a reviewer gets its first review decision sooner than a direct message to the same reviewer; C8 and C15 predict no difference, because both are in chat. Count only PRs reviewed by the named person, so that a teammate picking up the channel request (C26) does not explain the gap. A reviewer who answers in the channel rarely needs a second reminder."

### L:U1>U4 (fix)

Rule: "Additional cause: the alternatives, named."

ad describes C8 by its old wording only ("a request in the tool does not change with age"). C8 now says the request is buried among irrelevant activity. ad does not name C15>U4, which is drawn. Round-1 finding L:U1>U4 (a solution in su) is still open.

Proposed ad: "Why the pressure lands in chat rather than in the PR is carried by C8 (the tool's review views bury the request among irrelevant activity and do not show its age) and C15 (chat is read between tasks, the tool's list rarely)."

Source: index.html:1139

### L:C2>E17 (fix)

Rule: "Clarity: Would two readers measure it the same way?"

en says AI assistance "cut quiz scores by 17%". The two groups scored about 50% and 67%: a gap of 17 percentage points, which is a 25% relative drop. Commit 2f533 corrected the control score to 67% on E16, C2>E16, E17 and E18 (MERGED.md:31), and did not change this link. E16's own evidence also says "17% lower".

Proposed en: "Anthropic 2026 trial (52 developers, unfamiliar library): participants using an AI assistant scored about 50% on the comprehension quiz against 67% coding by hand, 17 percentage points lower; those who handed code writing or debugging to the assistant scored 24% to 39%. Stanford 2025: employment of developers aged 22 to 25 fell nearly 20% from its late-2022 peak."

Source: index.html:1375, research/skill-audit/MERGED.md:31

### L:C2>E16 (consider)

Rule: "Entity existence: Two independent observations, not one inference."

The corrected en gives two proxies: the share of agent-started PRs (C2) and quiz scores on an unfamiliar library. Neither shows whether the author read the diff before requesting review, which is what E16 claims. en also says "52 engineers" where E16 says "52 developers".

Proposed en, append: "Both figures are proxies; neither observes whether the author read the diff before review. The code-host count in the OPEN entry observes it." Change "52 engineers" to "52 developers". The OPEN entry itself is round-1 finding L:C2>E16, still open.

Source: index.html:1350, index.html:519

### L:U9>U12 (consider)

Rule: "Entity existence: Two independent observations, not one inference."

The new Faros quote is verified at research/text/sources/faros-2026-report-pdf.txt:80-81. It supports U12, and the CircleCI figure supports main-branch throughput. en has no evidence for U9, the rise in commit-to-production lead time that this link starts from.

Proposed en, append: "For U9 on this team: median days from first commit to production per change, from deployment records, against last year."

Source: index.html:1423

### O:E1>E11 (consider)

Rule: "Record it: the category, the objection in one sentence, the measurement that would close it."

The corrected me gives the flat-rate result twice: "A flat rate means volume is the whole story; a rising rate means review quality fell too." and then "If the rate per line is flat, volume is the whole story and this link carries it; if the rate rose, E9 and C3 carry the rest."

Proposed: delete "A flat rate means volume is the whole story; a rising rate means review quality fell too."

Source: index.html:2398

## Findings as JSON

```json
[
 {
  "skill": "clr-audit",
  "key": "L:E3>U1",
  "severity": "fix",
  "rule": "Additional cause: the alternatives, named. If an alternative is real and not in the tree, add it or say why not.",
  "finding": "C26>U1 was drawn on 7 December 2026, so U1 now has five drawn causes (E3, C11, E22, C22, C26). ad still names only E7, which reaches U1 through E3. Round-1 finding L:E3>U1 named E22, C22 and C11; C26 is new.",
  "proposed": "ad: \"Other causes of the wait, all drawn: E22 (each hand-off waits for the other person's next gap), C22 (different hours), C11 (requests addressed to a team), C26 (requests and reminders sent by direct message to one person, often the team leader, wait on that one person). Review 2 (6 December 2026) puts most of the wait on E22.\"",
  "source": "index.html:816, index.html:627"
 },
 {
  "skill": "clr-audit",
  "key": "L:C8>U4",
  "severity": "fix",
  "rule": "Clarity: Would two readers measure it the same way? (the sentence a second reader would measure the same way)",
  "finding": "C8 was reworded on 7 December 2026: the code host does list owed reviews, buried among irrelevant activity. ifText still states the old C8 (\"shows no wait time and no escalation\"); cl defines \"Looks the same\", a phrase in neither the ifText nor C8; because and ca rest on a message \"in front of the team\" / \"in a channel\", which the owner's position (many requests go by direct message) and C26 contradict.",
  "proposed": "ifText: \"If the review views in GitHub or GitLab show owed reviews among a large amount of irrelevant activity, with nothing showing how long a request has waited, then review requests and reminders move to chat.\" because: \"a request in the tool's views cannot be made to stand out from the noise or to show its age, while a chat message to a named person is seen by that person.\" cl: \"Review views and irrelevant activity as defined on C8 > C15. No wait time: no view sorts or marks a request by how long it has waited.\" ca: \"A notification among many irrelevant items creates no obligation, because it is not seen. A chat message to a named person, in a channel or by direct message (C26), is seen and is addressed to them. When the tool's views bury the request, the requester uses the place that is read.\"",
  "source": "index.html:1127, index.html:534"
 },
 {
  "skill": "clr-audit",
  "key": "L:C8>U4",
  "severity": "consider",
  "rule": "Tautology: Two different measurements from two different systems.",
  "finding": "C8's evidence now includes the owner's report that nobody uses the review views and people ping a teammate in chat instead. Pinging in chat is U4. If that report is the evidence for C8, C8>U4 measures one fact twice. C8>U4 en cites no measure of the noise itself.",
  "proposed": "en, add: \"Measure C8 apart from U4: from the GitHub notifications API, the share of each reviewer's weekly notifications with reason review_requested, per team, reported without names. A low share shows the request is buried; chat volume does not show it.\"",
  "source": "index.html:534, index.html:1127"
 },
 {
  "skill": "clr-audit",
  "key": "L:C8>U4",
  "severity": "consider",
  "rule": "Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause.",
  "finding": "pe (chat requests link the PR, the PR thread stays empty, the decision is announced in chat) is also produced by C9 and C15, so it cannot show C8.",
  "proposed": "pe: \"If C8 holds, teams whose reviewers get a larger share of review_requested notifications (smaller organisations, filtered inboxes) send fewer chat requests per PR than teams with a crowded inbox.\"",
  "source": "index.html:1127"
 },
 {
  "skill": "clr-audit",
  "key": "L:C9>U4",
  "severity": "fix",
  "rule": "Insufficiency: what else must be present for the effect.",
  "finding": "The new scope sentence (\"Holds only where requests go to a channel; in many organisations they go by direct message (C26), and then no public commitment is made\") names a condition the cause needs. It sits in ad, which is for other causes of U4. su still reads C9 as joint with C8 (round-1 finding, still open).",
  "proposed": "su: \"Contributing, and only where requests are posted in a team channel: a request answered there is acted on sooner than one left in the tool. Where requests go by direct message to one person (C26), no public commitment is made and this link does not hold. C8, C15 and U1 add to the move to chat on their own.\" ad: \"Engineers read chat between tasks and rarely open the tool's list: drawn as C15 > U4.\"",
  "source": "index.html:1115"
 },
 {
  "skill": "clr-audit",
  "key": "O:C9>U4",
  "severity": "consider",
  "rule": "A reservation that cannot be closed is not a failure. Record it: the category, the objection in one sentence, the measurement that would close it.",
  "finding": "C9>U4 now holds only where requests are public, and the owner says many organisations use direct messages. The link has no OPEN entry, so the scope limit is not visible on the review tab.",
  "proposed": "Add OPEN['C9>U4'] = {keys:['su'], weak:false, me:'From a chat export, count review requests and reminders posted in team channels and sent by direct message, per team, reported without names. Where most go by direct message, this link does not apply to that team; if that holds for most teams checked, mark the link weak.'}",
  "source": "index.html:1115"
 },
 {
  "skill": "clr-audit",
  "key": "L:C9>U4",
  "severity": "consider",
  "rule": "Do not use a predicted effect as proof of the cause when the prediction is also explained by a rival cause.",
  "finding": "pe's first half (a channel request naming a person is picked up faster than one left in the tool) is also predicted by C8 and C15, which say chat is read and the tool is not. With C26 drawn, a comparison exists that only C9 predicts: channel against direct message, both in chat.",
  "proposed": "pe: \"If this holds, a request in a team channel that names a reviewer gets its first review decision sooner than a direct message to the same reviewer; C8 and C15 predict no difference, because both are in chat. Count only PRs reviewed by the named person, so that a teammate picking up the channel request (C26) does not explain the gap. A reviewer who answers in the channel rarely needs a second reminder.\"",
  "source": "index.html:1115"
 },
 {
  "skill": "clr-audit",
  "key": "L:U1>U4",
  "severity": "fix",
  "rule": "Additional cause: the alternatives, named.",
  "finding": "ad describes C8 by its old wording only (\"a request in the tool does not change with age\"); C8 now says the request is buried among irrelevant activity. C15>U4 is drawn and not named. The round-1 su finding (solution inside the tree) is still open.",
  "proposed": "ad: \"Why the pressure lands in chat rather than in the PR is carried by C8 (the tool's review views bury the request among irrelevant activity and do not show its age) and C15 (chat is read between tasks, the tool's list rarely).\"",
  "source": "index.html:1139"
 },
 {
  "skill": "clr-audit",
  "key": "L:C2>E17",
  "severity": "fix",
  "rule": "Clarity: Would two readers measure it the same way?",
  "finding": "en says AI assistance \"cut quiz scores by 17%\". The trial's groups scored about 50% against 67%: 17 percentage points, a 25% relative drop. Commit 2f533 corrected the control score to 67% on E16, C2>E16, E17 and E18 (MERGED.md:31) but not here. E16's evidence has the same \"17% lower\" wording.",
  "proposed": "en: \"Anthropic 2026 trial (52 developers, unfamiliar library): participants using an AI assistant scored about 50% on the comprehension quiz against 67% coding by hand, 17 percentage points lower; those who handed code writing or debugging to the assistant scored 24% to 39%. Stanford 2025: employment of developers aged 22 to 25 fell nearly 20% from its late-2022 peak.\"",
  "source": "index.html:1375, research/skill-audit/MERGED.md:31"
 },
 {
  "skill": "clr-audit",
  "key": "L:C2>E16",
  "severity": "consider",
  "rule": "Entity existence: Two independent observations, not one inference.",
  "finding": "The corrected en gives two proxies: the share of agent-started PRs (C2) and quiz scores on an unfamiliar library. Neither observes whether the author read the diff before requesting review, which is E16. It also says \"52 engineers\" where E16 says \"52 developers\".",
  "proposed": "en, append: \"Both figures are proxies; neither observes whether the author read the diff before review. The code-host count in the OPEN entry observes it.\" Change \"52 engineers\" to \"52 developers\".",
  "source": "index.html:1350, index.html:519"
 },
 {
  "skill": "clr-audit",
  "key": "L:U9>U12",
  "severity": "consider",
  "rule": "Entity existence: Two independent observations, not one inference.",
  "finding": "The new en quotes Faros (verified at research/text/sources/faros-2026-report-pdf.txt:80-81) for U12 and CircleCI for main-branch throughput. Nothing in en shows U9, the rise in commit-to-production lead time that the link starts from.",
  "proposed": "en, append: \"For U9 on this team: median days from first commit to production per change, from deployment records, against last year.\"",
  "source": "index.html:1423, research/text/sources/faros-2026-report-pdf.txt:80"
 },
 {
  "skill": "clr-audit",
  "key": "O:E1>E11",
  "severity": "consider",
  "rule": "Record it: the category, the objection in one sentence, the measurement that would close it.",
  "finding": "The corrected me states the flat-rate outcome twice: \"A flat rate means volume is the whole story; a rising rate means review quality fell too.\" and then \"If the rate per line is flat, volume is the whole story and this link carries it; if the rate rose, E9 and C3 carry the rest.\"",
  "proposed": "Delete the sentence \"A flat rate means volume is the whole story; a rising rate means review quality fell too.\"",
  "source": "index.html:2398"
 },
 {
  "key": "N:E3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "N:E8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "PAGE:EDGES",
  "status": "still open",
  "round1": true
 },
 {
  "key": "PAGE:loop names",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E3>E9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E9>E10",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R6>R3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R7>R3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C1>E1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C2>E1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R1>E1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E20>E1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C12>E20",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R8>E20",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E1>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C5>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R3>E2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R2>E3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E3>U1",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U1>U5",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U5>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R4>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C2>U2",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U2>E7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E15>E8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C3>E8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U2>E9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E9>E10",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C3>E11",
  "status": "fixed",
  "round1": true,
  "note": "OPEN.me now says E1 > E11 carries an equal rate and this link drops."
 },
 {
  "key": "L:E1>E11",
  "status": "still open",
  "round1": true,
  "note": "OPEN.me ending fixed as proposed; cl and ca unchanged."
 },
 {
  "key": "L:U1>E13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R1>E13",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E13>E14",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U1>E14",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E14>U7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E14>U9",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E12>U7",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E7>U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U8>E17",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R3>U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C5>U8",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U1>U4",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C9>U4",
  "status": "still open",
  "round1": true,
  "note": "su and ad unchanged; ad gained a C26 sentence (see new finding)."
 },
 {
  "key": "L:E1>U3",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U2>U6",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E9>U6",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U1>U10",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E11>U11",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U9>U12",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:U11>U12",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E17>C5",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C2>E17",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:C2>E16",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:R4>E15",
  "status": "still open",
  "round1": true
 },
 {
  "key": "L:E13>E18",
  "status": "still open",
  "round1": true
 }
]```
