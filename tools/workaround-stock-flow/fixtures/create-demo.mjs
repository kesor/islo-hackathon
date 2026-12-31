import {mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
export function createDemo() {
  const dir = mkdtempSync(join(tmpdir(), 'workaround-flow-'));
  const git = (...args) => execFileSync('git', args, {cwd: dir, stdio: 'ignore'});
  git('init', '-q'); git('config', 'user.name', 'Fixture Author'); git('config', 'user.email', 'fixture@example.invalid');
  function commit(date, lines, message) {
    writeFileSync(join(dir, 'sample.js'), Array.from({length: lines}, (_, i) => `// WORKAROUND ${i}\n`).join(''));
    git('add', 'sample.js');
    execFileSync('git', ['commit', '-qm', message], {cwd: dir, env: {...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date}});
  }
  commit('2024-01-01T12:00:00Z', 2, 'Customer change\n\nCustomer-request: example');
  commit('2024-01-08T12:00:00Z', 6, 'Add workarounds\n\nAgent: yes');
  commit('2024-01-15T12:00:00Z', 5, 'remediate workaround');
  commit('2024-01-22T12:00:00Z', 4, 'remediate workaround');
  return dir;
}
