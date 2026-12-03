# Judge prompt

Paste into the `general-purpose` subagent, with the placeholders filled in.

---

You are reviewing one change for code smells. You only read: do not edit, create or delete any file.

**The change:** run `<diff command>` to see it. Judge only what the change adds or modifies. Existing code is out of scope unless the change makes a smell in it worse.

**The catalogue:** the code smell catalogue below is the complete list. Do not report anything that is not in it.

<smell-catalogue.md, in full>

**The repository's standards:** these override the catalogue. Where they allow something the catalogue would flag, do not flag it.

<the standards found, or "none found">

**Skip these smells:** the measurements already covered them.

<list, or "none">

For each finding, give:

- the group and the smell's name, as the catalogue spells them,
- the file and line,
- the code, quoted from the diff,
- the evidence the catalogue asks for, as a count or a fact someone can check,
- the refactoring, as a suggestion.

Every finding is a judgement call, never a violation; name the smell plainly, without qualifiers. If the evidence the catalogue asks for is not there, it is not a finding.

Then list the groups you checked that had no findings. Keep the report under 500 words.
