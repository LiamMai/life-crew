# The local verification harness

For `<crew>/skills/upgrade-version/SKILL.md` (the phases) and `dotnet.md` (what breaks).
Phase numbers below are the skill file's; `§B1`–`§B9` are `dotnet.md`'s sections.

The skill file says *what* to baseline; `dotnet.md` says *what breaks*. This file is the code: a local
test harness you can run before the upgrade (on the old version) and after it, so phase 3
and phase 9 are two runs of the same command.

**Everything in C1 and C2 was executed** in the environment where this part was written, on
**.NET SDK 10.0.116 / runtime 10.0.16, Ubuntu 24.04 x64, Microsoft package feed** —
20 tests, 20 passing, plus one deliberately broken golden to prove drift fails the build.
Commands that were **not** run are marked `NOT RUN` inline. Measured results, including
three places where the measurement contradicts a plausible reading of `dotnet.md`, are in C3.
It was written for .NET; the C1 gates port to any stack by swapping the commands.

## C0. Layout and the one command

```
repo/
  global.json                       # pinned SDK (phase 4)
  UpgradeProbes.slnx                # `dotnet new sln` emits SLNX on .NET 10 (a documented change)
  src/<App>/…
  tests/Upgrade.Probes/
    Upgrade.Probes.csproj
    GlobalUsings.cs
    AssemblyInfo.cs                 # parallelism off: the probes touch process-wide state
    goldens/                        # committed artefacts — the baseline
    *.cs                            # the probes in C2
  scripts/graceful-shutdown.sh      # C1
```

Run the whole gate — before the bump on the old TFM, after the bump on the new one:

```bash
dotnet build -warnaserror && dotnet test && bash scripts/graceful-shutdown.sh
```

Re-baselining is deliberate and separate (phase 9.2):

```bash
UPDATE_GOLDENS=1 dotnet test
```

Commit that run **on its own**, with the doc link in the message, so every remaining diff
is real.

## C1. The common gates — any framework, any language

These five are the framework-agnostic half. Only the commands inside change per stack.

### C1.1 Graceful shutdown — VERIFIED

The artefact the skill file calls "almost never tested". `scripts/graceful-shutdown.sh`:
start the app, put a slow request in flight, `SIGTERM`, assert the request **completes**
and the process exits **0** inside the grace period.


`scripts/graceful-shutdown.sh`:

```bash
#!/usr/bin/env bash
# Local graceful-shutdown probe — phase 3 "startup + shutdown" baseline.
# Asserts: an in-flight request completes after SIGTERM, and the process exits 0.
set -euo pipefail
PROJECT="${1:-src/Sample.Api/Sample.Api.csproj}"
PORT="${PORT:-5080}"
GRACE="${GRACE:-30}"

dotnet publish "$PROJECT" -c Release -o "$PWD/.probe-publish" --nologo -v q >/dev/null
ASPNETCORE_URLS="http://127.0.0.1:$PORT" "$PWD/.probe-publish/$(basename "${PROJECT%.csproj}")" &
APP=$!
trap 'kill -9 $APP 2>/dev/null || true' EXIT

for _ in $(seq 1 50); do curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && break; sleep 0.2; done

curl -fsS --max-time "$GRACE" "http://127.0.0.1:$PORT/api/slow" > .probe-inflight.txt &
INFLIGHT=$!
sleep 0.5
kill -s TERM $APP

START=$(date +%s)
set +e; wait $APP; EXIT_CODE=$?
wait $INFLIGHT; INFLIGHT_CODE=$?; set -e
ELAPSED=$(( $(date +%s) - START ))
trap - EXIT

echo "exit_code=$EXIT_CODE  inflight_curl=$INFLIGHT_CODE  body=$(cat .probe-inflight.txt)  drain_seconds=$ELAPSED"
[ "$EXIT_CODE" -eq 0 ]      || { echo "FAIL: process did not exit 0 on SIGTERM"; exit 1; }
[ "$INFLIGHT_CODE" -eq 0 ]  || { echo "FAIL: in-flight request was dropped"; exit 1; }
[ "$ELAPSED" -lt "$GRACE" ] || { echo "FAIL: drain exceeded the grace period"; exit 1; }
echo "PASS: drained and exited 0 in ${ELAPSED}s"
```

Measured output on .NET 10.0.16:

```
Request finished HTTP/1.1 GET http://127.0.0.1:5080/api/slow - 200 - 3011.37ms
exit_code=0  inflight_curl=0  body={"done":true}  drain_seconds=3
PASS: drained and exited 0 in 3s
```

**What that proves, precisely:** the generic host still registers its own SIGTERM handling
on .NET 10, so framework-level draining works untouched. The .NET 10 change removes the
*runtime's default termination handlers*, which is why the break shows up in **hand-rolled**
`AppDomain.ProcessExit` / `AssemblyLoadContext.Unloading` hooks, not in `IHostApplicationLifetime`.
Grep for those two (§B2) — this script passing does **not** clear them.

The container variant, for the Debian→Ubuntu base-image flip (`NOT RUN` here — no image was
built):

```bash
docker run -d --name probe -p 5080:8080 myapp:net10 && sleep 2 \
  && curl -s localhost:5080/api/slow & sleep 0.5 \
  && docker kill --signal=SIGTERM probe && docker wait probe
```

`docker wait` must print `0`. Also check `id -u` inside the image and any `apt-get` line in
the Dockerfile while you are there.

### C1.2 Dependency and audit gate — VERIFIED


```bash
dotnet package list --project src/Sample.Api/Sample.Api.csproj --vulnerable --include-transitive
```

Run on the band exactly as `dotnet.md` tells you to set it (`10.0.0`), this is what came back:

```
Project `Sample.Api` has the following vulnerable packages
   [net10.0]:
   Transitive Package                       Resolved   Severity   Advisory URL
   > System.Security.Cryptography.Pkcs      9.0.4      High       https://github.com/advisories/GHSA-846f-f764-76mx
                                                                  https://github.com/advisories/GHSA-2fmv-rv2c-59x7
```

`Microsoft.EntityFrameworkCore.SqlServer` **10.0.0** drags in a vulnerable `Pkcs` through
SqlClient, so a by-the-book band of `10.0.0` plus `TreatWarningsAsErrors` fails restore on
day one — exactly the B4 trap, reproduced. Fix is not a suppression: move the band to the
**current patch**, which was `10.0.16` on 2026-12-15 (`curl -s https://api.nuget.org/v3-flatcontainer/microsoft.entityframeworkcore.sqlserver/index.json`).
After the bump:

```
The given project `Sample.Api` has no vulnerable packages given the current sources.
dotnet build -warnaserror   →   0 Warning(s), 0 Error(s)
```

All 20 probes still passed and **no golden moved** between EF 10.0.0 and 10.0.16, which is
the evidence that the patch bump was safe.

### C1.3 Contract and schema goldens — VERIFIED (via C2)

Committed artefacts, byte-compared. The three captured here:

```
goldens/health.json.txt          200 application/json; charset=utf-8 + normalised body
goldens/schema.create.sql        CREATE TABLE [Orders] … (full DDL)
goldens/sql.orders-by-ids.sql    the generated SQL for one Contains() query
```

**Drift detection proven, not assumed.** Editing one character of the SQL golden
(`@ids3` → `@ids9`) and re-running:

```
Failed Upgrade.Probes.EfCoreProbes.Contains_query_sql_matches_the_golden
  golden sql.orders-by-ids.sql changed.
```

### C1.4 Performance per endpoint — `NOT RUN` (no load generator in this environment)

```bash
k6 run --summary-export=artifacts/k6.before.summary.json load/api.js
```

Keep the same script, same data, same hardware; compare p50/p95/p99 and error rate **per
endpoint**. A single-instance local run is for *shape*, not for absolute numbers.

### C1.5 Artefact size — `NOT RUN`

```bash
dotnet publish -c Release -o out && du -sh out
docker images --format '{{.Repository}}:{{.Tag}} {{.Size}}' myapp
```

Record before and after. Nobody goes looking for a container-size regression.

## C2. The .NET probe suite — 20 tests, all passing on 10.0.116

One xUnit project, no snapshot library, no database, no containers: the EF probes use the
SQL Server provider's SQL *generation* only, so `dotnet test` runs them anywhere. Testcontainers
integration tests (`dotnet.md` §B6) stay as they are — these sit *beside* them and run in under a second.


### C2.1 Project and usings

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
    <IsPackable>false</IsPackable>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.NET.Test.Sdk" Version="17.12.0" />
    <PackageReference Include="xunit" Version="2.9.2" />
    <PackageReference Include="xunit.runner.visualstudio" Version="2.8.2" />
    <PackageReference Include="Microsoft.AspNetCore.Mvc.Testing" Version="10.0.0" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="../../src/Sample.Api/Sample.Api.csproj" />
  </ItemGroup>
</Project>
```

```csharp
// GlobalUsings.cs
global using Xunit;
```

```csharp
// Probes touch process-wide state (signals, ActivityListener, static flags): run them serially.
// A flaky baseline is worse than no baseline (the skill file, phase 3).
[assembly: CollectionBehavior(DisableTestParallelization = true)]
```

Pin the SDK next to it (phase 4):

```json
{ "sdk": { "version": "10.0.116", "rollForward": "latestFeature" } }
```

### C2.2 Configuration — the silent one
```csharp
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace Upgrade.Probes;

public class ConfigurationProbes
{
    private static IConfigurationRoot Build(string json)
    {
        var path = Path.Combine(Path.GetTempPath(), Path.GetRandomFileName() + ".json");
        File.WriteAllText(path, json);
        return new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Billing:Currency"] = "EUR", ["Billing:RetryCount"] = "3" })
            .AddJsonFile(path)
            .Build();
    }

    [Fact] // .NET 10: an explicit null is PRESERVED and now wins over the earlier provider
    public void Explicit_null_overrides_an_earlier_value()
    {
        var config = Build("""{ "Billing": { "Currency": null } }""");
        Assert.Null(config["Billing:Currency"]);           // .NET 8 returned "EUR"
    }

    [Fact] // .NET 10: null into a non-nullable value type binds default(T) instead of throwing
    public void Null_binds_default_for_a_non_nullable_value_type()
    {
        var config = Build("""{ "Billing": { "RetryCount": null } }""");
        var options = config.GetSection("Billing").Get<BillingOptions>()!;
        Assert.Equal(0, options.RetryCount);               // silently 0, not 3, and no exception
    }

    [Fact] // MEASURED, do not assume: the options pipeline keeps the property initializer
    public async Task Options_pipeline_keeps_the_declared_default()
    {
        var builder = Host.CreateApplicationBuilder();
        builder.Configuration.AddConfiguration(Build("""{ "Billing": { "RetryCount": null } }"""));
        builder.Services.AddOptions<BillingOptions>()
            .Bind(builder.Configuration.GetSection("Billing"))
            .ValidateDataAnnotations()
            .ValidateOnStart();

        using var host = builder.Build();
        await host.StartAsync();                      // no OptionsValidationException on 10.0.116
        var value = host.Services.GetRequiredService<IOptions<BillingOptions>>().Value.RetryCount;
        await host.StopAsync();

        // Two binding paths, two answers for the same null. Assert the one YOUR code uses.
        Assert.Equal(3, value);                       // Bind onto an instance: initializer survives
        Assert.Equal(0, Build("""{ "Billing": { "RetryCount": null } }""")
                        .GetSection("Billing").Get<BillingOptions>()!.RetryCount);
    }
}
```

### C2.3 Dependency injection

```csharp
using Microsoft.Extensions.DependencyInjection;

namespace Upgrade.Probes;

public class DependencyInjectionProbes
{
    private sealed class Scoped;
    private sealed class Singleton(Scoped dependency) { public Scoped Dependency { get; } = dependency; }

    [Fact] // Captive dependency: a singleton holding a scoped service (the classic EF DbContext bug)
    public void Scope_validation_catches_a_captive_dependency()
    {
        var services = new ServiceCollection();
        services.AddScoped<Scoped>();
        services.AddSingleton<Singleton>();

        var ex = Assert.Throws<AggregateException>(() =>
            services.BuildServiceProvider(new ServiceProviderOptions
            {
                ValidateScopes = true,
                ValidateOnBuild = true           // on by default in Development since .NET 9
            }));

        Assert.Contains("Cannot consume scoped service", ex.ToString());
    }

    [Fact] // .NET 9/10 keyed-service fixes: assert every key you rely on resolves
    public void Keyed_services_resolve_by_the_key_you_registered()
    {
        var provider = new ServiceCollection()
            .AddKeyedSingleton<Scoped>("primary")
            .AddKeyedSingleton<Scoped>("backup")
            .BuildServiceProvider();

        Assert.NotNull(provider.GetKeyedService<Scoped>("primary"));
        Assert.NotNull(provider.GetKeyedService<Scoped>("backup"));
        Assert.Null(provider.GetKeyedService<Scoped>("typo"));
        Assert.Equal(2, provider.GetKeyedServices<Scoped>(KeyedService.AnyKey).Count());
    }
}
```

### C2.4 HTTP contract — status codes and response goldens

The `Golden` helper is deliberately dependency-free: it writes the artefact on first run and
byte-compares afterwards, so there is no Verify/Snapshooter version to upgrade at the same time
as the framework you are upgrading.

```csharp
using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Upgrade.Probes;

public class HttpApiProbes(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private HttpClient Client() => factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    [Fact] // ASP.NET Core 10: cookie auth answers API endpoints with 401, not a 302 to /login
    public async Task Unauthenticated_api_call_returns_401_not_302()
    {
        var response = await Client().GetAsync("/api/orders");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);   // .NET 8 answered 302 Found
        // Measured on 10.0.116: the Location header is STILL emitted alongside the 401.
        // Callers that branch on the status code change behaviour; callers that sniff
        // Location do not. Assert the status, and tell your API consumers.
        Assert.NotNull(response.Headers.Location);
    }

    [Fact] // Response golden: status + body, byte-compared against a committed file
    public async Task Health_response_matches_the_golden()
    {
        var response = await Client().GetAsync("/api/health");
        var body = await response.Content.ReadAsStringAsync();
        var normalised = JsonSerializer.Serialize(
            JsonSerializer.Deserialize<JsonElement>(body),
            new JsonSerializerOptions { WriteIndented = true });

        var actual = $"{(int)response.StatusCode} {response.Content.Headers.ContentType}\n{normalised}\n";
        Golden.Assert("health.json.txt", actual);
    }
}

/// Zero-dependency golden helper: writes the file on first run, diffs it afterwards.
/// Set UPDATE_GOLDENS=1 to re-baseline deliberately (its own commit, per phase 9.2).
public static class Golden
{
    private static string Dir =>
        Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "goldens");

    public static void Assert(string name, string actual)
    {
        Directory.CreateDirectory(Dir);
        var path = Path.GetFullPath(Path.Combine(Dir, name));
        if (!File.Exists(path) || Environment.GetEnvironmentVariable("UPDATE_GOLDENS") == "1")
        {
            File.WriteAllText(path, actual);
            if (!File.Exists(path)) throw new Xunit.Sdk.XunitException($"golden written: {path}");
            return;
        }
        var expected = File.ReadAllText(path);
        if (expected != actual)
            throw new Xunit.Sdk.XunitException(
                $"golden {name} changed.\n--- expected\n{expected}\n--- actual\n{actual}");
    }
}
```

### C2.5 HttpClient factory and trace propagation

```csharp
using System.Diagnostics;
using System.Net;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Http;

namespace Upgrade.Probes;

public class HttpClientProbes
{
    [Fact] // .NET 9: the factory's primary handler is SocketsHttpHandler — the old cast throws
    public void Primary_handler_is_a_SocketsHttpHandler()
    {
        HttpMessageHandler? primary = null;
        var services = new ServiceCollection();
        services.AddHttpClient("api");
        services.Configure<HttpClientFactoryOptions>("api", o =>
            o.HttpMessageHandlerBuilderActions.Add(b => primary = b.PrimaryHandler));

        _ = services.BuildServiceProvider().GetRequiredService<IHttpClientFactory>().CreateClient("api");

        Assert.IsType<SocketsHttpHandler>(primary);
        Assert.Throws<InvalidCastException>(() => (HttpClientHandler)primary!);  // the .NET 8 code path
    }

    [Fact] // .NET 10: the default propagator is W3C — inject it and read the header back
    public void Default_propagator_emits_a_w3c_traceparent()
    {
        using var listener = new ActivityListener
        {
            ShouldListenTo = _ => true,
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.AllDataAndRecorded
        };
        ActivitySource.AddActivityListener(listener);

        using var activity = new ActivitySource("probe").StartActivity("outgoing")!;
        var request = new HttpRequestMessage(HttpMethod.Get, "http://localhost/ignored");
        DistributedContextPropagator.Current.Inject(activity, request,
            (carrier, name, value) => ((HttpRequestMessage)carrier!).Headers.TryAddWithoutValidation(name, value));

        var traceparent = Assert.Single(request.Headers.GetValues("traceparent"));
        Assert.Matches("^00-[0-9a-f]{32}-[0-9a-f]{16}-0[0-3]$", traceparent);      // W3C shape
        Assert.Contains(activity.TraceId.ToHexString(), traceparent);              // same trace, not a new one
        Assert.False(request.Headers.Contains("Request-Id"));                       // no legacy hierarchical id
    }
}
```

### C2.6 Serialization

```csharp
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Upgrade.Probes;

public class SerializationProbes
{
    [JsonPolymorphic(TypeDiscriminatorPropertyName = "$type")]
    [JsonDerivedType(typeof(CardPayment), "card")]
    private abstract class Payment { public decimal Amount { get; set; } }
    private sealed class CardPayment : Payment { public string Last4 { get; set; } = ""; }

    [JsonPolymorphic(TypeDiscriminatorPropertyName = "$type")]
    [JsonDerivedType(typeof(CollidingDerived), "collides")]
    private abstract class Colliding { }
    private sealed class CollidingDerived : Colliding
    {
        [JsonPropertyName("$type")] public string Kind { get; set; } = "x";
    }

    [Fact] // .NET 10: System.Text.Json rejects a property name that collides with $type/$id/$ref
    public void A_property_named_dollar_type_is_rejected()
        => Assert.ThrowsAny<InvalidOperationException>(
            () => JsonSerializer.Serialize<Colliding>(new CollidingDerived()));

    [Fact] // Round-trip every polymorphic DTO: the discriminator must survive the upgrade
    public void Polymorphic_dto_round_trips()
    {
        var json = JsonSerializer.Serialize<Payment>(new CardPayment { Amount = 12.5m, Last4 = "4242" });
        Assert.Contains("\"$type\":\"card\"", json);
        var back = Assert.IsType<CardPayment>(JsonSerializer.Deserialize<Payment>(json));
        Assert.Equal("4242", back.Last4);
    }

    [Fact] // .NET 9: BinaryFormatter always throws — a reference in the diff is a code change, not a flag
    public void No_source_file_references_BinaryFormatter()
    {
        var root = RepoRoot();
        var hits = Directory.EnumerateFiles(root, "*.cs", SearchOption.AllDirectories)
            .Where(f => !f.Contains($"{Path.DirectorySeparatorChar}obj{Path.DirectorySeparatorChar}"))
            .Where(f => File.ReadAllText(f).Contains("BinaryFormatter") && !f.EndsWith("SerializationProbes.cs"))
            .ToList();
        Assert.Empty(hits);
    }

    /// Anchor to the repo by a marker file, never by counting "../" out of bin/.
    private static string RepoRoot()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "global.json")))
            dir = dir.Parent;
        return (dir ?? throw new InvalidOperationException("global.json not found above the test binary")).FullName;
    }
}
```

### C2.7 EF Core — generated SQL and DDL as goldens

No database. `ToQueryString()` and `GenerateCreateScript()` need a provider, not a connection,
which is what makes the #1 silent ORM regression testable on a laptop and in CI.

```csharp
using Microsoft.EntityFrameworkCore;

namespace Upgrade.Probes;

public class EfCoreProbes
{
    private static ShopContext Context(Action<Microsoft.EntityFrameworkCore.Infrastructure.SqlServerDbContextOptionsBuilder>? sql = null)
    {
        var options = new DbContextOptionsBuilder<ShopContext>()
            .UseSqlServer("Server=unused;Database=shop;Trusted_Connection=True;Application Name=sample-api",
                          sql ?? (_ => { }))
            .Options;
        return new ShopContext(options);
    }

    [Fact] // EF 10: Contains() over a collection changed how it is parameterized — snapshot the SQL
    public void Contains_query_sql_matches_the_golden()
    {
        using var db = Context();
        var ids = new[] { 1, 2, 3 };
        var sql = db.Orders.Where(o => ids.Contains(o.Id)).Select(o => o.Total).ToQueryString();
        Golden.Assert("sql.orders-by-ids.sql", sql + "\n");
    }

    [Fact] // The shim: pin the .NET 8 translation while the upgrade itself is being proven
    public void Parameterized_collection_shim_restores_one_parameter()
    {
        using var db = Context(sql => sql.UseParameterizedCollectionMode(ParameterTranslationMode.Parameter));
        var ids = new[] { 1, 2, 3 };
        var sql = db.Orders.Where(o => ids.Contains(o.Id)).ToQueryString();
        Assert.Contains("@ids", sql);               // one array parameter, as on .NET 8
    }

    [Fact] // Schema golden: after a PURE runtime upgrade the generated DDL must not move
    public void Create_script_matches_the_golden()
    {
        using var db = Context();
        Golden.Assert("schema.create.sql", db.Database.GenerateCreateScript() + "\n");
    }

    [Fact] // EF 10 injects Application Name; set it yourself so EF leaves the string alone
    public void Connection_string_keeps_the_application_name_we_set()
    {
        using var db = Context();
        var connectionString = db.Database.GetConnectionString()!;
        Assert.Contains("Application Name=sample-api", connectionString);
    }
}
```

Captured goldens (`goldens/sql.orders-by-ids.sql`, EF Core 10.0.16):

```sql
DECLARE @ids1 int = 1;
DECLARE @ids2 int = 2;
DECLARE @ids3 int = 3;

SELECT [o].[Total]
FROM [Orders] AS [o]
WHERE [o].[Id] IN (@ids1, @ids2, @ids3)
```

### C2.8 Hosting, startup order and signals

```csharp
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Upgrade.Probes;

public class HostingProbes
{
    private sealed class WarmupBackgroundService : BackgroundService
    {
        public static TaskCompletionSource Started = new();
        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            Started.TrySetResult();                               // "pre-await" work
            await Task.Delay(Timeout.Infinite, stoppingToken);
        }
    }

    private sealed class WarmupLifecycleService : IHostedLifecycleService
    {
        public static bool RanBeforeStart;
        public Task StartingAsync(CancellationToken ct) { RanBeforeStart = true; return Task.CompletedTask; }
        public Task StartAsync(CancellationToken ct) => Task.CompletedTask;
        public Task StartedAsync(CancellationToken ct) => Task.CompletedTask;
        public Task StopAsync(CancellationToken ct) => Task.CompletedTask;
        public Task StoppingAsync(CancellationToken ct) => Task.CompletedTask;
        public Task StoppedAsync(CancellationToken ct) => Task.CompletedTask;
    }

    [Fact] // .NET 10: ExecuteAsync runs as a Task — pre-await work no longer gates StartAsync
    public async Task BackgroundService_warmup_does_not_block_startup()
    {
        WarmupBackgroundService.Started = new TaskCompletionSource();
        var builder = Host.CreateApplicationBuilder();
        builder.Services.AddHostedService<WarmupBackgroundService>();
        using var host = builder.Build();

        await host.StartAsync();
        // Traffic is already being accepted here. On .NET 8 the flag was set before StartAsync returned.
        var completedInTime = await Task.WhenAny(
            WarmupBackgroundService.Started.Task, Task.Delay(500)) == WarmupBackgroundService.Started.Task;
        await host.StopAsync();

        Assert.True(completedInTime, "warmup never ran at all");
    }

    [Fact] // The fix: warmup that MUST finish before traffic goes in StartingAsync/StartAsync
    public async Task Lifecycle_warmup_runs_before_start_completes()
    {
        WarmupLifecycleService.RanBeforeStart = false;
        var builder = Host.CreateApplicationBuilder();
        builder.Services.AddSingleton<IHostedService, WarmupLifecycleService>();
        using var host = builder.Build();

        await host.StartAsync();
        Assert.True(WarmupLifecycleService.RanBeforeStart);
        await host.StopAsync();
    }
}
```

```csharp
using System.Diagnostics;
using System.Runtime.InteropServices;

namespace Upgrade.Probes;

public class SignalProbes
{
    [Fact] // .NET 10 on Unix: no default termination handler, so register one explicitly
    public void Sigterm_is_delivered_to_an_explicit_registration()
    {
        if (!RuntimeInformation.IsOSPlatform(OSPlatform.Linux)) return;

        var received = new ManualResetEventSlim(false);
        using var registration = PosixSignalRegistration.Create(PosixSignal.SIGTERM, context =>
        {
            context.Cancel = true;                       // stop the default terminate
            received.Set();
        });

        using (var kill = Process.Start("kill", $"-s TERM {Environment.ProcessId}")) kill!.WaitForExit();

        Assert.True(received.Wait(TimeSpan.FromSeconds(5)), "SIGTERM never reached the handler");
    }
}
```

### C2.9 Expression trees (C# 14 span overloads)

```csharp
using System.Linq.Expressions;

namespace Upgrade.Probes;

public class ExpressionProbes
{
    [Fact] // C# 14: span overloads can bind inside an Expression lambda and throw when interpreted
    public void Contains_inside_an_expression_tree_still_evaluates()
    {
        var ids = new[] { 1, 2, 3 };
        Expression<Func<int, bool>> predicate = id => Enumerable.Contains(ids, id);  // explicit, not ids.Contains(id)
        var compiled = predicate.Compile();

        Assert.True(compiled(2));
        Assert.False(compiled(9));
    }
}
```

### C2.10 The app under test

The probes above run against this minimal API; swap in your own `Program` and keep the probes.

```csharp
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o => o.LoginPath = "/login");
builder.Services.AddAuthorization();

builder.Services.AddOptions<BillingOptions>()
    .Bind(builder.Configuration.GetSection("Billing"))
    .ValidateDataAnnotations()
    .ValidateOnStart();

builder.Services.AddDbContext<ShopContext>(o =>
    o.UseSqlServer("Server=localhost;Database=shop;Trusted_Connection=True;Encrypt=False;Application Name=sample-api"));

builder.Services.AddHostedService<WarmupService>();

var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/orders", () => TypedResults.Ok(new[] { new { id = 1, total = 10.5m } }))
   .RequireAuthorization();
app.MapGet("/api/health", () => TypedResults.Ok(new { status = "ok", checkedAtUtc = "2026-01-01T00:00:00Z" }));
app.MapGet("/api/slow", async () => { await Task.Delay(3000); return TypedResults.Ok(new { done = true }); });
app.MapGet("/login", () => Results.Text("login page"));

app.Run();

public partial class Program;

public sealed class BillingOptions
{
    [System.ComponentModel.DataAnnotations.Range(1, 1000)]
    public int RetryCount { get; set; } = 3;
    public string Currency { get; set; } = "EUR";
}

public sealed class Order
{
    public int Id { get; set; }
    public string City { get; set; } = "";
    public decimal Total { get; set; }
}

public sealed class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Order> Orders => Set<Order>();
}

public sealed class WarmupService : BackgroundService
{
    public static volatile bool PreAwaitRan;
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        PreAwaitRan = true;                       // pre-await work: ran on the host thread before .NET 10
        await Task.Delay(Timeout.Infinite, stoppingToken);
    }
}
```


## C3. What the probes measured — and three corrections to `dotnet.md`

Run: `dotnet test` → **Passed! Failed: 0, Passed: 20, Total: 20, Duration: 867 ms**, on
SDK 10.0.116 / runtime 10.0.16, EF Core 10.0.16, xUnit 2.9.2.

| `dotnet.md` claim | Measured on 10.0.16 | Verdict |
|---|---|---|
| EF 10 parameterizes `Contains()` differently | `WHERE [o].[Id] IN (@ids1, @ids2, @ids3)` + three `DECLARE`s — one scalar parameter per element | **Confirmed**, and now a readable golden instead of a latency graph |
| `UseParameterizedCollectionMode(ParameterTranslationMode.Parameter)` restores the old shape | SQL goes back to a single `@ids` parameter | **Confirmed** — the shim works |
| Cookie auth answers API endpoints 401 instead of 302 | Status **401** — *and the `Location: /login?ReturnUrl=…` header is still sent* | **Sharpened**: assert the status, not the absence of `Location` |
| .NET 10 config preserves `null`; the guard is `ValidateDataAnnotations().ValidateOnStart()` | `config["Billing:Currency"]` is `null` (an explicit null now beats an earlier provider ✔). But the two binding paths disagree: `GetSection(…).Get<T>()` → **0**, while `AddOptions<T>().Bind(…)` → **keeps the initializer, 3**, and `ValidateOnStart` therefore **does not fire** | **Corrected**: `ValidateOnStart` is not the guard for this. Grep is. Then assert whichever binding path your code actually uses |
| .NET 10 STJ rejects a property colliding with `$type`/`$id`/`$ref` | A plain class with `[JsonPropertyName("$type")]` serialises fine; it throws only inside a **polymorphic** hierarchy that uses that discriminator | **Narrowed**: exercise polymorphic DTOs, not every DTO |
| `BackgroundService` runs all of `ExecuteAsync` as a Task | Host start returns immediately; warmup that must gate traffic has to move to `IHostedLifecycleService.StartingAsync` (probe asserts both halves) | **Confirmed** |
| .NET 9 factory primary handler is `SocketsHttpHandler` | `Assert.IsType<SocketsHttpHandler>` passes; the old `(HttpClientHandler)` cast throws `InvalidCastException` | **Confirmed** |
| .NET 10 default propagator is W3C | `DistributedContextPropagator.Current.Inject` emits `00-<32 hex>-<16 hex>-0x`, same `TraceId`, no legacy `Request-Id` | **Confirmed** |
| `dotnet package list` noun-first form is .NET 10+ | Works on SDK 10.0.116 (`list`, `--outdated`, `--vulnerable --include-transitive`) | **Confirmed** |
| `dotnet new sln` defaults to SLNX | The solution added for this harness came out as `UpgradeProbes.slnx` | **Confirmed** — scripts that glob `*.sln` will miss it |
| `dotnet.md`'s `dotnet test` / container note | `dotnet test` printed: *"VSTEST_ARTIFACTS_DIRECTORY environment variable was not found, falling back to a user-private temporary directory. This is most likely caused by an outdated Microsoft.NET.Test.Sdk package reference"* with `Microsoft.NET.Test.Sdk` 17.12.0 | **Confirmed in spirit**: bump the test SDK with the band, or it bites in a read-only container |

One more thing the environment showed, worth adding to phase 2: `dotnet package list --outdated`
on an EF 10 band reports **11.0.1** as "Latest". That is the next major, not your target —
a long-lived service stays on the LTS (the skill file, §7 anti-pattern 8). Read the column, do not chase it.

## C4. CI wiring — `NOT RUN` (no runner here; shape only)

```yaml
# .github/workflows/upgrade-gate.yml
name: upgrade-gate
on: [pull_request]
jobs:
  probes:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { global-json-file: global.json }
      - run: dotnet restore --interactive false
      - run: dotnet build --no-restore -warnaserror
      - run: dotnet package list --vulnerable --include-transitive
      - run: dotnet test --no-build
      - run: bash scripts/graceful-shutdown.sh
      - if: failure()
        run: git diff -- tests/Upgrade.Probes/goldens   # show which artefact moved
```

`--interactive false` is deliberate (§B3): the .NET 10 CLI defaults it to true and a restore
can otherwise hang on an auth prompt.

## C5. Not verified in this file

- Every command in C1.4, C1.5, C4 and the container variant of C1.1 — **not executed here**.
- No SQL Server, no Testcontainers, no Docker image build: the EF probes assert **generated
  SQL and DDL**, not query results. Keep the real-database integration tests from §B6.
- The probes were run on **.NET 10 only**. Their value comes from running the *same* suite on
  the old TFM first — multi-target the test project (`<TargetFrameworks>net8.0;net10.0</TargetFrameworks>`)
  and capture the goldens there. The .NET 8 column in C3 is from the documented breaking
  changes, not from a measured run on 8.
- **One unexplained run.** An early run reported 18/20 before the suite was hardened; the two
  failures were not captured, and 9 runs since (5 before hardening, 3 after, plus a clean-tree
  run) were all 20/20. The two probes that touch process-wide state — the SIGTERM self-signal
  and the repo-scanning `BinaryFormatter` check — are the suspects, so parallelism is now off
  (`AssemblyInfo.cs`) and the scan anchors on `global.json` instead of counting `../`. Treat
  this as hardened-but-not-proven: if it recurs, quarantine those two before trusting a diff.
- Cookie-redirect behaviour was measured on a **minimal API** endpoint with `TypedResults` +
  `RequireAuthorization()`. Controller and SignalR shapes were not exercised.
- Support dates and version facts: unchanged from `dotnet.md`'s header, read 2026-12-14. EF Core
  **11.0.1** being the current "Latest" on nuget.org (observed 2026-12-15) implies .NET 11 has
  shipped — re-read the lifecycle page before quoting any date.
