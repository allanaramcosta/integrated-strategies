import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'integrated-strategies',
  component: 'AbovePrompt',
  requestId: 'above-prompt',
  props: { hasSurvey: false, isWorking: false, maxRows: 5, bodyColumns: 100 },
} as const

const NOT_RUNNING = '⚠️ Integrated Strategies (IS) is installed but not running. Run /integrated-strategies:is-run to start a run.'
const RUNNING = 'Integrated Strategies (IS) run is active: the developer rules and working rules apply.'
const EMBLEM = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" /></svg>'

test('the band shows the emblem and says whether a run is active', async ($, on) => {
  on('fs.read', (_, e) => ({ value: /\.svg$/.test(String((e as { path?: string }).path)) ? EMBLEM : '# rules' }))
  on('session.messages', () => ({ value: [] }))
  on('ui.status', () => ({ value: undefined }))

  const before = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await before.find({ type: 'Text' }))?.text?.trim()).toBe(NOT_RUNNING)
  const emblem = await before.find({ type: 'Svg' })
  expect(emblem?.props.source).toBe(EMBLEM)
  expect(emblem?.props.alt).toBe('IS emblem')
  await before.unmount()

  await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  const after = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await after.find({ type: 'Text' }))?.text?.trim()).toBe(RUNNING)
  await after.unmount()
})

test('the band has no close button, and shows MODS only during a run', async ($, on) => {
  const opened: string[] = []
  on('fs.read', () => ({ value: '# rules' }))
  on('session.messages', () => ({ value: [] }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })

  const before = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await before.find({ type: 'Button' })).toBeUndefined()
  await before.unmount()

  await $.command.run({ command: 'integrated-strategies:is-run', args: '' })

  const after = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await after.find({ key: 'is-mods' }))?.props.label).toBe('MODS')
  await after.press({ key: 'is-mods' })
  expect(opened).toEqual(['is-mods'])
  await after.unmount()
})
