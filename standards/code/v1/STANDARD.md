# Studio51 Solutions Code Standard · v1

> How we write code, in any language. Extends the
> [Common Standard v2](../../common/v2/STANDARD.md), whose "Code documentation"
> rules apply in full. Each language adds its own document:
> [JavaScript](../../code-javascript/v1/STANDARD.md),
> [TypeScript](../../code-typescript/v1/STANDARD.md).

## Keep it simple

- Write the simplest thing that does the job. Code is read far more often than
  it is written.
- Don't build for a need nobody has yet. The second use is the time to share
  code, not the first.
- No options that nobody passes, no layers that only forward a call.
- Delete dead code. Git remembers it.

## Small pieces

- **One job per file.** It holds one class, or a few small functions about the
  same thing, and is named after that.
- **One job per function.** If its name needs an "and", it is two functions.
- **Limits:** about 40 lines to a function, 250 to a file, four parameters and
  three levels of nesting. Reaching one is a sign to split, not to squeeze.
- **Return early.** Deal with the odd cases first and keep the main path
  unindented.
- Group files by what they are about (`music/`, `publishing/`), not by what kind
  of thing they are (`helpers/`, `utils/`).

## Service objects

Work that takes more than one step is a service object, not a long function or a
method on something else:

- it is a class named after what it does: `ReleasePublisher`, `ArtistMatcher`;
- its collaborators come in through the constructor, so a test can pass its own;
- it has **one public method, `call`**, which reads like a summary of the work;
- every step of that work is a small private method below it;
- it returns a value. Printing, and deciding what to do next, are the caller's.

A value worked out from other values needs no class. Keep it a function.

## Layout

- **Don't save lines.** Room makes code easier to read, and lines cost nothing.
- **One property to a line.** An object, hash, dictionary or JSON literal opens up
  once it has two or more written-out values, or another object in it. So does
  every object inside it that has as much to say.
- One that only passes names along, or sets a single thing, stays on one line.

```js
// good
const options = {
  replace: {
    type: 'string',
    default: '',
  },
  yes: {
    type: 'boolean',
    default: false,
  },
};

const services = { platform, library };

// bad
const options = { replace: { type: 'string', default: '' }, yes: { type: 'boolean', default: false } };
```

## Names

- Whole words: `release`, not `rel`. The usual short ones are fine (`id`, `url`).
- Functions are verbs (`readSettings`), values are nouns (`settings`), and
  yes-or-no answers read like one (`isMaster`, `hasCover`).
- One word for one thing throughout the repo.

## Edges

- Files, the network, the clock and the environment are touched at the edges.
  The rules in the middle take values and return values.
- Configuration is read in one place and passed down.
- Anything tied to one operating system or service sits behind its own module.

## Errors

- Say what happened and what to do about it, in words the user would use.
- Throw a named error when a caller has to tell it apart.
- Never swallow one silently. An empty `catch` says why it is safe.

## Comments

- Everything public has a doc comment: one sentence, its parameters, what it
  returns. If one sentence is not enough, the thing is probably doing too much.
- Inside a function, comment the reason, never the mechanics. If the code needs
  explaining, rename or split it first.
- No commented-out code, and no history: that is what the commit is for.

## Tests

- Test what the code does through its public interface, not how it does it.
- A test's name is a sentence saying what is true: "a cover added later is
  uploaded".
- No network and no shared state. A test makes what it needs and clears it away.

## Bringing existing code up to it

- **Format it once, in a commit of its own** that changes nothing else, and list that
  commit in `.git-blame-ignore-revs`.
- **Don't rewrite what works.** What is over the limits goes in the linter's own list
  (`eslint-suppressions.json`, `.rubocop_todo.yml`, SwiftLint's baseline), so CI is
  green today and strict about anything new.
- **Let the tool fix only what can't change meaning.** Imports, commas and spacing are
  safe. Rules that rewrite logic, such as SwiftLint's `empty_count`, are not: check that
  the code still compiles to the same thing.
- **That list only gets shorter.** Fix what is on it when you are changing that code
  anyway.
