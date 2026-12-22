# Reversim as a research source for the review-bottleneck tree

Collected 7 December 2026 from the two Reversim archives: the podcast (רברס עם פלטפורמה,
since 2009) and the Reversim Summit (629 conference talks with machine transcripts,
2013–2025). Tree IDs (U1, E13, C5, R2, …) refer to `../../index.html`.

**What this adds.** Sixteen topic sections below. Fourteen support a specific link or
entity, one competes with the tree's core claim, and one is a counter-example to a root
cause. The six that matter most:

1. **Lusha (Nov 2026)** names "waiting for code review" as one of the bottlenecks that
   moved from code to people once AI arrived, and says the per-developer speed-up does
   not carry over to the organisation. That is U12 and E2 in a named company's words.
2. **A 2012 baseline.** One engineer at an Israeli company did code review "for almost
   everyone", and it took "sometimes 50% of his time". Review concentration predates AI,
   so U8 is a growth claim, not an existence claim.
3. **Bizzabo (2019)** set its pull-request size from review time: one hour of review came
   to about 300 lines in their codebase. R4 (the reviewer pays for size) made operational.
4. **Monday.com (2025)** reports the same quality pains as before agentic IDEs, amplified
   because velocity is higher. That is E1 > E11 (volume) stated by a practitioner.
5. **A competing explanation for U12.** Ori Lahav, who has run engineering organisations,
   says the bottleneck moved to product and go-to-market, not to review, and that
   development teams now have hidden idle time because product cannot produce
   requirements. This needs to be recorded against the tree, not left out.
6. **A counter-example to R6.** Next Insurance, a US insurer, ran full continuous
   deployment in 2021 with no QA and no per-change approval, and its regulator audited
   the policies it issued, not its development process. The audit does not always
   require a recorded approval per change.

Nothing was found on U4 (review requests in chat), U14 (blame), C26 (direct messages) or
C18–C24. Those are listed under "Gaps".

## How it was collected

| Source | How | Script |
|---|---|---|
| Podcast, all episodes | MCP server `https://mcp.reversim.com/mcp`, tools `search_episodes`, `search_transcripts`, `get_transcript` | `../tools/reversim.py` |
| Podcast, excerpts read | `get_transcript` with a time range, saved with the episode URL and range | `podcast/*.txt` |
| Summit, 629 talk transcripts | Static Markdown, one file per talk | `summit/fetch.sh`, `summit/summitgrep.py` |
| Summit, talk metadata | `wiki/talks.jsonl` | `summit/talks.jsonl` |

Re-run everything with `research/reversim/summit/fetch.sh` for the Summit transcripts and
`research/tools/reversim.py` for the podcast. Check every quotation with
`python3 research/reversim/verify-quotes.py`; it greps each Hebrew span in `quotes.tsv`
against the saved source text and fails on a span that is not there.

## Limits

- **Transcripts are machine-made**, in Hebrew, with English technical terms in Latin
  script. Names, numbers and rare terms can be wrong. Quotations below are verbatim in
  the saved text and are marked as transcript text, not as verified speech.
- **Most of this is explanation, not measurement.** Almost every speaker gives an
  account or an opinion. Where a number appears it is the speaker's own and is not
  audited: 50% of one person's time, 300 lines per hour, 170% more comments, 12,000
  lines, two million files.
- **Summit talks are selected for a stage.** A speaker who says "we dropped human
  review" describes one team, often a vendor or a frontier team. The same rule applies
  here as in `../talks/README.md`.
- **The podcast hosts are not neutral.** Ran Tavory and Ori Lahav run engineering
  organisations and have a view on where the constraint sits; their framing (for example
  "the bottleneck moved to the edges") is an argument to test, not a finding.
- **Old material is a baseline, not a rate.** The 2012, 2014, 2015 and 2017 items show
  that a mechanism existed before AI tools. They cannot show that it grew.

## Findings by tree entity

Tags: *own data* = the speaker's company; *cited* = someone else's data; *opinion* =
neither; *vendor* = the speaker sells the practice or the metric.

### U12, E2 — the organisation pays for AI and does not see the gain; review demand exceeds capacity

**Lusha, Shmulik Willinger (Chief Architect), episode 522, 11 Nov 2026.** Own account.
[04:12](https://www.reversim.com/2026/11/2026-11-522-company-brain-with-shmulik-from-lusha.html#t=252)

> ראינו שאפשר להאיץ משמעותית משימות של מפתח בודד… אבל ההאצה הזאת לא מתורגמת באותו יחס
> לכלל הארגון. וחלק מצווארי הבקבוק נמצאים בעצם בצמתים עליהם אחראים האנשים. צוואר הבקבוק
> ממש הפך מפיתוח של קוד… הפך להיות באנשים עצמם. בהבנת הדרישות, בתכנון, בבדיקת ההשפעה
> של שינוי, ובהמתנה ל-Code review.

"We saw that a single developer's tasks can be accelerated significantly… but the
acceleration does not translate in the same ratio to the whole organisation. Some of the
bottlenecks sit at the junctions that people are responsible for. The bottleneck really
moved from writing code… to the people themselves: understanding the requirements,
planning, checking the impact of a change, and waiting for code review."

The host then names the mechanism
([05:27](https://www.reversim.com/2026/11/2026-11-522-company-brain-with-shmulik-from-lusha.html#t=327)):
"coding is no longer the bottleneck; now the bottleneck is getting, collecting and
passing knowledge". Lusha has "over 960 repositories in the code alone"
([11:14](https://www.reversim.com/2026/11/2026-11-522-company-brain-with-shmulik-from-lusha.html#t=674)).

**Verdict: confirms U12 and E2.** Add as evidence on E2 and on U12. Limit: one company,
the chief architect's account, no measurement of wait time or throughput.

**Nati Shalom, Carburetor 39, episode 502, 31 Aug 2025.** Opinion from a former VP of
engineering. [21:43](https://www.reversim.com/2025/08/502-carborator-39.html#t=1303)

> גם אם אתה מעלה את הפרודוקטיביות, זאת אומרת, לצורך העניין מוריד אפילו את זמן שלוקח
> לכתוב קוד לאפס, הזמן שלוקח בסוף להוציא מוצר לשוק… כולל בתוכו הרבה מאוד מרכיבים
> שהם כמעט הם יושפעו, אבל יחסית מעט.

"Even if you raise productivity, even if you cut the time it takes to write code to
zero, the time it takes to bring a product to market… contains many components that will
be affected relatively little."

**Verdict: confirms U9 and U12** (lead time does not follow writing time). Limit: an
argument, no data.

### U12 — competing cause: the constraint moved to product and go-to-market, not to review

**Ori Lahav with Roma Timoshpolsky, episode 497, 7 Jul 2025.** Opinion from a host who
has managed engineering organisations. [21:15](https://www.reversim.com/2025/07/497-ai-hr.html#t=1275)

> צוואר בקבוק שהיה לך בפיתוח פתאום משתחרר… לאן הוא משתחרר? לקצוות שלו. בקצוות נמצא
> ה-product שהיה אחראי להביא דרישות… שיש לו אבטלה סמויה… ומהצד השני של ה… יש את
> ה-go to market.

"The bottleneck you had in development suddenly clears… Where does it clear to? To its
edges. At the edges sits product, which was responsible for bringing requirements… [the
development team] has hidden unemployment… and on the other side of the… sits
go-to-market." He adds that product cannot produce requirements fast enough.

The same argument appears in episode 502 ([16:23](https://www.reversim.com/2025/08/502-carborator-39.html#t=983)):
the bottlenecks move "to how I get the requirements from the market and turn them into a
spec I can hand to a prompt".

**Verdict: supports a new cause for U12 that competes with E2.** The tree already carries
C19 (requirements reach engineers as tickets with no link to an outcome). This is a
different claim: delivery is limited by product and go-to-market capacity, and review is
not the constraint. If it holds on a team, E2 is not what limits U12 there. Add it as an
entity with an open reservation and a measurement (see "What to do with this"), or the
tree keeps a story that a credible practitioner says is wrong.

### C5, U8 — the few who can judge a change; seniors spend the week reviewing

**Final Class 19, episode 142, 16 Jun 2012.** Own account, Gili Nahum.
[43:14](https://www.reversim.com/2012/06/142-final-class-19-code-as-conversation.html#t=2594)

> אצלנו למשל, יש מישהו שהוא עושה code review לרוב… הוא עושה code review לכמעט לכולם,
> וזה לוקח לו לפעמים 50% מהזמן.

"At our place there is someone who does code review for most… he does code review for
almost everyone, and it takes him sometimes 50% of his time."

**Redis, Gidon Miller, episode 457, 2 May 2023.** Own account.
[33:41](https://www.reversim.com/2023/05/457-tech-debt-with-gidon-from-redis.html#t=2021):
"it's a shame that only that guy knows it… you have to stop and pay to solve that." Ran
Tavory adds a measure
([25:46](https://www.reversim.com/2023/05/457-tech-debt-with-gidon-from-redis.html#t=1546)):
"if it takes developers half a year to become productive… that is also a bad signal about
complexity".

**Acumen, Daniel Shir (CTO), episode 407, 11 Apr 2021.** Own product data.
[06:14](https://www.reversim.com/2021/04/407-developer-productivity-tools-with.html#t=374):
when a junior joined, the onboarding period was visible in the data "on the seniors", and
the team set out to shorten it.

**Architect WTF, episode 484, 20 Nov 2024.** [06:01](https://www.reversim.com/2024/11/484-architect-wtf-with-shai-yalin-and.html#t=361):
asked whether every code review and design review passes through him, the architect
answers "in triplicate".
[07:29](https://www.reversim.com/2024/11/484-architect-wtf-with-shai-yalin-and.html#t=449):
at a company with a below-average engineering level he had "carte blanche" and "a lot of
things pass through me".

**Verdict: confirms C5, and confirms that U8 exists.** It does not confirm that U8 is
growing: the 50% figure is from 2012. U8's wording ("a growing share of the week")
needs a before-and-after measurement, which the tree already asks for in `U8>E17`.

### R4 — the cost of a larger change set is paid by the reviewer, not by the author

**Kenshoo, Tzach Zohar (architect), Reversim Summit 2015.** Own account.
[00:07](https://www.youtube.com/watch?v=_V1T8-AS0EA&t=7s)

> ובאופן כללי כמפתחים, אנחנו מתיישבים מול המחשב, אנחנו מעדיפים לכתוב עוד 20 שורות קוד
> מאשר לקרוא 40 של מישהו אחר… ושהבוסים שלנו אומרים תעשו קוד ריוו, תעשו קוד ריוו, תעשו
> קוד ריוו, זה לא עובד. ניסינו.

"And in general, as developers we sit down at the computer and prefer to write 20 more
lines of code than to read 40 of someone else's… and when our bosses say do code review,
do code review, it doesn't work. We tried."

**Bizzabo, Boaz Katz (CTO), episode 374, 5 Aug 2019.** Own data.
[19:03](https://www.reversim.com/2019/08/374-measuring-developers-with-boaz-katz.html#t=1143)
and [20:00](https://www.reversim.com/2019/08/374-measuring-developers-with-boaz-katz.html#t=1200)

> הרעיון היה לגשת לזה ממקום של כמה זמן לוקח לעשות code review על pull request… גילינו
> שאמרנו, אוקיי, שעה code review זה משהו שהוא סביר… וראינו שאנחנו משחקים סביב ה-300
> שורות קוד במקרה שלנו ל-pull request שלוקח שעה code review.

"The idea was to approach it from how long a code review takes on a pull request… we
found that an hour of code review is reasonable… and we saw that we are playing around
300 lines of code, in our case, for a pull request that takes an hour of code review."

They also dropped "average pull requests per developer" as an efficiency metric because
it gave developers a reason to game it, and they list the metrics they do pull from Git
([28:34](https://www.reversim.com/2019/08/374-measuring-developers-with-boaz-katz.html#t=1714)):
"pull request size, time from merge to code review, code review duration, how many cooks
in the kitchen doing code reviews".

**Verdict: confirms R4**, with a pre-AI baseline (2015, 2019). Bizzabo also sharpens U2:
the tree's "roughly 400 changed lines" comes from a 2006 vendor study; a second company
arrived at about 300 lines for one hour of review. Do not change the threshold on this
evidence; record the spread.

### E1 > E11 — volume carries the defect rate

**Monday.com, Michael Arenzon, Reversim Summit 2025.** Own account.
[03:25](https://www.youtube.com/watch?v=l9Tez1wEkow&t=205s)

> קרו גם לפני שהיה לנו agentic ID… אבל כן הם קיבלו אמפליפיקציה, כי אם לפני כן היינו
> מדוזברים והסיטי שלנו הוא יותר נמוך… הכאבים האלה צפים הרבה יותר חזק.

"[These pains] also happened before we had an agentic IDE… but they did get amplified,
because before we were more measured and our velocity was lower… these pains surface
much more strongly." The transcript renders "IDE" as "ID" and "velocity" as "הסיטי".

What the pains are ([01:13](https://www.youtube.com/watch?v=l9Tez1wEkow&t=73s)): "a drop
in quality… tests that are not always written, code coverage, or simply not meeting the
standards our engineering organisation wants". What agent output looks like when it is
not gated ([06:37](https://www.youtube.com/watch?v=l9Tez1wEkow&t=397s)): pull requests
that "didn't bother to meet our standards and wrote code that doesn't compile and whose
tests don't pass". Monday runs an agent on every new pull request for review and one
after merge for documentation ([05:27](https://www.youtube.com/watch?v=l9Tez1wEkow&t=327s)),
and an "AI score cards" agent that checks each new code segment against organisational
standards ([11:01](https://www.youtube.com/watch?v=l9Tez1wEkow&t=661s)).

**Verdict: confirms E1 > E11** as a mechanism, from a large engineering organisation.
Also sharpens C3: agent output does not only carry errors of intent; ungated, it also
fails mechanical checks. C3 currently reads "its errors are errors of intent and edge
cases, not syntax".

### C3 — AI-written code reads plausibly; its errors are errors of intent

**Carburetor 41, episode 516, 17 Jun 2026.** Ran Tavory on open-source maintainers.
[09:20](https://www.reversim.com/2026/06/2026-06-516-carburetor41.html#t=560)

> בעצם בקוד שמיוצר על ידי Agent-ים, הוא שתמיד נראה טוב. הוא לא תמיד נכון.
> הוא הרבה פעמים גם לא נכון. אבל הוא תמיד, תמיד ייראה טוב… זה מאוד מטעה.

"And the interesting thing about code generated by agents is that it always looks good.
It is not always right. It is often not right. But it always, always looks good… it is
very misleading."

**The Agentic Awakening, Liran Eshel (CTERA), episode 519, 20 Aug 2026.**
[15:39](https://www.reversim.com/2026/08/2026-08-519-agentic-awakening.html#t=939): a
developer working with AI "has narrow context of the project… he can decide to put it on
some Mongo database while the company works with Postgres". Ori Lahav's reply: "if they
even read what it recommends."

**Verdict: confirms C3**, with the mechanism named (narrow context, not syntax).

### E16, U6 — the reviewer is the first human to read the change; rubber-stamp approvals

Four practitioners, none of them a rate:

- **Peter Steinberger**, reported by Ran Tavory, episode 509, 11 Jan 2026
  ([41:55](https://www.reversim.com/2026/01/509-bumpers-90.html#t=2515)): "I no longer
  read my code… a lot of the code I ship, I simply don't read." Also episode 516
  ([12:35](https://www.reversim.com/2026/06/2026-06-516-carburetor41.html#t=755)): "I
  don't read my own code. I certainly won't read other people's. I have agents… that go
  and read it."
- **Lusha, episode 522** ([35:19](https://www.reversim.com/2026/11/2026-11-522-company-brain-with-shmulik-from-lusha.html#t=2119)):
  the consumer of the company brain may be "an agent in a dark factory where nobody reads
  what it writes. Maybe at the end they see the code review, but not always either."
- **Ran Tavory, Carburetor 42, episode 518, 19 Aug 2026**
  ([29:00](https://www.reversim.com/2026/08/2026-08-518-carburetor42.html#t=1740)):
  "when Claude writes code I can choose to look at it, I can choose not to look at it,
  but I am still the gatekeeper."
- **Alon Nativ, Bumpers 89, episode 505, 22 Nov 2025**
  ([44:34](https://www.reversim.com/2025/11/505-bumpers-89.html#t=2674)): "first of all
  don't write code, do everything in vibe code… and if you didn't touch the code, what's
  the problem with reviewing it? Why do you need another person?" What he reviews for
  others is "the interfaces, the APIs… and the tests. Inside, for me it's a black box."
  His team works by Ship / Show / Ask, where "Ship should be the default for most cases,
  and not Ask as in most of the industry"
  ([45:41](https://www.reversim.com/2025/11/505-bumpers-89.html#t=2741)).

**Verdict: confirms E16 and U6 as practices**, and gives the boundary case for R3: the
gate stays, the reading goes. None of this is a share of approvals. The tree's `C13>U6`
measurement ("ask ten reviewers which of their last five approvals they read line by
line") is the right instrument.

### E13 — while a pull request waits, new work starts on another branch

**Kent Beck, "Party of One for Code Review", reported by Ran Tavory, episode 509, 11 Jan
2026.** Cited; the post is sponsored by CodeRabbit.
[33:30](https://www.reversim.com/2026/01/509-bumpers-90.html#t=2010)

> קצב הקריאה, אולי פעם הוא לא היה bottleneck, היום הוא כבר bottleneck… אני בסוף שולח
> את הקוד הזה ל-review של מישהו אחר, ועכשיו אני bottlenecked על ידו בזמן שאני בינתיים
> ממשיך לעבוד על פיצ'רים נוספים.

"The rate of reading, maybe once it wasn't the bottleneck, today it is… I send this code
for review by someone else, and now I am bottlenecked by him while I keep working on more
features."

The same episode adds the volume argument ([41:14](https://www.reversim.com/2026/01/509-bumpers-90.html#t=2474),
Dotan Nahum): with LLM-generated code "there is no natural human limiting factor on the
number of mistakes you can make".

**Verdict: confirms E13.** The source is a named practitioner with a vendor interest in
the conclusion; the link does not rest on him alone.

### R2, E22, C25 — review is scheduled after project work; the queue has no owner

**LinearB, Yishai Beeri (CTO), episode 406, 15 Apr 2021.** Vendor: LinearB sells this
metric. [42:18](https://www.reversim.com/2021/04/406-smart-software-delivery-with-yishai.html#t=2538)

> תהליך ה-pickup. ללכת ולהתחיל לעשות review למישהו על קוד שלו. זה זה זמן שב הרבה מקרים
> מגלים שהוא ארוך, ו-PR-ים מחכים רק בשביל שיתחילו… אתה עושה מה שאני קורא לו deliberate
> context switch… צוותים יכולים להחליט שבבוקר ובאחר הצהריים מנקים את ה-review וחתכת את
> ה-pickup time שלך או שמת עליו cap של כמה שעות.

"The pickup process: going and starting a review for someone on their code. This is a
time that in many cases turns out to be long, and PRs wait just to get started… you do
what I call a deliberate context switch… teams can decide that in the morning and in the
afternoon they clear the review, and you cut your pickup time or put a cap of a few hours
on it."

He also states the tooling limit the tree has in R9 ([40:31](https://www.reversim.com/2021/04/406-smart-software-delivery-with-yishai.html#t=2431)):
"GitHub doesn't know what happens in Jira, and it cannot use that context to influence
such a decision."

**Guazio, Eliran Bivas, Reversim Summit 2017.** Own account.
[01:17](https://www.youtube.com/watch?v=Nh8BOemNs8s&t=77s): agreeing team standards
"will lead to endless discussions"; reviewing everything himself means "you will never
contribute code again… why did you write me 12,000 lines now? I'm not going to go over
such a change." So he wrote a bot, Revi, that owns the queue: labels, assigns reviewers
from a closed list, limits pull-request size, triggers CI only when a basic standard is
met, and locks a pull request when the comments pile up
([03:23](https://www.youtube.com/watch?v=Nh8BOemNs8s&t=203s),
[04:31](https://www.youtube.com/watch?v=Nh8BOemNs8s&t=271s)).

> אנשים לא מדברים אחד עם השני, כותבים קומנטים, הם יושבים אחד ליד השני בחדר, ופתאום
> מפגיזים אחד את השני ב-200 הערות.

"People don't talk to each other, they write comments, they sit next to each other in
the room, and suddenly they bombard each other with 200 comments."

The record pull request at that company "had two million files"
([03:23](https://www.youtube.com/watch?v=Nh8BOemNs8s&t=203s)).

**Verdict: confirms R2, E22 and C25**, and shows what an owner of the queue looks like
in practice (a bot, named reviewers, a size limit). The LinearB statement is the
vendor's own framing of the metric the tree already cites (17.6 h against 3.4 h at p75);
it explains the mechanism, it does not verify the number.

### E10 — review attention goes to mechanical checks

**Ilai Fallach, Reversim Summit 2021.** Own account.
[15:23](https://www.youtube.com/watch?v=tLc0OGrNRbI&t=923s)

> אנחנו עובדים על פיצר מאוד מורכב, אנחנו מאוד מרוצים מהפתרון שלנו, אנחנו… פותחים
> פולסט, מחכים לcode review, ואז ה review נותן לנו איזה שתי 10 10 הרות כאלה של אחי, זה לא
> אנגלית, תשתמש ב present simple… זה ממש לא פרודוקטיבי.

"We work on a very complex feature, we're very happy with our solution, we open a pull
request, wait for code review, and then the review gives us some ten comments like 'hey,
that's not English, use present simple'… that is really not productive."

The team moved those checks into custom linting so that review would stop carrying them
([17:28](https://www.youtube.com/watch?v=tLc0OGrNRbI&t=1048s)).

**Avi Etzioni, Reversim Summit 2014.** [39:04](https://www.youtube.com/watch?v=z8dYrdD2uB0&t=2344s):
the easy things to raise in a review are typos, commented-out code, a missing
description, a stale comment, a context exception, an out-of-bounds access, coding
conventions.

**Kenshoo, 2015** ([03:37](https://www.youtube.com/watch?v=_V1T8-AS0EA&t=217s)): a
leaderboard of review comments counted per person produced "170% more comments, 200%
more reviews", about 80 people taking part and about 2,300 comments a month, and
comments written "just for the points". The podcast episode page summarises the same
talk as "about 130% more comments"; the transcript says 170%. Use the transcript figure
and say both exist.

**Verdict: confirms E10** and shows the remedy (automate the mechanical check). The
Kenshoo outcome is a count of comments, not a quality outcome, and it is a caution for
any metric that counts review comments.

### E9 — review depth per changed line falls below the level needed to catch defects

**Carburator 34, episode 452, 25 Dec 2022.** Ran Tavory, describing what he hears from
teams. [14:22](https://www.reversim.com/2022/12/452-carburator-34.html#t=862)

> הרבה פעמים אין לנו זמן באמת לעבור על הקוד בצורה איכותית ולתת עליו פידבק, בטח לא על כל
> commit. אז הרבה פעמים גם האיכות של ה-code review הוא לא קיימת, ואם אתה ג'וניור, אתה
> צריך את ה-feedback loop הזה.

"Many times we don't have time to really go over the code in a quality way and give
feedback on it, certainly not on every commit. So many times the quality of the code
review doesn't exist, and if you are a junior, you need that feedback loop."

**Verdict: confirms E9**, and connects it to E17: the feedback loop juniors learn from is
the one that gets dropped. Limit: a host's summary of what he hears, two years before
agent-written changes.

### R1 — leadership judges by adoption and output

**The Agentic Awakening, episode 519, 20 Aug 2026.**
[20:30](https://www.reversim.com/2026/08/2026-08-519-agentic-awakening.html#t=1230): a
CTO of "a very successful company here in Israel" published, open to the whole
organisation, each person's token consumption and output, which "creates a kind of
competition". [18:04](https://www.reversim.com/2026/08/2026-08-519-agentic-awakening.html#t=1084):
investors are told by every company that "90% of the code is written by AI", which the
host says "means nothing".

**Verdict: confirms R1** in the AI era: adoption and output are what get measured and
rewarded. The same episode argues for crossing pull requests with a complexity weight
([19:48](https://www.reversim.com/2026/08/2026-08-519-agentic-awakening.html#t=1188)),
which is a metric-design point for U2, not a tree link.

### E17 — the number of engineers who can judge changes in an area falls

- **The Agentic Awakening, episode 519**
  ([22:47](https://www.reversim.com/2026/08/2026-08-519-agentic-awakening.html#t=1367),
  [24:06](https://www.reversim.com/2026/08/2026-08-519-agentic-awakening.html#t=1446)):
  "if we don't have juniors today, how do we grow tomorrow's seniors?"; "it's like
  everyone in Waze, they no longer know how to read a map". The same guest reports two
  camps: companies keeping "only veterans, my domain experts", and companies announcing
  "the return of the junior" with pairing and a small CTO office.
- **AI-HR, episode 497** ([18:05](https://www.reversim.com/2025/07/497-ai-hr.html#t=1085)):
  a development manager who "stopped hiring juniors, their work is over".
- **Carburetor 42, episode 518** ([31:59](https://www.reversim.com/2026/08/2026-08-518-carburetor42.html#t=1919)):
  "if you don't develop the juniors today, you won't have seniors tomorrow."

**Verdict: supports E17's mechanism as a live concern and keeps the `U8>E17` reservation
open.** The "return of the junior" companies are the counter-case: if a team pairs
juniors with seniors, the context set does not shrink there.

### R6 — the organisation has to show a recorded approval for each production change

**Next Insurance, Shai Mandel, episode 408, 20 Apr 2021.** Own account, US insurance.
[12:27](https://www.reversim.com/2021/04/408-iterating-fast-in-regulated.html#t=747):
asked whether the regulator looks at the development process and at who did the QA, the
guest answers "שם יש לנו חופש, ובגלל זה אין לנו QA, ויש לנו continuous deployment" —
"there we have freedom, and that is why we have no QA, and we have continuous
deployment".

[13:52](https://www.reversim.com/2021/04/408-iterating-fast-in-regulated.html#t=832):
"כל קוד שאתה דוחף עובר טסטים אוטומטיים, עולה מיידית ל-production… בסדר גודל של שעה
מהרגע שדחפת את הקוד" — "any code you push goes through automatic tests and goes up to
production immediately… about an hour from the moment you pushed the code".

[14:46](https://www.reversim.com/2021/04/408-iterating-fast-in-regulated.html#t=886):
asked whether the regulator objected: "האמת שעד היום לא… זה יותר אחריות שלנו לבדוק את
האיכות" — "to this day, no… it is more our responsibility to check the quality".

What the audit does look at
([11:20](https://www.reversim.com/2021/04/408-iterating-fast-in-regulated.html#t=680),
[12:27](https://www.reversim.com/2021/04/408-iterating-fast-in-regulated.html#t=747)):
"מדי פעם באים ועושים ביקורת ומסתכלים על הפוליסות שהוצאנו" — "now and then they come and
audit and look at the policies we issued". The host contrasts this with medical devices,
where regulation is "ביקורות תקופתיות, ותהליך פיתוח מתועד… ואישורים" — periodic audits, a
documented development process, approvals.

**Verdict: R6 does not hold in every regulated setting.** The tree's evidence for R6 is
PCI DSS 4.0.1 requirement 6.5.1, which applies to the cardholder data environment, and
ISO/IEC 27001:2022 Annex A 8.32, which requires procedures and not a per-change sign-off.
A US insurer ran full continuous deployment with no per-change approval, and its
regulator audited outcomes. R6 should state its scope (the regulator audits the change
process: payment data, medical devices) or carry this as a limit. The tree's `R6>R3`
reservation already asks whether the audit requires an approval per change; this is one
company's answer, in a different industry.

### R7 — the tooling applies approval requirements as a fixed count per branch

**Had, May Walter, Reversim Summit 2025.** Own account.
[25:06](https://www.youtube.com/watch?v=kusesp7q1KY&t=1506s) and
[26:21](https://www.youtube.com/watch?v=kusesp7q1KY&t=1581s)

> להסתכל על כמה שורות השתנו וכמה קבצים שיניתי, זאת לא שיטה מספיק טובה בשביל להבין מה
> ה blast radius שלי… אם נגעת ברכיבים הקריטיים האלה והאלה והאלה, תבקש אישור משנה reviewers.

"Looking at how many lines changed and how many files I changed is not a good enough
method to understand my blast radius… if you touched these critical components, ask for
approval from two reviewers."

She describes GitHub agentic workflows as the place where this is written, and the same
talk says code review "often comes to check that we really work in this way", meaning
the organisation's design patterns ([18:33](https://www.youtube.com/watch?v=kusesp7q1KY&t=1113s)).

**Verdict: R7 is eroding.** A risk-based approval rule is expressible in the tooling in
2025. Either reword R7 ("the default configuration applies…") or add a reservation with
this date. The tree's `R6>R3` reservation already asks whether the audit accepts one
approval per release with risk indicators; this is a company that implemented the
indicators.

### R3 — every change passes the same human approval

The positions in E16 above (Steinberger, Alon Nativ) argue against a human gate for
agent-written code. None of them reports that their organisation removed the gate, and
Ran Tavory says the opposite about himself ("I am still the gatekeeper"). **Verdict:
no change to R3; the evidence supports U6** (the gate stays, the reading goes).

One company runs review as post-hoc auditing rather than as a gate: at Outbrain in 2012
there was one trunk, and "the treatment of review is more like auditing of the code and
less like quality control" (episode 142,
[39:02](https://www.reversim.com/2012/06/142-final-class-19-code-as-conversation.html#t=2342)).
That is an alternative to R3 that existed before AI.

## Findings that support no specific link

- **Anton Babenko, Carburetor 39, episode 502**
  ([30:34](https://www.reversim.com/2025/08/502-carborator-39.html#t=1834)): with 90%
  automation and one human approval in the loop, "you have to find him and he is
  available, it can take a day, an hour, sometimes a week… I am as strong as the weakest
  link." It is about promoting code from staging to production, not code review. It
  supports the shape of E22, not the link.
- **The Code Review of Many Faces, Danielle Shaul, Summit 2021**
  ([29:39](https://www.youtube.com/watch?v=jS6FxOteQdI&t=1779s)): "I have another million
  PRs of my own that I want to merge, and sprint planning, and… now I have to go into
  someone else's code." Review as a chore competing with the reviewer's own queue. Fits
  E24, but it is a talk about reviewer personas, not a measurement.
- **Reviewing the Code Reviewee, Ofir Elias (Salto), Summit 2021**
  ([02:30](https://www.youtube.com/watch?v=FlCP2zWThpI&t=150s)): the impatient reviewer,
  "they want to merge", treats every comment as an obstacle. A human analogue of E21
  and U6, before agent reviewers.
- **Google, Itay Maman, Summit 2016**
  ([25:06](https://www.youtube.com/watch?v=R9CfZlbkd2g&t=1506s)): the review system
  refuses a change that touches prober files unless the description carries a demo link,
  and blocks pull requests that mix two file types
  ([30:38](https://www.youtube.com/watch?v=R9CfZlbkd2g&t=1838s)). Shows a review tool
  enforcing more than a count, which is the same pressure on R7 as the Had talk.
- **Being a remote site doesn't have to suck, Summit 2017**
  ([08:37](https://www.youtube.com/watch?v=tTmvz_EusjY&t=517s)): a remote site does code
  review for areas outside its own project "to be seen and heard", and the time-zone gap
  is named as the reason it has to work at being connected. Thin support for C22.
- **קידוד לפי תחושה, Summit 2025**: the line "nobody reads anyway, they just click next"
  is from a satirical musical performance about vibe coding. Leave it out.

## Gaps

Queries run against the podcast transcripts (`search_transcripts`) and the Summit
transcripts, with no usable hit: "בקשה בסלאק" (U4, C26), "תזכורת" (U4), "מי יכול להסתכל"
(U4), "להאשים" and "האשמה בתקלה" (U14), "דיווח על פרצה" (C18), "קוד מיושן" (C20),
"שינוי טסטים כדי שיעברו" (C21), "CI איטי" and "בדיקות לוקחות" (C23), "טיקט מהתמיכה"
(C24), "אזור זמן" (C22, one thin Summit hit, listed above).

R6 is not a gap: episode 408 supplies a counter-example. Episode 511 (BigID, AI
protection and governance) is about data classification and not about change approval;
it was not read in full.

## What to do with this

Applied to `index.html` on 7 December 2026. The page now has 69 entities, 127 links (9
loops), 14 symptoms, 30 entry points and 70 open reservations, and
`node .agents/skills/crt-data-check/scripts/check.mjs index.html` reports no problems.

- **New entity C27** ("The organisation can specify and sell fewer items per quarter than
  engineering can build") and the link **C27 > U12**, with an open reservation on `ca` and
  `en` and a measurement that drops the link. C27 is in the "Defects, and no gain in
  delivery" review session.
- **R7 reworded** to "The default configuration of the repository tooling…", with the Had
  practice in its evidence and falsifier, and the `R7 > R3` link text, evidence and
  prediction adjusted to match.
- **R6** keeps its wording and gains the Next Insurance counter-case in its evidence and
  falsifier; the `R6 > R3` reservation now names the question to ask the auditor.
- **Evidence added** to C2, C3, C5, R1, R2, R4, E2, E9, E10, E13, E16, E17, E22, C25, U2,
  U6, U8 and U12, each with its source, timestamp and limit.
- **Six rows in the Evidence tab** (Lusha, Bizzabo, Next Insurance, Monday.com, Kenshoo,
  and the archive as a whole).
- **Story tab**: the gate sentence now says "a control some auditors ask for"; the
  constraint sentence names C27; a new bullet says the page does not claim review is the
  only limit; the junior-hiring paragraph carries the "return of the junior" counter-case.
- **`pitch.md`**: a delivery note on the competing cause, and the Next Insurance limit on
  the SOC 2 / PCI DSS row of the numbers table.
- **Layout** regenerated with `tools/dot-layout.py`.

The table below is the verdict per finding, kept as the record of what each one changed:

| Finding | Verdict | Change |
|---|---|---|
| Lusha 522 [04:12] | Confirms U12, E2 | Add to evidence on E2 and U12; limit: one company, no measurement |
| Ori Lahav 497 [21:15], 502 [16:23] | New cause for U12, competes with E2 | Add an entity ("product and go-to-market capacity limits delivery") with an open reservation and a measurement; re-read the Story tab and `pitch.md` for sentences that assume review is the constraint |
| Final Class 19, 142 [43:14] | Confirms C5 and the existence of U8 | Add to evidence on C5 and U8; state that U8's growth is unmeasured (2012 baseline) |
| Kenshoo 2015 [00:07], Bizzabo 374 [19:03] | Confirms R4 | Add to evidence on R4; note the pre-AI baseline |
| Bizzabo 374 [20:00] | Sharpens U2 | Add "about 300 lines per hour of review at Bizzabo, 2019" beside the 400-line figure; do not change the threshold |
| Monday 2025 [03:25], [01:13], [06:37] | Confirms E1 > E11; sharpens C3 | Add to evidence on E1 > E11; C3 gains "and, when ungated, code that does not compile or pass its tests" |
| Carburetor 41, 516 [09:20]; 519 [15:39] | Confirms C3 | Add to evidence on C3 |
| Steinberger via 509 [41:55] and 516 [12:35]; Lusha 522 [35:19]; 518 [29:00]; 505 [44:34] | Confirms E16, U6 | Add to evidence on E16 and U6; limit: practices, not rates |
| Kent Beck via 509 [33:30] | Confirms E13 | Add to evidence on E13; limit: vendor-sponsored post |
| LinearB 406 [42:18]; Guazio 2017 | Confirms R2, E22, C25 | Add to evidence on R2 and E22; note that "pickup time" is the vendor's metric |
| Fallach 2021 [15:23]; Etzioni 2014 [39:04]; Kenshoo 2015 [03:37] | Confirms E10 | Add to evidence on E10; Kenshoo is also a caution for comment-count metrics |
| Carburator 34, 452 [14:22] | Confirms E9 | Add to evidence on E9 |
| 519 [20:30], [18:04] | Confirms R1 | Add to evidence on R1 |
| 519 [22:47], 497 [18:05], 518 [31:59] | Supports E17; keeps `U8>E17` open | Add to evidence on E17 with the "return of the junior" counter-case |
| Had 2025 [25:06] | R7 is eroding | Reword R7 or add a reservation dated 2025 |
| Next Insurance 408 [12:27], [14:46] | Counter-example to R6 | State R6's scope (the regulator audits the change process) or add the limit; add a second reservation on `R6>R3` |

No link was removed: nothing here contradicts a link in the tree. Two findings changed its
shape, the U12 competing cause (C27) and the scope of R6.

## Files

| Path | Content |
|---|---|
| `podcast/*.txt` | Transcript excerpts read for this note, with episode URL and time range |
| `summit/transcripts/*.md` | All 629 Summit talk transcripts (19 MB, machine-made) |
| `summit/talks.jsonl` | Summit talk metadata: year, speaker, topics, summary, key points |
| `summit/summitgrep.py` | Search the transcripts; prints talk, speaker, video link and timestamp |
| `summit/fetch.sh` | Re-downloads the Summit transcripts and metadata |
| `quotes.tsv` | Every Hebrew quotation used above, with the file it must appear in |
| `verify-quotes.py` | Greps each row of `quotes.tsv` in its source file |
