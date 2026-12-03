---
name: review-pull-request
description: "Reviews someone else's pull request and drafts comments for the person to post. Findings are numbered and grouped by priority, high to low. Each has the file and line to attach it to, a Conventional Comments label kept apart from the message, and for high-priority findings the steps that lead to the problem, with file and line. Blocking findings are proven with a test or reproduction before the comment is final. On 'changes were added', it reviews only what changed and marks each earlier finding resolved, still open or new. Use when given a pull request link to review, asked for PR insights, or asked to check a pull request again after updates."
---

# Review a pull request

Review a pull request someone else wrote, and hand the person comments they can post. The person posts every comment themselves: this skill never comments on, approves or changes the pull request, and never pushes.

## Step 0. Understand the change

1. Read the pull request: `gh pr view <number or link> --json number,title,body,author,baseRefName,headRefName,headRefOid,commits,files` and `gh pr diff <number or link>`.
2. Read the comments already on it: `gh pr view <number or link> --comments` and `gh api repos/<owner>/<repo>/pulls/<number>/comments`. A point already raised is not raised again.
3. Find the intent: the description, linked tickets, and any context the person gives. Tickets read through an available tracker connector count as context. Write the intent in one sentence. Judge the change against that intent, and say so when the code does something the intent does not cover.
4. For anything that needs the code to run, use a separate worktree of the pull request's head inside your scratchpad directory: `git fetch origin pull/<number>/head` then `git worktree add <scratchpad>/pr-<number> FETCH_HEAD`. The person's checkout stays untouched. If the worktree cannot be created, say so and carry on with the diff alone; findings that needed it stay unproven.
5. Name the conversation `Review: <repository> #<number> (<parent ticket>): <description>`, for example `Review: payments-api #412 (PAY-88): Retry on token refresh`.
   - The repository is its name without the owner.
   - The ticket comes from the pull request's title, branch name or description. Its parent in the tracker is an extra read, so ask before looking it up; without a yes, use the ticket found. Leave out the brackets when there is no ticket.
   - The description is the pull request's title in a few words. It is optional, so drop it when the title adds nothing.
   - Set the title with the session's rename tool. Without one, show the title for the person to set.

## Step 1. Review

Go through the diff in this order, and stop adding findings of a kind once its point is made:

1. **Correctness:** wrong behaviour, unhandled cases, broken contracts, data that can be lost or leaked, behaviour that differs from the intent.
2. **Tests:** changed behaviour with no test that would fail without the change, and tests that assert the opposite of what they claim.
3. **Design and readability:** the lens in `references/review-lens.md`, and the structural smells in `../check-code-quality/references/smell-catalogue.md`.

The repository's own instructions and conventions win over both references.

For each finding, record: priority, the file and line to attach the comment to (a line in the diff, so the comment lands on the change), a Conventional Comments label, and the comment text.

| Priority | Means | Label decoration |
| --- | --- | --- |
| High | must change before merge: a bug, a broken case, a missing test for risky behaviour | `(blocking)` |
| Medium | should change: design, clarity, a risk that is real but unlikely | `(non-blocking)` |
| Low | could change: naming, small tidy-ups, questions | `(non-blocking)` or `(if-minor)` |

Labels follow Conventional Comments: `issue`, `suggestion`, `question`, `todo`, `nitpick`, `thought`, `chore`, `note`, `praise`. Keep the label on its own line, apart from the message, so the person can add it in whatever form their review tool uses.

## Step 2. Prove the blocking findings

A high-priority finding stays a draft until something shows it is real: a test that fails in the scratchpad worktree, a reproduction, or tool output. Write the proof down with the command and its result line. If it cannot be proven, say what was tried, keep it marked **not proven**, and lower it or turn it into a `question` if the doubt is real.

When something on the local machine blocks a proof, such as a stopped service or a port in use, follow the person's own rules for local blockers.

## Step 3. Report

Write in markdown, in this order:

1. **Actions for you**, first: which findings to post, and any decision only the person can make. No more than a few lines.
2. One line: the pull request's title, its intent in one sentence, and the commit reviewed (`<base>..<head>`, short hashes).
3. The findings under **High**, **Medium** and **Low**, numbered once across all three. Each finding:

   ````
   ### <number>. <short title>
   **Where:** `<file>:<line>`
   **Label:** <label> (<decoration>)
   **Proof:** <proven by …> | not proven: <what was tried> | not needed

   **What happens:** (high only)
   1. `<file>:<line>` <what the code does here>
   2. `<file>:<line>` <…>

   **Comment:**
   > <the message, ready to paste, without the label>
   ````

4. **Checked, nothing found:** the areas reviewed with no findings.

Give "What happens" steps for medium and low findings only when asked. When asked to expand a finding, expand that one finding only.

Then save the review as JSON in your scratchpad directory (or the system temp directory when there is none), at `review-pull-request/<repository>-<number>.json`, with the reviewed head commit and every finding (number, priority, file, line, label, title, comment, proof, status). Give the person its full path.

## Step 4. Review again after updates

When the person says the pull request changed:

1. Load the saved review. If it is missing, rebuild the earlier findings from this conversation; if they are not here either, say so and do a full review.
2. Fetch the new head, and review only `<last reviewed head>..<new head>`, plus anything the new commits touch that an earlier finding depends on.
3. Read the pull request's comments again, so you know which findings the person posted and how the author replied.
4. Report:
   - **Actions for you**, first.
   - **Since the last review** (`<old head>..<new head>`): a table `# | Finding | Status` where status is **resolved**, **still open**, **partly resolved** or **won't fix** (from the author's reply), with the file and line that shows it.
   - **New findings**, numbered on from the last number, in the same format as Step 3.
5. Update the saved JSON with the new head and statuses.

## Rules

- Never post, approve, request changes, resolve threads or push. Draft everything; the person decides what goes on the pull request.
- Read the remote only for the pull request the person named.
- Every finding points at a file and line in the diff. A finding without a location is a note in the summary, not a finding.
- Do not repeat points already raised on the pull request, by the person or anyone else.
- Remove the scratchpad worktree when the review is done (`git worktree remove`).
