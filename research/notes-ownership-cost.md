# Ownership cost: the asymmetry the pitch has to use

## The claim

Ownership cost is dominated by understanding code: reading it, debugging it,
reviewing it, changing it, and carrying it on call. The cost of producing code
fell. The cost of understanding it did not. So cheap production raises ownership
cost unless understanding gets cheaper at the same rate.

This is the argument that answers "we can build it ourselves". It is also the
argument for the future tree, because it says what the solution has to reduce.

## Evidence already in the tree

- Anthropic randomized trial, January 2026, 52 developers: participants who used
  an AI assistant scored 17% lower on a comprehension quiz about code they had
  just written, about 50% against 65%, with the largest gap in debugging.
  Participants who delegated generation outright scored lowest.
- DORA 2025: AI adoption correlates with higher throughput and lower delivery
  stability, across about 5,000 respondents.
- MSR 2026, 33,707 agent PRs: review effort is predicted by patch size and files
  touched, not by the text. Structure, not intent, drives the reading cost.
- GitClear, vendor data: duplication up, refactoring moves down, churn up. Treat
  as vendor data; the page returned 403.

None of these measures ownership cost directly. Together they show the pieces:
production is cheap, comprehension is not, and the code produced is harder to
change.

## What changed and what did not

- Writing a first version: cheaper, by a lot. Verified at the change level.
- Reading a change well enough to approve it: same cost per line, and there is
  more to read.
- Changing code later: cheaper to type, not cheaper to understand. An agent can
  produce a patch in minutes; the person who has to decide whether the patch is
  right still has to hold the system in their head.
- Carrying the result: unchanged. On-call, incidents and support scale with the
  number of systems, not with the speed of writing them.

So the honest statement is not "AI made software cheap". It is "AI made
production cheap and left comprehension where it was". Ownership cost tracks
comprehension.

## Why the pitch fails on ownership cost

The buyer compares the visible number (build price, or licence price) with the
visible number (the quote). Ownership cost is not on any document, so it enters
with a weight of zero.

Arguing it abstractly does not work. The counter is to make it observable in the
buyer's own data before naming a solution:

- rework ratio: lines changed within 21 days of a merge, divided by lines merged;
- escaped defects per 100 merged lines;
- hours the top three approvers spend reading, from the calendar;
- number of repositories with no commits in 90 days after creation;
- incidents per 100 merged pull requests.

Each is a measurement, not an assertion. The buyer can disagree with a number
they produced, which is better than disagreeing with yours.

## The trap in "modification is cheap"

If an agent can modify code quickly, the buyer concludes that ownership is cheap.
The opposite follows: modification is cheap to produce and expensive to verify.
More modifications mean more verification, which is the review bottleneck again,
now applied to the customer's own software.

That is the same loop the current reality tree describes, moved one level up: the
customer's product becomes the system with the queue.

## What this means for the future tree

The future tree has to show an injection that reduces the cost of understanding,
not one that increases the speed of production. If a proposed change only makes
writing faster, it moves work into review and maintenance and leaves ownership
cost where it was.

That is the test to apply to every candidate change when the future tree is
built.

## The cost of continuing down the current path

Owning the solution is one cost. Owning the problem is another, and it is already
being paid.

The current reality tree is the itemised bill for the second one. Each UDE is a
cost line:

- waiting: lead time that is finished work not delivered;
- batching and rework: the same lines written, read and changed more than once;
- shallow review: defects that reach production and come back as incidents;
- load on the few who can judge: their design and mentoring time;
- attrition and morale: the replacement cost of the people who leave.

Doing nothing does not hold these constant. The loops compound them: the queue
makes batching pay, batching lengthens the queue, and the cycle repeats.

Goldratt's throughput rule applies directly. In *The Goal*: "an hour lost at a
bottleneck is an hour lost for the entire system", and "an hour saved at a
non-bottleneck is a mirage". The review queue is the constraint. Time lost there
is not recovered by making authors faster or by adding automation upstream. That
is why the status-quo cost does not shrink on its own.

### The comparison is three-way, not two-way

Buyers compare two numbers: build price and purchase price. The pitch has to put
three states on the same clock:

1. **Continue as is.** The queue persists and compounds. Cost is the UDE stream
   above, measured per quarter.
2. **Build it.** The build price plus the ownership cost of what gets built:
   review, security, on-call, maintenance, and the cost of the people who leave.
3. **Own the solution.** Licence or support price plus the customer's own cost of
   adopting it: migration, training, process change, integration, and the
   ownership cost of running it.

The common mistake in a pitch is to compare (2) and (3) and leave (1) out. Then
the cheapest-looking option wins, and the cheapest-looking option is always "do
nothing" or "build a small one".

### What to measure on each side

Status quo, from the customer's own data:

- median and p90 time from change written to change in production;
- rework ratio: lines changed within 21 days of a merge, divided by lines merged;
- escaped defects per 100 merged lines;
- hours the top three approvers spend reading, from the calendar;
- incidents per 100 merged pull requests;
- cost of delay for the changes that waited, if the customer can price it.

Solution, from the vendor and from the customer:

- licence or support price per year;
- implementation hours, named;
- the customer's own process changes, named;
- the ownership cost of running it: who is on call, who upgrades it, who reads
  the logs.

If the two sides are measured on different clocks, the comparison is not a
comparison.

### Why the pitch fails without the status-quo number

A pitch that shows only benefits makes the change look optional. A pitch that
shows only the problem makes the fix look expensive. The buyer needs both numbers
before the price is on the table, and both have to come from their data, not
yours.

The status-quo cost is also the answer to "we can build it ourselves". Building
does not remove the problem in (1); it adds a new system to own while the old
queue keeps running. That is the sentence the ownership-cost argument has to
land.
