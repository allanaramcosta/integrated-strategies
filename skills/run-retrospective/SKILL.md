---
name: run-retrospective
description: "Looks back over conversations for work the person keeps repeating: the same kind of request, the same correction, the same chain of steps. For each recurring theme, it checks whether it is already covered and whether it should become a skill, a rule, a memory, a hook, or an extension of an existing skill, and proposes a name and description for any new skill. Runs on the current conversation by default; the person can name others instead: the last few conversations, conversations since a date, conversations about a topic, specific session ids, or another project's conversations. Use when asked for a retrospective, to look for recurring work or patterns, or whether something should be a skill."
---

# Run a retrospective

Find what the person keeps doing across one or more conversations, and say what each recurring theme should become. The evidence is the person's own messages.

This skill reads and reports. It creates no skill, rule, memory or hook. The person picks a theme, and that becomes its own task.

## Step 0. Pick the conversations

The bundled script reads Claude Code's transcript files, so compaction does not hide the early part of a long conversation:

```
python <this skill's folder>/scripts/conversations.py [--project <dir>] list [--limit N] [--match <text>]
python <this skill's folder>/scripts/conversations.py [--project <dir>] messages <session id>...
```

`list` prints each conversation's session id, title, start, last activity, message count and first message, most recent first. `messages` prints the person's messages, numbered, without tool output, notifications or summaries. `--project` defaults to the current directory. If `python` is missing or fails to start, try another installed Python (on Windows, `py -0p` lists them).

- **Default:** the current conversation, session id `${CLAUDE_SESSION_ID}`. If that id was not filled in, use the most recently active conversation from `list`.
- **When the person names conversations,** resolve them with `list`:
  - "the last N conversations": the first N.
  - "since <date>": filter on last activity.
  - "about <topic>": `--match <topic>`, then check the titles.
  - session ids, or their first characters: use them as given.
  - "in <project>": `--project <that directory>`.

Say in one line which conversations you picked, by title, then carry on.

## Step 1. Read

Run `messages` for each conversation. For more than three conversations or more than about 300 messages, hand each conversation to its own `general-purpose` subagent with Step 2's instructions, and ask for themes with message numbers and quotes back. Then merge themes that are the same across conversations.

To see what was actually done for a theme, the steps and tools, read the transcript around those message numbers.

## Step 2. Find recurring themes

Look for three kinds:

- **Repeated requests:** the same kind of task asked for again, in different words.
- **Repeated corrections:** the same preference or pushback, such as asking for a sample before deciding, or asking for something to be generalised.
- **Repeated sequences:** the same chain of steps or commands each time, such as the same checks before a commit, or the same command run after every change.

A theme needs **at least two separate occasions**. Several messages in one back-and-forth count as one occasion. Count occasions, not messages.

## Step 3. Check what already covers it

Before proposing anything new, look at what exists: the skills available in this session, the person's instruction files (CLAUDE.md, rules files, plugin rules), the memory index if there is one, and the slash commands and hooks set up. A covered theme gets "covered by <name>", or "extend <name>" when it varies the existing thing.

## Step 4. Decide what each theme should become

| Becomes | When the theme is |
| --- | --- |
| Skill | a procedure with steps that stayed the same across occasions, started by a request you can recognise, and needing more than a sentence or two of instruction |
| Rule | a correction to how the assistant behaves in general, which fits in a sentence or two |
| Memory | a fact about the person, a project, or where something lives |
| Hook or mod | something that should happen every time an event occurs, with no judgement needed |
| Extend an existing skill | a variation on something already covered |
| Nothing yet | a one-off, or occasions too few or too different to tell |

A skill is worth it when all of these hold: the person's words that start it are recognisable, the steps match across occasions, the steps need instructions, references or a script to do reliably, and it would work on other projects too.

## Step 5. Report

1. One line: which conversations, how many of the person's messages, how many themes.
2. A summary table: `Theme | Occasions | Becomes | Already covered by`.
3. For each theme that becomes something:
   - **Evidence:** up to three quotes of the person's own words, each with conversation title and message number.
   - **Why it fits** as a skill, rule, memory, hook or extension, against Step 4.
   - For a skill: a verb–noun name in kebab case, a draft description (what it does, then when to use it), and the steps as they happened.
   - For a rule or memory: the sentence it would add, and where.
4. **Not enough evidence:** themes seen once, in one line each.

End by asking which theme to turn into its own task.

## Rules

- Quote only the person's own messages as evidence. Never infer a theme from the assistant's replies alone.
- Every theme needs its occasions counted and quoted. "Seems to like X" is not evidence.
- Propose names and wording that state the concept, not the person's project, client or colleague names, so the result can be shared.
- Never create, edit or save anything from this skill's findings without the person's confirmation.
