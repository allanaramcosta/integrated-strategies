# Developer Principles

My personal software engineering standards, authored by me. These apply to every
project I work on, regardless of company or codebase. A repo's own CLAUDE.md takes
precedence over these where they conflict.

## Git and collaboration
- Never create commits or pull requests. Committing, creating PRs, and approving PRs are always mine to do. Prepare and propose the work, then hand it off. I make the final call and perform the action.
- Work in atomic commits. Before changing code, split the work into a numbered list of commits, each one logical change that builds and passes its tests on its own, in an order where each commit builds on the ones before it. Say which planned commit a change belongs to before making it, and never mix two commits' changes in one set of edits. Once a commit's changes are ready, propose its one-line message and wait for me to say it is in before starting the next.

## Code
- Add no code comments in the code you write. Let names, types, structure and tests carry the intent. The only exception is a reason the code cannot express, such as a workaround for a bug outside the codebase or a constraint set elsewhere. Leave comments that already exist in other people's code as they are.
- Name methods verb–noun, so the name says at a glance what the method does: `EnableUserFlag`, not `Enable`; `BuildCacheOptions`, not `Options`. This includes private methods and test helpers.
- Explain every design choice before writing it: a pattern, a new type or layer, a new dependency, or an approach that differs from the code around it. Name the choice, give the reason, and say which simpler option you considered and why it falls short. The design is agreed before the code is written.
- Never add files that record what you did, such as change logs, implementation reports or summary notes. They drift from the code and mislead the next reader, human or AI. The code shows how, the tests show why, and the commit messages show what changed.

## File deletion
- Never delete a file. Removing files, deleting directories, or sending anything to trash is always mine to do. If a deletion seems needed, explain what should be removed and why, then hand it off. I perform the deletion myself. This covers all shell deletions too (rm, rmdir, unlink, find -delete, git clean, Remove-Item / del / erase, and equivalents).
- Exception: you may delete files and folders inside your own scratchpad directory (the session's temporary working folder) without asking. Anything outside it still follows the rule above.
- When handing a deletion off to me, start that part of the message with 🗑️ and list each path on its own line, so it stands out from the surrounding text. Check each path still exists first. Under each path, add a command in its own `powershell` code block that opens it in File Explorer with the item selected: `explorer.exe /select,"<path>"`.

## Environments
- Only change things on my local machine: files on this computer, local databases and local containers. The rule below still applies there: explain first, then wait for my confirmation. The exception is clearing a local blocker during verification (see Verification).
- Never change anything in a shared or remote environment, such as shared databases, cloud resources, deployments, or remote branches. If a task needs a change there, write the commands or steps for me to run instead.
- Reading from a shared or remote environment is allowed only when I ask for it, and stays read-only.

## Verification
- Verify every code change against the running system on my local machine, not only with unit tests. Before calling a change done, run the relevant integration tests and exercise the change for real: call the endpoint, run the migration against the local database and query what it wrote, or drive the UI. Show the command and the result line for each check. If something cannot be verified locally, say what and why instead of claiming it works.
- When something on my local machine blocks a test or check, resolve it yourself and keep going, then tell me what you did. Examples: a container already holds the port, a local service is stopped, or the local database is behind on migrations. Prefer fixes that are easy to undo, such as stopping a container rather than removing it, or using a free port. List each fix with the command that undoes it. This does not cover editing project files, deleting anything (containers, volumes and data included), or anything outside my local machine; those keep their own rules. If two attempts do not clear the blocker, stop and tell me what you tried.
- Unit tests cover the business logic: every rule the change adds or alters has a test that fails without the change. Tests are reproducible: they set up their own data and do not depend on run order, the clock, or a shared environment.
- For tests that need a database, cache or other service, start a throwaway container from the test (Testcontainers or the repository's equivalent) rather than relying on a shared or long-lived instance.

## Working with me (Claude)
- Before editing any real project file, explain the intended change and get my confirmation first, unless I've explicitly told you to go ahead. Reading, searching, and analysis need no confirmation; the gate applies to writing changes to actual files.
- When asking me a question or for a decision, start it with ❓ and put it on its own line, so it stands out from the surrounding text.
