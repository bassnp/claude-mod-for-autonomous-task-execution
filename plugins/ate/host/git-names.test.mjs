// Phase 17, fix turn T (DECISIONS 762 (A)): the reads the claim gate and setup's dirty check make of git (`hooks/setup.ts`'s
// TRACKED_NAMES and UNTRACKED_NAMES), run on real git in repositories this test makes in the OS's temp folder, with git's
// config this test's own (no user or system file, so `core.quotePath` stands at git's default). Each name comes plain,
// from the project's root, and stages as given (`git add -- <name>` from the root exits 0), with the root a folder
// `café dir` below the repository's top or at its top; a change outside the root is left out; a moved file's two paths
// and a deleted file are named. The kit's tests/loop-14.test.ts holds what the gate and setup do with these lists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SETUP = join(dirname(fileURLToPath(import.meta.url)), '..', 'hooks', 'setup.ts');
const argsOf = (name) => {
  const found = new RegExp(`export const ${name} = (\\[[^\\]]*\\])`).exec(readFileSync(SETUP, 'utf8'));
  assert.ok(found, `${name} stands in hooks/setup.ts`);
  return JSON.parse(found[1].replace(/'/g, '"'));
};

function repo(where) {
  const base = mkdtempSync(join(tmpdir(), 'ate-git-names-'));
  const config = join(base, 'gitconfig');
  writeFileSync(config, '');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: config, GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0' };
  const top = join(base, 'repo');
  const root = where === 'below' ? join(top, 'café dir') : top;
  const git = (args, at = root) => spawnSync('git', ['-C', at, ...args], { encoding: 'utf8', env, windowsHide: true });
  const put = (rel, text, at = root) => {
    mkdirSync(dirname(join(at, rel)), { recursive: true });
    writeFileSync(join(at, rel), text);
  };
  mkdirSync(root, { recursive: true });
  git(['init', '-q'], top);
  git(['config', 'user.name', 'The Tester'], top);
  git(['config', 'user.email', 'the-testers-address'], top);
  git(['config', 'commit.gpgsign', 'false'], top);
  for (const rel of ['todo-ops/RUN/LEDGER.md', "src/l'été résumé.md", 'src/old name.mjs', 'src/gone é.mjs']) put(rel, `${rel}\n`);
  put('elsewhere/x.md', 'outside\n', top);
  git(['add', '-A'], top);
  assert.equal(git(['commit', '-q', '-m', 'base'], top).status, 0);
  return { base, top, root, git, put };
}

for (const where of ['below', 'top']) {
  test(`PUB P17: T git's path lists for the claim gate and setup name each change plain from the project's root, and each stages as given (${where === 'below' ? "the root a folder café dir below the repository's top" : "the root at the repository's top"})`, () => {
    const r = repo(where);
    try {
      r.put("src/l'été résumé.md", 'changed\n');
      r.put('src/nouveau fichier é.md', 'new\n');
      renameSync(join(r.root, 'src', 'old name.mjs'), join(r.root, 'src', 'new namé.mjs'));
      unlinkSync(join(r.root, 'src', 'gone é.mjs'));
      // Outside the root (below only; at the top it is the project's own): a tracked change and a new file.
      r.put('elsewhere/x.md', 'changed outside\n', r.top);
      r.put('elsewhere/new.md', 'new outside\n', r.top);
      const list = (args) => {
        const out = r.git(args);
        assert.equal(out.status, 0, out.stderr);
        return out.stdout.split('\0').filter((path) => path !== '');
      };
      const tracked = list(argsOf('TRACKED_NAMES'));
      const untracked = list(argsOf('UNTRACKED_NAMES'));
      const outside = where === 'below' ? [] : ['elsewhere/x.md'];
      const outsideNew = where === 'below' ? [] : ['elsewhere/new.md'];
      assert.deepEqual([tracked, untracked], [
        [...outside, 'src/gone é.mjs', "src/l'été résumé.md", 'src/old name.mjs'],
        [...outsideNew, 'src/new namé.mjs', 'src/nouveau fichier é.md'],
      ]);
      assert.deepEqual([...tracked, ...untracked].map((name) => r.git(['add', '--', name]).status), [...tracked, ...untracked].map(() => 0));
    } finally {
      rmSync(r.base, { recursive: true, force: true });
    }
  });

  // Validator 90's finding A: a rename staged by `git mv` is listed as its two paths, the old one too, so a commit of
  // the names given leaves nothing of it staged.
  test(`PUB P17: T a staged rename's two paths are both named, and a commit of the names given leaves nothing of it staged (${where === 'below' ? "the root a folder café dir below the repository's top" : "the root at the repository's top"})`, () => {
    const r = repo(where);
    try {
      assert.equal(r.git(['mv', 'src/old name.mjs', 'src/new namé.mjs']).status, 0);
      const list = () => r.git(argsOf('TRACKED_NAMES')).stdout.split('\0').filter((path) => path !== '');
      const named = list();
      const made = r.git(['commit', '-q', '-m', 'the rename', '--', ...named]).status;
      assert.deepEqual([named, made, list()], [['src/new namé.mjs', 'src/old name.mjs'], 0, []]);
    } finally {
      rmSync(r.base, { recursive: true, force: true });
    }
  });
}

// Validator 90's finding B (fix turn T3): a new file inside a submodule. git's tracked-change reads see it as a change of
// the submodule, named by the submodule's path: the quiet read (`TRACKED_ANY`) exits 1 and `TRACKED_NAMES` lists it.
test("PUB P17: T3 untracked work inside a submodule is a change of the submodule: the quiet read exits 1 and the names list the submodule's path", () => {
  const r = repo('top');
  const inner = repo('top');
  try {
    const added = r.git(['-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', inner.top, 'lib/sub']);
    assert.equal(added.status, 0, added.stderr);
    assert.equal(r.git(['commit', '-q', '-m', 'the submodule']).status, 0);
    const clean = [r.git(argsOf('TRACKED_ANY')).status, r.git(argsOf('TRACKED_NAMES')).stdout];
    r.put('lib/sub/new.md', 'work inside the submodule\n');
    const names = r.git(argsOf('TRACKED_NAMES')).stdout.split('\0').filter((path) => path !== '');
    assert.deepEqual([clean, r.git(argsOf('TRACKED_ANY')).status, names], [[0, ''], 1, ['lib/sub']]);
  } finally {
    rmSync(r.base, { recursive: true, force: true });
    rmSync(inner.base, { recursive: true, force: true });
  }
});
