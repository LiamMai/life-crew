# Frontend design patterns reference

Ten frontend design patterns, each with real depth (not just a toy snippet): what it is, the problem it solves, when to reach for it vs. avoid it, the tradeoffs, where it actually shows up in the wild, and how it maps onto Vue 3 idioms. Read this file directly rather than researching these from scratch or fetching the source article — it's all here.

---

## 1. Compound Component

**Definition** — A set of components that share implicit state through a common parent, without the consumer having to wire that state through props manually. The parent owns the state; children read/write it via context (React) or `provide`/`inject` (Vue) rather than through explicit prop passing at every level.

**Problem it solves** — Building a flexible, declarative API for UI that's inherently made of related parts (tabs, accordions, select/option, menu/menu-item) without forcing the consumer to manage cross-child state (e.g. "which tab is active") by hand, and without collapsing everything into one giant monolithic component with a config-object API.

**When to use** — Multi-part UI where the parts are always used together and need to coordinate (Tabs/TabPanel, Accordion/AccordionItem, Select/Option, Menu/MenuItem, Form/FormField). When you want the *consumer* to control composition/order/markup while you control the *behavior*.

**When to avoid** — Single, self-contained components with no child coordination — a compound API adds indirection for no benefit. Also avoid when the child set is fixed and small enough that just passing a config array/prop is simpler and more discoverable.

**Tradeoffs** — Implicit coupling between parent and children (a child rendered outside its parent silently breaks or errors); harder to statically type/discover the contract than plain props; consumers must know "these components go together," which isn't always obvious from imports alone.

**Real-world examples** — Radix UI, Headless UI, React Aria all use this pattern extensively for accessible primitives; native HTML `<select>`/`<option>` and `<table>`/`<tr>`/`<td>` are compound-shaped by nature.

**Vue 3 mapping** — `provide`/`inject` for the shared implicit state (e.g. a `Tabs` component provides `activeTab` + a setter; each `Tab` injects and reads/writes it), combined with default or scoped slots so the consumer controls markup/order. This is the idiomatic Vue 3 replacement for React context in this pattern.

```ts
// Tabs.vue (parent) — script setup
const active = ref(0)
provide('tabs', { active, select: (i: number) => (active.value = i) })
```
```ts
// Tab.vue (child)
const { active, select } = inject('tabs')!
```

---

## 2. Factory

**Definition** — A function (or composable) that encapsulates the logic for creating an object/component/element, returning different concrete results based on input, so callers depend on the factory's interface rather than on concrete constructors directly.

**Problem it solves** — Removes repeated `if`/`switch` branching for "which variant do I render/construct" from call sites, centralizing that decision in one place. Useful when the set of variants is likely to grow or when construction has non-trivial setup logic.

**When to use** — Dynamic form field rendering (text/select/checkbox from a schema), notification/toast variants, chart-type selection, or any place you're mapping a discriminant value to one of several component/class types.

**When to avoid** — When there are only 1-2 variants and unlikely to grow — a direct `v-if`/ternary is clearer. Don't build a factory "just in case" for hypothetical future variants (YAGNI).

**Tradeoffs** — Adds a layer of indirection between "what type is this" and "what actually renders," which can make tracing behavior harder in a debugger; the factory itself becomes a growing switch statement that needs its own tests.

**Real-world examples** — Icon libraries resolving a name string to a component; form-builder libraries (Formik plugins, VeeValidate schema-driven fields); UI kits' `createXxx` helpers.

**Vue 3 mapping** — A plain factory function or a composable that returns a component reference/config object, consumed via Vue's built-in dynamic component: `<component :is="resolveFieldComponent(field.type)" v-bind="field.props" />`.

```ts
function resolveFieldComponent(type: FieldType) {
  const map = { text: TextField, select: SelectField, checkbox: CheckboxField } as const
  return map[type]
}
```

---

## 3. Higher-Order Component (HOC)

**Definition** — A function that takes a component and returns a new, enhanced component wrapping it — structurally the Decorator pattern applied to components. The wrapper adds behavior (loading state, auth gating, data injection) around the original without modifying it.

**Problem it solves** — Sharing cross-cutting behavior (loading spinners, permission checks, analytics tracking, data fetching) across many otherwise-unrelated components without copy-pasting that logic into each one.

**When to use** — Historically: React, before hooks existed, for exactly this kind of logic reuse (`connect()` from react-redux is the canonical example).

**When to avoid (and what to use instead)** — In modern React, hooks have mostly replaced HOCs because HOCs cause "wrapper hell" (deeply nested component trees that show up as noise in devtools and stack traces), prop-name collisions between what the HOC injects and what the wrapped component already expects, and harder-to-follow static typing (the wrapped component's prop types have to account for props the HOC strips or injects). **In Vue 3 this pattern is not idiomatic at all** — composables solve the same cross-cutting-logic problem without wrapping the component tree.

**Tradeoffs** — Wrapper nesting, prop collisions, and type-inference friction, as above; also makes it harder for a component's own props/behavior to be understood by reading it in isolation.

**Real-world examples** — `react-redux`'s `connect()`, older `react-router`'s `withRouter()` — both largely superseded by hooks (`useSelector`/`useDispatch`, `useNavigate`) in modern code.

**Vue 3 mapping** — Use a composable (`useLoading()`, `useAuth()`, `usePermission()`) that the component calls directly in `<script setup>`, rather than wrapping the component. If you truly need to inject behavior around a component's *render output* (not just its logic) without editing it, the closest Vue equivalent is a renderless component or a higher-order composable that returns render-affecting state — but reach for a plain composable first in nearly every real case.

```ts
// Instead of withLoading(MyComponent), do:
const { isLoading, data } = useAsyncData(() => fetchThing())
```

---

## 4. Observer

**Definition** — An object (the "subject") maintains a list of dependents ("observers") and notifies them automatically of any state change, without the subject needing to know what the observers do with that notification. Also known as publish/subscribe.

**Problem it solves** — Decouples "something changed" from "what happens as a result" — any number of independent listeners can react to a state change without the state owner knowing about them individually. It's the foundational pattern underneath essentially all reactive UI state management.

**When to use** — Any time multiple, independent parts of an app need to react to the same state change (global stores, event buses, real-time data feeds). In practice in Vue you rarely implement this by hand — the framework already gives it to you.

**When to avoid** — Hand-rolling a subscribe/notify system when the framework's built-in reactivity already does this — that's reinventing (and likely under-engineering) something Vue's runtime already handles correctly, including edge cases like batching and cleanup.

**Tradeoffs** — Can make data flow hard to trace ("who's listening to this, and why did it re-run") if overused or if subscriptions aren't cleaned up — a classic source of memory leaks and surprising re-renders.

**Real-world examples** — Redux's store subscription model, RxJS Observables, native DOM `EventTarget`/`addEventListener`, and — most relevantly here — **Vue 3's own reactivity system**.

**Vue 3 mapping** — This pattern isn't something you build in Vue 3, it's the thing Vue 3 *is*: `ref`/`reactive` are observable subjects, and `watch`/`watchEffect`/computed properties/template re-renders are the observers, all wired automatically by the reactivity system (which itself is built on JS `Proxy` — see Proxy below). When you write a composable, you're composing on top of this existing Observer implementation, not reimplementing it. Reach for a manual event bus (`mitt`, or a `provide`d emitter) only for truly decoupled cross-tree communication that doesn't fit parent/child props or a shared store.

---

## 5. Flux

**Definition** — An architecture enforcing strictly unidirectional data flow: an **Action** describes what happened → a **Dispatcher** routes it → a **Store** updates state in response → the **View** re-renders from the new state → user interaction in the View creates the next Action, closing the loop. No component ever mutates another's state directly.

**Problem it solves** — In large apps with many components reading and writing shared state, bidirectional/ad-hoc data flow makes it very hard to reason about "what changed this value and why." Flux's one-way cycle makes state changes traceable and reproducible.

**When to use** — App-wide state shared across many unrelated components, especially when you need predictable, debuggable state transitions (time-travel debugging, action logs).

**When to avoid** — Local, single-component state — routing everything through a global unidirectional store for state only one component cares about is pure overhead.

**Tradeoffs** — More ceremony/boilerplate per state change (action creators, dispatch calls) than just mutating a local variable; a learning curve for contributors unfamiliar with the flow.

**Real-world examples** — Facebook's original Flux, Redux (its most popular descendant), Vuex (Vue's own Flux-lineage store, now largely superseded).

**Vue 3 mapping** — **Pinia** is the modern, idiomatic descendant of this pattern in the Vue ecosystem: components call **actions**, actions mutate **state**, **getters** derive read-only views of it, and components re-render reactively off state/getter changes — the same unidirectional discipline, with far less boilerplate than classic Flux/Vuex. Keep the discipline even though Pinia doesn't force a separate dispatcher: always mutate store state through actions, never by reaching into `store.someField = x` from a component.

---

## 6. Container-Presentational

**Definition** — Splitting a UI concern into two parts: a **container** that owns data-fetching/state/business logic, and a **presentational** component that receives data via props and only renders — no knowledge of where its data came from.

**Problem it solves** — Improves reusability (the presentational half can be reused with any data source, or tested/Storybook'd with static props) and separates "what does this look like" from "where does this data come from," which are two different concerns that change for different reasons.

**When to use** — Any component currently mixing data-fetching/business logic with markup, especially if you want to reuse the display logic elsewhere or unit-test it without mocking network calls.

**When to avoid** — Small, simple components where the split adds a file and an indirection layer without a real reuse or testing benefit. In Composition-API-style frameworks specifically, prefer splitting *logic into a composable* over splitting into two components — see the Vue mapping below.

**Tradeoffs** — Doubles the file count per feature; can become an over-applied ritual ("every component needs a container") rather than a response to an actual reuse/testing need.

**Real-world examples** — Classic pre-hooks React (`UserContainer.jsx` + `UserView.jsx`), still common in Angular's smart/dumb component convention.

**Vue 3 mapping** — Composition API already gives you this split without doubling components: pull the data-fetching/business logic into a **composable** (`useUser()`), and keep the component itself purely presentational, receiving the composable's return values. Reserve an actual two-component container/presentational split for cases where you specifically want a reusable, composable-agnostic presentational component (e.g. a design-system component that different pages feed different data into) — otherwise this collapses into the Single Responsibility guidance already in this agent's SOLID section.

---

## 7. Strategy

**Definition** — Defines a family of interchangeable algorithms/behaviors behind a common interface, and lets the caller select which one to use at runtime, instead of branching on type inside the algorithm itself.

**Problem it solves** — Eliminates long `if`/`switch` chains for "which validation/pricing/sorting rule applies here," and lets new strategies be added without touching the code that uses them (Open/Closed).

**When to use** — Field validation rules, pricing/discount rules, sort/filter comparators, payment method handling — anywhere you have several interchangeable ways to do the same conceptual operation, selected by some runtime condition.

**When to avoid** — Only one or two fixed behaviors that are unlikely to grow — a direct conditional is more readable than a strategy map for two cases.

**Tradeoffs** — Adds a layer of indirection (you now trace through a lookup instead of a straight `if`), and each strategy needs to genuinely share a common interface or the abstraction leaks.

**Real-world examples** — Form-validation libraries' rule sets (`required`, `email`, `minLength`, each implementing the same "validate(value) → error | null" interface); payment SDKs selecting a processor at checkout.

**Vue 3 mapping** — A composable or a plain object/map of functions keyed by strategy name, selected at runtime and invoked uniformly:

```ts
const strategies: Record<string, (v: string) => string | null> = {
  required: (v) => (v ? null : 'Required'),
  email: (v) => (/\S+@\S+\.\S+/.test(v) ? null : 'Invalid email'),
}
const errors = computed(() => rules.value.map((r) => strategies[r](value.value)).filter(Boolean))
```

---

## 8. Proxy

**Definition** — Wraps another object and intercepts operations on it (get/set/method calls), allowing extra behavior — caching, validation, logging, lazy initialization — without the object itself or its consumers needing to know about the interception.

**Problem it solves** — Adds cross-cutting behavior (most commonly caching or access control) around an existing object/function transparently, so callers keep using the same interface.

**When to use** — Caching expensive/repeated calls (API fetches, computed-heavy lookups), lazy-initializing an expensive resource only on first real access, logging/auditing access to an object, or enforcing read-only/validated access to state.

**When to avoid** — When the "interception" is really just business logic that belongs directly in the function — don't reach for a Proxy wrapper to avoid naming a concern properly.

**Tradeoffs** — Debugging gets harder because the object you're inspecting isn't the "real" one — behavior can be one hop removed from where it appears to happen; native `Proxy` also has a (usually negligible) performance cost per intercepted operation.

**Real-world examples** — API client libraries wrapping fetch calls with an in-memory cache; **Vue 3's reactivity system itself**, which wraps `reactive()` objects in a native JS `Proxy` to intercept property get/set and trigger dependency tracking/updates — this is *why* Vue 3 reactivity works on plain objects without needing manual getter/setter boilerplate (unlike Vue 2's `Object.defineProperty` approach).

**Vue 3 mapping** — You get this pattern for free at the framework level (`reactive()` = Proxy under the hood). For the application-level use case (API response caching), wrap the fetch in a composable that checks an in-memory/`ref` cache before hitting the network:

```ts
const cache = new Map<string, User>()
async function fetchUser(id: string) {
  if (cache.has(id)) return cache.get(id)!
  const user = await api.get(`/users/${id}`)
  cache.set(id, user)
  return user
}
```

---

## 9. Adapter

**Definition** — Translates one interface into another that the consuming code expects, without changing either side — sits between an external shape and the shape your app actually wants to work with.

**Problem it solves** — Isolates the rest of the app from an external API's/library's specific shape, so a backend contract change, a third-party library swap, or a migration only requires updating the adapter, not every call site.

**When to use** — Consuming a third-party API whose response shape doesn't match your internal domain model; swapping one library for another with a different interface; incremental migrations where old and new data shapes need to coexist temporarily.

**When to avoid** — Wrapping an interface that's already exactly what you need — an adapter with a 1:1 passthrough mapping is pure ceremony.

**Tradeoffs** — One more layer to maintain and keep in sync if the external shape changes; can hide a genuinely leaky abstraction if the "adapted" shape still leaks external-API quirks through it.

**Real-world examples** — Normalizing REST API snake_case fields into camelCase domain objects; wrapping different payment providers (Stripe vs. PayPal) behind one internal `PaymentGateway` interface; DB-layer adapters that let the same app code run against multiple database drivers.

**Vue 3 mapping** — A plain adapter function (or a composable that calls it right after fetching), used at the data-fetching boundary before the response ever reaches a component or store:

```ts
function adaptUser(apiUser: ApiUserDto): User {
  return { id: apiUser.user_id, name: apiUser.full_name, email: apiUser.email_address }
}
```

---

## 10. Lazy Loading

**Definition** — Defers loading a resource (a component, a route's code, an image, a data set) until it's actually needed, instead of upfront.

**Problem it solves** — Reduces initial bundle size/parse time and time-to-interactive by not shipping code the user may never visit or need immediately.

**When to use** — Route-level code splitting (almost always worth it), heavy/rarely-used components (a rich text editor, a chart library, a modal that's opened rarely), below-the-fold images.

**When to avoid** — Small components on the critical path/above the fold — lazy-loading something the user sees immediately just adds a loading-state flicker and a network waterfall for no bundle-size benefit.

**Tradeoffs** — Requires a loading-state UX (spinner/skeleton) for the gap between "needed" and "loaded"; can introduce waterfalls if overused for many small, interdependent pieces; adds a bit of async complexity (error boundaries for failed chunk loads) that eager loading doesn't need.

**Real-world examples** — React's `lazy()` + `Suspense`; nearly every production SPA's route-level code splitting; native `<img loading="lazy">` for offscreen images.

**Vue 3 mapping** — `defineAsyncComponent()` paired with `<Suspense>` and a fallback slot for component-level lazy loading, and dynamic `import()` in route definitions for route-level code splitting (Vue Router resolves these automatically). Already the established pattern in this agent's Performance section — this entry is the "why," that one is the "how."

---

## Best practices (source article's conclusion)

- **Don't force a pattern onto a problem that doesn't have it.** A pattern should solve a real, present pain (duplicated logic, unmanageable branching, unclear data flow) — not be applied speculatively because it's "best practice."
- **Prefer clear naming over cleverness.** A well-named plain function often communicates intent better than a pattern name that requires the reader to already know the pattern.
- **Let patterns emerge naturally.** Start with the simplest thing that works; refactor toward a named pattern once the repeated shape actually appears in the code, rather than architecting for it upfront.

## Sources

- Mia Salazar, ["Design Patterns in Front-end: Building Smarter, Scalable Interfaces"](https://dev.to/miasalazar/design-patterns-in-front-end-building-smarter-scalable-interfaces-2hne), dev.to — pattern list and toy examples, expanded here with definitions, tradeoffs, real-world usage, and Vue 3 mappings.
- Compiled 2026-09-03.
