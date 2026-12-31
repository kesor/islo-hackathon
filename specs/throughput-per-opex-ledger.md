# Throughput-per-OpEx Ledger

**CRT nodes:** C19, U15, R13, E50, E51.

Apply Goldratt T/I/OE: Throughput is customer-linked value change net of failure-demand rework; operating expense is CI minutes plus AI spend from billing exports. Report OpEx per Throughput unit per period and flag when OpEx and PR volume grow without Throughput growth, subordinating PR count to customer value. Trace value changes to Customer-Request IDs or changelog entries.

**Inputs:** Git JSONL merged changes `{sha,date,subject,trailers:{Customer-Request,Reverts,Fixes}}`, changelog JSONL `{date,request_ids}`, and billing CSV `period,ci_minutes,ci_cost_usd,ai_cost_usd`; no author fields. Fixtures include six synthetic months where PR count rises 10× while value is flat, and a control where both rise.

**CLI:** `node tools/throughput-per-opex-ledger/cli.mjs --git <log.jsonl> --changelog <cl.jsonl> --billing <billing.csv> [--period month|week] [--json]`. Table columns: period, merged PRs, value/failure/unattributed changes, changelog entries, OpEx, throughput share, OpEx per value change/changelog entry, flag. JSON `{periods:[...],summary:{...},flags:[...]}` without person fields. Exit 0 ok, 1 bad input (line-numbered malformed CSV), 2 usage error. No deps; Node built-ins only.

**HTML:** self-contained drop zone for the three artifacts or fixture set; stacked value/failure/unattributed bars, log-axis OpEx per value line, flag banner, accessible table fallback; color is not the only signal (labels and hatches). No network/build/external scripts.

**Acceptance:** Customer-Request counts as value; Reverts as failure; neither as unattributed; each change once. No author/email/login output. PR-up/value-flat sets `OPEX_OUTRUNS_THROUGHPUT` in final period; control does not. Missing billing period yields null plus warning, not zero. Malformed CSV exits 1 with line number. `node --test tools/throughput-per-opex-ledger/test` zero dependencies.
