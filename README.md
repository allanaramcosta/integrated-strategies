# Integrated Strategies (IS)

This plugin is inspired by [pstack](https://github.com/cursor/plugins/blob/main/pstack) that is meticulously designed with how I work.  
This plugin's name is inspired by the roguelike game mode from Arknights of the same name.  

The goal is to have answers for...
1. Guiding AI to write high quality code.
2. Prevent and mitigate AI slop.
3. Verifiable results, no assumptions, and avoid hallucinations.  
...and to continuously refine.

## What's inside

| Piece | Kind | What it does |
| --- | --- | --- |
| `/integrated-strategies:is-run` | Command file answered by a mod, opt-in | Starts an Integrated Strategies run: the developer rules, the working rules, a title for the conversation by kind of work, and routing to the skills below |
| `/is-mods` | Mod, on demand | Lists the IS mods that have a pane and opens one |
| `/is-view-commit-notes` | Mod, on demand | Glanceable notes for each commit of a branch, in a pane with a commit picker |
| `explain-how` | Skill | Explains how code works, using parallel explorers for bigger questions |
| `draw-flow-chart` | Skill | Draws a flow chart where each block opens its code with file and line numbers; in a plan, shows where the planned change fits and which commit it belongs to |
| `check-code-quality` | Skill | Checks a change in two parts: measurements (tool output) and code smells (judged against a fixed catalogue) |
| `review-pull-request` | Skill | Reviews someone else's pull request and drafts comments to post: by priority, with file and line, Conventional Comments labels, proof for blocking findings, and re-reviews after updates |
| `resolve-review-comments` | Skill | Works through review comments on your own pull request as atomic commits: sorts each comment into fix, answer or push back, one commit per group of related fixes, replies drafted for every thread |
| `run-retrospective` | Skill | Finds work you keep repeating across conversations (the current one by default, or ones you name) and says whether each theme should become a skill, rule, memory or hook |
| `unslop` | Skill | Removes AI tells from writing |

## Conventions

- A command a mod registers starts with `is-`, and its description starts with `Integrated Strategies (IS):`. Claude Code puts the plugin name in front of a plugin's skills (`/integrated-strategies:explain-how`), but not in front of a mod's commands, so the prefix and the label show who owns it.
- A skill's name is verb–noun in kebab case, so it reads as an instruction: `explain-how`, `check-code-quality`.
- Every mod pane opens with the same header: the IS logo (`assets/is-lockup-neutral.svg`) centred at the top, then the mod's title in bold, from `ModHeader` in `hooks/mod-frame.tsx`. A mod that makes the person wait shows the Inner Trace loader with its current step in caps under it, from `ModLoader` in the same file. When the wait ends it swaps in the end state (`assets/is-loader-done.svg`, a checkmark drawn in the same diamond) with a caps line such as NOTES READY, holds it for `LOADER_DONE_HOLD_MS` (1.5 s), then hides it and shows the result.
- A mod's pane title is the mod's name, for example `Commit History Notes` (the hub is `IS MODS`).

## /integrated-strategies:is-run

IS does nothing to a conversation until you run `/integrated-strategies:is-run`. Installing the plugin only adds one reminder: a band above the prompt. It shows the IS emblem (`assets/is-emblem-trail-neutral.svg`, dark grey in light mode and light grey in dark mode, on surfaces that draw SVG) and says whether IS is running, with ⚠️ while it is not. It stays visible. During a run it also has a **MODS** button that opens the IS mods pane.

Starting a run:

```
/integrated-strategies:is-run [task]
```

- The command adds one hidden note to the conversation holding `rules/devrules.md` and `rules/working-rules.md`.
- With a task after the command (`/integrated-strategies:is-run plan the ticket`), Claude starts on it right away under the rules. Without one, it replies "IS run started" and waits for your next message.
- Running it again, or reopening a conversation that already holds the note, does not add the rules twice. A task given then is still handed on.
- When the conversation is compacted during a run, the note is added back after the summary, so the rules stay word for word and the band still shows the run after the conversation restarts.
- It is a command file (`commands/is-run.md`), so it is listed before the conversation starts and works as the very first message. Only you can start it: Claude cannot invoke it. The mod answers it; if the mod is not loaded, the file's own text asks Claude to read and follow the two rules files.

Edit the rules in `rules/devrules.md` and `rules/working-rules.md`. Where they conflict, the developer rules win.

## /is-mods

Opens the "IS MODS" pane: the IS logo and a "Mods" title, then one row per IS mod that has a pane, each with an **Open** button. The band's **MODS** button opens the same pane during a run; `/is-mods` is the fallback when no run is active. A new mod with a pane adds itself to `IS_MODS` in `hooks/commands.ts`.

## /is-view-commit-notes

```
/is-view-commit-notes [repo] [--base <ref>]
/is-view-commit-notes [repo] uncommitted
```

- The pane opens with the Integrated Strategies logo (`assets/is-lockup-neutral.svg`), centred and 64 px tall, then a "Commit History Notes" title. The pane itself is titled "Commit History Notes". The logo is dark grey in light mode and light grey in dark mode. Both only show on surfaces that draw SVG.
- Under the title, the pane names the **Repository**, the **Branch**, and what it is compared **Since** (base branch and commit count).
- With no repository name, the command uses the session's folder; if that is not a git repository, it reopens the repository you opened last, in this or an earlier conversation. Opened from `/is-mods` with nothing loaded, the pane offers **Load repository**, which does the same.
- Lists the commits on the branch checked out in that repository, since it split off its base branch (`origin/develop`, `origin/main` or `origin/master`, whichever is closest), newest first, labelled `TICKET · commit · author`.
- Notes are written for the commit you pick, then kept by commit ID, so each commit is summarised once across all conversations. While they are being written, the Inner Trace loader (`assets/is-loader-trace-inner.svg`) shows centred with the current step under it: READING DIFF while git builds the diff, then WRITING NOTES while the model writes. When the notes are done, the checkmark end state shows with NOTES READY for 1.5 seconds before the notes appear.
- `uncommitted` summarises staged, unstaged and untracked changes once.
- Above the notes, a row says which model wrote them ("Written by Opus 5.5"), with a **Model** picker and a **Rewrite** button. The picker saves the plugin's `commitNotesModel` setting (default `claude-opus-5-5`), so the choice applies in every conversation to notes written after it. **Rewrite** writes the selected commit's notes again with the current model and replaces the saved ones. Notes saved before the model was recorded say "Written by an earlier version".

## Install

```
claude plugin marketplace add allanaramcosta/integrated-strategies
claude plugin install integrated-strategies@allan-aram-costa
```

To try a local clone instead, pass its folder to `claude plugin marketplace add`.

## Credits

The `explain-how` skill (originally `how`) and its prompts are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, via the [Claude Code port](https://github.com/michael-denyer/pstack-claude) by Michael Denyer, both MIT licensed. The `unslop` skill is copied unchanged from the same port. Their license notice is in [LICENSE](LICENSE).

The code smell concepts in the `check-code-quality` skill come from Martin Fowler's *Refactoring* (with Kent Beck) and from [refactoring.guru](https://refactoring.guru/refactoring/smells). The catalogue's descriptions are written in its own words.

## License

MIT. See [LICENSE](LICENSE).
