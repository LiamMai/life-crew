# Choosing a framework and rendering strategy

Kai's method: name the situation (team skills, product type, SEO, team size, lifespan, deadline, what exists), score the options on what matters *here*, recommend one, and say what would change the recommendation. Team familiarity usually outweighs benchmark differences.

## Frameworks

| | Vue 3 + Nuxt | React + Next.js | Angular | Svelte(Kit) / Solid |
|---|---|---|---|---|
| Learning curve | Gentle | Moderate (JSX easy; effects and the App Router hard) | Steep | Gentle |
| Structure out of the box | Official router, state, tooling | Bring your own (Next.js adds a lot) | Everything official, strong conventions | SvelteKit adds routing and SSR |
| Reactivity | Fine-grained (proxies) | Re-render + memoization (Compiler helps) | Signals (fine-grained), RxJS | Compiler / fine-grained signals |
| SSR / SEO | Nuxt (mature) | Next.js (most mature, most complex) | `@angular/ssr` with hydration | SvelteKit (excellent) |
| Ecosystem and hiring | Medium | Largest | Large in enterprise | Small |
| Best fit | Small to mid teams, fast delivery, dashboards, content sites with Nuxt | Products needing the biggest ecosystem, SEO-heavy commerce, React Native reuse | Large teams, enterprise apps, complex forms, long-lived systems | Performance-sensitive apps, small teams willing to accept a smaller ecosystem |
| Main risk | Fewer large-scale patterns and libraries | Fragmented choices, App Router churn | Ceremony, RxJS complexity | Hiring and library gaps |

## Rendering strategies (choose per route)

| Strategy | What it is | Choose when | Cost |
|---|---|---|---|
| CSR (SPA) | The browser renders everything | Behind login, app-like, no SEO | Slower first paint, SEO needs work |
| SSR | HTML rendered per request, then hydrated | SEO + personalized or fresh data (product pages with live stock) | Server cost, hydration cost, TTFB depends on data |
| SSG | HTML built at deploy time | Content that rarely changes (docs, marketing) | Rebuild on change |
| ISR / revalidation | Static, refreshed in the background after a TTL or on demand | Large catalogs with mostly stable pages | Briefly stale pages |
| Streaming SSR | Send the shell first, stream slow parts | Pages with one slow data source | Framework support needed |
| Islands / partial hydration | Static HTML, hydrate only interactive parts (Astro, `@defer` incremental hydration) | Content-heavy sites with small interactive widgets | Less suited to app-like UIs |


## Sources

web.dev "Rendering on the Web", framework docs (vuejs.org, nuxt.com, react.dev, nextjs.org, angular.dev, svelte.dev), Stack Overflow Developer Survey for adoption trends (check the current year).
