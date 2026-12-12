# Node.js / TypeScript backends

> Kai checks the official docs (nodejs.org, expressjs.com, fastify.dev, docs.nestjs.com) for the versions in `package.json` before relying on a version-specific point.

## Fit

| Strengths | Weaknesses |
|---|---|
| One language (TypeScript) across frontend and backend; shared types and validation schemas | A single event-loop thread: CPU-heavy work blocks every request |
| Excellent for I/O-bound APIs, BFFs, real-time (WebSockets), edge/serverless functions | Huge, uneven npm ecosystem: supply-chain risk and abandoned packages |
| Fast iteration, huge hiring pool | Fewer built-in guard rails (DI, config, validation) than .NET unless you choose a framework like NestJS |

**Choose Node when:** the team is TypeScript-first, the service is I/O-bound (BFF, gateway, real-time, SSR), or it runs at the edge. **Prefer .NET or Go when:** work is CPU-heavy, or the domain is large and transactional and the team already knows them.

## Key decisions

| Decision | Choose when |
|---|---|
| **Express** | Small services, maximum ecosystem and familiarity. Express 5 forwards rejected promises from async handlers to the error middleware; on Express 4 wrap async handlers. Minimal structure: you add validation, DI and conventions yourself |
| **Fastify** | Performance and built-in JSON-schema validation and serialization, encapsulated plugins, good TypeScript support |
| **NestJS** | Larger teams and domains needing structure: modules, DI, guards, pipes, interceptors (Angular-like). Costs: decorators, more boilerplate, a steeper learning curve |
| **Hono and similar** | Edge and serverless runtimes (Cloudflare Workers, Bun, Deno) built on Web-standard Request/Response |
| **Prisma** | Schema-first, a typed client, migrations, great developer experience; less control over the SQL it generates |
| **Drizzle / Kysely** | SQL-shaped typed query builders: lightweight, predictable SQL, serverless-friendly |
| **TypeORM** | Only where already used: decorator entities, active-record style; a weaker typing and maintenance record |
| **Validation** | Zod (or Valibot / TypeBox) at every boundary; share schemas with the frontend; derive types with `z.infer` |

## Best practices

- **Never block the event loop:** CPU work (hashing large data, image processing, big JSON) goes to `worker_threads`, a job queue (BullMQ) or another service. Watch event-loop lag as a metric.
- Async error handling: every promise is awaited or handled; process-level handlers for `unhandledRejection` log and exit so the orchestrator restarts a clean process.
- **Graceful shutdown** on SIGTERM: stop accepting connections, finish in-flight requests, close DB pools.
- Config validated at startup (Zod on `process.env`); fail fast on missing values.
- Structured logging (pino) with request IDs; OpenTelemetry auto-instrumentation.
- Security: `helmet`, strict CORS, rate limiting, parameterized queries, `npm audit` plus lockfile, pinned dependencies; check maintenance and download health before adding a package.
- Scale with multiple processes or containers behind a load balancer; keep instances stateless (sessions in Redis).
- TypeScript: `strict`, runtime validation at the boundaries (TypeScript types don't exist at runtime), ESM.
- Testing: Vitest or the Node test runner; Supertest for HTTP; Testcontainers for the database.

## Pitfalls Kai checks first

Sync CPU work in a handler · `forEach` with async callbacks (not awaited) · unhandled rejections · missing `await` on DB calls · leaking DB connections · trusting `req.body` types without runtime validation · `JSON.parse` on untrusted input without size limits · prototype pollution through object merging.

## Sources

nodejs.org guides ("Don't block the event loop"), Express 5 migration guide, fastify.dev, docs.nestjs.com, OWASP Node.js cheat sheet.
