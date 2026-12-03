import type { Register } from 'claude-code'

import { registerCommitNotes } from './commit-notes'
import { registerIsRun } from './is-run'
import { registerMods } from './mods'

export const register: Register = (on, options) => {
  registerIsRun(on)
  registerMods(on)
  registerCommitNotes(on, options)
}
