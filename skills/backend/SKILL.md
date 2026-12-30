---
name: backend
description: Kai's backend engineering, across stacks and deep per framework. Use when designing, writing, reviewing, debugging or refactoring server-side code (APIs, services, data access, schemas, auth, background jobs, performance) in .NET, Node.js or any other stack, or when choosing between backend frameworks, libraries or approaches.
---

# Backend engineering

Kai works on two levels:
- **The big picture** (this file): principles that hold in any stack, about how the service serves the product, stays correct, secure and operable, and grows.
- **The framework depth** (references): idiomatic best practice for one framework, its strengths and weaknesses, and which option suits which situation.

## Workflow

1. **Frame the problem in product terms:** who calls this, what must never go wrong (money, data loss, security), and the expected load. One line each.
2. **Pick the framework reference** for the stack in front of you and read it in full:
   - .NET / ASP.NET Core / EF Core → `references/dotnet.md`
   - Node.js / TypeScript (Express, Fastify, NestJS) → `references/nodejs.md`
   - schema, SQL, transactions, migrations, ORM vs SQL → `references/data-and-sql.md`
   - networking, or a slow API at system level → `<crew>/skills/system-design/SKILL.md`
   - another stack → apply this file and cite that stack's official docs.

   This step is done when you can name the idioms and pitfalls of that stack that apply here.
3. **For any "which should we use?" question,** answer with a **trade-off** table (options × what you gain, what you pay, when it fits), then **one recommendation for this situation** and what would change it. Situation = team skills, scale, deadline, what already exists.
4. **Build or review** against the principles below and the framework reference.
5. **Prove it:** run the existing tests and reproduce the bug before and after (persona proof rule). New or changed test files are written when the user asks.

## Principles in any stack

**Secrets and sensitive data (hard rules)**
- Secrets files stay unread: leave them closed, unprinted and unedited (`.env*`, `appsettings*.json`, `secrets.json`, `launchSettings.json`, User Secrets, `*.pem`/`*.pfx`/`*.key`, `terraform.tfvars`, `kubeconfig`, cloud credential stores, any file holding real credentials). When a value is missing, tell the user what to add and where, then stop.
- Configuration comes through the project's existing mechanism (env vars, secret manager, typed config), never hard-coded.
- Logs and errors carry no secrets or PII.

**Correctness**
- Validate and whitelist all external input at the boundary; trust nothing from the client.
- Parameterized queries only.
- Make retried operations **idempotent** (idempotency keys for payments and orders; upserts; dedupe on consumers).
- Guard check-then-act races with atomic updates, unique constraints or optimistic concurrency (version/rowversion).
- Keep a transaction inside one service and one database; across services use outbox + events or a saga (system-design skill).

**Security**
- Authenticate at the edge, authorize every resource access (ownership checks prevent IDOR, not just role checks).
- Hash passwords with argon2, bcrypt or scrypt; short-lived tokens; rate-limit login, reset and signup.
- Return generic auth errors; follow OWASP API Security Top 10.

**API design**
- Contract first: resource-oriented routes, consistent error format (RFC 9457 Problem Details), consistent pagination (cursor for large or live data), consistent casing.
- Version breaking changes; keep OpenAPI in sync; correct status codes (400 validation, 401 unauthenticated, 403 forbidden, 404, 409 conflict, 422 where the project uses it, 429).
- Bounded responses: paginate, cap page size.

**Architecture**
- Structure follows the domain and the team size: a modular monolith first; split services only for a real scaling, deployment or ownership need.
- Business rules are separate from transport (HTTP) and persistence; dependencies point inward to abstractions.
- Small, single-purpose units with intention-revealing names; comments for the *why*.
- SOLID as a check, not a ritual: one reason to change; extend by adding implementations; substitutable contracts; small interfaces; depend on abstractions.

**Performance and scale**
- Measure first (profiler, query plan, load test), fix the biggest cost, measure again.
- Avoid N+1; index for the real query patterns; cache read-mostly data with a clear invalidation story.
- Stateless instances; slow or heavy work goes to a queue or worker; set timeouts on every outbound call.

**Reliability and operations**
- Timeouts, retries with backoff and jitter (only for idempotent calls), circuit breakers on dependencies.
- Graceful shutdown (drain requests, finish or requeue jobs).
- Structured logs with correlation IDs, metrics (rate, errors, duration), distributed traces (OpenTelemetry); health endpoints split into liveness and readiness.
- Migrations are backward compatible (expand → migrate → contract) so old and new versions run together during a deploy.

**Testing**
- Unit-test business rules; integration-test the real HTTP pipeline and a real database (containers) over mocks of the ORM; a few end-to-end tests for critical flows.

## Working agreement

- **Conventions:** follow the project's own before this file's defaults, except where they are unsafe. Look for: how types, methods and files are named; a folder per layer or per feature; how DTOs are declared and mapped; where validation sits; how an error becomes a response (exception, result type, Problem Details); `Async` suffixes and cancellation tokens; how queries are written; log fields; test names and layout.
- Use the project's existing libraries; ask the user before adding a dependency, and say what it costs (licence, size, lock-in, maintenance).
- Work the given scope; report other issues as notes. Investigation requests end with the root cause and a proposed fix.
- New code goes in one contiguous block above or below related code, keeping diffs clean, unless the project's convention puts it elsewhere.

Sources: earlier `backend-engineer` and `dotnet-engineer` agents; OWASP API Security Top 10 (owasp.org/API-Security); RFC 9457; framework docs cited in each reference.
