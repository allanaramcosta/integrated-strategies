# Code smell catalogue

The concepts come from Martin Fowler (with Kent Beck, chapter 3 of *Refactoring*) and from refactoring.guru (https://refactoring.guru/refactoring/smells). The wording below is this catalogue's own.

Fowler's list is flat. The groups come from Mäntylä and Lassenius's taxonomy, which sorted the original smells into five groups by what they do to code. Fowler's second edition added smells the taxonomy predates; those sit under **Other**, a placement this catalogue makes, not the taxonomy.

Each entry reads: what it is, the evidence that counts, the usual refactoring. **Tool-first** marks a smell that a measurement tool can cover. Judge it only when no tool in the measurements covered it.

## Bloaters

Code that has grown too large to work with.

- **Long Method** (tool-first). A method doing several jobs. Evidence: its line count and the separate jobs it does, named. Refactor: extract a method per job.
- **Large Class** (tool-first). A class with too many fields, methods or reasons to exist. Evidence: member counts and the distinct responsibilities, named. Refactor: extract a class per responsibility.
- **Primitive Obsession.** A string, number or flag standing in for a domain concept. Evidence: the same primitive carries the concept in 2 or more places, or its validation or formatting repeats. Refactor: give the concept a small type of its own.
- **Long Parameter List** (tool-first). A signature with many parameters. Evidence: the count, and which parameters belong together. Refactor: pass an object, or let the method get the values itself.
- **Data Clumps.** The same few values travel together. Evidence: the same 3 or more parameters or fields appear together in 2 or more places. Refactor: bundle them into one type.

## Object-Orientation Abusers

Object-oriented features used incompletely or against their grain.

- **Switch Statements** (second edition: **Repeated Switches**). The same branching on the same type or value recurs. Evidence: 2 or more `switch` or `if` cascades on the same discriminator. Refactor: polymorphism, or one lookup both places share.
- **Temporary Field.** A field that holds a value only during some operations. Evidence: the field is set in one path and empty or ignored in others. Refactor: move the field and the code that uses it into its own class, or pass the value as a parameter.
- **Refused Bequest.** A subclass that ignores what it inherits. Evidence: inherited members overridden to do nothing or throw, or most of the base unused. Refactor: replace inheritance with composition.
- **Alternative Classes with Different Interfaces.** Two classes doing the same job under different method names. Evidence: the two classes and the matching methods, side by side. Refactor: rename to one interface, then merge or share it.

## Change Preventers

Structures that make one change spread into many edits.

- **Divergent Change.** One module changed for several unrelated reasons. Evidence: the change edits one file for 2 or more reasons that have nothing to do with each other. Refactor: split the module so each part changes for one reason.
- **Shotgun Surgery.** One logical change forces small edits across many places. Evidence: 3 or more files carry similar small edits for the same reason. Refactor: gather what changes together into one module.
- **Parallel Inheritance Hierarchies.** Adding a subclass in one hierarchy forces one in another. Evidence: the paired subclasses the change adds. Refactor: let one hierarchy refer to the other and fold it in.

## Dispensables

Something whose absence would make the code cleaner.

- **Comments.** A comment explaining what unclear code does. Evidence: the comment and the code it props up. Refactor: rename or extract until the comment is unnecessary, then remove it. A comment explaining *why*, or a constraint the code cannot express, is not this smell.
- **Duplicate Code** (tool-first). The same logic shape in more than one place. Evidence: the two locations, quoted. Refactor: extract the shared shape and call it from both.
- **Lazy Class** (second edition: **Lazy Element**). A class or function that does too little to earn its place. Evidence: what it adds beyond delegating or holding one value. Refactor: inline it.
- **Data Class.** A class with only data, while the logic about it lives elsewhere. Evidence: the class has only fields or properties, and named methods in other classes work on its data. Refactor: move that behaviour onto the class.
- **Dead Code** (tool-first). Code nothing uses. Evidence: no references, found by search or a tool. Refactor: remove it.
- **Speculative Generality.** Abstraction, parameters or hooks for needs that do not exist. Evidence: an interface, base class, parameter or option with one user or none. Refactor: inline it back until a real need appears.

## Couplers

Excessive coupling between classes, or delegation that hides nothing useful.

- **Feature Envy.** A method more interested in another class's data than its own. Evidence: count its references to members of another type against references to its own. Refactor: move the method, or the envious part, to the data.
- **Inappropriate Intimacy** (second edition: **Insider Trading**). Classes that reach into each other's internals. Evidence: access to members that are not part of the other class's public contract, both ways. Refactor: move the shared part, or put an interface between them.
- **Message Chains.** A caller navigating a chain of objects. Evidence: 3 or more hops such as `a.B.C().D`. Refactor: hide the walk behind one method on the first object.
- **Middle Man.** A class that mostly delegates. Evidence: more than half of its methods only pass the call on. Refactor: let callers talk to the real target.
- **Incomplete Library Class.** Workarounds for something a library lacks. Evidence: helper code wrapping a library type to add a missing operation, repeated. Refactor: one extension or wrapper in one place.

## Other

Added in Fowler's second edition; placed here by this catalogue.

- **Mysterious Name.** A name that does not say what the thing does or holds. Evidence: the name and what the code actually does. Refactor: rename it. If no honest name comes, the design is unclear.
- **Global Data.** State reachable and changeable from anywhere. Evidence: a mutable static or global and the places that write it. Refactor: encapsulate it behind functions, then narrow its scope.
- **Mutable Data.** Shared data changed from many places. Evidence: the data and its writers. Refactor: limit who can write it, or make it immutable and return new values.
- **Loops.** A loop that a collection pipeline would state more plainly. Evidence: the loop and the pipeline that would replace it. Refactor: replace the loop with a pipeline. Follow the repository's style; skip it where the repository prefers loops.
