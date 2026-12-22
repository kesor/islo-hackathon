# TOC Handbook, part 2: thinking processes, CRT method, CLR

Source: Cox and Schleier (eds.), *Theory of Constraints Handbook*, McGraw-Hill 2010. Plain text at `research/text/cox-schleier-2010-toc-handbook.txt`. Line numbers below refer to that file.

Chapters read in full:

- Ch 23, Victoria J. Mabin and John Davies, "The TOC Thinking Processes: Their Nature and Use—Reflections and Consolidation" (lines 22647–23944). A literature review and a methodology critique. It has few construction rules; its value here is the loop critique and the description of the three-cloud method and the communication CRT.
- Ch 25, Lisa J. Scheinkopf, "Thinking Processes Including S&T Trees" (lines 26467–28495), with its footnotes at 51257–51365 and its Appendix B, "Categories of Legitimate Reservation" (28407–28490). Footnote 28 (51365) says Appendix B is taken "From Cox et al., 2003, pp. 83–88", so the CLR list in it is Cox, Blackstone and Schleier's wording, not Scheinkopf's.

Tree checked: `/tmp/crt-entities.txt` (63 entities, 14 UDEs, 27 entry points; the header says 117 links, the link list has 118). Reach figures below come from a script over that file's link list.

Labels: **method** = a construction rule the author gives as procedure. **opinion** = the author's claim, belief or experience, not a rule and not data.

## Summary

Scheinkopf's 2010 procedure differs from what the project uses in four places. Her core-problem threshold is 70% of UDEs (27376), not 80%. She caps the starting UDE list at 6 to 12 (27364); the tree has 14. She says a "real UDE" is one "undesirable on [its] own merit" (51317); U3 and U12 fail that test. She requires D and D′ in a cloud to be mutually exclusive, checked by "If D exists, then C cannot. If D′ exists, then B cannot." (26962–26964); the current Core conflict cloud fails the first half, because its D and D′ coexist today. The CLR appendix (Cox et al. 2003) has seven categories in three levels and includes cause-effect reversal as "house on fire"; the project's evidence entry says reversal "come[s] from later practice", which this appendix contradicts. Mabin and Davies argue that TOC's "negative loop" label for vicious cycles is out of step with systems practice; the project already says "reinforcing loop", so it follows their recommendation. The tree's main structural problem under these rules is convergence: 27 entry points feed 14 UDEs, 21 of the 27 reach at least 13 of 14 UDEs, and 17 entities sit in one strongly connected cycle, so the 70% rule cannot pick a core problem. On multitasking, the only text in range is one sentence in the S&T section ("bad multitasking, which always leads to increased timelines and mistakes", 28188, opinion) and an NBR titled "managers and co-workers believe idleness is bad" (28229). That belief is a candidate missing entity under E13.

## 1. Method rules, with quotes

### 1.1 What a CRT is for, and what it should end on

- Method. "The CRT is designed to answer the question, What to Change? taking care to avoid actions that merely deal with symptoms. This tool is a particularly effective tool if the symptoms are caused by a policy as opposed to a physical constraint of the existing system." (Mabin and Davies, 22753)
- Method. "The Current Reality Tree (CRT) uses cause-and-effect logic to create a map of the existing situation and pinpoint a core problem—the common cause for many undesirable effects" (Scheinkopf, 27195)
- Opinion/principle. Convergence: "When we look at a well-constructed CRT, we are able to see clearly the very few causes for a much larger set of effects." (Scheinkopf, 27318). She grounds this in Newton's rules: "few causes are responsible for many effects rather than the other way around; to avoid attributing more causes to an effect than are both true and sufficient to explain its existence" (26499).
- Method. Two criteria for choosing the subject: "a. You really care about it to the degree that you intend to roll up your own shirt sleeves when it comes to implementing the solution." "b. You have enough experience to have some intuition about it." (27356, 27360)

### 1.2 Picking UDEs: how many, which ones

- Method. "An UDE is defined as an entity that describes an element of the situation that we want to improve ... Try not to identify fewer than six or more than twelve in this early step of the process. This simply defines the starting point for the analysis." (Scheinkopf, 27364)
- Method. UDEs can be reclassified during construction: "You may also discover that many of the entities you initially defined as UDEs really are not, but that others in the tree really are. Go ahead and identify the 'real UDE's.'" (27372). Footnote 16: "By 'real UDE,' I do not mean 'real causes.' I do mean the entities that are undesirable on their own merit." (51317). The footnote ends on 27457: the core problem is the cause "responsible for the existence of the vast majority of the 'real UDEs.'"
- Method (worked example). The bank's UDE list was written by three roles, not one: "In order to get a holistic view of the bank and not just of an individual within the bank, the Branch Manager, the Head Cashier, and the Director of Human Resources defined the UDEs" (27397). They "checked for the existence and clarity of the entities, and after some wordsmithing" fixed a list of 13 (27397–27447).
- Out of range, for reference only: ch 24 (Oded Cohen) footnote, "any analysis is sensitive to the list of UDEs that is picked. Therefore, it is important to check that the UDEs have severe impact on the performance of the area under study." (51241)

### 1.3 Entity wording

- Method. "An entity is the description of an element of the situation ... entities are stated as simple and complete sentences ... Note that an entity is not a statement of cause-effect, which is a description of the cause-and-effect relationship between at least two entities." (Scheinkopf, 26590)
- Method. Entity clarity test: "Ensure each entity is stated clearly and concisely, as a simple yet complete sentence. A good test is that when you read the entity statement aloud, it needs no further explanation." (27236)
- Method. Entity existence for things nobody can observe directly: "What a person is thinking, or what we assume is a person's attitude, is not physically observed and can only be directly confirmed by the person. Predict another effect that must exist as a result, and check for it." (27228)
- Method (PRT, applies to wording of obstacles): "An obstacle is an entity that exists in the current reality" (27673); "If it does not, it is an imagined obstacle" (27733).
- The "no absence of a solution" rule is not stated in these two chapters. The project's own `entity-formulation` rule 4 covers it.

### 1.4 Finding the core problem: Snowflake method

Scheinkopf calls the UDE-first CRT the "Snowflake Method" (27347). Steps, method:

1. Pick a subject (27352).
2. List 6–12 UDEs (27364).
3. Connect the UDEs that intuition says are close, then attach the rest one by one: "Do not stop until all of the UDEs are contained in the diagram." (27368)
4. Add missing causes; reclassify "real UDEs" (27372).
5. "Check the entities that are causes only. Can you identify one that is responsible for the majority (say 70 percent or more) of the UDEs in the tree? If so, you have uncovered a core problem. If not, select the few that together are responsible for most of the UDEs and see if you can identify the common cause for them. If not, don't worry—your work on the CRT has provided you with enough understanding of the situation that you would be able to use an EC to clarify the core problem" (27376)
6. "Construct the EC in order to crystallize the core conflict of the system. There are two approaches ... One approach is to summarize the CRT. Another is to use the core problem that has been identified in the CRT as the D entity, its opposite as the D′ entity, the goal of the system as the A entity, and fill in B and C" (27380)

Check after step 6: "Note that in either case, the conflict is well represented in the CRT" (27477). The two clouds' D/D′ should be visible as entities in the tree.

Difference from the project: `crt-construction` step 9 says "Scheinkopf's rule: an entry point responsible for 80% or more of the symptoms is a core cause." Scheinkopf 2010 says 70%. I have not opened Scheinkopf 1999 to see whether that book says 80%. Either cite the book and page that says 80, or change the skill to "70% (Scheinkopf 2010, line 27376)".

### 1.5 Finding the core conflict: three-cloud method

Method (Scheinkopf, 27492–27522):

- Steps 1–2 as in Snowflake.
- "3. Select three UDEs, making sure to select them from diverse aspects of the system. A good guideline to follow is to select UDEs that do not seem to be connected to each other via cause and effect. Create a Cloud for each of the selected UDEs" (27506). The UDE cloud template is Fig. 25-24, which did not survive the text conversion.
- "4. From the three Clouds, create the Generic Cloud of the system, which is the core conflict. When you examine the three Clouds together, you will be able to uncover a theme for the As, the Bs, the Cs, the Ds, and the D′s." (27512)
- "5. The CRT is completed by establishing the cause-and-effect linkages between the core problem and the UDEs." (27522)
- Opinion: the three-cloud method "is generally easier for people to learn" and both methods "have proven to be quite effective" (27299). No data given.

Mabin and Davies on the same method (22838): it "was developed to reduce the time and difficulty of building a CRT"; "While Dettmer (2007) decries such an approach, it is recommended in other texts (Cox et al., 2003)"; and a limit: "There may also be occasions when three clouds may not lend themselves to a GEC when one EC is nested or embedded in the other EC (Davies and Mabin, 2009)."

Cloud construction rules (Scheinkopf, method):

- "Write them in a way that it is obvious that they are mutually exclusive." (D and D′, 26896)
- B: "For what is D needed? What need will not be met if D doesn't materialize?" (26912–26914)
- "The following check will also help: If D exists, then C cannot. If D′ exists, then B cannot." (26960–26964)
- Assumptions are beliefs held in the situation; footnote 11 suggests writing "it is believed that we must B" (51297).
- A good injection must let you fill in at least one of five sentences, e.g. "If [injection], then [D] and [D′] coexist because _____." (27090–27104)

### 1.6 Root cause vs condition, and what a core conflict looks like

- Method. Policies, not physical limits, are the target: "Policy constraints identified in the CRT can often be viewed as a conflict or dilemma between two opposing actions." (Mabin and Davies, 22759)
- Opinion. Generic cloud situations include "Eliminating gaps between authority and responsibility (the main cause for 'firefighting' in organizations)." (Scheinkopf, 26880)
- Opinion, on local vs global: optimisation methods give "a sense of false security especially where the relationships of local goals to systems goals are not understood or accounted for" (22956). Mabin and Davies quote Bohn (2000): when "managing becomes a constant juggling act of deciding where to allocate overworked people and which incipient crisis to ignore for the moment ... it is usually deemed to be more expedient to attend to the squeaky wheel, to search for local solutions, as the big picture drifts out of sight." (22923)
- Opinion. Senge archetypes as the long-run shape of bad fixes: "In Fixes that Fail, an inappropriate fix might work in the short term but make the problem worse in the long term ... In the Shifting the Burden archetype, the quick fix not only makes the problem worse in the long term, but also undermines the effectiveness of any other alternative fix" (22925).
- Worked example (Scheinkopf, steel products, 26970): the wait at heat treat "was not the lack of usable quench tanks in the company; rather it was the unavailability of the specific quench tank defined in the order's routing." One root fact: "The routings had not kept up with the growth of the company" (27120). The fix was a routing rule, not more tanks (27134, 27146). This matches the review case closely: C14 and R7 route each change to a fixed approver set, and the tree treats reviewer supply (C5) as the limit. The cloud and the tree should test whether the wait is for "a qualified reviewer" or for "the specific reviewer named by CODEOWNERS".
- Worked example (bank, 27595): the conflict broke on the D–D′ assumption that the budget could not be increased; "the branch manager did have authority over the total budget", so money moved from hiring and training to pay. Same shape as the review case if total engineer hours are fixed but their split between authoring and reviewing is not.

### 1.7 Loops

- Method. Scheinkopf's own example tree has a loop and counts it as normal structure: "Entity 10 is a cause of Entity 2 (the loop)" (footnote 4, 51269).
- Opinion/critique (Mabin and Davies). The CRT build order hides loops: "the process by which, for example, a CRT is developed, linking problem symptoms in a chain of causal relations to the root cause, to some extent, mitigates against the identification of feedback loops." (23339) "In the building of a CRT, feedback loops tend to be added in the latter steps of the process ... such loops are typically labeled as 'negative feedback loops' because they refer to the continuing and 'negative' unwanted ... nature of the situation" (23341).
- Their recommendation: "In other systems methodologies, any feedback loop that reinforces an effect is termed a 'positive feedback loop.' ... By contrast, a negative loop is one that moderates an effect, that brings a variable back on course ... Relabeling and redefining the TOC loops accordingly would facilitate a shared understanding" (23343).
- The project already says "reinforcing loop". It should not use "negative reinforcing loop" or "negative loop" anywhere for a vicious cycle. The tree has no balancing loop. One candidate: queue growth (U1, U13) raises rubber-stamp approvals (U6, link U13>U6 exists), and rubber-stamping drains the queue faster, which holds U1 below where it would otherwise be. Sufficiency arrows cannot express "reduces", so this is better stated in the loop text than drawn. That is my reading, not the authors'.

### 1.8 CLR: list, levels, order

Appendix B (Cox, Blackstone and Schleier 2003, via Scheinkopf; method):

- "Three levels of categories of reservations exist. Each level probes deeper ... We provide the three levels and seven categories" (28416).
- Level 1, Clarity: "It is always the first reservation used." (28422)
- Level 2, Entity existence and Causality existence (28424–28438).
- Level 3, "Additional Cause Reservation, Cause Insufficiency Reservation, House on Fire Reservation, and Predicted Effect Existence Reservation" (28442). "Level 3 challenges should only be used after applying the previous two levels." (28446)
- Additional cause: "at least another cause that creates at least as much damage as the current cause entity. A 'magnitudinal and' connector is utilized ... In this situation, all causes must be eliminated to eliminate the effect." (28448)
- Cause insufficiency: "A 'conceptual and' connector is usually required" (28468).
- Reversal: "The house on fire reservation (sometimes called the cause-effect reversal) is used to challenge the thought pattern where the cause and effect seem reversed. This usually occurs where the presenter confuses why the effect entity exists with how we know that the effect entity exists." (28470)
- Predicted effect "generally is the last reservation used" and has two forms, against the cause entity and against the causality; the causality form uses time order: "the packaging line broke down after the AJAX order was completed" (28472, 28486).

Scheinkopf's own four-step summary in the chapter body (footnote 12, 51301: "These four rules summarize the CLR") orders them differently: entity existence, entity clarity, causality existence, causality clarity (27228–27264). Her causality questions: "Why? ♦ How do I/we/you know? ♦ Is this always the case? ♦ Under what circumstances is this the case? ♦ Under what circumstances is this not the case?" (27260). Her headache case states why a generic link needs local proof: "even though the same conditions might exist in two different realities, they have a cause-and-effect relationship in one of those realities and not another." (27258)

Mabin and Davies also say "seven Categories of Legitimate Reservation" and cite "Goldratt, 1994, Chapter 15; Noreen et al., 1995; Dettmer, 1998; Scheinkopf, 1999, Chapter 4" (22736).

Differences from the project:

1. `clr-audit` and the Evidence tab attribute six categories in two levels to Scheinkopf 1999 and say reversal and tautology "come from later practice". The handbook has reversal ("house on fire") in Cox et al. 2003 and says seven categories, citing Scheinkopf 1999 among others. Tautology is not in the handbook list. Fix: say "reversal appears as 'house on fire' in Cox, Blackstone and Schleier 2003 (handbook Appendix B, line 28470); tautology is Dettmer 2007". Recheck the "six in two levels" claim against Scheinkopf 1999 itself before keeping it.
2. Order. The appendix puts clarity first. The project puts entity existence first and clarity third. Scheinkopf 2010 body puts existence before clarity. The handbook is not consistent with itself, so the project's order is defensible; record which source it follows.
3. Join semantics. The appendix reads two un-joined arrows as "each cause independently contributes" and says "all causes must be eliminated to eliminate the effect" (28448). The project's `contrib` label matches this. Its `alt` (either, different regime) has no counterpart in the handbook.

### 1.9 Communication CRT, and validating with people

- Method. "The CCRT is a stripped-down CRT that facilitates communication with managers. It also serves to enhance buy-in by starting from a positive proposition (the desired objective, box A in the EC) rather than just a negative one (the core problem), and shows the relationship between these and the observed UDEs" (Mabin and Davies, 22838, citing Scheinkopf 1999 ch 12, Houle and Burton-Houle 1998, Button 1999).
- Opinion. "The CRT may be developed by a smaller group, initially, with buy-in being developed increasingly through the remaining steps of the TP ... The CRT represents the current situation, enlightening but not necessarily empowering." (22795)
- Opinion, against over-building: "it is quite inappropriate to spend an exorbitant amount of time to map out 'the perfect CRT.' Do not allow 'analysis paralysis' to set in! ... Even if the CRT is not 'perfect,' the subsequent steps will help you pick up anything important that you may have missed." (27471)
- The bank team's CRT was the one "on which they agreed reflected the reality of the situation" (27455). Agreement of the people in the system is the test Scheinkopf reports.
- Opinion (Mabin and Davies' summary of the field): Watson et al. (2007) found "The reliance on subjective interpretation of perceived reality and the qualitative nature of the subject matter makes the tools inherently unreliable" (23139). They cite Koljonen and Reid (1999) for using system dynamics models to validate TOC trees (22858).
- Layers of resistance, as objections to plan for when presenting (Scheinkopf, 28257–28277): "1. You don't understand what the problem is. 2. I/we don't agree on the direction of the solution. 3. Your solution can't possibly deliver ... 4. Your offer will cause bad side effects. 5. ... there are obstacles ... 6. Other unverbalized fears." A CRT answers only the first.

## 2. Defects in the tree, with the rule each breaks

Reach numbers: share of the 14 typed UDEs reachable from the entity along the link list.

| # | Entities | Defect | Rule broken | Fix |
|---|---|---|---|---|
| 1 | U3 | "Merged pull requests per engineer per week roughly doubled" is not undesirable on its own merit. It also restates part of E1 ("more merged PRs"). | Real UDE = "undesirable on [its] own merit" (51317); project's own so-what test already calls it an indicator. | Retype U3 as indicator (or effect). Do not count it among UDEs. Or merge into E1. |
| 2 | U12 vs U3, U9, U11 | U12 says "main-branch throughput [is] flat or worse"; U3 says merged PRs doubled. Both cannot hold unless "throughput" means value delivered, not PRs. U12's other two parts restate U9 (lead time) and U11 (stability). | Entity clarity (27236); project tautology check. | Reword U12 to one fact not already in U9/U11, e.g. "Delivered features per quarter did not rise after the AI tool rollout", with a named measure. Or drop U12 and let U9 and U11 carry it. |
| 3 | 14 UDEs | Above the 6–12 starting range. Several are intermediate links, not end harms: U5 (bundling) causes U2 and U13; U2 causes E7, E9, U6, E19; U4 causes only U10. | 27364 range; "real UDEs" reclassification (27372). | Keep 8–10 real UDEs: U1, U13, U6, U7, U8, U9, U10, U11, U14. Retype U2, U4, U5 as effects (they stay in the tree). |
| 4 | E11, E17 | Typed as effects, but are undesirable on their own merit (defects reaching main; fewer people who can judge an area). | 27372, "others in the tree really are" UDEs. | Consider E17 as a UDE. E11 overlaps U11; keep one. |
| 5 | E13, E22, C22, C11, C16, C17, C18, C20, C24, U7, E17, E18, E15 | Entities that contain a causal statement ("so", "because", colon followed by causes). Example E13: "... rather than wait, and spin up more agent threads instead, so open branches per engineer rise." E17 lists three causes inside itself. | "an entity is not a statement of cause-effect" (26590); one state per entity (entity-formulation rule 1). | Split each into cause entity and effect entity, or move the causal clause into the link's assumption text. Specific splits in section 4. |
| 6 | E2, R1, R2, U7, C8, U12 | Compound entities joining independent claims with "or"/"and". E2 holds two regimes (few reviewers for many authors, or line-by-line reading of more code). R2 holds two policies (schedule; owner/turnaround). | Entity clarity (27236). | Split E2 into E2a (author-to-qualified-reviewer ratio) and E2b (lines to read per reviewer-hour), which also makes the `alt` join explicit. Split R2 as in section 4. |
| 7 | R2, C8, C16, C19 | Absence-of-solution wording: "no owner and no stated turnaround", "shows no wait time and has no escalation", "no practice for it (feature flags, stacked pull requests)", "no traced link". C16 names the solutions inside the entity. | Project rule 4 (no absence of a solution); entity existence (27228): an absence cannot be observed directly. | Write what exists: R2b "Review requests are addressed to the team, and any member may pick one up or leave it" (this also merges with C11). C16: "A new feature lands as one pull request, because the team merges only complete features." C8: "The review tool lists a three-day-old request the same way as a new one." |
| 8 | C11 and R2 | Same fact twice: requests go to a team (C11) and the queue has no owner (R2). | Project rule 6 (one fact once); tautology. | Merge into one entity (R2b above). |
| 9 | C22 and E22 | C22 includes "breaks from their own work that fall at different times of day", which is E22's mechanism. | One fact once. | Restrict C22 to time zones and working hours. Keep the gap mechanism only in E22. |
| 10 | 27 entry points, 14 UDEs; 21 of 27 reach ≥ 13 of 14 UDEs | Inverse of convergence: more causes than effects. The 70% test cannot discriminate: C1, C2, C12, R1, R8 each reach 14/14; sixteen more reach 13/14. A 17-entity strongly connected cycle (E2, E3, U1, E13, E22, E18, U13, C5, E17, U8, E7, U2, U5, E14, E15, E8, E16) means any entry into it reaches nearly everything. | Convergence (27318); Snowflake step 5 (27376). | Compute reach with the marked loop-closure edges removed (the txt file does not carry closure flags; `index.html` does). Collapse technology conditions: C1+C2+C12 into one "agents produce a change in minutes" condition; C3+C20+C21 into one "agent-written code fails in ways that pass checks" condition. Move C18 (outside researchers) and C19 (requirements without a traced outcome) out of the tree; each reaches 2 and 1 UDEs and neither is about review. Then apply step 5's fallback: find the common cause of the few entries left, then the cloud. |
| 11 | C5 [constraint] | Typed as a given constraint but has an inbound link (E17>C5), and its wording "did not grow" is an outcome. Not physical. | Project rule 8 (constraint is physical; condition is given). | Split: C5 "Judging a change in an area needs prior work in that area" (condition); "The number of engineers who can judge area X is N and has not grown since <date>" (effect of E17). |
| 12 | R3 [root] | Typed root but caused by R6 and R7. | Project's own failure-mode note. | Retype as effect (a policy that is a consequence). |
| 13 | Core conflict cloud | D "Engineers keep coding; review happens in the gaps" and D′ "Every PR waits for one of the few people who can judge it" coexist today, so they are not mutually exclusive. Scheinkopf's check: "If D exists, then C cannot" fails, because coding-in-the-gaps does not prevent "nothing lands unjudged"; it delays it. | 26896, 26962–26964. | Rewrite D/D′ around the same scarce hours, which the cloud's own conflict assumption already states ("The same hours cannot be spent producing changes and judging them"). Proposed: D "The people who can judge area X spend their day producing changes", D′ "The people who can judge area X spend their day reviewing every change to X before merge". B "Each engineer's own output keeps rising" (the measured local goal, R1). C "Nothing merges to X unjudged" (R3). A stays. Then check that D and D′ appear as entities in the tree (27477). |
| 14 | Core conflict derivation | The cloud is a summary cloud (Snowflake step 6). It has not been cross-checked with a three-cloud derivation, which Cox et al. 2003 recommend and which Scheinkopf says produced a similar cloud in the bank case (27520). | 27506–27522. | See proposal 5.3. |
| 15 | R1, R8, C9, E23, U14 | Entities about beliefs or attitudes ("Leadership expects", "compared with the purchase price", "a public, freely chosen commitment", "many fear for their jobs", "blamed on people"). These cannot be observed directly. | Entity existence for intangibles (27228): predict another effect and check it. | Give each a predicted, observable effect in its evidence field, e.g. R1: the engineering dashboard shows adoption and PR counts and no lead-time chart; U14: retro notes or incident write-ups name a person as the cause of a delay. |
| 16 | Size and open state | 63 entities, 118 links, 62 open reservations. The project's own sizing says 20–40. | Scheinkopf's warning on "analysis paralysis" (27471), opinion. | Keep the full tree as the working model. Build a communication CRT (proposal 5.4) for the pitch. |
| 17 | Header | Header says 117 links; the link list has 118. | Data hygiene. | Recount in `index.html` and fix the export. |

## 3. Multitasking

### 3.1 What the two chapters say

- Opinion (Scheinkopf, S&T implementation). "One step at a time" "Helps to avoid bad multitasking, which always leads to increased timelines and mistakes." (28188). Also: "For each additional step we try to implement simultaneously, the number of variables we must check increases significantly ... and the time that must be spent on analyzing, checking, and correcting increases." (28184) and "Combining steps lengthens the time to secure the results" (28194). No data.
- Worked example (Scheinkopf, NBR). Fig. 25-37 is titled "NBR for 'managers and co-workers believe idleness is bad.'" (28229). The management team's injections: "to ensure that education was provided to employees and management alike, and the commitment that if any existing measures turned out to reinforce the belief, they would be addressed." (28225). The figure itself did not survive conversion, so the entities in it are unknown.
- Opinion (Goldratt Consulting's Viable Vision S&T, quoted by Scheinkopf). Sufficiency assumption: "The constraint is management attention. The company must operate based on robust procedures, otherwise the constraint is wasted." (28040). Attention is treated as the constraint to protect.
- Opinion (Bohn via Mabin and Davies, 22923): the "juggling act of deciding where to allocate overworked people and which incipient crisis to ignore", leading people to "attend to the squeaky wheel". This fits U4 (daily chat reminders deciding which PR gets reviewed).
- Method (Scheinkopf, POOGI): record "What is the order waiting for?" "every time an order is delayed (not moving) for 10 percent of the production lead time", then a weekly Pareto of the sources (26888; footnote 8, 51285). Applied to PRs, this is the measurement that separates "reviewer busy on own work" (multitasking, E22) from "no qualified reviewer" (C5/E2) and "waiting for CI" (C23).

Nothing in these two chapters addresses priority conflicts between an engineer's own task and someone else's review directly. Part 4 of these notes (`part4-measures-buyin.md`) covers ch 15 and ch 21, which do. Out-of-range pointers, not read in full: 4280 (policy that a started task is finished before the next starts), 5074 ("Priorities keep changing and people are forced to multitask"), 7103–7117 (Fig. 6-9 "Waiting during multitasking"), 21121–21199 (sales funnel and the output-vs-WIP curve).

### 3.2 Where multitasking sits in the tree now

E13, E18, E22, C22 and R2 carry it. E13, E18 and E22 are inside the 17-entity cycle and each reaches 13 of 14 UDEs; so does nearly every other entity in that cycle. The reach figure therefore cannot confirm or reject the owner's view that bad multitasking is a major cause. What the structure does show: multitasking is in a loop with the wait (U1>E13, E13>E22, E22>U1), so in the tree it is an amplifier of the wait, not an entry point. In TOC usage across the handbook it is treated as an effect of release and measurement policy (out-of-range lines above), and the tree has no entity for that policy or for the belief that drives it.

### 3.3 Tests that would settle it

- Predicted effect 1: if E22 is a major cause, most of the time from request to first review decision is time the reviewer was working on something else, not time spent reviewing. Measure touch time vs elapsed time per PR (review events, or a sample of reviewers' calendars).
- Predicted effect 2: reviewers with more open PRs or agent threads of their own take longer to give a first decision on others' PRs. Compare per-reviewer open-PR count with their first-decision time.
- Predicted effect 3: the "what is this PR waiting for" Pareto (26888) shows "reviewer on own work" as the largest category, above "no qualified reviewer" and "CI".
If predicted effect 3 shows "no qualified reviewer" or "the specific code owner" as largest, the steel-products case (26970) applies better than the multitasking explanation.

## 4. Proposed changes, keyed to entity IDs

### 4.1 Multitasking cluster

- **New R9 (policy).** "Each engineer decides alone how many changes and agent threads to have open at once." (Existing state, not an absence.) Links: R9>E13, R9>E18.
- **New R10 (belief, needs predicted-effect evidence per 27228).** "Engineers and their managers treat time spent waiting on a review as idle time to be filled with new work." Source of the entity: Scheinkopf's NBR title, 28229. Links: R10>E13; R1>R10 (the output measure reinforces the belief, per 28225). Predicted effect to check: in stand-ups or 1:1 notes, "blocked on review" is followed by a new task within the same day.
- **E13 split.** E13a "When a pull request waits for review, its author starts new work." E13b "Open branches per engineer rise." Link E13a>E13b. Drop "so".
- **E18 split.** E18a "Authors run several agent threads at once." E18b "Authors read less of each diff before requesting review." E13a>E18a>E18b; C2>E18b.
- **E22 reword.** "Authors and reviewers act on a given pull request only between their own tasks." Move the hand-off count into the link assumption to U1/U13.
- **C22 narrow.** "Authors and reviewers work in different time zones or on different hours." Remove the "breaks from their own work" clause (that is E22).
- **R2 split.** R2a "Each engineer's review work is scheduled after their own project work." (the priority rule between own task and others' reviews). R2b "Review requests are addressed to the team; any member may take one or leave it." Merge C11 into R2b.

### 4.2 UDE set

- Retype U3 as indicator; retype U2, U4, U5 as effects. Fix U12 or drop it. Consider E17 as UDE. Target 9–10 UDEs.

### 4.3 Wording splits

- E2 into E2a (authors per qualified reviewer in an area) and E2b (changed lines per reviewer-hour), join labelled `alt` or `contrib` explicitly.
- E17, C16, C17, C18, C20, C24, U7: move the "so/because" clause into the link assumption or a separate entity.
- C5 split into a condition and an effect; R3 retyped as effect.

### 4.4 Entry points

- Merge C1+C2+C12 and C3+C20+C21. Move C18 and C19 to a side note outside the tree boundary. Recompute reach with loop closures removed and report the result next to the 70% threshold (27376).

## 5. Procedure changes for the project

5.1 `crt-construction` step 9: cite the 70% figure to Scheinkopf 2010 (27376), or cite the source for 80%. Add her fallback: common cause of the few, then the cloud.

5.2 `clr-audit` and the Evidence tab: reversal appears as "house on fire" in Cox, Blackstone and Schleier 2003 (Appendix B, 28470); seven categories in three levels with clarity first (28416–28446). Recheck the "six in two levels" claim for Scheinkopf 1999 before keeping it.

5.3 Run a three-cloud check of the core conflict. Pick three UDEs from different parts of the tree that do not look causally connected (27506). Candidates: U1 (wait for first decision; a cloud between "work on my own task now" and "review a teammate's PR now", which is the multitasking conflict), U11 (change failure rate; "approve quickly" vs "read every line"), U14 (blame on people; "push the author/reviewer harder" vs "accept the wait"). Build the generic cloud and compare it with the current CLOUD. If they match, record that; if not, the summary cloud is suspect.

5.4 Build a communication CRT for the pitch: the cloud's A at the top, the core conflict, and 6–10 real UDEs connected through the fewest intermediate entities (22838). Keep the 63-entity tree as the working model.

5.5 Validate the UDE list with three roles, as the bank did (27397): an author, a code owner who reviews, and an engineering manager. The test is the one Scheinkopf reports: the tree is the one "on which they agreed reflected the reality" (27455).

5.6 Add the "what is this PR waiting for" log (26888) as the settling measurement for E22, C5/E2 and C23 together. It is the test for the multitasking claim.
