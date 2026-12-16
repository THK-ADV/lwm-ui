import {execFileSync, spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'

const git = (...args) => execFileSync('git', args, {encoding: 'utf8'})

// Check the branch plus staged, unstaged and untracked changes. Leave unrelated legacy files alone.
const upstream = git('branch', '--remotes', '--list', 'origin/master').trim()
const base = process.env.FORMAT_BASE || (upstream ? git('merge-base', 'HEAD', upstream).trim() : 'HEAD')
const paths = [
    ...git('diff', '--name-only', '--diff-filter=ACMR', '-z', base, '--').split('\0'),
    ...git('ls-files', '--others', '--exclude-standard', '-z').split('\0')
].filter(path => /^(src\/.*\.(ts|html|scss)|scripts\/.*\.mjs|eslint\.config\.mjs)$/.test(path) && existsSync(path))

if (paths.length) {
    const mode = process.argv.includes('--write') ? '--write' : '--check'
    const result = spawnSync('prettier', [mode, ...paths], {stdio: 'inherit'})
    if (result.error) throw result.error
    process.exitCode = result.status ?? 1
}
