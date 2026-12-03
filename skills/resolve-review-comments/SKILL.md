---
name: resolve-review-comments
description: "Works through review comments on the person's own pull request as a plan of atomic commits. It reads every comment, human reviewers first, and sorts each into fix, answer or push back. Every thread gets a first reply before any code: fixes get \"Valid, I'll change this.\", and answers and push backs get a full reply backed by a test or an official source. Fixes are grouped so each group is one commit that builds and passes its tests on its own, with a message that says what changed. For each group it quotes the reviewer's comments, restates what they ask for when that is unclear, makes the change, waits for the person to review and commit it, then drafts a follow-up reply naming the commit for that group's threads. The person commits, posts replies and pushes. Use when asked to address, resolve or answer review comments on a pull request, or to check a pull request for new comments."
---

# Resolve review comments

Work through the review comments on the person's own pull request. The fixes land as atomic commits: one group of related comments per commit, each building and passing its tests on its own, in an order where each builds on the ones before. The person reviews every commit before it goes in.

The person commits, posts every reply and pushes. This skill never commits, comments on the pull request, resolves threads or pushes.

## Step 0. Read every comment

1. Check out the pull request's branch locally if it is not already. If the working tree has uncommitted changes, list them and stop: go on only after the person commits, stashes or discards them.
2. Read all review comments and threads: `gh pr view <number or link> --comments` and `gh api repos/<owner>/<repo>/pulls/<number>/comments`. Skip threads already resolved, and replies the person already posted.
3. Mark each comment as **human** or **automated** (a bot or a quality tool posting on the pull request). Human comments come first everywhere below: in the tables, in the replies and in the commit plan.
4. Number the open comments once, human ones first, and keep those numbers for the rest of the work.
5. Name the conversation `Resolve: <repository> #<number> (<parent ticket>): <description>`, for example `Resolve: payments-api #412 (PAY-88): Retry on token refresh`. Read the title, branch name and description with `gh pr view <number or link> --json number,title,headRefName,body`.
   - The repository is its name without the owner.
   - The ticket comes from the pull request's title, branch name or description. Its parent in the tracker is an extra read, so ask before looking it up; without a yes, use the ticket found. Leave out the brackets when there is no ticket.
   - The description is the pull request's title in a few words. It is optional, so drop it when the title adds nothing.
   - Set the title with the session's rename tool. Without one, show the title for the person to set.

## Step 1. Sort them

For each comment, give a verdict:

- **Fix:** the comment is valid and asks for a code change.
- **Answer:** the comment is a question, or asks for a reason. No code changes.
- **Push back:** the change would be wrong or out of scope. Give the reason.

Show them as a table: `# | Reviewer | File:line | Comment (short) | Verdict | Why`, human comments first, then automated ones. Make no code changes until the person accepts or corrects the verdicts. The person may push back on a comment you would fix, or fix one you would push back on; their call stands.

When a comment's ask is unclear, restate what the reviewer is asking for in one or two sentences, pointing at the code it is about, then show a draft of the change in the conversation, not in the files. The person decides the verdict from that.

## Step 2. Reply before any code

Every thread gets a first reply before any fix, so the reviewer sees each comment was read:

- **Fix:** "Valid, I'll change this." The follow-up with the change comes in Step 4.
- **Answer** and **Push back:** a reply that answers clearly and backs every claim with something the reviewer can check:

  - a test that shows the behaviour, with the command and its result line, or
  - the official documentation, linked, with the sentence it supports quoted.

A claim with neither is marked **unsupported** in the draft, so the person can decide whether to send it.

Show them as `# | Thread (file:line) | Reply`, each reply ready to paste. The person posts them.

## Step 3. Plan the commits

Group the **Fix** comments into commits:

- Comments that change the same thing, or that cannot pass tests apart, go in one group.
- Each group is one logical change that builds and passes its tests on its own.
- Order the groups so each builds on the ones before. Groups for human comments come before groups for automated ones where the order allows. A tidy-up group, such as removing unused usings, goes last.

Show the plan: `Group | Comments | What changes | Files`. Wait for the person to accept it.

If the person already committed some fixes one comment at a time before grouping, say which commits overlap a group, and let them decide whether to soft-reset and redo them as groups.

## Step 4. One group at a time

For each group, in order:

1. Say which group you are starting.
2. For each comment in it, quote the reviewer's comment (author, file:line, and their text, unchanged), then what the change does about it.
3. Make the change. Change only what the comments ask for: leave behaviour, formatting and code the comments do not touch as they are, and add no code comments of your own.
4. Build and run the affected tests. Report the result lines.
5. Show the change as a diff the person can review.
6. Propose a one-line commit message that says what changed, never "address review comments".
7. Wait for the person to say the commit is in.
8. Draft the follow-up replies for this group's threads: what changed, and the commit it is in (short hash). Same table as Step 2.

Then start the next group. If a fix turns out to need changes outside its group, stop and say so before touching them.

## Step 5. New comments later

When the person says there are new comments, start again at Step 0 with only the new or reopened threads. Keep numbering on from the last number.

## Rules

- Never commit, push, comment on the pull request or resolve threads.
- The reviewer's words are quoted, never paraphrased in place of the quote.
- One group of edits at a time; never mix two groups' changes.
- Follow the repository's own conventions and the person's standing rules over anything here.
