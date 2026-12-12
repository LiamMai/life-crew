# TypeScript

## Compiler settings

- `strict: true` always. Code must type-check under it.
- Worth enabling in new projects:
  - `noUncheckedIndexedAccess`: array and record lookups may be `undefined`;
  - `exactOptionalPropertyTypes`;
  - `noImplicitOverride`;
  - `verbatimModuleSyntax` (explicit `import type`).

  Trade-off: stricter flags catch real bugs but add friction in older codebases; enable them one at a time.

## Type safety

- Real types over `any`. `any` is only a temporary marker during a JS→TS migration (treat it as a TODO).
- A genuinely unknown shape is `unknown`, narrowed before use with:
  - `typeof`, `instanceof` or `in`;
  - a custom guard `isX(v): v is X`;
  - schema validation (Zod) at boundaries: API responses, `localStorage`, `postMessage`, env.
- Narrow instead of asserting with `as`. `as const` and `satisfies` are fine: they keep types precise without lying.
- Explicit parameter and return types on exported functions; inference for obvious locals.
- Types don't exist at runtime: anything crossing a trust boundary needs runtime validation.

## Modelling

- **Discriminated unions** for states (`{ status: 'loading' } | { status: 'error'; error: string } | { status: 'success'; data: T }`), plus an exhaustive `switch` with a `never` check in the default branch.
- Literal unions for fixed sets (`'north' | 'south'`).
- Enums vs unions:
  - unions (or a `const` object + `as const` + a derived type) have zero runtime cost and work with type-only imports;
  - enums give a named runtime object and are fine where the project already uses them;
  - avoid `const enum` across package boundaries.
- `readonly` properties and `ReadonlyArray` for data fixed after creation.
- Semantic aliases (`type OrderId = string`); **branded types** (`string & { __brand: 'OrderId' }`) when mixing IDs is a real risk.
- Reuse with utility types (`Partial`, `Pick`, `Omit`, `Readonly`, `Record`, `ReturnType`) and composition (`&`, `extends`) instead of copying shapes. Keep types small and split by domain.
- `interface` vs `type`:
  - `interface` for object shapes that may be extended or declaration-merged; it gives clearer error messages;
  - `type` for unions, mapped and conditional types.

  Follow the project's convention.
- Generics: constrain them (`<T extends { id: string }>`); every type parameter is used; prefer simple overloads-free signatures.
- Keep type gymnastics proportional: a readable explicit type beats a clever conditional type nobody can debug.

## Declaration and API-shape rules (exported signatures)

- Lowercase primitives (`string`, `number`, `boolean`, `object`, `symbol`), never `String`, `Number`, `Boolean`, `Object`.
- A callback whose result is ignored returns `void`, not `any`.
- Callback parameters are required (callers may pass fewer-argument functions anyway).
- Prefer optional or rest parameters over overloads that differ only by arity, and a union parameter over overloads that differ only by type. When overloads are unavoidable, the most specific comes first.
- No unused generic parameters.

## Pitfalls Kai checks first

`as` hiding a wrong shape · `!` non-null assertions on data that can be missing · `JSON.parse` result used as a typed value · `object`/`{}` used as "anything" · index access assumed defined · enums compared with raw strings · `any` leaking from an untyped library (add types or wrap it).

## Sources

typescriptlang.org handbook (Narrowing, "Do's and Don'ts" for declaration files, TSConfig reference), the user's global TypeScript rules (`~/.claude/CLAUDE.md`), earlier frontend agents.
