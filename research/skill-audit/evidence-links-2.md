# Evidence grading and citation check, round 2: link evidence, open reservations, core conflict

Skills: `evidence-grading`, `citation-verify`. Tree dumped on 7 December 2026 from the
working copy (uncommitted changes on top of `2f533`): 68 entities, 126 links, 69 open
reservations. Diffed against a dump of `179c3`.

## Summary

Items checked in round 2: every changed or new item in my fields: 5 changed link `en`
fields (C2>E16, U9>U12, C24>E8, E24>E22, C9>U4 `ad`), 3 new links with all fields
(C8>C15, C26>U1, C25>E22), 4 changed and 3 new OPEN texts, all 13 `en` and 13 OPEN texts
on links into E22, U1, C15 and U4, and every source cited on the Core conflict tab
(`renderCloud`, index.html:3926-4017): TOC Handbook 38298, Scheinkopf 26962, Parnin and
Rugaber 2011, the SmartBear 400-line figure, the quoted old cloud and two quoted phrases.
`verify-quotes.py`: 126 quotations, 2 FAIL (both on the cloud tab). `verify-numbers.py`:
0 figures not found.

Round-1 findings (27): 9 fixed, 18 still open, 0 obsolete.

New findings: 4 `fix`, 7 `consider`, 2 `question`. The three that matter most:

1. **L:C26>U1** and **L:C11>U1** predict opposite results from the same measurement
   (single named reviewer against team request). Neither link says so, and C26>U1 does not
   cite Markey (2000), which found named requests answered faster.
2. **L:C8>C15, L:C26>U1, L:C25>E22** rest only on "Owner (7 December 2026)", which no file
   in `reviews/` or `research/` records. A reader cannot open the source.
3. **CLOUD**, arrow 3: Parnin and Rugaber's 10% is the edit lag after any break of 15
   minutes or more in IDE activity. It shows that every session start costs time, including
   a start with no review before it. It does not measure the extra cost of a review placed
   at that start, which is what the arrow claims.

## Round-1 status

Fixed: L:U9>U12, L:C2>E16 (`en`), L:E24>E22, L:C24>E8, O:E1>E11, O:E24>E22,
PAGE:evidence Octoverse, PAGE:evidence Anthropic, PAGE:evidence Bacchelli.

Still open (round-1 proposed text stands, see `evidence-links.md`):

- L:U13>U6: "someone starts yelling and pressuring people" not in the review file.
- L:E1>E14: "a major reason for delays" not in the review file.
- L:C14>U4: "many pings" not in the review file.
- L:C2>E17: "cut quiz scores by 17%" is percentage points.
- L:C2>E16 `ad`: chat-assistant study applied to completion.
- L:C23>U9: Uber arrival rates missing.
- L:E1>E2 and 11 other Faros 2025 links: 2026 figures not added; "per developer" dropped.
- L:C7>E2: "on the same people" not in Faros.
- L:U5>U2, L:U2>E7, L:U2>E9: SmartBear web page and book figures disagree; "10 files" unsourced.
- L:E7>E2: LinearB not labelled vendor; 5.3x is LinearB's ratio.
- L:E1>E2, L:E3>U1: local LinearB copy is a blog citing the report.
- Reviewer report labels (21 links, 7 OPEN): reviewer is the tree owner. New links make it
  worse, see L:C8>C15 below.
- L:U1>U14: blame words only in the guide notes.
- L:R8>E20: planning fallacy unsourced.
- L:E22>U1: Kraken 70 to 80% is a spoken estimate in a vendor interview.
- L:C12>E20: "more than" and month dropped.
- L:C21>E11: Tessl and Meta timestamps missing.
- O:C23>U13, O:C24>E2, O:C20>E11, O:C20>U13, O:R3>E2: cut-offs not marked as the tree's choice.

Round-1 notes outside the skills: O:E22>U1 self-contradiction is fixed. O:E24>E22 still
states the "no qualified reviewer" outcome twice. C17 `ev` "would dangle forever" is still
not verbatim (review file line 215: "would make that separate PR dangle forever"); E21 is
fixed.

## New findings

### L:C26>U1 — fix
Rule: "Treat contradictions as findings. Two credible datasets can disagree. Report both,
explain how both can be true, and say what would settle it." C11>U1 says a request to a
team waits because nobody is named; C26>U1 says a request to one named person waits
because only that person sees it. O:C11>U1 reverses its link if team requests are faster;
O:C26>U1 drops its link if single-person requests are as fast or faster. Both use the same
split of code-host requests, so one result confirms one link and removes the other. The
C26 entity names Markey; the link does not. Proposed `en`: "Owner (7 December 2026),
including what team leaders told the owner about the noise in team channels. Against:
Markey (2000), strangers in chat rooms: naming one person cut response time from 51.53 s
to 36.38 s. Both can hold: Markey's named request was public and the person named was
idle; here the message is private and the person named is busy. C11 > U1 predicts the
opposite of this link; the comparison in both open reservations settles which one holds on
a given team."

### L:C8>C15, L:C26>U1, L:C25>E22 — fix
Rule: "Open the source. If you cannot, say so." All three rest on "Owner (7 December
2026)". No file records these statements: `reviews/` has only the 3 and 6 December files,
and `research/frt-candidates.md` and `MERGED.md` mention the decisions, not the owner's
words. Proposed action: save the owner's 7 December statements (including what team
leaders said) as `reviews/2026-12-07-evgeny-partial.md` in the same `said` / `documented`
format as the 3 December file, and cite it by line. Until then write "Owner's statement,
7 December 2026, not recorded in research/".

### L:C8>C15 — consider
Rule: "Vendor data is data. Label it, and name the vendor's interest" (applied to an
interested source). The `en` gives "Owner (7 December 2026)" and "Reviewer report (3
December 2026)" as two sources; they are the same person (review file lines 8-9). Rule
"Give the denominator": "nobody uses these views" has no count of teams or people. And the
second sentence, "requests sit with assigned reviewers for weeks unnoticed", is the
documenter's wording, which says "can sit" (reviews/2026-12-03-evgeny-partial.md:200); the
raw words say only that GitHub shows no wait time and has no escalation. Proposed `en`:
"Owner (7 December 2026; the same person as the 3 December reviewer): on the teams the
owner works with, nobody uses these views to find what needs review, because the noise
drowns the request. 3 December review: GitHub shows no wait time and no escalation, so a
request can sit for weeks unnoticed."

### L:C8>C15 — consider
Rule (citation-verify step 5): "Check the vendor's current docs for what a feature can do,
and when it shipped. Write the date you checked." GitHub docs, "Managing scheduled
reminders for your team", read 7 December 2026: team maintainers and organisation owners
can send a Slack channel a scheduled list of "all open pull requests that you or your team
have been asked to review", with a minimum age in hours and up to 20 of the oldest per
repository. That is a reminder sorted by age, delivered in chat. It supports C15 (people
look in chat) and contradicts "GitHub has no reminder" in the C8 `ev`. Proposed: add to the
`ad`: "GitHub's scheduled team reminders post owed reviews, oldest first, to a Slack
channel (docs read 7 December 2026); where they are set up, the chat check and the
code-host list are the same list." And ask whether the owner's teams have them enabled.

### L:C26>U1 — question
Rule: "Give the denominator." "Many organisations" (C26 `ev`) and "what team leaders told
the owner" have no count. How many organisations, and how many team leaders? Proposed `en`
wording once known: "Owner (7 December 2026): requests by direct message in N of M
organisations the owner works with; K team leaders said the team channel is too noisy."

### L:C25>E22 — question
Rule: "Give the denominator." The `en` is "Owner (7 December 2026)." and the C25 `ev` says
"the teams the owner works with". How many teams hold the norm? Proposed: state the count,
or "one practitioner's account across the owner's client teams, count not recorded".

### L:C25>E22 `ca` — consider
Rule: "Never invent a number." "Expected wait ≈ half the time between starts" holds only
when starts are evenly spaced. With irregular gaps the mean wait from a random arrival to
the next start is E[T²] / (2 E[T]), which is the full mean gap when gaps are random
(exponential). This is renewal theory, not in `research/`; Reinertsen's bus example
(research/text/reinertsen-2009-flow.txt:1448) makes the same point about cadence. Proposed
`ca`: "Expected wait for a request ≈ half the time between starts if starts are evenly
spaced, and up to the whole mean gap if they are irregular, plus the review itself."

### O:C26>U1 — consider
Rule: "what was measured, in the source's own terms." The entity is about chat direct
messages; the test uses code-host `review_requested` events. A pull request requested from
a team in the code host can still be sent to the team leader by direct message, which the
code host does not record. Proposed: add "This measures the code-host request, not the
chat message; where requests are sent only in chat, sample 50 PRs and record from the
author whether the chat request went to one person or a channel."

### O:C25>E22 — consider
Same rule. A new agent session on the current task leaves no code-host event, so opening
or merging one's own pull request captures only part of the "starts" in C25. Proposed: add
"Own PR opens and merges are a subset of starts; a new agent session on the same task is
not visible, so a null result here does not drop the link on its own."

### CLOUD (arrow 3, Parnin and Rugaber) — consider
Rule: "Check transfer." and "Give the denominator." The tab says "only 10% of sessions
resumed editing within a minute of an interruption" in "10,000 sessions, 86 programmers".
The paper (research/text/parnin-2011-resumption.txt:23, 29, 678, 727, 805): 9,899
sessions in Table 3; the 10% is of sessions with editing activity (5,175); a session is
cut at any break of 15 minutes or more in IDE events, 2008 Eclipse and Visual Studio data;
the authors note the break may be a related task. The study shows that every start costs
time; it does not compare a start with a review before it against a start without one.
Under want 2 the review happens at a session start the engineer pays for anyway. Proposed:
"…in Parnin and Rugaber (2011; IDE logs of 86 programmers, 2008), only 10% of 5,175
sessions with edits began editing within a minute after a break of 15 minutes or more. That
is the cost of any restart; the study does not measure how much a review placed before the
restart adds."

### CLOUD (arrow 1, TOC Handbook 38298) — consider
Rule: "Check the organisation, the authors, the year." The line is from Cox and Schleier,
ch 38, "Theory of Constraints for Personal Productivity" (cox-schleier-2010-toc-handbook.txt:
37645, 38298), in a list of personal time-management tips. Proposed: "(Cox and Schleier,
TOC Handbook 2010, ch 38 on personal productivity, line 38298). A practitioner rule for one
person's day, not a measurement."

### CLOUD (quoted phrases) — fix
Rule: "No match means it is a paraphrase: remove the quote marks, or find the real
sentence." `verify-quotes.py` fails two: “review as soon as a request arrives” (no source;
the old want 2 read "Every PR waits for one of the few people who can judge it") and “who
is doing the reviews?” (the owner's question, recorded in MERGED.md:66 and
frt-candidates.md:23, not a quotation from a source). Proposed: drop the quote marks on the
first; write the second as "the owner's open question, who is doing the reviews".

### CLOUD ("What your own attention threshold is") — fix
Rule: "Find the number in the source with its unit, sample and comparison." "The 400-line
figure comes from a 2006 study of unaided readers." SmartBear's book chapter gives 300-400
lines (research/text/sources/sprintanddrift.txt:33); its web page gives 200-400; the
reviewers used SmartBear's review tool, so "unaided" means without model assistance only.
Proposed: "The 300-400 line figure comes from SmartBear's case study at Cisco (a code
review vendor measuring its own tool, 2,500 reviews, book published 2006), with readers
who had no model assistance."

### CLOUD (lede) — consider
Rule: "Never invent a number" (frequency word without a source). "at least one of them is
usually wrong" has no source. Dettmer (research/text/dettmer-2007-logical-thinking-process.txt:
2064) says resolving a conflict "requires challenging the assumptions underlying the
conflict and invalidating at least one". Proposed: "…and resolving it means showing that at
least one of them is wrong (Dettmer 2007)."

## Outside these two skills, noticed while reading

- The cloud lede says "five arrows"; the next heading says "The four arrows" over a table
  of five rows.
- L:C8>C15 `su` says "a request in chat also gets a public answer" (C9); C9 now holds only
  where requests go to a channel, and C26 says many go by direct message.
- N:C8 `ev` "GitHub has no reminder" is contradicted by GitHub's scheduled team reminders
  (see L:C8>C15 above).

```json
[
{"skill":"evidence-grading","key":"L:C26>U1","severity":"fix","rule":"Treat contradictions as findings. Two credible datasets can disagree. Report both, explain how both can be true, and say what would settle it.","finding":"C26>U1 and C11>U1 predict opposite outcomes of the same comparison; Markey (named requests faster) not cited on the link.","proposed":"Owner (7 December 2026), including what team leaders told the owner about the noise in team channels. Against: Markey (2000), strangers in chat rooms: naming one person cut response time from 51.53 s to 36.38 s. Both can hold: Markey's named request was public and the person named was idle; here the message is private and the person named is busy. C11 > U1 predicts the opposite of this link; the comparison in both open reservations settles which one holds on a given team.","source":"research/text/markey-2000-bystander.txt"},
{"skill":"evidence-grading","key":"L:C8>C15,L:C26>U1,L:C25>E22","severity":"fix","rule":"Open the source. If you cannot, say so.","finding":"'Owner (7 December 2026)' is recorded in no file.","proposed":"Save the owner's 7 December statements as reviews/2026-12-07-evgeny-partial.md in the said/documented format and cite by line; until then write 'Owner's statement, 7 December 2026, not recorded in research/'.","source":""},
{"skill":"evidence-grading","key":"L:C8>C15","severity":"consider","rule":"Vendor data is data. Label it, and name the vendor's interest. / Give the denominator.","finding":"Owner and Reviewer report are the same person shown as two sources; 'nobody' has no count; 'requests sit for weeks' is the documenter's 'can sit'.","proposed":"Owner (7 December 2026; the same person as the 3 December reviewer): on the teams the owner works with, nobody uses these views to find what needs review, because the noise drowns the request. 3 December review: GitHub shows no wait time and no escalation, so a request can sit for weeks unnoticed.","source":"reviews/2026-12-03-evgeny-partial.md:200"},
{"skill":"citation-verify","key":"L:C8>C15","severity":"consider","rule":"Check the vendor's current docs for what a feature can do, and when it shipped. Write the date you checked.","finding":"GitHub scheduled team reminders post owed reviews, oldest first, with a minimum age, to a Slack channel; contradicts 'GitHub has no reminder' (C8 ev).","proposed":"Add to ad: GitHub's scheduled team reminders post owed reviews, oldest first, to a Slack channel (docs read 7 December 2026); where they are set up, the chat check and the code-host list are the same list. Ask whether the owner's teams use them.","source":"https://docs.github.com/en/organizations/organizing-members-into-teams/managing-scheduled-reminders-for-your-team"},
{"skill":"evidence-grading","key":"L:C26>U1","severity":"question","rule":"Give the denominator.","finding":"'many organisations' and 'team leaders' have no count.","proposed":"Owner (7 December 2026): requests by direct message in N of M organisations the owner works with; K team leaders said the team channel is too noisy.","source":""},
{"skill":"evidence-grading","key":"L:C25>E22","severity":"question","rule":"Give the denominator.","finding":"Number of teams holding the norm not given.","proposed":"State the count, or 'one practitioner's account across the owner's client teams, count not recorded'.","source":""},
{"skill":"evidence-grading","key":"L:C25>E22","severity":"consider","rule":"Never invent a number.","finding":"'half the time between starts' holds only for evenly spaced starts; irregular gaps give E[T^2]/(2E[T]), up to the full mean gap.","proposed":"Expected wait for a request ≈ half the time between starts if starts are evenly spaced, and up to the whole mean gap if they are irregular, plus the review itself.","source":"research/text/reinertsen-2009-flow.txt:1448"},
{"skill":"evidence-grading","key":"O:C26>U1","severity":"consider","rule":"what was measured, in the source's own terms","finding":"Code-host request target does not show whether the chat request was a direct message.","proposed":"Add: This measures the code-host request, not the chat message; where requests are sent only in chat, sample 50 PRs and record from the author whether the chat request went to one person or a channel.","source":""},
{"skill":"evidence-grading","key":"O:C25>E22","severity":"consider","rule":"what was measured, in the source's own terms","finding":"New agent sessions leave no code-host event.","proposed":"Add: Own PR opens and merges are a subset of starts; a new agent session on the same task is not visible, so a null result here does not drop the link on its own.","source":""},
{"skill":"evidence-grading","key":"CLOUD","severity":"consider","rule":"Check transfer. / Give the denominator.","finding":"Parnin and Rugaber's 10% is edit lag after any 15-minute break (5,175 sessions with edits, 9,899 total, 2008 IDE logs); it does not measure the added cost of a review before a restart.","proposed":"…in Parnin and Rugaber (2011; IDE logs of 86 programmers, 2008), only 10% of 5,175 sessions with edits began editing within a minute after a break of 15 minutes or more. That is the cost of any restart; the study does not measure how much a review placed before the restart adds.","source":"research/text/parnin-2011-resumption.txt:23,678,727,805"},
{"skill":"citation-verify","key":"CLOUD","severity":"consider","rule":"Check the organisation, the authors, the year.","finding":"Handbook line 38298 is Cox and Schleier ch 38, personal productivity tips.","proposed":"(Cox and Schleier, TOC Handbook 2010, ch 38 on personal productivity, line 38298). A practitioner rule for one person's day, not a measurement.","source":"research/text/cox-schleier-2010-toc-handbook.txt:37645,38298"},
{"skill":"citation-verify","key":"CLOUD","severity":"fix","rule":"No match means it is a paraphrase: remove the quote marks, or find the real sentence.","finding":"'review as soon as a request arrives' and 'who is doing the reviews?' are quoted with no source (verify-quotes.py FAIL).","proposed":"Drop the quote marks on the first; write the second as: the owner's open question, who is doing the reviews.","source":"research/skill-audit/MERGED.md:66"},
{"skill":"citation-verify","key":"CLOUD","severity":"fix","rule":"Find the number in the source with its unit, sample and comparison.","finding":"'400-line figure ... 2006 study of unaided readers': source gives 300-400 (book) or 200-400 (web); vendor case study with its own tool.","proposed":"The 300-400 line figure comes from SmartBear's case study at Cisco (a code review vendor measuring its own tool, 2,500 reviews, book published 2006), with readers who had no model assistance.","source":"research/text/sources/sprintanddrift.txt:33"},
{"skill":"evidence-grading","key":"CLOUD","severity":"consider","rule":"Never invent a number.","finding":"'at least one of them is usually wrong' has no source.","proposed":"…and resolving it means showing that at least one of them is wrong (Dettmer 2007).","source":"research/text/dettmer-2007-logical-thinking-process.txt:2064"},
{"key":"L:U9>U12","status":"fixed","round1":true},
{"key":"L:U13>U6","status":"still open","round1":true},
{"key":"L:E1>E14","status":"still open","round1":true},
{"key":"L:C14>U4","status":"still open","round1":true},
{"key":"L:C2>E16","status":"fixed","round1":true},
{"key":"L:C2>E17","status":"still open","round1":true},
{"key":"L:C2>E16 ad","status":"still open","round1":true},
{"key":"L:E24>E22","status":"fixed","round1":true},
{"key":"L:C24>E8","status":"fixed","round1":true},
{"key":"L:C23>U9","status":"still open","round1":true},
{"key":"L:E1>E2,L:E3>U1,L:U5>U2,L:U2>E7,L:C3>E11,L:U1>E13,L:E1>U3,L:E13>E18,L:C7>E2,L:E7>U13,L:E7>E2,L:E13>E2","status":"still open","round1":true},
{"key":"L:C7>E2","status":"still open","round1":true},
{"key":"L:U5>U2,L:U2>E7,L:U2>E9","status":"still open","round1":true},
{"key":"L:E7>E2","status":"still open","round1":true},
{"key":"L:E1>E2,L:E3>U1 (LinearB blog)","status":"still open","round1":true},
{"key":"L:*Reviewer report (21 links), O:*Reviewer (7 texts)","status":"still open","round1":true},
{"key":"L:U1>U14","status":"still open","round1":true},
{"key":"L:R8>E20","status":"still open","round1":true},
{"key":"L:E22>U1","status":"still open","round1":true},
{"key":"L:C12>E20","status":"still open","round1":true},
{"key":"L:C21>E11","status":"still open","round1":true},
{"key":"O:E1>E11","status":"fixed","round1":true},
{"key":"O:E24>E22","status":"fixed","round1":true},
{"key":"O:C23>U13,O:C24>E2,O:C20>E11,O:C20>U13,O:R3>E2","status":"still open","round1":true},
{"key":"PAGE:evidence Octoverse","status":"fixed","round1":true},
{"key":"PAGE:evidence Anthropic","status":"fixed","round1":true},
{"key":"PAGE:evidence Bacchelli","status":"fixed","round1":true}
]
```
