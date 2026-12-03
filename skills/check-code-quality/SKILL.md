---
name: check-code-quality
description: "Checks the code quality of a change in two parts. Measurements runs the tools the repository already has, such as build analyzers, test coverage, complexity and duplication tools, on the base branch and on the change, and reports the numbers and findings from their output. Code smells reviews the diff against a fixed catalogue of code smells grouped by type. Use when asked to check code quality, look for code smells, measure a change, or review a change before a commit or pull request."
---

# Check code quality

Report on a change in two parts that never mix:

- **Measurements:** numbers and findings that come from tool output. Every one is verified.
- **Code smells:** smells from a fixed catalogue, found by reading the diff. Every one is a judgement call, and the section heading says so once.

This skill reads, measures and reports. It changes no project file, adds no package or tool, and applies no refactoring.

## Step 0. Scope the change

1. Find the base: the closest of `origin/develop`, `origin/main`, `origin/master`, `develop`, `main`, `master` (fewest commits from it to `HEAD`), unless the person names one.
2. List the changed files and lines: `git diff --stat <base>...HEAD` plus uncommitted changes (`git status`).
3. Read the repository's own instructions (CLAUDE.md, AGENTS.md, contributing docs) for quality tools and standards it requires. Those take precedence over this skill.

## Step 1. Measurements

Never produce a measured number by reading code. A number exists only if a tool printed it.

### 1a. Inventory the tooling

Look in the build, test and CI configuration and fill in this table before running anything:

| Measure | Counts as set up when the repository has |
| --- | --- |
| Build warnings | a build command; analyzers configured in the build count here too |
| Test coverage | a coverage collector or flag referenced in the test setup or CI |
| Complexity and maintainability | a metrics tool or analyzer rules with thresholds configured |
| Duplication | a duplication tool, or a quality platform the repository uses |
| Repository quality tool | any analysis the repository's instructions require before a commit |

A measure with nothing set up is **not measured**. Say what would set it up, and do not add it without the person's confirmation.

Also list the test suites and mark the slow ones: suites that start containers, databases or other services, end-to-end suites, and any the repository's instructions call slow.

### 1b. Agree what runs

Before running anything, tell the person in a few lines what will run: the measures, the test suites with the slow ones marked, and that the base run repeats all of it. Ask whether to include the slow suites, unless they already said. Leaving them out lowers coverage, so a report without them says so under **Not measured**.

### 1c. Run on the change, then on the base

1. Run each agreed measure on the working tree. Use the repository's own commands where its instructions give them.
2. Run the same commands on the base in a separate git worktree created inside your scratchpad directory (`git worktree add <scratchpad>/base <base>`), so the person's checkout is untouched. Remove that worktree when done.
3. If the worktree cannot be created, for example because a path is too long for the system, the base is **not measured**. Do not create it outside the scratchpad on your own. Report the change's values with "not measured" in the base column, give the error line, and list what would make it work, such as a shorter path the person approves or a setting the person changes. A missing base is an expected outcome, not a reason to stop.
4. When something on the local machine blocks a run, such as a port held by another container or a stopped local service, follow the person's own rules for local blockers if they have any. Otherwise clear it the way that is easiest to undo (stop rather than remove, use a free port), put back what you changed once the runs finish, and list each fix under **How it was measured**. After two failed attempts, report the run as failed.
5. Read results from the files the tools write (coverage reports, metrics reports, analyzer output), not from memory of earlier runs.
6. A run that fails is reported as failed with its error line. It does not get a number.

### 1d. Compare

- For each measure, give the base value, the change value and the difference.
- List findings on changed lines only, each with the tool's rule ID, file and line. Mark findings the change introduced as **new**, others as **existing**.
- Coverage: overall, and for the changed files where the report allows it.
- When several test projects each write a coverage report, merge them before reading any figure: a line counts as covered when any report covers it. Never add or average the percentages of separate reports. Use the repository's own merge tool if it has one. For Cobertura reports, run the bundled script, which prints the overall and per-file figures as JSON:

  ```
  python <this skill's folder>/scripts/merge-coverage.py --roots <report folder>... --changed <changed file>...
  ```

  If `python` is missing or fails to start, try another installed Python (on Windows, `py -0p` lists them). If none runs, overall coverage is **not measured**, with the error line.

## Step 2. Code smells

Hand the judging to a subagent with a fresh context, so the code's author does not review its own work. Use the `general-purpose` agent type with the prompt in `references/judge-prompt.md`, and paste into it:

- the diff command for the change,
- `references/smell-catalogue.md` in full,
- the repository's own standards found in Step 0,
- the list of smells the measurements already covered, which the judge skips.

Leave `model` unset so the subagent follows the session's model. Check every finding it returns against the diff before reporting it: drop any whose quoted code is not in the diff or whose evidence does not hold.

## Step 3. Report

Write the report in markdown, in this order. Tables for anything with more than one row; no prose between findings.

1. **`## Measurements (verified)`**, then one bold summary line: build result, test result, coverage base → change, count of new findings.
2. A metrics table: `Measure | <base> | This branch | Change`. Every measure from 1a gets a row; one with no tool says "not measured" in its cells.
3. **Coverage of changed files**: `File | Lines covered` with covered / coverable and the percentage.
4. **Findings on changed lines**: `| Rule | Location | Message` with new or existing in the first column. With no findings, one line: "none".
5. **Not measured**: one bullet per measure, with the reason and what would set it up. Slow suites left out and a base that could not be run go here too.
6. **How it was measured**: one bullet per command with its result line, how the base was run, how many coverage reports were merged, and each local fix with what was put back.
7. **`## Code smells (judged)`**, then per group with findings: the group in bold, a table `Smell | Location | Evidence`, and under it the quoted code in a fenced block followed by "Refactor:" and the suggestion, not applied.
8. **No hits:** the groups checked with nothing found. **Skipped, covered by measurements:** the smells the judge skipped.
9. Close with one line per part: how many findings, and the most serious one. Do not rank across parts.

Then save the same report as JSON in your scratchpad directory (or the system temp directory when there is none), at `check-code-quality/<branch>-<yyyyMMdd-HHmm>.json`, and give the person its full path. Use this shape:

```json
{
  "branch": "", "base": "", "createdAt": "",
  "measurements": {
    "metrics": [{ "measure": "", "base": "", "change": "", "difference": "" }],
    "coverageByFile": [{ "file": "", "covered": 0, "coverable": 0 }],
    "findings": [{ "status": "new|existing", "rule": "", "file": "", "line": 0, "message": "" }],
    "notMeasured": [{ "measure": "", "reason": "", "setUp": "" }],
    "commands": [{ "command": "", "result": "" }]
  },
  "codeSmells": {
    "findings": [{ "group": "", "smell": "", "locations": [""], "evidence": "", "code": "", "refactor": "" }],
    "noHits": [""],
    "skipped": [""]
  }
}
```

## Rules

- The repository's own standards override the catalogue. Where they allow something the catalogue would flag, do not flag it.
- Judge only the change. Existing code outside the diff is out of scope unless the change makes a smell worse.
- A code smell finding needs quoted code and evidence that can be counted or pointed at. "Feels complex" is not evidence.
- An empty part is reported as empty, with what was checked.
