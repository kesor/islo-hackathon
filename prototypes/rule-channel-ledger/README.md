# Correction Channel Ledger

Issue: https://github.com/kesor/islo-hackathon/issues/149

Correction Channel Ledger compares how often codified corrections recur after a prose rule versus an executable check. It separates complete observation windows from censored or unmeasurable events, so teams can direct improvement toward the channel where repeat repairs consume review and CI capacity without producing customer value.

## Use

Open `index.html` in a browser. The embedded sample shows four measurable prose corrections with two repeats and four measurable checks with one repeat. Change the observation horizon or minimum sample to see how the decision changes; reset restores the sample. The monthly chart compares channel events with recurrence-hit commits. Use **Import JSON** to paste or select a local `rule-channel-ledger/v1` summary containing `asOf`, `horizonDays`, `commits`, and `channels.prose` / `channels.check` count fields (`events`, `measurable`, `recurred`, `censored`, `unmeasurable`). Optional `monthly` windows use `month`, `prose`, `check`, `hits`, and `commits`. Imported summaries have a fixed horizon; minimum sample remains adjustable. Files stay local.

## CRT causal mapping

C20/C21: corrections are captured in different channels, but their effectiveness is hard to compare. E10/E11: repeats create repair commits and consume reviewer and CI capacity rather than changing customer output. E8: comparing recurrence on complete windows makes the leak visible, helping the team choose a targeted improvement and reduce failure demand. The 20-point threshold and minimum sample are decision aids, not proof of causation.

## Production version

A production implementation would derive events and recurrence hits from Git history or pre-parsed commits, implement and validate the full `rule-channel-ledger/v1` contract, handle matching and ambiguous corrections, and provide tested monthly windows, accessible chart details, and configurable policies. It would omit author identities and explain data limitations.
