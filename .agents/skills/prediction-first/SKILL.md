---
name: prediction-first
description: Record a causal link's predicted effect as a specific observable before looking at new data, then score it when the data arrives. Use when writing the predicted-effect (pe) field of a link, and when new research might confirm or refute an earlier prediction.
---

# Predict before you look

A predicted effect written before the data came in, and then confirmed, is stronger evidence than any explanation fitted afterwards. The handbook puts this check last for a related reason: it is the one where "you are prepared to show the presenter that his or her logic is flawed" (TOC Handbook 2010, line 28472). The other checks can fail too; this one fails with a measurement instead of an argument.

## Writing the prediction

- **Make it specific enough to fail.** Give its shape, direction and where to look. On C2→U2, "PRs get bigger" could not fail. The prediction that could was: "If agents drive size, the size distribution splits: many small agent PRs and a tail of large ones, not a uniform shift."
- **Use a second observable, not the effect restated.** A bimodal distribution is different from "the median rose".
- **Name where the data lives** (GitHub API, a dataset, a vendor report) so someone can check it.

## When data arrives

- **Confirmed:** update `pe` to say what was predicted, when, and which source confirmed it, with numbers. Minh et al. (MSR 2026) on 33,707 agent PRs found 85% averaging about 10 lines and 15% averaging about 240. Mention it in the change log (see `research-fold-in`).
- **Refuted:** the cause is not there as stated. Remove or rewrite the link; don't edit the prediction afterwards to match the data.
- **Explained equally well by a rival cause:** it does not count as confirmation. Say which rival.

If the prediction was written after the data was seen, say so. It is still a consistency check, but it is weaker evidence.
