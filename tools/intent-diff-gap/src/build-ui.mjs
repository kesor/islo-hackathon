import { readFile, writeFile } from 'node:fs/promises';
import { css } from './core.mjs';
const core = (await readFile(new URL('./core.mjs', import.meta.url), 'utf8')).replace(/^export /gm, '');
const fixtureData = JSON.parse(await readFile(new URL('../fixtures/prs.json', import.meta.url), 'utf8'));
const fixture = JSON.stringify(fixtureData.map(({ id, files, intent, change_requests }) => ({ id, files, intent, change_requests }))).replace(/</g, '\\u003c');
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Intent–diff gap</title><style>${css}</style></head><body>
<div id="report"></div><section aria-labelledby="load-heading"><h2 id="load-heading">Analyze existing PR data</h2><p>Choose a JSON export to analyze locally. No data leaves this page.</p><label for="input">PR data (JSON)</label> <input id="input" type="file" accept=".json,application/json"><button id="demo" type="button">Load sample</button><p id="status" role="status" class="error"></p></section>
<script>
${core}
const sample = ${fixture};
const report = document.getElementById('report');
const status = document.getElementById('status');
function show(input) { try { report.innerHTML = reportBody(analyze(input)); status.textContent = ''; } catch (error) { status.textContent = 'Could not analyze data: ' + error.message; } }
document.getElementById('demo').addEventListener('click', () => show(sample));
document.getElementById('input').addEventListener('change', async event => { const file = event.target.files[0]; if (!file) return; try { show(JSON.parse(await file.text())); } catch (error) { status.textContent = 'Could not read JSON: ' + error.message; } });
show(sample);
</script></body></html>`;
await writeFile(new URL('../index.html', import.meta.url), html);
