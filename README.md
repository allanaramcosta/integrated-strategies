# Integrated Strategies (IS)

This plugin is inspired by [pstack](https://github.com/cursor/plugins/blob/main/pstack) that is meticulously designed with how I work.  
This plugin's name is inspired by the roguelike game mode from Arknights of the same name.  

The goal is to have answers for...
1. Guiding AI to write high quality code.
2. Prevent and mitigate AI slop.
3. Verifiable results, no assumptions, and avoid hallucinations.  
...and to continuously refine.

## Install

```
claude plugin marketplace add allanaramcosta/integrated-strategies
claude plugin install integrated-strategies@allanaramcosta
```

To try a local clone instead, pass its folder to `claude plugin marketplace add`.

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

## /integrated-strategies:is-run

IS does nothing to a conversation until you run `/integrated-strategies:is-run`. Until then, a band above the prompt says IS is not running. During a run, the band has a **MODS** button that opens the IS mods pane.

```
/integrated-strategies:is-run [task]
```

- The run loads the developer rules (`rules/devrules.md`) and the working rules (`rules/working-rules.md`) into the conversation. Where they conflict, the developer rules win.
- With a task after the command (`/integrated-strategies:is-run plan the ticket`), Claude starts on it right away under the rules. Without one, it replies "IS run started" and waits for your next message.
- Only you can start a run. Claude cannot invoke the command.

Edit the two rules files to change how IS works.

## /is-mods

Opens the IS mods pane, with an **Open** button for each IS mod that has a pane. During a run, the band's **MODS** button opens the same pane.

## /is-view-commit-notes

```
/is-view-commit-notes [repo] [--base <ref>]
/is-view-commit-notes [repo] uncommitted
```

- Lists the commits on the checked-out branch since it split off its base branch (`origin/develop`, `origin/main` or `origin/master`, whichever is closest), newest first, labelled `TICKET · commit · author`.
- With no repository name, it uses the session's folder, or the repository you opened last if that folder is not a git repository.
- Pick a commit to get its notes. Notes are saved by commit ID, so each commit is summarised once across all conversations.
- `uncommitted` summarises staged, unstaged and untracked changes.
- The **Model** picker sets which model writes the notes (the `commitNotesModel` setting, default `claude-opus-5-5`). **Rewrite** writes the selected commit's notes again with the current model.

## Credits

The `explain-how` skill (originally `how`) and its prompts are adapted from [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan, via the [Claude Code port](https://github.com/michael-denyer/pstack-claude) by Michael Denyer, both MIT licensed. The `unslop` skill is copied unchanged from the same port. Their license notice is in [LICENSE](LICENSE).

The code smell concepts in the `check-code-quality` skill come from Martin Fowler's *Refactoring* (with Kent Beck) and from [refactoring.guru](https://refactoring.guru/refactoring/smells). The catalogue's descriptions are written in its own words.

## License

MIT. See [LICENSE](LICENSE).
