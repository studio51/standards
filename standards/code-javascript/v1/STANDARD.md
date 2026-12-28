# Studio51 Solutions JavaScript Code Standard · v1

> The [Code Standard v1](../../code/v1/STANDARD.md) in JavaScript. It never
> relaxes it.
>
> **Reference implementation:**
> [publisher](https://github.com/studio51/publisher), a Node command and MCP
> server.

## Language

- ES modules and the current Node LTS. No transpiling, and no build step unless
  a browser bundle needs one.
- `const` by default, `let` when it changes, never `var`. Always `===`.
- `async`/`await` over `.then()` chains. Work that doesn't depend on each other
  runs together with `Promise.all`.
- Private members use `#`, not an underscore.
- The standard library first: `fetch`, `node:test`, `node:fs/promises`,
  `structuredClone`. A dependency has to earn its place.

## Files

- Names are kebab-case. A class gives its file its name: `release-publisher.js`
  exports `ReleasePublisher`. Small related functions share a file named after
  what they are about: `names.js`.
- Named exports only. A default export is for tools that insist on one.
- Imports come in three groups: Node (`node:` prefix), packages, our own files.
- Order inside a file: imports, constants, the export, then its private helpers.

```
bin/<command>.js     parses arguments and hands over, nothing else
src/<area>/          one folder per concern
test/<area>/         mirrors src
```

## Service objects

A shortened example:

```js
/** Publishes a release that has been previewed. */
export class ReleasePublisher {
  #planner;
  #uploader;

  /**
   * @param {object} services
   * @param {ReleasePlanner} services.planner
   * @param {PlanUploader} services.uploader
   */
  constructor({ planner, uploader }) {
    this.#planner = planner;
    this.#uploader = uploader;
  }

  /**
   * @param {string} folder The release's folder.
   * @param {string} fingerprint The one its preview gave.
   * @returns {Promise<UploadResult>}
   */
  async call(folder, fingerprint) {
    const plan = await this.#planner.call(folder);

    if (plan.fingerprint !== fingerprint) throw new PublishRefused('Preview it again.');

    return this.#uploader.call(plan);
  }
}
```

- More than two or three arguments go in one object, destructured in the
  signature.

## Doc comments (JSDoc)

- Every export has a `/** … */` block: a sentence, then `@param` and `@returns`
  with types. Leave out a tag that would only repeat the name.
- A blank comment line separates the sentence from the tags.
- A one-line block is right for a constant or a function whose signature says
  the rest.

## Tooling

`npx @studio51/create --stack js-node` (or `js-vanilla` for a page with no
package.json) sets all of this up:

- **Prettier** owns the formatting: 100 columns, single quotes.
- **ESLint** owns the rest: the limits from the Code Standard, unused code, the
  blank line before a function's last statement, and one property to a line.
  Prettier keeps an object the way it was typed, so it can't do that last one.
- **`node --test`** runs the tests. The pattern keeps it from running the helpers
  in `test/support/`.
- `package.json` carries the scripts CI calls:

  ```json
  "lint": "eslint . && prettier --check .",
  "format": "eslint --fix . && prettier --write .",
  "test": "node --test 'test/**/*.test.js'"
  ```

- CI runs lint and tests on every push. Turning a rule off needs a comment
  saying why.
