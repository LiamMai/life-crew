# .NET / ASP.NET Core / EF Core

> Version-sensitive points are marked with the release that introduced them. Kai checks learn.microsoft.com for the version the project targets before relying on one (`<TargetFramework>` in the `.csproj`).

## Fit

| Strengths | Weaknesses |
|---|---|
| High throughput (Kestrel, async I/O), strong typing, first-class DI, configuration, logging, OpenTelemetry built in | Heavier mental model than minimal Node stacks for tiny services |
| One ecosystem for APIs, workers, real-time (SignalR), gRPC, desktop, cloud (Azure first-class, runs anywhere on Linux containers) | Several popular community libraries moved to commercial licences in 2025 (MediatR, AutoMapper, MassTransit v9): check licence before adding |
| LTS releases every two years (even numbers), STS between them | Native AOT limits reflection-heavy libraries (EF Core AOT support is partial) |
| EF Core gives productive, typed data access with migrations | ORM abstraction can hide expensive SQL if nobody reads the generated queries |

**Choose .NET when:** the team knows C#, the domain is complex (rich business rules, transactions), you need sustained performance, or the org is Microsoft/Azure-centred. **Think twice when:** the service is a thin edge function or the team is JavaScript-only.

## Key decisions

| Decision | Option A: choose when | Option B: choose when |
|---|---|---|
| **Minimal APIs vs controllers** | Minimal APIs: new projects (Microsoft's current recommendation), small to medium APIs, AOT, vertical slices; use route groups, endpoint filters, `TypedResults` | Controllers: large existing MVC codebases, heavy use of action filters, model-binding conventions, or teams used to them. Both are fully supported; consistency inside one app matters more |
| **EF Core vs Dapper / raw SQL** | EF Core: most CRUD and domain logic, change tracking, migrations, LINQ composability | Dapper: hot read paths, complex reporting SQL, stored procedures, bulk reads where you want exact SQL. Mixing both in one app is common and fine (Dapper for queries, EF for commands) |
| **Layered / Clean Architecture vs Vertical Slices** | Clean: large domain, several UIs or integrations, long-lived system with a team that keeps the boundaries | Vertical slices (one folder per feature: endpoint + handler + validation + data): CRUD-heavy apps, small teams, fast change; less ceremony. Start simple; add layers when the pain shows |
| **MediatR / mediator vs plain services** | Mediator: you want a pipeline (validation, logging, transactions) around every request, CQRS style | Plain injected services or handlers: fewer indirections, easier navigation, no licence question. Endpoint filters and decorators cover most pipeline needs |
| **Mapping: AutoMapper vs Mapperly vs manual** | Mapperly: source-generated, compile-time checked, fast, AOT-friendly | Manual `ToDto()` extension methods: explicit, debuggable, zero dependency. AutoMapper: only where already used (runtime reflection, mistakes surface at runtime, commercial licence) |
| **Validation** | FluentValidation: complex, conditional or reusable rules | DataAnnotations: simple shape checks; built-in minimal-API validation (`AddValidation`, .NET 10) |
| **Caching** | `IMemoryCache`: single instance, tiny data | `HybridCache` (.NET 9): in-memory L1 + distributed L2 (Redis) with **stampede protection** and tag invalidation; the default for multi-instance services. Output caching (.NET 7) for whole HTTP responses. `IDistributedCache` alone is lower level |
| **Background work** | `BackgroundService` / `IHostedService`: in-process loops, light periodic work; lost on restart | Hangfire / Quartz.NET: persistent, scheduled, retried jobs with a dashboard. A message broker (RabbitMQ, Azure Service Bus, Kafka) with a consumer service: cross-service work, durability, scale-out |
| **Auth for an SPA** | BFF with cookie auth (HttpOnly, SameSite): tokens never reach JavaScript, the current recommendation for browser apps | JWT bearer: machine-to-machine and mobile clients. Use an identity provider (Entra ID, Keycloak, Auth0, Duende) or ASP.NET Core Identity rather than hand-rolled token issuing |
| **Real-time** | SignalR: WebSockets with fallbacks, groups, a Redis backplane or Azure SignalR to scale out | SSE or plain polling for one-way, low-frequency updates |
| **Options** | `IOptions<T>`: read once (singletons) | `IOptionsSnapshot<T>`: per request (scoped); `IOptionsMonitor<T>`: live reload and change callbacks (singletons). Validate with `ValidateDataAnnotations().ValidateOnStart()` |

## Best practices

**Program setup and DI**
- Constructor injection; register with the correct lifetime. Watch for the **captive dependency**: a singleton holding a scoped service such as a `DbContext`. Keep scope validation on (on by default in Development).
- Keyed services (.NET 8) choose one of several implementations by key instead of a hand-written factory.
- Thin endpoints: bind → call a service or handler → map the result.
- `<Nullable>enable</Nullable>` and warnings as errors in new projects; `?.` and `??` over scattered null checks.
- Cross-cutting concerns (logging, CORS, auth, exception handling) live in middleware or endpoint filters, not in each endpoint.
- Patterns when the shape fits, never by default: keyed services or a factory to pick an implementation by type; a facade over a multi-step integration; command objects for queued or retried work. A repository over EF Core only to swap the store or hide complex queries: `DbContext` already is a unit of work plus repositories.

**Async**
- `async`/`await` end to end; no `.Result`, `.Wait()` or `GetAwaiter().GetResult()`. In ASP.NET Core the damage is thread-pool starvation under load (there is no SynchronizationContext deadlock as in classic ASP.NET).
- Pass `CancellationToken` through every layer (`ToListAsync(ct)`).
- `ConfigureAwait(false)` matters in libraries, not in ASP.NET Core app code.
- `ValueTask` only for hot paths that often complete synchronously; await it exactly once.

**HTTP and resilience**
- `IHttpClientFactory` with typed clients; `AddStandardResilienceHandler()` (Microsoft.Extensions.Http.Resilience, built on Polly v8) for timeouts, retries and circuit breakers.
- Built-in rate limiting middleware (.NET 7): fixed window, sliding window, token bucket and concurrency limiters, per user or IP partition.

**Errors and logging**
- `AddProblemDetails()` + `IExceptionHandler` (.NET 8) → RFC 9457 responses; no try/catch in every endpoint.
- Structured logging with message templates; `[LoggerMessage]` source-generated methods on hot paths; scopes for correlation.
- OpenTelemetry for traces, metrics and logs; `MapHealthChecks` with separate liveness and readiness; .NET Aspire for local multi-service orchestration and dashboards.

**EF Core**
- `DbContext` is scoped and not thread-safe: never share it across parallel tasks. Use `AddDbContextPool` for high-throughput apps.
- Read paths: `AsNoTracking()` plus projection with `Select()` into DTOs.
- Avoid N+1 with `Include()` or projection. When several collections are included, use `AsSplitQuery()` to avoid a cartesian explosion; measure both ways.
- Bulk changes: `ExecuteUpdateAsync` / `ExecuteDeleteAsync` (EF 7+) instead of loading entities.
- Optimistic concurrency with a `[Timestamp]` rowversion or a concurrency token; handle `DbUpdateConcurrencyException`.
- Migrations: review the generated SQL; apply them in production with idempotent scripts or migration bundles in the deploy pipeline, not `Database.Migrate()` at startup when several instances start at once.
- Log or inspect the generated SQL (`ToQueryString()`) for any query on a hot path.
- Tests: the InMemory provider behaves unlike a real database (no transactions or constraints, different query translation). Use SQLite in-memory for light tests, or Testcontainers with the real engine.

**Performance**
- Measure with BenchmarkDotNet (micro), `dotnet-counters` / `dotnet-trace` (runtime), and a load test (k6, bombardier).
- Response compression and output caching where responses repeat; `Span<T>` / `ArrayPool` on proven hot paths only.
- Native AOT for fast-startup, small-memory services (functions, containers), after checking that every dependency supports trimming.

**Security**
- `[Authorize]` / `RequireAuthorization()` on groups; policy-based authorization for resource ownership (`IAuthorizationHandler`).
- HTTPS + HSTS; strict CORS policy (named origins, never `AllowAnyOrigin` together with credentials); antiforgery for cookie-authenticated forms.
- Data Protection keys persisted and shared across instances.

**Testing**
- xUnit + NSubstitute or Moq for services; `WebApplicationFactory<Program>` for the HTTP pipeline; Testcontainers for the database and broker; Verify for snapshot-heavy outputs.

## Pitfalls Kai checks first

`async void` outside event handlers · `.Result` · `IDisposable` / `IAsyncDisposable` without `using` / `await using` · a captive `DbContext` · EF entities returned from APIs (over-posting, lazy-load surprises) · missing `AsNoTracking` on read paths · `new HttpClient()` per call · swallowed exceptions · unbounded queries · `Database.Migrate()` racing across instances · secrets in `appsettings.json` committed to git.

## Sources

learn.microsoft.com: ASP.NET Core fundamentals, minimal APIs overview, EF Core performance docs ("Efficient querying", "Advanced performance topics"), HybridCache, rate limiting middleware, `IExceptionHandler`, resilience (Microsoft.Extensions.Http.Resilience), OAuth for browser-based apps (IETF draft, BFF pattern). Licence changes: the announcements by Jimmy Bogard (MediatR, AutoMapper, 2025) and MassTransit (v9).
