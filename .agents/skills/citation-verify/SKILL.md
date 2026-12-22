---
name: citation-verify
description: Verify quotes, numbers and attributions in a causal tree, pitch or research notes against the source text before using them. Use when adding or reviewing evidence, when a claim names a company, paper or year, and before changing a quote you think is a paraphrase.
---

# Citation check

`evidence-grading` covers finding and grading sources. This skill is the audit of claims already written into a tree, a pitch or someone's notes. Check each against the source text, not against memory. In this project, four errors came from research notes, and one was introduced during a review:

| Claim as written | What was wrong |
|---|---|
| "Nudge" was Google's | It was Microsoft's |
| "23 minutes to refocus" was cited to Mark 2008 | Cited to the wrong paper: the link pointed to the 2008 study, not the one the figure comes from |
| Bacchelli on face-to-face discussion | A paraphrase that nobody had checked against the paper |
| "A GitHub review request can't be withdrawn" | False: it can be removed |
| A reviewer treated Cialdini's "active, public, effortful, and freely chosen" as a paraphrase and reworded it | The wording is verbatim; the book text in `research/text/` has it |

## Steps

1. **Get the text.** See `source-extraction`. Look for books in the folder the user names; don't search the disk.
2. **Quotes.** `grep -F` a 5–8 word span of the quote in the text. Extracted text breaks lines and hyphenates mid-sentence, so collapse whitespace first (`tr -s ' \n' ' '`) or search a shorter span. A match means it is verbatim: keep the exact words. No match means it is a paraphrase: remove the quote marks, or find the real sentence.
3. **Numbers.** Find the number in the source with its unit, sample and comparison. "36.38 s vs 51.53 s" comes with "strangers in chat rooms", and that setting goes into the evidence field.
4. **Attribution.** Check the organisation, the authors, the year and that the URL opens the same paper. Two papers by the same author (Mark 2005, Mark 2008) get two entries.
5. **Claims about products.** Check the vendor's current docs for what a feature can do, and when it shipped. Write the date you checked.
6. **Before you "correct" a quote,** grep for it first. If you can't open the source, say so and leave the user's wording alone.

If you only read the abstract, say so in the evidence field. To grade how much a checked source can support, see `evidence-grading`.
