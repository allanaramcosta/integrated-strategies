import type { CommandSpec } from 'claude-code'

export const IS_RUN_COMMAND_NAME = 'integrated-strategies:is-run'

export const COMMIT_NOTES_COMMAND: CommandSpec = {
  name: 'is-view-commit-notes',
  description: 'Integrated Strategies (IS): notes for each commit of a branch',
  argumentHint: '[repo] [uncommitted] [--base <ref>]',
}

export const MODS_COMMAND: CommandSpec = {
  name: 'is-mods',
  description: 'Integrated Strategies (IS): list the IS mods and open one',
}

export const MODS_PANE = { id: 'is-mods', title: 'IS MODS' }

export const COMMIT_NOTES_PANE = { id: 'commit-notes', title: 'Commit History Notes' }

export const IS_MODS = [
  {
    key: 'commit-history-notes',
    title: 'Commit History Notes',
    description: 'Glanceable notes for each commit of a branch.',
    pane: COMMIT_NOTES_PANE,
  },
]

export const MOD_COMMANDS = [COMMIT_NOTES_COMMAND, MODS_COMMAND]
