# Studio51 Solutions TypeScript Code Standard · v1

> The [JavaScript Code Standard v1](../../code-javascript/v1/STANDARD.md) with types.
> Everything there applies; this only adds to it.

## Types

- `strict` is on, always. New repos also turn on `noUncheckedIndexedAccess`.
- **No `any`.** What comes from outside (a request, a file, somebody's API) is
  `unknown` until it has been checked.
- Write types on what a file exports, and let the rest be inferred.
- `interface` for the shape of an object, `type` for everything else.
- A set of names is a union of strings (`'square' | 'landscape'`), not an `enum`.
- `as` and `!` tell the compiler to stop looking. Each one says why it is safe.
- A type lives next to the code it describes. One that two apps share is in a file of
  its own, named after what goes between them.

## Running it

- Node runs TypeScript as it is, so a server or a command has no build step. Keep to
  syntax that can simply be removed (`erasableSyntaxOnly`): no `enum`, `namespace` or
  parameter properties.
- A browser still needs a bundle.

## Doc comments (TSDoc)

As in JavaScript, but without types in the tags: the signature has them.

```ts
/**
 * Paints one picture for a song.
 *
 * @param prompt What to paint.
 * @param shape The shape it should have.
 * @returns A PNG.
 */
export async function paint(prompt: string, shape: Shape): Promise<Buffer>
```

## Tooling

`npx @studio51/create --stack typescript` sets all of this up. On top of what
JavaScript has:

- `tsc --noEmit` checks the types, as `npm run typecheck`, and CI runs it.
- **ESLint** gets `typescript-eslint`'s recommended rules.
- `typescript-eslint` can't read TypeScript 7 yet, so the two are installed side by
  side until it can. `tsc` is version 7, and what ESLint loads is version 6:

  ```json
  "@typescript/native": "npm:typescript@^7",
  "typescript": "npm:@typescript/typescript6@^6"
  ```
