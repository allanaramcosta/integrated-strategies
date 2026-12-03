export type CommitRow = {
  sha: string
  shortSha: string
  author: string
  subject: string
  ticket: string | null
}

export type BranchView = {
  root: string
  branch: string
  base: string
  commits: CommitRow[]
}

export type SavedNotes = {
  text: string
  model: string | null
}

export type NoteStatus = 'reading' | 'writing' | 'done' | 'failed'

declare module 'claude-code' {
  interface PluginState {
    'integrated-strategies': {
      commitNotesView: Shaped<BranchView | null>
      commitNotesSelected: string | null
      commitNotesStatuses: Shaped<Record<string, NoteStatus>>
      commitNotesHint: string | null
      isRunActive: boolean
    }
  }
}
