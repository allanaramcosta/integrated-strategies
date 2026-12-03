import { atom, read, update } from 'claude-code'
import type { CommandSpec, EngineInterface, On, SessionMessage } from 'claude-code'

import { IS_RUN_COMMAND_NAME, MOD_COMMANDS, MODS_PANE } from './commands'
import { DEV_RULES_FILE, EMBLEM_FILE, WORKING_RULES_FILE } from './devrules'

const NOTE_MARKER = '<!-- integrated-strategies:is-run -->'
const NOT_RUNNING = `⚠️ Integrated Strategies (IS) is installed but not running. Run /${IS_RUN_COMMAND_NAME} to start a run.`
const RUNNING = 'Integrated Strategies (IS) run is active: the developer rules and working rules apply.'

const isActive = atom({ plugin: 'integrated-strategies', key: 'isRunActive' } as const, false)

const registered = new Set<string>()
let emblem: string | null | undefined

export function registerIsRun(on: On) {
  on('session.start', async ($, e, next) => {
    $.ui.status(undefined)
    await registerCommands($)
    if (await hasRunNote($)) await markRunning($)

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    await registerCommands($)

    return next(e)
  })

  on('command.run', { command: IS_RUN_COMMAND_NAME }, async ($, e, next) => {
    const hasTask = e.args.trim() !== ''

    if ((await read($, isActive)) || (await hasRunNote($))) {
      await markRunning($)
      return hasTask ? next(e) : { text: 'The IS run is already active.' }
    }

    const note = await composeRunNote($)
    if (!note) {
      return { text: `The IS run did not start: ${DEV_RULES_FILE} or ${WORKING_RULES_FILE} could not be read.` }
    }

    await markRunning($)

    if (!hasTask) {
      return {
        text: 'IS run started: the developer rules and working rules apply for the rest of this conversation. Send your task as the next message, or next time put it after the command.',
        context: [note],
      }
    }

    const ran = await next(e)

    return { ...ran, context: [note, ...(ran.context ?? [])] }
  })

  on('session.compact', async ($, e, next) => {
    const compacted = await next(e)
    if (e.agentId || !compacted.messages) return compacted

    const wasRunning = (await read($, isActive)) || e.messages.some(isRunNote)
    if (!wasRunning || compacted.messages.some(isRunNote)) return compacted

    const note = await composeRunNote($)
    if (!note) return compacted

    return { ...compacted, messages: [...compacted.messages, { role: 'user', text: note, toolUses: [] }] }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const ui = $.ui.resolve(e)
    const { Box, Button, Text } = ui
    if (emblem === undefined) emblem = await readPluginFile($, EMBLEM_FILE)
    const isRunning = await read($, isActive)

    return (
      <Box flexDirection="row" alignItems="center" gap={1}>
        {'Svg' in ui && emblem ? <ui.Svg source={emblem} alt="IS emblem" width={18} height={18} isInteractive /> : null}
        <Text dimColor>{isRunning ? RUNNING : NOT_RUNNING}</Text>
        {isRunning ? <Button key="is-mods" label="MODS" onPress={() => void $.ui.open(MODS_PANE)} /> : null}
      </Box>
    )
  })
}

async function markRunning($: EngineInterface) {
  await update($, isActive, () => true)
}

async function registerCommands($: EngineInterface) {
  for (const spec of MOD_COMMANDS) {
    await registerCommandOnce($, spec)
  }
}

async function registerCommandOnce($: EngineInterface, spec: CommandSpec) {
  if (registered.has(spec.name)) return

  try {
    await $.command.register(spec)
    registered.add(spec.name)
  } catch (error) {
    $.ui.log(`${$.plugin.name}: /${spec.name} is not available yet: ${String(error)}`)
  }
}

async function composeRunNote($: EngineInterface) {
  const devRules = await readPluginFile($, DEV_RULES_FILE)
  const workingRules = await readPluginFile($, WORKING_RULES_FILE)
  if (!devRules || !workingRules) return null

  return [
    NOTE_MARKER,
    '# Integrated Strategies (IS) run',
    'An Integrated Strategies run is active for the rest of this conversation. Follow the developer rules and the working rules below until the conversation ends. Where they conflict, the developer rules win.',
    devRules,
    workingRules,
  ].join('\n\n')
}

async function readPluginFile($: EngineInterface, file: string) {
  try {
    const text = await $.fs.read(`${$.plugin.root}/${file}`)

    return typeof text === 'string' && text.trim() ? text.trim() : null
  } catch {
    $.ui.log(`${$.plugin.name}: could not read ${file}.`)
    return null
  }
}

async function hasRunNote($: EngineInterface) {
  try {
    const messages = await $.session.messages({ as: 'api' })
    if ('deny' in messages) return false

    return messages.some(message => message.role === 'user' && textsOf(message.content).some(holdsRunMarker))
  } catch {
    return false
  }
}

function isRunNote(message: SessionMessage) {
  return message.role === 'user' && holdsRunMarker(message.text)
}

function holdsRunMarker(text: string) {
  return text.split('\n').some(line => line.trimStart().startsWith(NOTE_MARKER))
}

function textsOf(content: unknown): string[] {
  if (typeof content === 'string') return [content]
  if (!Array.isArray(content)) return []

  return content.flatMap(block =>
    block && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string' ? [block.text] : [],
  )
}
