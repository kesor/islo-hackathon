import { execFileSync } from 'node:child_process';
import { basename, resolve } from 'node:path';

const logFormat = '%H%x00%cs%x00%P%x00%s%x00%b';

function readLog(output) {
  if (!output) return [];
  const fields = output.split('\0');
  fields.pop();
  const changes = [];
  for (let i = 0; i < fields.length; i += 5) {
    const [id, date, parents, title, body] = fields.slice(i, i + 5);
    changes.push({ id, date, parents: parents ? parents.split(' ') : [], title, body });
  }
  return changes;
}

function remoteProject(remote) {
  if (/^(?:https?|ssh):\/\//.test(remote)) {
    const url = new URL(remote);
    return (url.hostname + url.pathname).replace(/(?:\.git)?\/$|\.git$/, '');
  }
  const ssh = remote.match(/^[^\s@]+@([^:\s]+):(.+)$/);
  return ssh ? `${ssh[1]}/${ssh[2].replace(/\.git$/, '')}` : undefined;
}

export function readGit(repo, { asOf, ref = 'HEAD', tagPattern = '*' }) {
  const cwd = resolve(repo);
  function git(args) {
    return execFileSync('git', ['--no-replace-objects', '-C', cwd, ...args], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024
    });
  }

  const tip = git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).trim();
  const partialHistory = git(['rev-parse', '--is-shallow-repository']).trim() === 'true';
  const bare = git(['rev-parse', '--is-bare-repository']).trim() === 'true';
  const root = bare ? cwd : git(['rev-parse', '--show-toplevel']).trim();
  const remotes = git(['remote']).split(/\r?\n/);
  const project = remotes.includes('origin') ? remoteProject(git(['remote', 'get-url', 'origin']).trim()) : undefined;
  const logArgs = ['log', '-z', '--no-notes', '--no-show-signature', `--format=${logFormat}`];
  const changes = readLog(git([...logArgs, '--first-parent', '--reverse', tip, '--']))
    .filter(change => change.date <= asOf);
  const landings = new Map(changes.map(change => [change.id, change]));
  const releaseTags = new Map();
  const tagFormat = '%(refname:lstrip=2)%00%(objectname)%00%(*objectname)%00%(taggerdate:short)';
  const tags = git(['for-each-ref', '--sort=refname', `--format=${tagFormat}`, '--', `refs/tags/${tagPattern}`]);
  for (const line of tags.trimEnd().split('\n')) {
    const [name, object, peeled, taggedAt] = line.split('\0');
    const hash = peeled || object;
    if (!landings.has(hash) || (taggedAt && taggedAt > asOf)) continue;
    if (!releaseTags.has(hash)) releaseTags.set(hash, []);
    releaseTags.get(hash).push(name);
  }

  let release = null;
  for (let i = changes.length - 1; i >= 0; i--) {
    const change = changes[i];
    if (releaseTags.has(change.id)) release = releaseTags.get(change.id).join(' / ');
    change.release = release;
    if (change.parents.length > 1) {
      change.evidence = readLog(git([
        ...logArgs, '--reverse', change.id, `^${change.parents[0]}`, '--'
      ])).filter(commit => commit.id !== change.id).map(commit => ({ ...commit, date: change.date }));
    }
  }
  return { id: 'git', name: basename(root), project, asOf, changes, partialHistory };
}
