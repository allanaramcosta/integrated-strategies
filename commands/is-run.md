---
description: Start an Integrated Strategies (IS) run with the developer rules and working rules
argument-hint: "[task]"
disable-model-invocation: true
---

<!-- integrated-strategies:is-run -->

Start an Integrated Strategies (IS) run.

If the IS run note with the developer rules and working rules is not in this conversation, read these two files, at exactly these paths and from no other copy:

- `${CLAUDE_PLUGIN_ROOT}/rules/devrules.md`
- `${CLAUDE_PLUGIN_ROOT}/rules/working-rules.md`

Follow both for the rest of this conversation. Where they conflict, the developer rules win.

Task: $ARGUMENTS

If the task is empty, say in one line that the IS run has started, then wait for the task. Otherwise do the task under the rules.
