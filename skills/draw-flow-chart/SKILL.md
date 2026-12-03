---
name: draw-flow-chart
description: "Draws a flow chart where every block opens the code behind it, with the file name and line numbers, under a header that names the repository, the branch and the commit state. Explain mode charts code that exists. Plan mode charts a planned change in place: existing blocks show today's code, planned blocks are dashed and show the code to add, where it goes and which planned commit it belongs to. Use when a plan changes code, when asked how a change fits, when asked for a flow chart or diagram of a flow, or when explain-how walks through a runtime flow."
---

# Draw flow chart

A flow chart here is proof, not decoration. Each block is a claim about the code, and clicking it shows the lines that back the claim.

## Modes

- **Explain mode** charts code that exists today.
- **Plan mode** charts a planned change inside the code around it, so the person sees how the change fits before it is made. The chart sits next to the numbered commit plan and must match it: every planned block names a commit from the plan, and every commit in the plan appears in at least one block.

## Step 1. Gather the facts

1. Repository: the `owner/name` from `git remote get-url origin`. Without a remote, the repository folder name.
2. Branch: `git branch --show-current`.
3. Commit state: the short hash from `git rev-parse --short HEAD`, and `git status --short -- <cited files>`. Report cited files that are untracked or modified, because their line numbers belong to the working tree, not to the commit.
4. For each block that shows existing code: the file path from the repository root, the line range, and those exact lines, read this session. Read them again right before drawing. Line numbers from a subagent or from memory are checked against the file first.
5. For each planned block: the commit number and one-line message from the plan, where the code goes (after `file:line`, inside a named function, or a new file), and the proposed lines.

## Step 2. Shape the chart

- Keep to about 8 blocks. A bigger flow becomes an overview chart plus one chart per part, with a sentence between charts.
- A block's title says what happens. A subtitle has at most 5 words.
- Draw each block with the standard flow chart symbol for what it does (ISO 5807):

  | Symbol | Shape | Use for |
  | --- | --- | --- |
  | Terminal | Rounded ends | Where the flow starts and ends: the trigger and the return |
  | Process | Rectangle | A step that does its work in place |
  | Decision | Diamond | A condition. Label each exit, for example yes and no, or the values |
  | Predefined process | Rectangle with double side bars | A call to a named function or module defined elsewhere |
  | Input or output | Parallelogram | Reading or writing a file, message, request or response |
  | Data store | Cylinder | A database, cache or stored state |
  | Connector | Small circle with a letter | A jump to or from another chart when a flow is split |

- A planned block keeps its symbol and is dashed.
- The legend lists only the symbols the chart uses.
- A step outside the repository, such as a library, a framework, documentation or another service, is still a block. Its proof names that source and says it is not in this repository.
- Use colour only for meaning, such as a failure path, and add a legend for it.

## Step 3. Draw it

- **Header** above the chart: repository, branch and commit state. Plan mode adds the number of commits in the plan.
- **Blocks**: existing code is a solid block. A planned block is dashed, and its subtitle names its commit.
- **Clicking a block** shows a panel under the chart. It does not send a message. The panel has:
  - the location: `path:start-end` for existing code, or `path, <where it goes>` for planned code
  - a tag, existing or planned
  - a one-line note on what the lines prove, plus anything unverified, labelled as unverified
  - the code with its line numbers. Planned lines are prefixed `+`. Existing lines the plan replaces or removes are prefixed `-` and keep their line numbers.
- **Snippets** show the lines that prove the block, usually 1 to 12, not the whole file.

## Step 4. Pick where it renders

1. The chat's inline visual tool, when the session has one.
2. Otherwise an Artifact page, when the session can publish one.
3. Otherwise a Mermaid file in the scratchpad, with a table under the chart that lists each block's location and code. Mermaid's flowchart shapes for the symbols: terminal `([ ])`, process `[ ]`, decision `{ }`, predefined process `[[ ]]`, input or output `[/ /]`, data store `[( )]`, connector `(( ))`.

## Step 5. Say what the chart does not show

After the chart, say in a line or two what it leaves out and what is not verified. In plan mode, say which commit to start with.
