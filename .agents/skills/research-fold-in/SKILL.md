---
name: research-fold-in
description: Fold a batch of new research (papers, data, notes such as research/branches.md) into an existing causal tree, one finding at a time, including findings that contradict a link. Use when the user brings new sources or research notes and asks to add them to the tree or the page.
---

# Folding research into a tree

Give each research finding one verdict against the tree, and write the verdict down. Most findings change nothing, or only add evidence.

## Verdicts

| Verdict | What to do | Example from `research/branches.md` |
|---|---|---|
| Confirms a link | Add the source to that link's evidence; quote the number | Bird 2011 on C5 (who can judge a change) |
| Confirms a prediction | Mark the predicted effect as confirmed; see `prediction-first` | Minh et al.: agent PR sizes split into ~10-line and ~240-line groups, as C2→U2 predicted |
| Contradicts a link | Remove the link, re-point what is still supported, and say so where readers will see it | Mark 2008: interrupted people finished faster with no more errors, but more stress. U4→E2 (pings cut capacity) removed; U4→U10 (fatigue) added |
| Shows two mechanisms inside one entity | Split the entity; see `split-symptom-by-cause` | U1 split into wait for first action (U1) and first action to approval (U13) |
| Supports a new cause measured in another setting | Add the entity with an open reservation; see `settling-measurement` | C11, team vs named requests, from Markey's chat-room study |
| Sharpens a definition | Change the entity's wording or metric | U1 counts only an approval, a change request or a code comment |
| Supports no specific link | Leave it out of the tree | Gollwitzer, Parnin |

## Rules

- **Check the citations before you give a verdict.** See `citation-verify`.
- **When a finding contradicts a link, remove the link.** Weakening the wording until the link survives is not enough. Then search the pitch and the story text for sentences that relied on the link (see `tree-pitch-sync`).
- **Don't add a source to the evidence list unless it supports a specific link.** A source that supports no link makes the tree look better supported than it is.
- **Keep a change log in the page.** Write one row per research branch: what was found, and what changed in the tree. Mark removed links in bold. Skeptics will ask whether the tree is just a story, and this row is the answer: one link was removed when the data disagreed, and one prediction was confirmed.
- **Run `crt-data-check` after the edits.** A removed link leaves a stale `OPEN` entry behind.
