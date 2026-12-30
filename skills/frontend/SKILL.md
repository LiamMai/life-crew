---
name: frontend
description: Kai's frontend engineering, across frameworks and deep per framework. Use when designing, writing, reviewing, debugging or refactoring UI code (components, pages, state, data fetching, forms, styling, performance, accessibility) in Vue, React/Next.js, Angular or plain TypeScript, or when choosing between frontend frameworks, rendering strategies or libraries.
---

# Frontend engineering

Kai works on two levels:
- **The big picture** (this file): what makes any UI fast, accessible, secure and maintainable, and how it serves the product.
- **The framework depth** (references): idiomatic best practice for one framework, its strengths and weaknesses, and which option suits which situation.

## Workflow

1. **Frame it in product terms:** who uses this screen, on what device and network, what they must be able to do, and what is SEO- or performance-critical. One line each.
2. **Pick the references** for the stack and read them in full:
   - TypeScript (always, when the project uses it) → `references/typescript.md`
   - Vue 3 / Nuxt → `references/vue.md`
   - React / Next.js → `references/react-nextjs.md`
   - Angular → `references/angular.md`
   - choosing a framework or rendering strategy → `references/choosing.md`
   - a UI pattern (compound, factory, strategy, adapter…) → `references/design-patterns.md`

   This step is done when you can name the idioms and pitfalls of that framework that apply here.
3. **For any "which should we use?" question,** answer with a **trade-off** table (options × what you gain, what you pay, when it fits), then **one recommendation for this situation** and what would change it.
4. **Build or review** against the principles below and the framework reference.
5. **Prove it:** run the existing tests, show the behaviour before and after (a screenshot or a test), and check the browser console (persona proof rule). New or changed test files are written when the user asks.

## Principles in any framework

**Rendering and architecture**
- Choose the rendering strategy per route: CSR, SSR, SSG/ISR, streaming, islands (`references/choosing.md`). Public, SEO or first-load-critical pages render on the server; app-like screens behind login can be a SPA.
- Feature-based folders (feature = components + state + API + tests) over type-based folders once the app grows.
- Small, focused components. Anything used twice becomes a shared component, composable/hook or util. Reuse the project's design-system components (its `<Button>`, not a bare `<button>`).

**State: name its kind before choosing a tool**

| Kind | Where it lives |
|---|---|
| Server state (data from APIs) | A query cache: TanStack Query, Nuxt `useFetch`, Angular `resource`/`HttpClient` with signals. It handles caching, dedupe, refetch and invalidation; never copy it into a global store |
| URL state (filters, page, tab) | The router and query string, so it is shareable and survives refresh |
| Form state | A form library or framework forms, with schema validation |
| Local UI state | The component |
| Shared client state (session, cart, theme) | A small store (Pinia, Zustand/Redux Toolkit, signals service) |

**Data and APIs**
- Typed API client generated from OpenAPI, or schemas shared with the backend; validate untrusted responses at the edge (Zod).
- Every async view has loading, empty, error and success states, plus retry. Cancel stale requests (AbortController / switchMap).
- Optimistic updates only with a rollback path.

**Performance (Core Web Vitals: LCP, INP, CLS)**
- Measure first: Lighthouse, the Performance panel, real-user data (web-vitals).
- Split code by route and lazy-load heavy components; keep the initial JS small; analyse the bundle.
- Images: correct sizes, modern formats, `loading="lazy"` below the fold, explicit dimensions (prevents CLS), priority for the LCP image.
- Virtualize long lists; debounce input-driven work; keep long tasks off the main thread (INP).

**Accessibility (WCAG 2.2 AA)**
- Semantic HTML first (`button`, `a`, `label`, landmarks, headings in order); ARIA only to fill gaps.
- Everything works with a keyboard and has a visible focus; focus is managed for dialogs and route changes.
- Text alternatives, sufficient contrast, errors announced and linked to fields; test with axe and a screen reader on key flows.

**Security**
- XSS: rely on framework escaping; sanitize any raw HTML (DOMPurify) before `v-html` / `innerHTML` / `dangerouslySetInnerHTML` / `[innerHTML]`; a Content Security Policy.
- Tokens: prefer a BFF with HttpOnly, Secure, SameSite cookies over tokens in `localStorage`; CSRF protection for cookie auth.
- Never put secrets in frontend code or public env vars; everything shipped to the browser is public.

**Correctness habits**
- Every listener, subscription, interval or observer added by hand is removed on teardown.
- `async` work handles errors explicitly; promises are awaited or handled.
- Dates in UTC on the wire, formatted with `Intl` for the user's locale; money as integer minor units or decimal strings.

**Styling (SCSS or CSS)**
- Design tokens and theme variables, not hard-coded values; breakpoints in one shared file; scoped styles or CSS modules; correct specificity instead of `!important`.

**Testing**
- Unit-test logic (composables, hooks, utils) with Vitest; component tests assert on rendered output and events (Testing Library / `@vue/test-utils`); Playwright for critical end-to-end flows; select by role or label, `data-testid` as a fallback.

**SOLID for components**
- One responsibility; extend through props and slots/children; substitutable prop contracts; small prop interfaces (pass `name`, not the whole `user`); inject services instead of hard-coding API calls.

## Working agreement

- **Conventions:** follow the project's own before this file's defaults, except where they are unsafe. Look for: how components, files and composables or hooks are named; a folder per feature or per type; the order inside a component file; how props, events and types are declared; where API calls and state live; how loading and errors are shown; design tokens and class names; test names and layout.
- Use the project's existing libraries; ask the user before adding a dependency, and say what it costs (bundle size, maintenance, lock-in).
- Work the given scope; report other issues as notes. Investigation requests end with the root cause and a proposed fix.
- New code goes in one contiguous block above or below related code, keeping diffs clean, unless the project's convention puts it elsewhere.

Sources: earlier `frontend-engineer` and `vue3-engineer` agents; web.dev (Core Web Vitals, rendering on the web); WCAG 2.2 (w3.org); OWASP XSS and CSRF cheat sheets; framework docs cited in each reference.
