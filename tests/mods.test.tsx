import { expect, test } from 'claude-code/testing'

const HUB = {
  plugin: 'integrated-strategies',
  component: 'Pane',
  requestId: 'is-mods',
  props: {
    title: 'IS MODS',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 30 },
    view: {},
  },
} as const

const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" /></svg>'

test('/is-mods opens the hub pane', async ($, on) => {
  const opened: { id: string; title?: string }[] = []
  on('ui.open', (_, e) => {
    opened.push({ id: e.id, title: e.title })
    return { value: { isPlaced: true } }
  })

  const ran = await $.command.run({ command: 'is-mods', args: '' })

  expect(ran.text).toBe('IS mods pane opened.')
  expect(opened).toEqual([{ id: 'is-mods', title: 'IS MODS' }])
})

test('the hub lists Commit History Notes and opens it', async ($, on) => {
  const opened: string[] = []
  on('ui.open', (_, e) => {
    opened.push(e.id)
    return { value: { isPlaced: true } }
  })

  on('fs.read', () => ({ value: LOGO }))

  const ui = await $.ui.mount({ ...HUB, surface: 'desktop' })
  expect((await ui.find({ type: 'Svg' }))?.props.alt).toBe('Integrated Strategies')
  expect((await ui.find({ type: 'Text', text: 'Mods' }))?.props.bold).toBe(true)
  expect(await ui.find({ type: 'Text', text: 'Commit History Notes' })).toBeDefined()
  expect((await ui.find({ key: 'open-commit-history-notes' }))?.props.label).toBe('Open')

  await ui.press({ key: 'open-commit-history-notes' })
  await ui.unmount()

  expect(opened).toEqual(['commit-notes'])
})
