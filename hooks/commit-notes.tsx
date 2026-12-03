import { atom, read, update } from 'claude-code'
import type { EngineInterface, On, PluginOptions } from 'claude-code'

import type { BranchView, CommitRow, NoteStatus, SavedNotes } from '../types'
import { COMMIT_NOTES_COMMAND, COMMIT_NOTES_PANE } from './commands'
import { LOADER_DONE_FILE, LOADER_FILE, LOCKUP_FILE } from './devrules'
import { LOADER_DONE_HOLD_MS, ModHeader, ModLoader } from './mod-frame'

const PANE = COMMIT_NOTES_PANE.id
const MODEL_CHOICES = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']
const STAGE_TEXT = { reading: 'READING DIFF', writing: 'WRITING NOTES', done: 'NOTES READY' } as const
const COMMAND = COMMIT_NOTES_COMMAND.name
const MAX_DIFF_CHARS = 32_000
const MAX_COMMITS = 200
const BASE_CANDIDATES = ['origin/develop', 'origin/main', 'origin/master', 'develop', 'main', 'master']

const view = atom({ plugin: 'integrated-strategies', key: 'commitNotesView' } as const, null as BranchView | null, {
  shape: 'view-1',
})
const selected = atom({ plugin: 'integrated-strategies', key: 'commitNotesSelected' } as const, null as string | null)
const loadHint = atom({ plugin: 'integrated-strategies', key: 'commitNotesHint' } as const, null as string | null)
const LAST_REPO_KEY = 'commit-notes:last-repo'
const statuses = atom({ plugin: 'integrated-strategies', key: 'commitNotesStatuses' } as const, {} as Record<string, NoteStatus>, {
  shape: 'statuses-1',
})

const TICKET = /\b([A-Z][A-Z0-9]{1,9}-\d+)\b/
const SKIPPED = [
  /(^|\/)(bin|obj|node_modules)\//i,
  /\.designer\.cs$/i,
  /\.generated\.cs$/i,
  /(^|\/)(packages\.lock\.json|package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/i,
  /\.min\.(js|css)$/i,
]
const PROJECT_FILE = /\.(csproj|sln|props|targets|nuspec)$|(^|\/)packages\.config$/i
const TEST_FILE = /(^|[\/._-])tests?([\/._-]|$)|tests?\.\w+$|spec\.\w+$/i

const SYSTEM = `You write glanceable change notes for a developer reading commits. You get one git diff.

Reply in this format and nothing else:
FileName.ext
 • Member or area: what changed

Rules:
- One line per meaningful change, at most about 12 words. File names only, no paths.
- Name the method, class, property or config key. Use "old → new" for value or identifier changes.
- Describe the effect, not the edit ("now includes the boundary", not "changed > to >=").
- When one change repeats across files for the same purpose, write one line under the main file and name where else it applies.
- Leave out whitespace, formatting, comments, using or import changes, "this." removal, line numbers, constructor or DI wiring for a dependency already described, and project or package files unless that is the whole change.
- Test changes go last under a "Tests" heading, at most 2 lines.
- If the diff ends with [diff truncated], add a last line " • (diff truncated, later files not summarised)".
- Never describe a change you cannot see in the diff.`

let model = 'claude-opus-5-5'
let lockup: string | null | undefined
let loader: string | null | undefined
let loaderDone: string | null | undefined
const doneAt = new Map<string, number>()
const inFlight = new Set<string>()

export function registerCommitNotes(on: On, options: PluginOptions) {
  if (typeof options.commitNotesModel === 'string' && options.commitNotesModel) model = options.commitNotesModel

  on('command.run', { command: COMMAND }, async ($, e) => {
    const request = parseArgs(e.args)
    const root = request.repo === null ? await resolveDefaultRepo($) : await resolveRepo($, request.repo)
    if (!root) {
      const where = request.repo ?? (await $.session.cwd())
      return { text: `${where} is not a git repository. Name one, for example /${COMMAND} my-repo.` }
    }

    if (request.isUncommitted) {
      return { text: await describeUncommitted($, root) }
    }

    const loaded = await openBranch($, root, request.base)
    if (typeof loaded === 'string') return { text: loaded }

    await $.ui.open(COMMIT_NOTES_PANE)

    const count = loaded.commits.length
    return {
      text: `${folderOf(loaded.root)} · ${loaded.branch} · ${count} commit${count === 1 ? '' : 's'} since ${loaded.base}`,
    }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    const branch = await read($, view)
    const hint = await read($, loadHint)
    if (lockup === undefined) lockup = await readAsset($, LOCKUP_FILE)
    if (loader === undefined) loader = await readAsset($, LOADER_FILE)
    if (loaderDone === undefined) loaderDone = await readAsset($, LOADER_DONE_FILE)

    const field = (label: string, value: string) => (
      <Box key={label} flexDirection="row" gap={1}>
        <Text dimColor>{label}</Text>
        <Text wrap="truncate-end">{value}</Text>
      </Box>
    )

    const header = (loaded: BranchView | null) =>
      ModHeader(
        ui,
        lockup,
        'Commit History Notes',
        loaded ? (
          <Box flexDirection="column">
            <Box flexDirection="row" gap={1}>
              <Text dimColor>Repository</Text>
              <Text bold>{folderOf(loaded.root)}</Text>
            </Box>
            {field('Branch', loaded.branch)}
            {field('Since', `${loaded.base} · ${loaded.commits.length} commit${loaded.commits.length === 1 ? '' : 's'}`)}
          </Box>
        ) : (
          <Box flexDirection="column" gap={1}>
            <Text dimColor>No repository open.</Text>
            <Button key="load-repo" label="Load repository" onPress={() => void loadDefaultRepo($)} />
            {hint ? <Text dimColor>{hint}</Text> : null}
          </Box>
        ),
      )

    if (!branch) {
      return header(null)
    }

    if (branch.commits.length === 0) {
      return (
        <Box flexDirection="column" gap={1}>
          {header(branch)}
          <Text dimColor>No commits on this branch yet.</Text>
        </Box>
      )
    }

    const chosenSha = (await read($, selected)) ?? branch.commits[0]!.sha
    const chosen = branch.commits.find(commit => commit.sha === chosenSha) ?? branch.commits[0]!
    const status = (await read($, statuses))[chosen.sha]
    const notes = await readCachedNotes($, chosen.sha)
    const options = branch.commits.map(commit => ({ value: commit.sha, label: labelOf(commit) }))

    const picker =
      'Select' in ui ? (
        <ui.Select
          key="commit"
          options={options}
          value={chosen.sha}
          onSelect={sha => void selectCommit($, branch.root, sha)}
        />
      ) : (
        <Text bold>{labelOf(chosen)}</Text>
      )

    const isShowingDone = status === 'done' && (await $.clock.now()) - (doneAt.get(chosen.sha) ?? 0) < LOADER_DONE_HOLD_MS

    const modelPicker =
      'Select' in ui ? (
        <ui.Select
          key="model"
          label="Model"
          options={MODEL_CHOICES.map(id => ({ value: id, label: modelLabel(id) }))}
          value={model}
          onSelect={id => void saveModelChoice($, id)}
        />
      ) : null

    const isWriting = status === 'reading' || status === 'writing'

    const body = isShowingDone ? (
      ModLoader(ui, loaderDone, STAGE_TEXT.done, true)
    ) : isWriting ? (
      ModLoader(ui, loader, status === 'writing' ? STAGE_TEXT.writing : STAGE_TEXT.reading)
    ) : notes ? (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
          <Text dimColor>{notes.model ? `Written by ${modelLabel(notes.model)}` : 'Written by an earlier version'}</Text>
          <Box flexDirection="row" alignItems="center" gap={1}>
            {modelPicker}
            <Button key="rewrite" label="Rewrite" onPress={() => void ensureNotes($, branch.root, chosen.sha, true)} />
          </Box>
        </Box>
        {'Markdown' in ui ? <ui.Markdown text={toMarkdown(notes.text)} /> : <Text>{notes.text}</Text>}
      </Box>
    ) : status === 'failed' ? (
      <Box flexDirection="column">
        <Text dimColor>Notes could not be written for this commit.</Text>
        <Button key="retry" onPress={() => void ensureNotes($, branch.root, chosen.sha)}>
          Retry
        </Button>
      </Box>
    ) : (
      ModLoader(ui, loader, status === 'writing' ? STAGE_TEXT.writing : STAGE_TEXT.reading)
    )

    const subject = splitSubject(chosen.subject)

    return (
      <Box flexDirection="column" gap={1}>
        {header(branch)}
        {picker}
        <Box flexDirection="column">
          <Text bold>{subject.title}</Text>
          <Text dimColor>{[subject.type, subject.scope, chosen.author].filter(Boolean).join(' · ')}</Text>
        </Box>
        {body}
      </Box>
    )
  })
}

function parseArgs(args: string) {
  const words = args.trim().split(/\s+/).filter(Boolean)
  let repo: string | null = null
  let base: string | null = null
  let isUncommitted = false

  for (let i = 0; i < words.length; i++) {
    const word = words[i]!
    if (word === '--base') {
      base = words[++i] ?? null
    } else if (word.toLowerCase() === 'uncommitted') {
      isUncommitted = true
    } else {
      repo = word
    }
  }

  return { repo, base, isUncommitted }
}

async function git($: EngineInterface, root: string, args: readonly string[]) {
  try {
    const ran = await $.process.run(['git', '-C', root, ...args], { timeoutMs: 20_000 })

    return ran.exitCode === 0 ? ran.stdout : null
  } catch {
    return null
  }
}

async function resolveRepo($: EngineInterface, repo: string | null) {
  const cwd = (await $.session.cwd()).replace(/\\/g, '/')
  const candidates = repo === null ? [cwd] : isAbsolute(repo) ? [repo] : [`${cwd}/${repo}`, repo]

  for (const candidate of candidates) {
    const root = (await git($, candidate, ['rev-parse', '--show-toplevel']))?.trim()
    if (root) return root
  }

  return null
}

async function resolveDefaultRepo($: EngineInterface) {
  const fromCwd = await resolveRepo($, null)
  if (fromCwd) return fromCwd

  const last = (await read($, view))?.root ?? (await $.store.get(LAST_REPO_KEY))

  return typeof last === 'string' && last ? resolveRepo($, last) : null
}

async function openBranch($: EngineInterface, root: string, requestedBase: string | null) {
  const loaded = await loadBranch($, root, requestedBase)
  if (typeof loaded === 'string') return loaded

  await update($, view, () => loaded)
  await update($, selected, () => loaded.commits[0]?.sha ?? null)
  await update($, loadHint, () => null)
  await $.store.set(LAST_REPO_KEY, loaded.root)
  if (loaded.commits[0]) void ensureNotes($, loaded.root, loaded.commits[0].sha)

  return loaded
}

async function loadDefaultRepo($: EngineInterface) {
  const root = await resolveDefaultRepo($)
  if (!root) {
    await update($, loadHint, () => `The session folder is not a git repository. Run /${COMMAND} with a repository, for example /${COMMAND} my-repo.`)
    return
  }

  const loaded = await openBranch($, root, null)
  if (typeof loaded === 'string') await update($, loadHint, () => loaded)
}

async function loadBranch($: EngineInterface, root: string, requestedBase: string | null): Promise<BranchView | string> {
  const branch = (await git($, root, ['rev-parse', '--abbrev-ref', 'HEAD']))?.trim()
  if (!branch) return `could not read the current branch of ${folderOf(root)}.`

  const base = requestedBase ?? (await findBase($, root, branch))
  if (!base) return `no base branch found for ${branch}. Name one, for example /${COMMAND} --base origin/develop.`

  const logged = await git($, root, [
    'log',
    '--no-merges',
    `-n${MAX_COMMITS}`,
    '--format=%H%x1f%h%x1f%an%x1f%s%x1f%b%x1e',
    `${base}..HEAD`,
  ])
  if (logged === null) return `could not list the commits of ${branch} since ${base}.`

  const commits = logged
    .split('\x1e')
    .map(record => record.replace(/^\s+/, ''))
    .filter(Boolean)
    .map(record => toCommitRow(record, branch))

  return { root, branch, base, commits }
}

async function findBase($: EngineInterface, root: string, branch: string) {
  let best: { ref: string; ahead: number } | null = null

  for (const ref of BASE_CANDIDATES) {
    if (ref === branch || ref === `origin/${branch}`) continue
    const counted = await git($, root, ['rev-list', '--count', `${ref}..HEAD`])
    if (counted === null) continue
    const ahead = Number(counted.trim())
    if (!best || ahead < best.ahead) best = { ref, ahead }
  }

  return best?.ref ?? null
}

function toCommitRow(record: string, branch: string): CommitRow {
  const [sha = '', shortSha = '', author = '', subject = '', body = ''] = record.split('\x1f')
  const ticket = TICKET.exec(subject)?.[1] ?? TICKET.exec(body)?.[1] ?? TICKET.exec(branch)?.[1] ?? null

  return { sha: sha.trim(), shortSha: shortSha.trim(), author: author.trim(), subject: subject.trim(), ticket }
}

async function selectCommit($: EngineInterface, root: string, sha: string) {
  await update($, selected, () => sha)
  await ensureNotes($, root, sha)
}

async function readAsset($: EngineInterface, file: string) {
  try {
    const text = await $.fs.read(`${$.plugin.root}/${file}`)

    return typeof text === 'string' && text.trim() ? text : null
  } catch {
    return null
  }
}

async function readCachedNotes($: EngineInterface, sha: string): Promise<SavedNotes | null> {
  const stored = await $.store.get(storeKey(sha))
  if (typeof stored === 'string') return stored.trim() ? { text: stored, model: null } : null
  if (stored && typeof stored === 'object' && typeof (stored as SavedNotes).text === 'string') {
    const saved = stored as SavedNotes
    return { text: saved.text, model: typeof saved.model === 'string' ? saved.model : null }
  }

  return null
}

async function saveModelChoice($: EngineInterface, id: string) {
  const row = (await $.config.list()).find(candidate => candidate.key.endsWith('.commitNotesModel'))
  if (!row) {
    $.ui.log(`${$.plugin.name}: the commitNotesModel setting was not found; the model stays ${modelLabel(model)}.`)
    return
  }

  try {
    const result = await $.config.set({ key: row.key, value: id })
    if (result.deny) {
      $.ui.log(`${$.plugin.name}: the model was not changed: ${result.deny}`)
      return
    }
    model = id
  } catch (error) {
    $.ui.log(`${$.plugin.name}: the model was not changed: ${String(error)}`)
  }
}

async function ensureNotes($: EngineInterface, root: string, sha: string, isRewrite = false) {
  if (inFlight.has(sha) || (!isRewrite && (await readCachedNotes($, sha)))) return
  inFlight.add(sha)

  try {
    await setStatus($, sha, 'reading')
    const notes = await writeCommitNotes($, root, sha)
    if (notes) {
      const saved: SavedNotes = { text: notes, model }
      await $.store.set(storeKey(sha), saved)
      doneAt.set(sha, await $.clock.now())
      await setStatus($, sha, 'done')
      $.clock.after(LOADER_DONE_HOLD_MS, () => void setStatus($, sha, null))
    } else {
      await setStatus($, sha, 'failed')
    }
  } finally {
    inFlight.delete(sha)
  }
}

async function setStatus($: EngineInterface, sha: string, status: NoteStatus | null) {
  await update($, statuses, all => {
    const { [sha]: _, ...rest } = all
    return status ? { ...rest, [sha]: status } : rest
  })
}

async function writeCommitNotes($: EngineInterface, root: string, sha: string) {
  const changed = await git($, root, ['diff-tree', '--no-commit-id', '--name-only', '-r', '--root', sha])
  if (changed === null) return null

  const diff = await buildDiff(
    $,
    root,
    ['show', '--format=', '-U3', '-w', '--no-color', '--no-ext-diff', sha],
    splitLines(changed),
  )

  if (!diff.trim()) return 'No reviewable changes (only generated, lock or binary files).'

  await setStatus($, sha, 'writing')

  return summariseDiff($, diff)
}

async function buildDiff($: EngineInterface, root: string, diffArgs: readonly string[], files: readonly string[]) {
  const kept = files.filter(file => !SKIPPED.some(pattern => pattern.test(file)))
  const groups = [
    kept.filter(file => !PROJECT_FILE.test(file) && !TEST_FILE.test(file)),
    kept.filter(file => !PROJECT_FILE.test(file) && TEST_FILE.test(file)),
    kept.filter(file => PROJECT_FILE.test(file)),
  ]

  let diff = ''
  for (const group of groups) {
    if (group.length === 0 || diff.length >= MAX_DIFF_CHARS) continue
    diff += (await git($, root, [...diffArgs, '--', ...group])) ?? ''
  }

  return diff.length > MAX_DIFF_CHARS ? `${diff.slice(0, MAX_DIFF_CHARS)}\n[diff truncated]\n` : diff
}

async function summariseDiff($: EngineInterface, diff: string) {
  const reply = await $.model.complete({
    model,
    system: SYSTEM,
    prompt: diff,
    maxTokens: 4000,
    effort: 'low',
    timeoutMs: 180_000,
  })

  return reply.isAnswered && reply.text.trim() ? reply.text.trim() : null
}

async function describeUncommitted($: EngineInterface, root: string) {
  const changed = splitLines((await git($, root, ['diff', 'HEAD', '--name-only'])) ?? '')
  const untracked = splitLines((await git($, root, ['ls-files', '--others', '--exclude-standard'])) ?? '')
  if (changed.length === 0 && untracked.length === 0) return `${folderOf(root)}: no uncommitted changes.`

  let diff = await buildDiff($, root, ['diff', 'HEAD', '-U3', '-w', '--no-color', '--no-ext-diff'], changed)
  if (untracked.length > 0) diff += `\nNew untracked files:\n${untracked.join('\n')}\n`

  const notes = await summariseDiff($, diff)

  return `Uncommitted · ${folderOf(root)}\n${notes ?? 'Notes could not be written.'}`
}

function splitSubject(subject: string) {
  const conventional = /^(\w+)(?:\(([^)]+)\))?!?:\s*(.*)$/.exec(subject)
  const type = conventional?.[1] ?? null
  const scope = conventional?.[2] ?? null
  const rest = (conventional?.[3] ?? subject).replace(/^[A-Z][A-Z0-9]{1,9}-\d+\s*[:\-–]?\s*/, '').trim()
  const title = rest ? rest[0]!.toUpperCase() + rest.slice(1) : subject

  return { type, scope, title }
}

function modelLabel(id: string) {
  const match = /^claude-([a-z]+)-(\d+)(?:-(\d+))?/.exec(id)
  if (!match) return id
  const [, family = '', major = '', minor] = match

  return `${family[0]!.toUpperCase()}${family.slice(1)} ${minor ? `${major}.${minor}` : major}`
}

function labelOf(commit: CommitRow) {
  return [commit.ticket, commit.shortSha, commit.author].filter(Boolean).join(' · ')
}

function toMarkdown(notes: string) {
  return splitLines(notes)
    .map(line => {
      const trimmed = line.trim()
      const bullet = /^[•\-*]\s*(.*)$/.exec(trimmed)

      return bullet ? `- ${bullet[1]}` : `\n**${trimmed}**`
    })
    .join('\n')
    .trim()
}

function storeKey(sha: string) {
  return `commit-notes:${sha}`
}

function splitLines(text: string) {
  return text
    .split('\n')
    .map(line => line.replace(/\r$/, ''))
    .filter(line => line.trim() !== '')
}

function isAbsolute(path: string) {
  return /^([a-zA-Z]:)?[\\/]/.test(path)
}

function folderOf(root: string) {
  return root.replace(/\\/g, '/').split('/').filter(Boolean).pop() ?? root
}
