# Review lens

What to look for once correctness and tests are covered. Each entry says what to flag and what the comment suggests. The structural smells in `../check-code-quality/references/smell-catalogue.md` apply too; this list is the reader's side of the same code.

## Readability

- **Readable over clever.** Flag an expression the reader has to unpick: a ternary holding an awaited call and a pattern match, several conditions folded into one line. Suggest named steps or a well-named method.
- **No double negatives.** Flag a boolean named for the negative (`IsNotX`, `IsExcluded`) when callers negate it. Suggest the positive name.
- **Names that do not collide.** Flag a new name that reads like an existing one in the same area, so a reader could mix them up. Suggest a name that says the difference.
- **Names that say what it holds or does.** Flag a name that needs the body read to understand it.

## Design

- **Logic lives with the concept it decides.** Flag a rule about a concept written inside a class that only uses it, when another caller would have to copy it. Suggest moving it to the class that owns the concept.
- **Two types that are the same become one.** Flag new types with the same shape and meaning that differ only by name or context. Suggest one type, with the difference as a field or a parameter.
- **New structure earns its place.** Flag an interface, option or layer with a single user and no stated need.

## The change as a whole

- **Matches the intent.** Flag behaviour the pull request adds that its intent does not mention, and intent the code does not deliver.
- **One reason per change.** Flag unrelated changes riding along, and suggest a separate pull request.
- **Explains the non-obvious.** Flag a surprising decision with no explanation in the code, the commit or the description, and ask for one.
