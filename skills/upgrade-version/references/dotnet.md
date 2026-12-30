# Upgrading .NET

The big picture is in `<crew>/skills/upgrade-version/SKILL.md`; every rule there applies.
This file adds what is .NET-shaped. The runnable tests for it are in `local-tests.md`.

> **Version facts below were read on 2026-12-14 and will go stale. Re-read the lifecycle
> page before quoting any date.** Support policy: STS = 24 months; LTS = a minimum of
> three years, or one year after the next LTS ships if that is later; releases alternate.
> On that date: **.NET 8 and .NET 9 both ended support on 2026-11-10**; **.NET 10 is LTS
> to November 2028**. Sources:
> `https://learn.microsoft.com/lifecycle/products/microsoft-net-and-net-core` ·
> `https://learn.microsoft.com/dotnet/core/releases-and-support`

## B1. Pages to read in phase 2 — all of them, for every version crossed

```
https://learn.microsoft.com/dotnet/core/compatibility/<target>      # runtime/BCL/SDK index
https://learn.microsoft.com/aspnet/core/breaking-changes/<target>/overview
https://learn.microsoft.com/aspnet/core/migration/<from>-to-<to>    # mechanical steps
https://learn.microsoft.com/ef/core/what-is-new/ef-core-<target>/breaking-changes
```
An 8 → 10 upgrade must clear **both** the 9.0 and the 10.0 lists: skipping the *deploy*
never means skipping the *reading*. The .NET compatibility index carries a standing
"not a complete list" banner — treat it as the floor.

## B2. Phase 2 greps — run these, report hits with file:line

```bash
rg 'BinaryFormatter'                               # .NET 9: always throws now
rg 'HttpClientHandler\)'                           # .NET 9: primary handler cast → InvalidCastException
rg 'WithOpenApi|IActionContextAccessor|KnownNetworks|IPNetwork'   # obsoleted
rg -n 'WebHostBuilder|IWebHost\b|\bWebHost\b'      # obsoleted legacy host shapes
rg -B3 -A3 'Migrate\(\)|MigrateAsync'              # EF 9: explicit transaction around Migrate now throws
rg -n 'HasData' -A6 | rg -n 'Guid\.NewGuid|DateTime\.Now|DateTime\.UtcNow'   # EF 9: non-deterministic model
rg -n 'ConfigurePrimaryHttpMessageHandler'
rg -n '\bProcessExit\b|AssemblyLoadContext'        # .NET 10: no default SIGTERM handler
rg -n ':\s*null' --glob 'appsettings*.json'        # .NET 10: config now preserves null
rg -n 'ToQueryString|FromSqlRaw'                   # snapshot targets / injection review
```

## B3. Phase 4/5 — the .NET mechanical bump

- `global.json` → the target SDK; **add one if absent** (an unpinned SDK on a team is how
  "works on my machine" is born). Check teammates' and build agents' IDE/SDK versions
  before merging: a new TFM is only supported from the matching Visual Studio major.
- `<TargetFramework>` in **every** project, test projects included. If any project uses
  `<TargetFrameworks>` (plural), EF tooling now needs `--framework <tfm>`.
- Every `Microsoft.AspNetCore.*`, `Microsoft.EntityFrameworkCore.*`,
  `Microsoft.Extensions.*` and `System.Net.Http.Json` to the matching major, **as one
  band**. Mixed majors across `Microsoft.Extensions.*` is a classic runtime
  `MissingMethodException`. Adopt `Directory.Packages.props` here if it is not in use —
  one reviewable file instead of twelve `.csproj` diffs.
- Dependency inventory (noun-first form is .NET 10+; use `dotnet list package` on SDK 9
  and earlier):
  ```bash
  dotnet package list --include-transitive
  dotnet package list --outdated
  dotnet package list --deprecated
  dotnet package list --vulnerable --include-transitive --format json
  dotnet nuget why <Project> <TransitivePackage>
  ```
- **Container base images:** the default Linux distro moved from Debian to Ubuntu and
  Debian images are not shipped for .NET 10. Pin the distro explicitly
  (`10.0-noble`) so the next default flip is not a surprise, and re-test any `apt-get`,
  UID/GID or path assumption in the Dockerfile.
- **CI:** match the SDK to `global.json`. Two .NET 10 CLI behaviours break scripts — the
  CLI logs non-command output to **stderr** (use PowerShell 7.2+, or `$Error` makes a
  successful command look failed), and `--interactive` defaults to true (pass
  `--interactive false` in CI or a restore can hang on an auth prompt).
- **Do not set `LangVersion`.** It follows the TFM; `latest` makes builds
  machine-dependent, and a version newer than the TFM's is unsupported.

## B4. Phase 6 — .NET static gates

```xml
<PropertyGroup>
  <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
  <EnableNETAnalyzers>true</EnableNETAnalyzers>
  <AnalysisLevel>latest</AnalysisLevel>
  <Nullable>enable</Nullable>
</PropertyGroup>
```
Most ASP.NET Core 10 breaking changes are **source-incompatible obsoletions**, so with
warnings-as-errors the build *is* the checklist.

**Trap:** on `net10.0`, NuGet audits **transitive** packages by default, so a vulnerable
transitive dependency can fail restore under warnings-as-errors. **Leave the audit on**
and fix or suppress per advisory (`<NuGetAuditSuppress Include="<url>" />`, or
`<WarningsNotAsErrors>NU1901;NU1902;NU1903;NU1904;$(WarningsNotAsErrors)</WarningsNotAsErrors>`)
rather than setting `NuGetAuditMode` back to `direct` — it is free security signal and
often the reason the ticket was funded.

## B5. The changes that actually bite a Web API + EF Core app

**🔴 Silent — these are the regressions. Baseline them in phase 3.**

| Change | Effect | Shim |
|---|---|---|
| **EF 10: parameterized collections** — `ids.Contains(x)` went from one JSON-array parameter to multiple scalar parameters | No test fails; p95 moves days later | `o.UseParameterizedCollectionMode(ParameterTranslationMode.Parameter)`, or per query `EF.Parameter` / `EF.Constant` / `EF.MultipleParameters` |
| **.NET 10: config preserves `null`** — `null` no longer means "absent"; `null` into a non-nullable value type binds `default(T)` instead of throwing | A `null` in `appsettings.json` silently overwrites your default with `0` / `""` | None — grep, then add `ValidateDataAnnotations().ValidateOnStart()` so a bad value fails fast |
| **.NET 10: no default SIGTERM handler on Unix** — `ProcessExit` / `AssemblyLoadContext.Unloading` not raised | Hand-rolled graceful shutdown silently stops working → dropped in-flight requests at every rollout | `PosixSignalRegistration.Create(PosixSignal.SIGTERM, …)` |
| **.NET 10: `BackgroundService` runs all of `ExecuteAsync` on a background thread** | Pre-`await` startup work (cache warm-up, config fetch) no longer blocks accepting traffic | Move it to the constructor, `StartAsync` before `base.StartAsync`, or `IHostedLifecycleService` |
| **EF 10: SQL parameter names simplified** (`@__city_0` → `@city`) | Breaks every SQL snapshot, and **recompiles almost all cached query plans** → a CPU spike on the DB at cutover | None — re-baseline as its own commit (phase 9.2) and **do not deploy at peak** |

**🔴 Loud — these break the build or startup.**

- **Cookie auth now returns 401/403 instead of a 302 redirect** for known API endpoints
  (`[ApiController]`, JSON minimal APIs, `TypedResults`, SignalR). Arguably correct, but
  it is a **contract change for your callers** — it needs a heads-up, not a silent
  deploy. Shim app-wide with the
  `Microsoft.AspNetCore.Authentication.Cookies.IgnoreRedirectMetadata`
  `RuntimeHostConfigurationOption`, or per endpoint with `.AllowCookieRedirect()`.
- **EF 9: migrations throw on pending model changes.** Usual innocent cause: `HasData`
  with `Guid.NewGuid()` / `DateTime.Now`. **Fix the non-determinism**; suppress only with
  a reason.
- **EF 9: migrations inside an explicit transaction throw.** The old
  `CreateExecutionStrategy()` + `BeginTransactionAsync` + `Migrate` pattern is out — just
  `await db.Database.MigrateAsync(ct)`; EF manages the transaction, strategy and lock.
  **If `Program.cs` auto-migrates on startup, check this first.**
- **.NET 9: `HttpClientFactory`'s primary handler is `SocketsHttpHandler`** — casting it
  to `HttpClientHandler` throws at client creation. Specify the handler explicitly instead.
- **.NET 9: `BinaryFormatter` always throws.** Usually hiding in a distributed-cache
  serializer or old session state.
- **.NET 10: `System.Text.Json` rejects property names colliding with `$type`/`$id`/`$ref`.**
  Exercise every polymorphic DTO.
- **EF 10: `Application Name` injected into the connection string.** If EF Core **and**
  Dapper hit the same database inside a `TransactionScope`, SqlClient now sees two
  connection strings, two pools, and can **escalate to a distributed transaction**. Set
  `Application Name` yourself and EF leaves it alone. Do this proactively in any repo
  that mixes EF and Dapper.
- **EF 10: SQL Server `json` column type by default** on `UseAzureSql` or compatibility
  level ≥ 170 — generates a migration altering every `nvarchar(max)` JSON column. Pin the
  old type (`.HasColumnType("nvarchar(max)")` or `UseCompatibilityLevel(160)`) rather
  than bundling a schema change with a runtime change.
- **EF 10: complex-type column names uniquified and nested paths expanded** — schema-altering.
  Pin with `.HasColumnName(...)`.
- **.NET 9: `HostBuilder` enables `ValidateOnBuild`/`ValidateScopes` in Development.**
  Expect this to explode first, locally, and expect it to be a **real pre-existing bug** —
  typically a singleton capturing a scoped `DbContext`. Fix it; do not disable validation.
- **Forwarded headers:** `X-Forwarded-*` from unknown proxies is ignored (from 9) and
  `KnownNetworks`/`IPNetwork` are obsolete (10). If `Request.Scheme` or `RemoteIpAddress`
  goes wrong behind a load balancer, this is why.
- **C# 14 span overload resolution** — span-based extension methods now bind where
  `Enumerable` ones did, "including inside Expression lambdas, where they throw at
  runtime when interpreted". Only matters if you build expression trees — i.e. exactly
  where a dynamic-filter or specification layer lives. Fix by calling explicitly:
  `Enumerable.Contains(array, num)`.

## B6. .NET baselines (phase 3) and gates (phase 9)

```bash
# contract
curl -s http://localhost:5000/openapi/v1.json | jq -S . > artifacts/openapi.baseline.json
# schema — the correct result after a pure runtime upgrade is an EMPTY migration
dotnet ef migrations script --idempotent --output artifacts/schema.baseline.sql
dotnet ef migrations add <Name>Upgrade          # then READ it. Not empty = the table below hit you.
# build gate
dotnet build -warnaserror
# perf, per endpoint
k6 run --out json=artifacts/k6.before.json --summary-export=artifacts/k6.before.summary.json load/api.js
```
- **Generated SQL:** snapshot `query.ToQueryString()` for every important query. This is
  what turns the parameterized-collection change into a readable diff instead of a
  latency graph next week.
- **Response goldens:** `WebApplicationFactory<Program>` + Verify or Snapshooter, asserting
  **status code**, headers and body. The status code is what catches the cookie 302 → 401.
- **Integration tests over a real SQL Server** (Testcontainers or the repo's compose file)
  — the EF throws in the table below only appear against a real database.
- **Graceful shutdown:** start the container, fire a slow request,
  `docker kill --signal=SIGTERM <id>`, assert the request completes and the process exits
  0 within the grace period.
- **Published size:** `Microsoft.Data.SqlClient` 6.1.6+ pulls in
  `Microsoft.Identity.Client.Broker`, which can drastically increase published size — pin
  a version without it if you do not use Entra ID auth. Check the image size before and
  after; nobody looks for a container-size regression.

## B7. Tooling and scope

- **.NET Upgrade Assistant is officially deprecated** (Microsoft points at the Copilot
  modernization agent instead). For an 8 → 10 Web API, **use neither**: the mechanical
  work is a TFM line and a package sweep, and the tool's value was always the hard ports
  (.NET Framework → .NET, UWP → WinUI, Xamarin → MAUI). An automated rewrite also costs
  you the thing you most need: knowing exactly what changed.
- **Azure Functions is a separate project — scope it separately or it will eat the
  week.** The in-process model tops out at .NET 8 and its support has ended; isolated
  worker is the only forward path. .NET 10+ cannot run on Linux **Consumption** (use Flex
  Consumption). The project SDK moved to `Azure.Functions.Sdk` — change the `Sdk`
  attribute, drop `Microsoft.Azure.Functions.Worker.Sdk`, keep
  `Microsoft.Azure.Functions.Worker`. Microsoft states the isolated-model migration needs
  no changes to application code, `Program.cs`, function classes or `host.json` — but an
  in-process-on-Consumption app is a **model migration plus a plan migration**, not part
  of a Web API upgrade.

## B8. The four shims to ship ON, then remove one at a time

```
Microsoft.AspNetCore.Authentication.Cookies.IgnoreRedirectMetadata   # 401/403 → 302
UseParameterizedCollectionMode(ParameterTranslationMode.Parameter)   # Contains → JSON array
UseCompatibilityLevel(160)                                          # nvarchar(max), not json
NuGetAuditMode / WarningsNotAsErrors                                # restore gate
```
Ship the upgrade with all four on → behaviour identical to .NET 8 → the deploy answers
one question. Then one PR per shim, each with its own canary.

## B9. Unverified in this file

No command here was executed in the environment where it was written, and no .NET SDK was
present there. Every command is from official documentation or standard MSBuild/EF
tooling — **run each once yourself before putting it in a runbook.** No official page was
found confirming any change to default TLS cipher suites or JWT signing-algorithm
defaults in .NET 9 or 10; if someone claims that, ask for the link.


---
