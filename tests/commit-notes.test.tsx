import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const PANE = {
  plugin: 'integrated-strategies',
  component: 'Pane',
  requestId: 'commit-notes',
  props: {
    title: 'Commit History Notes',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const CWD = 'C:/work'
const ROOT = 'C:/work/my-repo'
const BRANCH = 'feat/ABC-123-thing'

const LOG = [
  ['c3', 'fix: ABC-123 second', 'alex'],
  ['c2', 'feat: ABC-124 other ticket', 'sam'],
  ['c1', 'chore: tidy up', 'alex'],
]
  .map(([sha, subject, author]) => `${sha}full\x1f${sha}\x1f${author}\x1f${subject}\x1f\x1e\n`)
  .join('')

function answerGit(argv: readonly string[]) {
  const [, , where, ...args] = argv
  const out = (stdout: string, exitCode = 0) => ({
    value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
  })

  if (args[0] === 'rev-parse' && args[1] === '--show-toplevel') return where === ROOT ? out(`${ROOT}\n`) : out('', 128)
  if (args[0] === 'rev-parse' && args[1] === '--abbrev-ref') return out(`${BRANCH}\n`)
  if (args[0] === 'rev-list' && args[2] === 'origin/develop..HEAD') return out('3\n')
  if (args[0] === 'rev-list' && args[2] === 'origin/main..HEAD') return out('40\n')
  if (args[0] === 'rev-list') return out('', 128)
  if (args[0] === 'log' && args.at(-1) === 'origin/develop..HEAD') return out(LOG)
  if (args[0] === 'diff-tree') return out('src/Service.Tests/ServiceTests.cs\nsrc/Service.cs\n')
  if (args[0] === 'show') return out(`diff --git a/${args.at(-1)} b/${args.at(-1)}\n+changed\n`)

  return out('', 1)
}

const EMBLEM = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" /></svg>'
const LOADER = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" /></svg>'
const DONE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M2 5 L4 7 L8 3" /></svg>'

function fakeEngine(
  on: On,
  stored: Record<string, unknown> = {},
  modelGate: Promise<void> = Promise.resolve(),
  diffGate: Promise<void> = Promise.resolve(),
) {
  const calls = { models: [] as string[], prompts: [] as string[], clock: mock.clock(on) }

  mock.store(on, stored)
  on('command.register', () => ({ value: { command: 'is-view-commit-notes' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.cwd', () => ({ value: CWD }))
  on('fs.read', (_, e) => {
    const path = String((e as { path?: string }).path)
    return { value: /loader-done/.test(path) ? DONE : /loader/.test(path) ? LOADER : EMBLEM }
  })
  on('process.run', async (_, e) => {
    if (e.argv[3] === 'show' && e.argv[4] !== '-s') await diffGate
    return answerGit(e.argv)
  })
  on('model.complete', async (_, e) => {
    calls.models.push(e.model)
    calls.prompts.push(e.prompt)
    await modelGate
    return {
      value: {
        isAnswered: true,
        text: 'Service.cs\n • Run: now retries 3 → 5',
        usage: { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
      },
    }
  })

  return calls
}

async function settle(until: () => boolean) {
  for (let i = 0; i < 400 && !until(); i++) {
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

async function flush() {
  for (let i = 0; i < 20; i++) {
    await new Promise(resolve => setTimeout(resolve, 5))
  }
}

test('lists the branch commits newest first with ticket, commit and author', async ($, on) => {
  const calls = fakeEngine(on)

  const ran = await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  expect(ran.text).toBe('my-repo · feat/ABC-123-thing · 3 commits since origin/develop')

  await settle(() => calls.models.length >= 1)
  expect(calls.models).toEqual(['claude-opus-5-5'])
  expect(calls.prompts[0]!.indexOf('src/Service.cs')).toBeLessThan(calls.prompts[0]!.indexOf('ServiceTests.cs'))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const lockup = await ui.find({ type: 'Svg' })
  expect(lockup?.props.source).toBe(EMBLEM)
  expect([lockup?.props.width, lockup?.props.height]).toEqual([218, 64])
  expect(lockup?.props.alt).toBe('Integrated Strategies')
  expect((await ui.find({ type: 'Text', text: 'Repository' }))?.props.dimColor).toBe(true)
  expect((await ui.find({ type: 'Text', text: 'my-repo' }))?.props.bold).toBe(true)
  expect(await ui.find({ type: 'Text', text: 'feat/ABC-123-thing' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'origin/develop · 3 commits' })).toBeDefined()
  const options = (await ui.find({ key: 'commit' }))?.props.options as { label: string }[]
  expect(options.map(o => o.label)).toEqual([
    'ABC-123 · c3 · alex',
    'ABC-124 · c2 · sam',
    'ABC-123 · c1 · alex',
  ])
  await flush()
  await calls.clock.advance(1500)
  await flush()
  expect((await ui.find({ type: 'Text', text: 'Commit History Notes' }))?.props.bold).toBe(true)
  expect((await ui.find({ type: 'Text', text: 'Second' }))?.props.bold).toBe(true)
  expect(await ui.find({ type: 'Text', text: 'fix · alex' })).toBeDefined()
  expect((await ui.find({ type: 'Markdown' }))?.text).toBe('**Service.cs**\n- Run: now retries 3 → 5')
  await ui.unmount()
})

test('while the diff is read the pane shows the loader with READING DIFF', async ($, on) => {
  let release = () => {}
  fakeEngine(on, {}, Promise.resolve(), new Promise<void>(resolve => (release = resolve)))

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await flush()

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'READING DIFF' })).toBeDefined()
  await ui.unmount()

  release()
  await flush()
})

test('while the model writes the pane shows the loader with WRITING NOTES', async ($, on) => {
  let release = () => {}
  const calls = fakeEngine(on, {}, new Promise<void>(resolve => (release = resolve)))

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await settle(() => calls.models.length >= 1)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const svgs = await ui.findAll({ type: 'Svg' })
  expect(svgs.map(svg => svg.props.source)).toEqual([EMBLEM, LOADER])
  expect([svgs[1]?.props.width, svgs[1]?.props.height]).toEqual([48, 48])
  expect(await ui.find({ type: 'Text', text: 'WRITING NOTES' })).toBeDefined()
  await ui.unmount()

  release()
  await flush()
})

test('finished notes show the end state for 1.5 seconds, then the notes', async ($, on) => {
  const calls = fakeEngine(on)

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await settle(() => calls.models.length >= 1)
  await flush()

  const during = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const done = (await during.findAll({ type: 'Svg' }))[1]
  expect([done?.props.source, done?.props.alt]).toEqual([DONE, 'Done'])
  expect(await during.find({ type: 'Text', text: 'NOTES READY' })).toBeDefined()
  expect(await during.find({ type: 'Markdown' })).toBeUndefined()
  await during.unmount()

  await calls.clock.advance(1500)
  await flush()

  const after = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await after.find({ type: 'Text', text: 'NOTES READY' })).toBeUndefined()
  expect((await after.find({ type: 'Markdown' }))?.text).toBe('**Service.cs**\n- Run: now retries 3 → 5')
  await after.unmount()
})

test('notes say which model wrote them, and Rewrite writes them again', async ($, on) => {
  const calls = fakeEngine(on)

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await settle(() => calls.models.length >= 1)
  await calls.clock.advance(1500)
  await flush()

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Written by Opus 5.5' })).toBeDefined()
  const picker = await ui.find({ key: 'model' })
  expect((picker?.props.options as { label: string }[]).map(o => o.label)).toEqual(['Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5'])

  await ui.press({ key: 'rewrite' })
  await settle(() => calls.models.length >= 2)
  expect(calls.models).toEqual(['claude-opus-5-5', 'claude-opus-5-5'])
  await ui.unmount()
})

test('picking a model saves it to the plugin setting', async ($, on) => {
  const calls = fakeEngine(on)
  const saved: { key: string; value: unknown }[] = []
  on('config.list', () => ({ value: [{ key: 'integrated-strategies.commitNotesModel' }] as never }))
  on('config.set', (_, e) => {
    saved.push({ key: e.key, value: e.value })
    return { value: e.value }
  })

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await settle(() => calls.models.length >= 1)
  await calls.clock.advance(1500)
  await flush()

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.select({ key: 'model', value: 'claude-sonnet-5-5' })
  await ui.unmount()

  expect(saved).toEqual([{ key: 'integrated-strategies.commitNotesModel', value: 'claude-sonnet-5-5' }])
})

test('notes saved before the model was recorded say so', async ($, on) => {
  fakeEngine(on, { 'commit-notes:c3full': 'Service.cs\n • Run: saved earlier' })

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await flush()

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'Written by an earlier version' })).toBeDefined()
  await ui.unmount()
})

test('notes are written once per commit and reused when it is picked again', async ($, on) => {
  const calls = fakeEngine(on)

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await settle(() => calls.models.length >= 1)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.select({ key: 'commit', value: 'c2full' })
  await settle(() => calls.models.length >= 2)
  await ui.select({ key: 'commit', value: 'c3full' })
  await flush()

  expect(calls.models.length).toBe(2)
  await ui.unmount()
})

test('notes saved by an earlier session are shown without a model call', async ($, on) => {
  const calls = fakeEngine(on, { 'commit-notes:c3full': 'Service.cs\n • Run: saved earlier' })

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  await flush()

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Markdown' }))?.text).toBe('**Service.cs**\n- Run: saved earlier')
  expect(calls.models.length).toBe(0)
  await ui.unmount()
})

test('a folder that is not a repository gets a hint', async ($, on) => {
  fakeEngine(on)

  const ran = await $.command.run({ command: 'is-view-commit-notes', args: '' })

  expect(ran.text).toBe(
    'C:/work is not a git repository. Name one, for example /is-view-commit-notes my-repo.',
  )
})

test('without a repository name it reopens the repository opened last', async ($, on) => {
  fakeEngine(on)

  await $.command.run({ command: 'is-view-commit-notes', args: 'my-repo' })
  const again = await $.command.run({ command: 'is-view-commit-notes', args: '' })

  expect(again.text).toBe('my-repo · feat/ABC-123-thing · 3 commits since origin/develop')
})

test('the empty pane loads the repository opened in an earlier conversation', async ($, on) => {
  const calls = fakeEngine(on, { 'commit-notes:last-repo': ROOT })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'No repository open.' })).toBeDefined()

  await ui.press({ key: 'load-repo' })
  await settle(() => calls.models.length >= 1)

  expect((await ui.find({ type: 'Text', text: 'my-repo' }))?.props.bold).toBe(true)
  await ui.unmount()
})

test('a refused registration is retried on the next turn', async ($, on) => {
  const attempts: string[] = []
  on('command.register', (_, e) => {
    attempts.push(e.name)
    if (attempts.length === 1) throw new Error('"/is-view-commit-notes" refused: registered already')
    return { value: { command: e.name } }
  })
  on('ui.log', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('ui.toast', () => ({ value: undefined }))
  on('session.messages', () => ({ value: [] }))

  await $.session.start({ cwd: CWD, surface: 'desktop', isInteractive: true })
  await $.turn.start({ turnId: 't1' } as never)
  await $.turn.start({ turnId: 't2' } as never)

  expect(attempts).toEqual(['is-view-commit-notes', 'is-mods', 'is-view-commit-notes'])
})

test('the pane says no repository is open before one is loaded', async $ => {
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: 'No repository open.' })).toBeDefined()
  expect((await ui.find({ key: 'load-repo' }))?.props.label).toBe('Load repository')
  await ui.unmount()
})
