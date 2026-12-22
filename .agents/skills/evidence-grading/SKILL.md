---
name: evidence-grading
description: Find, open, grade and cite evidence for a claim, including vendor data, surveys, lab studies and standards. Use when a document makes factual claims, when sources disagree, or when deciding whether a number can carry an argument.
---

# Evidence grading

The rule is simple: a claim carries a source, and the source carries its limits.
Everything else is a guess with a number attached.

This skill covers choosing sources, grading them, and writing their limits. For
checking one quote, number or attribution against the text, use
`citation-verify`.

## For every source, record

- author, year, venue;
- what kind of source it is: peer-reviewed study, survey, vendor telemetry,
  standard, law, book, blog;
- sample size and population;
- what was measured, in the source's own terms;
- what it cannot support.

The last field is not optional. A source table without it is a reading list.

## Rules

1. **Open the source.** If you cannot, say so, and say whether you are quoting it
   from a secondary source. "Cited in X, primary paywalled" is honest. Presenting
   it as read is not.

2. **Never invent a number.** No "around", no "studies show", no range invented
   to fill a gap. If you only have an order of magnitude, say so and say where it
   came from.

3. **Give the denominator.** "8,500 of 12,356" is evidence. "60% faster" is a
   result whose base you cannot check.

4. **Distinguish association from cause.** "Higher adoption is associated with
   longer review time" is what a cohort comparison supports. "AI causes longer
   review" is not.

5. **Vendor data is data.** Label it, and name the vendor's interest. A vendor
   benchmark of its own customers is useful and biased; both facts belong in the
   note.

6. **Check transfer.** A lab study with students, a sales study, one company's
   culture, a global repository census. Each is evidence about its population.
   Say what the transfer to the reader's population assumes.

7. **Treat contradictions as findings.** Two credible datasets can disagree.
   Report both, explain how both can be true, and say what would settle it.
   Example: one dataset reports agent pull requests merging slightly faster than
   human ones; another reports them waiting five times longer. Both can hold if
   the first includes trivial and abandoned pull requests and the second reports
   a tail.

8. **Mark unverified explicitly.** "I could not find a study that measures X"
   is a result. Write what would measure it.

9. **Quote the sentence, not the gist.** Keep the source's wording for the claim
   you rely on, and put your interpretation in a separate sentence.

## Grading, roughly

- Two independent peer-reviewed studies with the same direction: strong.
- One peer-reviewed study, or a meta-analysis of related tests: moderate.
- Survey or vendor telemetry: directional, not causal.
- A book or a blog citing a study you did not open: secondary. Say so.
- A number with no sample and no method: not evidence.

## What this prevents

- A tree that cites a percentage nobody can find.
- A claim that survives because the counter-evidence was never looked for.
- A source table where every row sounds equally strong.
- A recommendation dressed as a finding.

## Output shape

A table with one row per source and four columns: source, type, what it reports,
what it cannot support. Then a short paragraph per claim, listing the sources
that support it and the ones that do not.
