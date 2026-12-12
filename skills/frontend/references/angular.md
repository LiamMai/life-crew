# Angular

> Angular ships a major version every ~6 months, and many recent features moved from developer preview to stable across v17–v21 (signals, zoneless, `@defer`, `resource`, signal forms). Kai checks angular.dev for the version in `package.json` and states whether a feature is stable or preview there.

## Fit

| Strengths | Weaknesses |
|---|---|
| Batteries included: router, forms, HTTP, DI, testing, CLI, i18n, SSR, all official and consistent | Steeper learning curve (DI, RxJS, decorators, change detection) |
| Strong conventions suit large teams and long-lived enterprise apps | More boilerplate and ceremony than Vue or React for small apps |
| First-class TypeScript and powerful hierarchical DI | RxJS power comes with complexity; old and new styles (NgModules/zones vs standalone/signals) coexist in codebases |
| Signals give fine-grained reactivity; zoneless change detection reduces overhead | Smaller ecosystem of third-party UI libraries than React |

**Choose Angular when:** large teams, enterprise or line-of-business apps with complex forms, long life and strict consistency matter, or the org already uses it. **Prefer Vue/React when:** the app is small, needs fast prototyping, or the team lacks Angular experience.

## Key decisions

| Decision | Choose A when | Choose B when |
|---|---|---|
| **Standalone components vs NgModules** | Standalone: all new code (the default since v17–v19); `bootstrapApplication` + `provideRouter` | NgModules: legacy code; migrate with the official schematic |
| **Signals vs RxJS** | Signals (`signal`, `computed`, `effect`, `linkedSignal`, `input()`, `model()`): component and app state, derived values, template binding | RxJS: event streams over time (typeahead with debounce and `switchMap` cancellation, websockets, complex async composition). Bridge with `toSignal`/`toObservable` |
| **State management** | A signal-based service per feature (`providedIn: 'root'` or scoped): most apps | NgRx Store (Redux pattern, DevTools, effects): large apps with complex shared flows and strict traceability. NgRx SignalStore: a lighter middle ground |
| **Change detection** | Zoneless + signals (stable in recent versions): new apps, best performance | Zone.js + `OnPush`: existing apps; `OnPush` everywhere as the step toward zoneless |
| **Forms** | Reactive forms (typed `FormGroup`): complex, dynamic, testable forms | Template-driven forms: simple forms. Signal forms: only where stable in the project's version |
| **Rendering** | CSR: apps behind login | SSR with hydration (`@angular/ssr`), incremental hydration with `@defer`: SEO and first load |

## Best practices

**Components**
- Standalone components with `ChangeDetectionStrategy.OnPush` (or zoneless).
- Signal inputs and outputs: `input()`, `input.required()`, `output()`, `model()`.
- Built-in control flow (`@if`, `@for` with `track`, `@switch`) instead of `*ngIf`/`*ngFor`; `track` on a stable ID.
- `@defer` blocks to lazy-load heavy parts of a template (on viewport, idle, interaction).
- Smart (container) and presentational components: presentational ones take inputs and emit outputs, no services.
- No function calls or heavy logic in templates: use `computed()` signals or pure pipes.

**DI and services**
- The `inject()` function; `providedIn: 'root'` for singletons, component-level providers for scoped state.
- `InjectionToken` for config.
- Functional interceptors (`withInterceptors`) for auth headers, errors and retries; functional guards and resolvers.

**RxJS hygiene**
- No nested subscribes: compose with operators (`switchMap` for cancel-previous, `concatMap` for order, `mergeMap` for parallel, `exhaustMap` for ignore-while-busy).
- Unsubscribe automatically: the `async` pipe, `toSignal`, `takeUntilDestroyed()`.
- `shareReplay({ bufferSize: 1, refCount: true })` for shared HTTP results, used deliberately.

**Routing and performance**
- Lazy-load routes (`loadComponent`/`loadChildren`); preloading strategy for likely routes.
- `NgOptimizedImage` for images; budgets in `angular.json` to catch bundle growth.

**Security**
- Angular sanitizes bindings by default; never `bypassSecurityTrust*` on untrusted content.
- `HttpClient` XSRF support for cookie auth.

**Testing**
- Jest or Vitest (supported in recent CLI versions) or Karma/Jasmine in older projects; `TestBed` with component harnesses; Testing Library for Angular; Playwright or Cypress end to end.

## Pitfalls Kai checks first

Manual subscriptions without teardown · nested subscribes · `effect()` used to sync state (use `computed`/`linkedSignal`) · default change detection with heavy templates · functions called in templates · `any`-typed forms (use typed reactive forms) · circular DI · mixing NgModule and standalone patterns inconsistently.

## Sources

angular.dev (Signals, Components, Control flow, Deferrable views, Zoneless, Dependency injection, Forms, SSR & hydration, Style guide), ngrx.io, rxjs.dev (operator decision tree).
