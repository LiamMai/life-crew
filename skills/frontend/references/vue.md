# Vue 3 (and Nuxt)

> Kai checks vuejs.org / nuxt.com for the version in `package.json` before relying on a version-specific point (marked with the minor version that introduced it).

## Fit

| Strengths | Weaknesses |
|---|---|
| Gentle learning curve; single-file components keep template, logic and style together | Smaller ecosystem and job market than React in many regions |
| Fine-grained reactivity: components re-render only when what they read changes, with little manual memoization | Reactivity has sharp edges (destructuring loses it, `ref` vs `reactive`) |
| Official, cohesive tooling: Vue Router, Pinia, Vite, Vue DevTools, Nuxt | Two API styles (Options and Composition) in the wild split examples and codebases |
| Good TypeScript support with `<script setup lang="ts">` and vue-tsc | Fewer large-scale reference architectures than Angular |

**Choose Vue when:** the team values approachability and speed, you're building dashboards, admin apps, progressive enhancement of server-rendered pages, or the team already knows it. Pair with **Nuxt** for SSR/SSG/SEO.

## Key decisions

| Decision | Choose A when | Choose B when |
|---|---|---|
| **Composition API vs Options API** | Composition (`<script setup>`): all new code; logic reuse through composables; best TypeScript inference | Options: maintaining an existing Options codebase; migrate gradually rather than mixing styles in one component |
| **`ref` vs `reactive`** | `ref`: the default for everything (primitives and objects); replaceable, destructure-safe when returned from composables | `reactive`: a grouped local object you never replace or destructure (else `toRefs`) |
| **`computed` vs `watch` vs `watchEffect`** | `computed`: derived values (cached, pure, no side effects) | `watch`: side effects on specific sources, with old/new values and `immediate`/`deep` options. `watchEffect`: side effects that track whatever they read; less explicit |
| **Pinia vs composable vs `provide`/`inject`** | Pinia: shared app state with actions, getters, DevTools and SSR safety | Composable with module-level state: small shared state in a SPA (not SSR-safe: state leaks across requests on a server). `provide`/`inject`: state scoped to a component subtree (compound components, forms) |
| **Server state** | TanStack Vue Query or Nuxt `useFetch`/`useAsyncData`: caching, dedupe, refetch | Pinia for server data only when the app is small and simple; otherwise it reinvents a query cache |
| **`v-if` vs `v-show`** | `v-if`: rarely toggled, expensive subtrees (not rendered at all) | `v-show`: frequently toggled (CSS display only) |
| **Vite SPA vs Nuxt** | SPA: behind login, no SEO, simple hosting | Nuxt: SEO, fast first paint, SSR/SSG/hybrid per route, file routing, server routes |
| **Props vs slots** | Props: data and configuration | Slots: markup the parent controls; scoped slots to expose child data |

## Best practices

**Components**
- `<script setup lang="ts">`; `defineProps<Props>()` + `withDefaults()` (or reactive props destructure with defaults, 3.5); `defineEmits<Emits>()`.
- `defineModel()` (3.4) for `v-model` on components instead of a manual prop + emit pair.
- `useTemplateRef()` (3.5) for template refs.
- Props down, events up. Never mutate a prop: emit or use `defineModel`.
- Runtime validation for props fed by untrusted data.
- Slots instead of markup-shaped props; scoped slots instead of a variant-prop matrix. A renderless component when behaviour is shared but markup varies.
- `<component :is>` with a computed type instead of long `v-if` chains.
- Thin templates: move logic to `computed` or composables. Render functions (`h()`) only when templates can't express it.
- A stable `:key` on `v-for` (an ID, never the index for reorderable lists); never `v-if` together with `v-for` on one element.

**Reactivity**
- `toRefs()` before destructuring reactive objects; `storeToRefs()` for Pinia stores.
- `shallowRef`/`shallowReactive` for large or wholesale-replaced data; `markRaw()` for third-party instances (charts, maps, editors).
- Avoid `deep: true` watchers on big objects: watch a getter for the specific field.
- `nextTick()` only when you truly need the updated DOM.

**Composables**
- Only for logic actually reused; named `useXxx`; return refs, exposing `readonly()` state plus functions that change it.
- Clean up in `onScopeDispose`/`onUnmounted` (listeners, intervals, observers); VueUse has battle-tested ones.

**Pinia**
- Setup-style stores (`defineStore('cart', () => {...})`) for TypeScript consistency.
- State changes through actions, with loading and error state; one store per domain concept; no giant root store.

**Router**
- Lazy-load routes (`component: () => import(...)`); typed route params; navigation guards for auth checks (always re-checked by the API).

**Performance**
- `v-memo` / `v-once` for proven expensive subtrees; virtual scrolling for long lists; `defineAsyncComponent()` + `<Suspense>` with a fallback.
- Measure with Vue DevTools' performance timeline before optimizing.

**Errors and safety**
- `onErrorCaptured()` for component boundaries; `app.config.errorHandler` as the global fallback.
- `v-html` only with sanitized content.

**Nuxt specifics**
- `useFetch`/`useAsyncData` instead of raw `fetch` in `setup` (avoids double fetching on SSR and hydration).
- `useState` or Pinia for SSR-safe shared state.
- `runtimeConfig` keeps secrets server-only (`public` is shipped to the browser).
- `<ClientOnly>` for browser-only widgets.
- Route rules choose SSR, SSG, ISR or SPA per route.

**Testing**
- Vitest + `@vue/test-utils` (or Testing Library for Vue): assert on output and emitted events.
- Test composables on their own; Playwright end to end.

## Pitfalls Kai checks first

Destructured reactive or props losing reactivity (before 3.5's reactive props destructure) · mutating props · module-level state under SSR · index used as `key` · `v-if` with `v-for` · watchers instead of `computed` · listeners not cleaned up · heavy third-party objects made deeply reactive · Options and Composition mixed in one component.

## Sources

vuejs.org guide (Reactivity Fundamentals, Composables, Performance, TypeScript with Composition API, Style Guide), pinia.vuejs.org, router.vuejs.org, nuxt.com docs (data fetching, state management, runtime config), earlier `vue3-engineer` agent.
