import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
export function makeFixture(mirrored = false) {
  const repo = mkdtempSync(join(tmpdir(), 'crt-fixture-'));
  const git = (args, date) => execFileSync('git', args, { cwd: repo, stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_NAME: 'Fixture Person', GIT_AUTHOR_EMAIL: 'fixture@example.test', GIT_COMMITTER_NAME: 'Fixture Person', GIT_COMMITTER_EMAIL: 'fixture@example.test', GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } }).toString().trim();
  git(['init', '-q', '-b', 'main']);
  for (let m = 0; m < 10; m++) for (let i = 0; i < 10; i++) {
    const date = `2024-${String(m + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}T12:00:00Z`;
    const count = mirrored ? 9 - m : m;
    writeFileSync(join(repo, 'data.txt'), `${m} ${i}\n`);
    git(['add', '.'], date);
    git(['commit', '-q', '-m', `${i < count ? 'workaround ' : ''}${i < 9 - m ? 'defect ' : ''}${i % 2 ? 'Issue #42' : 'maintenance'}`, '-m', i < count ? 'Agent-Generated: yes' : 'Routine: yes'], date);
  }
  return { repo, first: git(['rev-list', '--max-parents=0', 'HEAD']), later: git(['rev-parse', 'HEAD']) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(makeFixture(process.argv.includes('--mirrored'))));
