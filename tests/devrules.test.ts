import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const DEV_RULES = '# Developer Principles\n\n- Never create commits.\n'
const WORKING_RULES = '## Working rules\n\nLabel the evidence for every claim.\n'

function fakeEngine(on: On, files: { devRules: string | null; workingRules: string | null }, history: unknown[] = []) {
  const seen = { statuses: [] as (string | undefined)[] }

  on('fs.read', (_, e) => {
    const path = String((e as { path?: string }).path)
    const text = /devrules\.md$/.test(path) ? files.devRules : /working-rules\.md$/.test(path) ? files.workingRules : null
    if (text === null) throw new Error('ENOENT')
    return { value: text }
  })
  on('session.messages', () => ({ value: history }))
  on('ui.status', (_, e) => {
    seen.statuses.push((e as { text?: string }).text)
    return { value: undefined }
  })
  on('ui.log', () => ({ value: undefined }))

  return seen
}

test('/is-run puts the developer rules and working rules in the conversation', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })

  const ran = await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  expect(ran.text).toBe(
    'IS run started: the developer rules and working rules apply for the rest of this conversation. Send your task as the next message, or next time put it after the command.',
  )
  const note = ran.context?.[0] ?? ''
  expect(note.startsWith('<!-- integrated-strategies:is-run -->')).toBe(true)
  expect(note).toContain('- Never create commits.')
  expect(note).toContain('Label the evidence for every claim.')
  expect(note.indexOf('Never create commits')).toBeLessThan(note.indexOf('Label the evidence'))
})

test('a second /is-run does not add the rules again', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })

  await $.command.run({ command: 'integrated-strategies:is-run', args: '' })
  const again = await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  expect(again.text).toBe('The IS run is already active.')
  expect(again.context ?? []).toEqual([])
})

test('a conversation that already holds the run note counts as running', async ($, on) => {
  const history = [{ role: 'user', content: [{ type: 'text', text: '<!-- integrated-strategies:is-run -->\n\n# Integrated Strategies (IS) run' }] }]
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES }, history)

  const ran = await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  expect(ran.text).toBe('The IS run is already active.')
})

const COMMAND_ONLY_RUN = [
  '<command-message>integrated-strategies:is-run</command-message>\n<command-name>/integrated-strategies:is-run</command-name>\n<command-args>plan the ticket</command-args>',
  '<!-- integrated-strategies:is-run -->\n\nStart an Integrated Strategies (IS) run.\n\nTask: plan the ticket',
]

test('a run started with a task counts as running when only the command text reached the conversation', async ($, on) => {
  const history = [{ role: 'user', content: COMMAND_ONLY_RUN.map(text => ({ type: 'text', text })) }]
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES }, history)

  const ran = await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  expect(ran.text).toBe('The IS run is already active.')
})

test('a compaction after a run started with a task puts the rules back', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  on('session.compact', () => ({ messages: [{ role: 'user', text: 'Summary of the conversation', toolUses: [] }] }))

  const compacted = await $.session.compact({ trigger: 'auto', messages: [{ role: 'user', text: COMMAND_ONLY_RUN.join('\n'), toolUses: [] }] })

  const texts = (compacted.messages ?? []).map(message => message.text)
  expect(texts[1]?.startsWith('<!-- integrated-strategies:is-run -->')).toBe(true)
  expect(texts[1]).toContain('- Never create commits.')
})

test('a message that only mentions the marker mid-line does not count as a run', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  on('session.compact', () => ({ messages: [{ role: 'user', text: 'Summary of the conversation', toolUses: [] }] }))

  const mention = 'the note starts with <!-- integrated-strategies:is-run --> on its first line'
  const compacted = await $.session.compact({ trigger: 'auto', messages: [{ role: 'user', text: mention, toolUses: [] }] })

  expect((compacted.messages ?? []).map(message => message.text)).toEqual(['Summary of the conversation'])
})

test('/is-run with a task hands the task on and puts the rules in the conversation', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  const handed: string[] = []
  on('command.run', (_, e) => {
    handed.push(e.args)
    return {}
  })

  const ran = await $.command.run({ command: 'integrated-strategies:is-run', args: 'plan the ticket' })

  expect(handed).toEqual(['plan the ticket'])
  expect(ran.text).toBeUndefined()
  expect(ran.context?.[0]?.startsWith('<!-- integrated-strategies:is-run -->')).toBe(true)
})

test('/is-run with a task during an active run hands the task on without the rules again', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  const handed: string[] = []
  on('command.run', (_, e) => {
    handed.push(e.args)
    return {}
  })

  await $.command.run({ command: 'integrated-strategies:is-run', args: '' })
  const again = await $.command.run({ command: 'integrated-strategies:is-run', args: 'plan the ticket' })

  expect(handed).toEqual(['plan the ticket'])
  expect(again.context ?? []).toEqual([])
})

test('a compaction during a run keeps the rules in the conversation', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  on('session.compact', () => ({ messages: [{ role: 'user', text: 'Summary of the conversation', toolUses: [] }] }))

  await $.command.run({ command: 'integrated-strategies:is-run', args: '' })
  const compacted = await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'plan the ticket', toolUses: [] }] })

  const texts = (compacted.messages ?? []).map(message => message.text)
  expect(texts[0]).toBe('Summary of the conversation')
  expect(texts[1]?.startsWith('<!-- integrated-strategies:is-run -->')).toBe(true)
  expect(texts[1]).toContain('- Never create commits.')
})

test('a compaction outside a run adds nothing', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  on('session.compact', () => ({ messages: [{ role: 'user', text: 'Summary of the conversation', toolUses: [] }] }))

  const compacted = await $.session.compact({ trigger: 'manual', messages: [{ role: 'user', text: 'plan the ticket', toolUses: [] }] })

  expect((compacted.messages ?? []).map(message => message.text)).toEqual(['Summary of the conversation'])
})

test('a missing rules file stops the run from starting', async ($, on) => {
  fakeEngine(on, { devRules: DEV_RULES, workingRules: null })

  const ran = await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  expect(ran.text).toBe('The IS run did not start: rules/devrules.md or rules/working-rules.md could not be read.')
  expect(ran.context ?? []).toEqual([])
})

test('IS shows no status line, and clears one left by an earlier version', async ($, on) => {
  const seen = fakeEngine(on, { devRules: DEV_RULES, workingRules: WORKING_RULES })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: 'C:/work', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  expect(seen.statuses).toEqual([undefined])
})
