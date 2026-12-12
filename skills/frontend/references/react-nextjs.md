# React and Next.js

> React and Next.js move fast (React 19, React Compiler 1.0 in late 2025, Next.js App Router caching changes across 15–16). Kai checks react.dev and nextjs.org for the versions in `package.json` before relying on a version-specific point.

## Fit

| Strengths | Weaknesses |
|---|---|
| The largest ecosystem and job market; many libraries and examples | A library, not a framework: routing, data, forms and state are separate choices (decision fatigue, inconsistent codebases) |
| A simple mental model: UI = f(state); JSX is just JavaScript | Re-render model needs care (memoization, effect misuse), partly eased by the React Compiler |
| Server Components and streaming (through Next.js) for fast, SEO-friendly apps | The Next.js App Router adds real complexity: server/client boundaries, caching layers, frequent changes |
| React Native for mobile reuse | Effects are the most common source of bugs |

**Choose React/Next.js when:** you need the biggest hiring pool and ecosystem, SEO-heavy product pages (Next.js), or mobile reuse. **Prefer Vue/Nuxt or Angular when:** the team already knows them or wants one cohesive official toolset.

## Key decisions

| Decision | Choose when |
|---|---|
| **Next.js App Router** | New Next.js apps: Server Components by default, streaming, layouts, Server Actions |
| **Pages Router** | Existing apps; migrate route by route |
| **Vite + React SPA** | Apps behind login with no SEO need, simpler hosting and mental model |
| **Server Component vs Client Component** | Server (default): data fetching, secrets, heavy libraries, static content. Client (`'use client'`): state, effects, event handlers, browser APIs. Keep client components small, at the leaves |
| **Server state** | TanStack Query in client components; `fetch` in Server Components plus Next caching/revalidation |
| **Client state** | `useState`/`useReducer` locally; Context for low-frequency values (theme, auth user); Zustand for simple shared state; Redux Toolkit for large apps with complex flows and DevTools needs |
| **Forms** | React Hook Form + Zod (client); Server Actions + `useActionState` (React 19) for progressive enhancement |
| **Styling** | CSS Modules or Tailwind; avoid runtime CSS-in-JS with Server Components |

## Best practices

**Components and hooks**
- Rules of hooks: call them at the top level only, in the same order; custom hooks (`useXxx`) for reused logic.
- Keep state minimal and derive the rest during render. Never store derived data in state or sync it with effects.
- **You might not need an effect:**
  - transform data during render;
  - handle user actions in event handlers;
  - reset state with a `key`;
  - fetch through a data library or framework.

  Effects are for synchronizing with external systems, with cleanup.
- Stable unique `key`s for lists (never the index for reorderable lists).
- Lift state only as far as needed; colocate otherwise. Compose with `children` instead of prop drilling.

**Rendering performance**
- Measure with the React DevTools Profiler first.
- With the React Compiler enabled, skip manual `useMemo`/`useCallback`/`memo` except where profiling shows a need. Without it, memoize expensive calculations and the props of memoized children.
- Split Context by update frequency; virtualize long lists; `lazy()` + `<Suspense>` for code splitting; `useTransition`/`useDeferredValue` to keep input responsive.

**Next.js**
- Fetch data in Server Components close to where it's used; parallelize with `Promise.all`; stream slow parts behind `<Suspense>` with `loading.tsx`.
- Treat every **Server Action as a public HTTP endpoint**: validate input (Zod), authenticate and authorize inside it.
- Caching and revalidation: know which layer caches what for your Next.js version (data cache, full route cache, router cache, `use cache` / Cache Components); revalidate on mutation (`revalidatePath`/`revalidateTag`).
- `server-only` imports for modules with secrets; only `NEXT_PUBLIC_` env vars reach the browser.
- `next/image`, `next/font`, the Metadata API for SEO; middleware kept light.

**Errors**
- Error boundaries (`error.tsx` in Next.js, or a boundary component) per route segment; `not-found.tsx`.

**Testing**
- Vitest or Jest + React Testing Library (query by role, test behaviour); Playwright end to end; MSW for API mocking.

## Pitfalls Kai checks first

Effects syncing derived state · missing effect cleanup or dependencies · fetching in `useEffect` without cancellation or a race guard · index keys · huge Context values re-rendering everything · `'use client'` at the top of the tree · unvalidated Server Actions · secrets imported into client components · stale caches after mutations.

## Sources

react.dev (Thinking in React, You Might Not Need an Effect, Rules of Hooks, React Compiler), nextjs.org docs (App Router, data fetching, caching, Server Actions security), TanStack Query docs.
