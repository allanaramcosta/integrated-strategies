import type { EngineInterface, On } from 'claude-code'

import { IS_MODS, MODS_COMMAND, MODS_PANE } from './commands'
import { LOCKUP_FILE } from './devrules'
import { ModHeader } from './mod-frame'

let lockup: string | null | undefined

export function registerMods(on: On) {
  on('command.run', { command: MODS_COMMAND.name }, async $ => {
    await $.ui.open(MODS_PANE)

    return { text: 'IS mods pane opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: MODS_PANE.id }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Button, Text } = ui
    if (lockup === undefined) lockup = await readAsset($, LOCKUP_FILE)

    return (
      <Box flexDirection="column" gap={1}>
        {ModHeader(ui, lockup, 'Mods')}
        {IS_MODS.map(mod => (
          <Box key={mod.key} flexDirection="row" alignItems="center" justifyContent="space-between" gap={1}>
            <Box flexDirection="column">
              <Text>{mod.title}</Text>
              <Text dimColor>{mod.description}</Text>
            </Box>
            <Button key={`open-${mod.key}`} label="Open" onPress={() => void $.ui.open(mod.pane)} />
          </Box>
        ))}
      </Box>
    )
  })
}

async function readAsset($: EngineInterface, file: string) {
  try {
    const text = await $.fs.read(`${$.plugin.root}/${file}`)

    return typeof text === 'string' && text.trim() ? text : null
  } catch {
    return null
  }
}
