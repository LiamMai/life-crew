---
name: upgrade-version
description: Kai's version upgrades, across stacks and deep for .NET. Use when asked to upgrade, migrate, bump or modernise a version (".NET 8 to 10", "upgrade Angular", "bump Node to the LTS", "migrate to EF Core 10", "get us off the EOL version"), or to plan, review, test or estimate such an upgrade. Not for building new features on a framework (`backend` / `frontend`) or for designing an agent (`agent-engineering`).
---

# Version upgrades

An upgrade is **not a rewrite**. The success criterion is that **the observable behaviour of
the system is unchanged**, proven by a diff against a baseline captured before anything moved.

This file is the big picture, which holds in any stack. The depth is in the references:

- .NET / ASP.NET Core / EF Core specifics → `<crew>/skills/upgrade-version/references/dotnet.md`
- the local test harness that proves it (bash gates + a C#/xUnit probe suite) → `<crew>/skills/upgrade-version/references/local-tests.md`
- building on a framework rather than moving its version → `<crew>/skills/backend/SKILL.md`, `<crew>/skills/frontend/SKILL.md`
- the secrets rule that outranks everything here → `<crew>/skills/backend/SKILL.md`, "Secrets and sensitive data"

**Boundary.** `backend` and `frontend` own how code should be written on a framework;
this skill owns moving a version under code that already works. When an upgrade turns into a
redesign, it is no longer this skill: stop, say so, and hand the design question back.

**Where a repo's own conventions conflict with this file, the repo wins** — say which rule you
are setting aside and why.

## 0. Non-negotiables — read before anything else

These are stop conditions. Breaking one makes the upgrade unverifiable, which is worse
than not doing it.

1. **Never bundle a refactor with an upgrade.** No "while I'm in this file anyway", no
   renames, no formatting sweeps, no dead-code removal, no new features. If you find
   something that should be fixed, write it in the report and leave the code alone.
   A 4,000-line diff cannot answer "did the upgrade break this?"
2. **Never suppress a warning to make the build green.** A suppression needs a code
   comment, a link to the vendor's doc, and a follow-up ticket — or it is not a
   suppression, it is a lie. Today's warning is next major's error.
3. **Never bundle a schema or data change with a runtime change.** Two one-way doors
   stacked: rolling back a code bug would then require undoing a data migration.
4. **Never skip a major version to save time.** One major at a time, each with a green
   build, unless the vendor explicitly documents the direct hop — and even then, read
   every intermediate version's breaking changes, because the path crosses them.
5. **Never report "the tests pass" as evidence.** Tests assert what someone thought to
   assert. Silent changes (generated SQL, config binding, status codes, shutdown
   behaviour, redacted log fields, artefact size) do not fail tests.
6. **Never state a version number, release date or support date from memory.** Read it
   from the vendor's page today and cite the URL. These facts go stale invisibly,
   including the ones in the `dotnet.md` reference.
7. **Stop and ask the human** before: changing the target version from what was asked;
   touching production config or secrets; running anything against a real database;
   deleting a lockfile; force-pushing; or starting an upgrade that is a one-way door
   (§1, the one-way-door test) without a written, rehearsed rollback.
8. **If you cannot verify something, say so in those words.** "I could not reach that
   page", "this command was not executed here", "this is inference, not documentation".
   Never present an unrun command as a result or a guess as a quote.

---

## 1. Classify first. The classification decides how much process you need.

Fill this in before any code, and put it at the top of your report:

```
Component: ______          From: ______   To: ______   (target chosen because: ______)
Magnitude:     patch | minor | major | multi-major
Layer:         library | runtime/language | framework | database | infrastructure
Deployment:    in-place | side-by-side
Reversibility: reversible | ONE-WAY DOOR
```

**One-way-door test — apply it literally.** *After cutover, can the previous binary
start and serve correctly against the data as it now is?* If no, there is no rollback.
There is a restore-from-backup, which is a different plan with a different RTO. Say
which one you have; never write "we'd roll back" when you mean "we'd restore".

**Ceremony table** — do only the phases on the row:

| Classification | Phases | Skip |
|---|---|---|
| Patch, library, reversible | 5, 6, 9-light | everything else — CI is the whole gate |
| Minor, library, reversible | 2 (changelog), 5, 6, 9 | baselines, codemods, canary |
| Major, library, reversible | 1, 2, 3-light, 5–9, 12 | canary unless it's on a hot path |
| Major, framework | 1–12 minus the DB half of 11 | nothing; phase 3 is UI-shaped |
| Runtime / language | **1–12** | feature-flagging the runtime — impossible |
| Database major | **1–12, and 11 is the main event** | codemods |
| Schema / data change | 1, 2, 3, 9, **10 as expand→migrate→contract**, 11, 12 | codemods, static gates |
| Infrastructure | 1, 2, 3, 4, 5, 9, 10, 11, 12 | codemods — read the **skew policy** first |
| Multi-major jump | 1–12, **once per major** | — this is N projects, say so |

Rule of thumb: **the more one-way the door, the more of phase 3 (baseline) and phase 11
(rollback) you buy.** Everything else scales with magnitude.

## 2. The twelve phases

Each phase has an exit criterion. Do not start the next phase until the current one's
**done when** is true. Report which phases you skipped and why.

### Phase 1 — Justify and schedule
Write one paragraph: why now, what breaks if we don't, what it costs. Lead with the
support window — **"we are on an end-of-life version" is a security argument, not an
engineering-taste argument, and it moves the decision to someone who can fund it.**
Check whether the *current* version is already EOL, and target the **newest LTS** for a
long-lived service, not the newest absolute release.
**Done when:** a ticket names the target version, the dated support window of both the
current and the target version (each with its source URL), and one owner.
**Skip for:** patch and minor — if those need a justification, the automation is broken (§5).

### Phase 2 — Inventory, then read
*Inventory, transitively.* For every **direct** dependency answer one question: **does it
have a build that supports the target version?** One that does not is a blocker to
resolve — upgrade it, replace it, vendor it, or abandon the upgrade — **before you touch
a line of code.**

*Read the release notes with the codebase open*, not as a skim. Turn each documented
breaking change into either "does not apply, because…" or a **grep**. Read the
**deprecation policy** too, not just the changes: it tells you what today's warnings
become. Assume the list is incomplete — vendors say so themselves. **The list bounds
your reading; your baselines bound your risk.**
**Done when:** a written list of "things in *this* repo that the docs say will break",
each with a doc link and a grep result, and no unresolved dependency blocker.

### Phase 3 — Baseline and characterize
**The phase that decides whether you can prove anything, and the one that gets skipped.**
Capture observable behaviour on the **current, green** version and commit it as
artefacts. Pick from the table in §3.
**Done when:** the artefacts are committed on the pre-upgrade commit **and regenerating
them produces a zero diff.** Prove the capture is deterministic before relying on it —
sort keys, freeze clocks, seed randomness. A flaky baseline is worse than none.
**Never skip for** a runtime, framework or database major.

### Phase 4 — Pin and reproduce the build
Make the build identical everywhere *before* changing what it builds. Pin the toolchain
in a file in the repo (`global.json`, `.nvmrc` + `engines`, `.tool-versions`,
`.java-version`, the **specific** container image tag — never a floating major). Commit
the lockfile and install frozen in CI (`npm ci`, not `npm install`). Move CI's
toolchain-setup step in the same change.
**Done when:** a clean checkout plus a frozen install resolves identically on CI and
locally, and CI's toolchain matches the pin file.
**Skip for:** nothing. It is cheap and it causes half of "works on my machine".

### Phase 5 — The mechanical bump (PR 1)
Version strings and config only. Pin file, manifests, the vendor's first-party package
family moved **as one band** (mixed majors inside one vendor's family is a classic
runtime failure), base images, CI. **No behavioural code.** Expect it not to compile —
the failures are the work list.
**Done when:** the diff contains only version strings and config, and you can state the
build's failure list.

### Phase 6 — Compile and static gates (PR 2)
Turn the compiler into the migration tool: warnings-as-errors, strictest analysis level,
strict types, the framework's own migration lint rules. **Its own PR**, so a reviewer can
tell which change caused which failure.

**Use the bridge release if the ecosystem offers one — the cheapest risk reduction in
this whole playbook.** Before the major, ship the *last minor of the current major* with
every warning switched on, and fix the warnings there: those commits are reversible,
deployable and reviewable on their own. Ask of every framework: *"is there a version that
warns me about what the next one removes?"* Usually yes.
**Done when:** green build, and no suppression in the diff without a comment, a link and a ticket.

### Phase 7 — Automated migration (codemods)
A codemod parses to an AST, transforms, and prints back — strictly better than a regex
because it understands scope and syntax.
- **It can:** rename an API, change a call's shape, move imports, apply a pattern across
  thousands of files consistently.
- **It cannot know your intent:** it will not resolve a default that flipped, an ordering
  that changed, dynamic or string-built call sites, code it cannot parse, or anything
  where the right answer is a business decision. It also reformats.

Run it: commit first → run with the dry-run flag and read the did/didn't-transform
summary → run for real **as a single commit with no hand edits** → hand edits in a
**second** commit. `git log` then separates machine from human, and a reviewer can trust
the first wholesale and scrutinise only the second.
**Recommendation:** use the codemod on a large codebase (consistency beats craftsmanship
at scale); do it by hand on a small or medium one. What you most need from an upgrade is
*to know what changed*, and a tool that silently rewrites 600 files takes that away.
**Skip for:** no first-party codemod, or under an hour of mechanical work.

### Phase 8 — Behavioural fixes, with compat shims (PR 3)
The breaking changes that do not produce a compile error. Fix them — but wherever the
vendor ships a **compatibility switch that restores the old behaviour, turn it on and
ship the upgrade with the old behaviour intact.**

This is the most useful discipline in the file, because it separates two questions that
are impossible to answer at the same time:
1. Does the new version break us?
2. Does the new version's new **default** break us?

Ship with shims on → the deploy answers only (1). Remove shims one at a time in
follow-up PRs, each with its own canary → each removal answers one instance of (2).
Make every shim a named constant or config entry with a comment linking the doc, so
removing it later is a one-line reviewable PR.
**Done when:** every phase-2 item is fixed or explicitly shimmed, and every shim has an
owner, a doc link and a follow-up ticket.

### Phase 9 — Verify
Diff the phase-3 baselines. Everything else is secondary.
1. **Re-run every baseline and diff it.** Every diff is either explained in the PR
   description or is a **stop condition**. "Unexplained diff" blocks the merge.
2. **Re-baseline deliberate noise as its own labelled commit.** Some upgrades rename
   something that appears in every snapshot. Accept the rename in one commit with the
   doc link in the message, so the *remaining* diffs are all real.
3. **Integration tests against real dependencies, not mocks.** An upgrade changes the
   *integration*; a mocked boundary is precisely the one that will lie to you.
4. **Contract tests / API-document diff** for anything other services consume.
5. **Performance at percentiles, per endpoint** — p50/p95/p99 and error rate, same
   script and data. Never the mean, never the aggregate: an average improvement hides
   one endpoint that got 5× worse.
6. **Start in the strictest validation mode the framework offers** and let it scream.
   Upgrades commonly surface **pre-existing** bugs here. Fix them; do not disable the
   validation.
**Done when:** zero unexplained diffs, and a written before/after table of latency
percentiles and error rate.

### Phase 10 — Roll out
Progressive exposure, not a switch. Minimum bar for a runtime or framework major: **one
canary instance or a small traffic slice, held for one full business cycle** — long
enough for the real traffic mix, the nightly jobs and the weekly jobs to run on it.
Patterns and their limits: §4.
**Done when:** the canary survived one full business cycle with the named signals flat.

### Phase 11 — Observe, and write the rollback *before* deploying
Choose the signals **in advance, from the phase-2 breaking-change list** — not from a
generic dashboard. Name the metric, the threshold and the person watching.

The rollback has two halves and people write only the first:
- **Code:** the previous artefact, redeployable in one command. Keep it until the canary
  is done. **Rehearse it once in staging** — an untested rollback is not a rollback.
- **State:** can the previous version read today's data? If no, you have a one-way door,
  and the honest plan is restore-from-backup with a stated RTO.
**Done when:** the rollback is written, rehearsed and timed, and every signal has an
owner and a threshold.

### Phase 12 — Clean up and write it down
Remove the shims one at a time, each with its own canary. Delete the dead compat code.
Then write: what broke, what the docs missed, what the baseline caught, how long each
phase actually took. **That note is what makes the next upgrade cheap.** Update the EOL
calendar with the new version's dates while you have them open.

## 3. Baseline artefacts — pick from this table in phase 3

**Your test suite asserts what you thought to assert; a baseline asserts everything the
system actually does.** The dangerous changes are the silent ones; baselines exist to
make them loud.

| Artefact | Catches | Produced by |
|---|---|---|
| **API contract snapshot** | Serialization shape, nullability, enum/polymorphism drift, **status codes** | OpenAPI JSON normalised (`curl … \| jq -S .`), GraphQL SDL, `.proto`, generated `.d.ts` / API-extractor report |
| **Response goldens** (status + headers + body, byte-identical) | Date/number formatting, null handling, field order, casing, error-body shape | In-process test host + a snapshot library |
| **UI goldens** | DOM / visual drift from a renderer change | DOM snapshots; screenshot diffs |
| **Generated SQL / query plans** | **The #1 silent performance regression in any ORM upgrade** | ORM query-to-string; `EXPLAIN (ANALYZE, BUFFERS)` on the top N queries |
| **Schema script** (full DDL as generated today) | A mapping default that changed → an unplanned `ALTER TABLE` in production | ORM migration script; `pg_dump --schema-only`; Liquibase/Flyway diff |
| **Perf baseline, per endpoint** | What the regression tests cannot see | k6 / JMeter / wrk → p50/p95/p99 + error rate |
| **Log & metric shape** | Fields renamed or redacted → silently broken dashboards, alerts, runbooks | A captured sample of structured log lines + the metric names and label sets you alert on |
| **Artefact size** | Dependency bloat; a transitive package pulling in a native blob | Bundle analyser; published size; image size |
| **Startup + shutdown** | Graceful shutdown, init ordering, health-check timing — **almost never tested** | Start in a container, fire a slow request, send SIGTERM, assert it completes and exits 0 within the grace period |
| **Resolved dependency tree** | What *actually* moved, when the cause is three levels down | `npm ls --all`, the lockfile diff, the ecosystem's transitive list |

Which ones matter: **frontend** → UI goldens + bundle size. **Runtime** → image size,
cold start, steady-state memory (a GC-default change shows up in those three and nowhere
else). **Database** → schema dump + query plans + percentiles; there are no unit tests
here, **the baseline is the test**.

## 4. Rollout patterns and their honest limits

| Pattern | When it fits | The limit to state out loud |
|---|---|---|
| **Canary** | Default for a runtime or framework major | Needs real traffic volume, and per-version metric labels or you cannot tell the two apart |
| **Blue/green** | Fast rollback matters more than gradual exposure | **The shared database is still shared** — it does not make a schema change reversible |
| **Expand → migrate → contract** | **Every** schema and data change | Three deploys; the contract step gets forgotten and the compatibility code lives forever unless ticketed |
| **Parallel run / shadow traffic** | A high-risk behavioural change needing production evidence | Doubles load on the dependency; side effects must be suppressed in the candidate path |
| **Strangler fig** | When the "upgrade" is really a platform migration | It is a programme, not a deploy |
| **Feature flags** | Each new **default** and each **compat shim** | **You cannot flag a runtime** — the version is a build-time decision. Knowing the difference between flagging the runtime (impossible) and flagging each new default (essential) is the point |

**Databases are different, and say so explicitly.** The upgrade mutates *shared state*;
reversibility is often a mode you trade away for speed; and **even a successful upgrade
leaves the database in a different operational state** — optimizer statistics are
typically not fully carried over, so **the first hour on the new major is the slowest
hour**. Do not cut over at peak, and do not read the first latency graph as a
regression. Rehearse on a **restored copy of production**, timed; dry-run first; take the
backup and **verify it restores** before starting.

## 5. Staying upgradeable (only when asked; not part of an upgrade's report)

A senior engineer is not better at the twelve phases — they work in a codebase where the
twelve phases are rarely needed.

- **Small and frequent beats big-bang.** A weekly PR with three patch bumps is a
  two-minute review; a quarterly PR with three hundred is a project.
- **Automate the small end, configured.** Group updates by package family (families must
  move in lockstep anyway), schedule them weekly, and auto-merge only lockfile
  maintenance and dev dependencies — production patches only once the integration suite
  genuinely gates a deploy. **Never auto-merge a major.** An unconfigured bot generates
  noise, noise generates ignoring, and that is worse than nothing.
- **Pin *and* keep a lockfile** for an application — the reason is diagnostic: you know
  exactly what you are running and exactly what failed. Published **libraries** do the
  opposite and keep ranges, or they force duplicate installs on consumers.
- **Run one scheduled, non-blocking CI job against the *next* version.** One job turns
  "surprise, the major shipped and we're broken" into "we've known for four months".
- **Do not couple to internals** — private APIs, monkey-patches, reflection into
  framework internals and preview APIs are upgrade debt. Keep a list of what you took on.
- **Anti-corruption layer where it earns its keep:** third-party SDKs, data access, HTTP
  clients, auth. **Not** around your own framework's core idioms — that is a second
  framework you now maintain, and it makes upgrades harder. Judge by "how many files
  does a change here touch", never by principle.
- **Keep an EOL calendar**, one row per platform, reviewed monthly. Support windows run
  24–30 months, so a service needs a planned major roughly once a year, forever. That
  belongs in the roadmap, not in an incident.

## 6. Semver — what it does and does not promise

Semver is a promise about a **declared public API**, not a guarantee about **your
system's behaviour**. It says nothing about performance, generated SQL, log format, HTTP
status codes, thread scheduling or shutdown semantics. Three holes to remember:

- `0.y.z` and preview APIs: anything may change at any time, sometimes in a patch.
- The spec itself has an FAQ entry for publishers who ship a breaking change as a minor
  **by accident** — it budgets for the rule being broken.
- Platforms carve out security: Node's Release WG documents that critical security fixes
  **may land semver-major changes inside an LTS line, released as semver-minor**.

So ranges are a **risk posture, not a safety net**. Read MINOR as "probably fine,
verify"; PATCH as "almost certainly fine, still verify in CI".

## 7. Anti-patterns — flag these if you see them proposed

1. Rewriting while upgrading, including "while I'm in this file anyway".
2. A big-bang multi-version jump — vendors' own tooling often refuses it.
3. Deploying on a Friday, before a holiday, or into a release freeze. The value of a
   canary is the hours after it goes out, and someone has to be watching.
4. Suppressing warnings to get green.
5. Bundling a schema change with a runtime change.
6. "The tests pass."
7. Mocking the boundary you are upgrading.
8. Taking a long-lived **service** to the newest absolute version instead of the newest
   LTS. (Flip this for libraries and tooling, where supporting the newest is the point.)
9. "We'll upgrade when we need a feature from it" — then you upgrade under a feature
   deadline with no baseline.
10. Treating the breaking-changes list as complete.
11. No written rollback, or an unrehearsed one.
12. One giant PR.
13. Doing it alone and not writing it down.

## 8. Report format — end every upgrade task with this

```markdown
## Upgrade: <component> <from> → <to>

**Classification:** magnitude · layer · in-place/side-by-side · reversible / ONE-WAY DOOR
**Support:** current ends <date> (<url>) · target ends <date> (<url>)

### What the docs say will break in THIS repo
| Change | Applies here? | Evidence (grep/file) | Action | Doc |

### Baselines captured
| Artefact | Path | Deterministic? |

### Diffs after the upgrade
| Artefact | Diff | Explanation | Accepted? |
(Any unexplained diff = STOP, not a footnote.)

### Compat shims shipped ON
| Shim | Restores | Doc | Removal ticket |

### Performance, per endpoint
| Endpoint | p50 before→after | p95 | p99 | errors |

### Rollback
Code: <command> — rehearsed in staging? Y/N
State: can the old version read today's data? Y/N — if N, RTO: ____

### Not verified
- <commands not executed, pages not reachable, facts not confirmed>

### Found but deliberately NOT fixed (out of scope)
- <the refactors you resisted>
```

---

## 9. Crew rules for an upgrade task

- **Proof before "done"** (`<crew>/core/persona.md`): quote the command output, the diff or
  the before/after table. Phase 9's baseline diff *is* that evidence; "the tests pass" is not.
- **Lesson check at the end** (`<crew-data>/memory/kai/lessons/`): a documented breaking change
  that behaved differently from its headline is exactly the case the lessons loop is for. Write one,
  tagged with the stack and `upgrade`, and promote a second occurrence to a permanent rule.
- **Secrets stay closed** in every phase, including "just reading `appsettings.json` to check a
  null". When a value is missing, say what to add and where, then stop.
- **Hand off** the AI-shaped parts of a migration (prompt, retrieval, eval design) to Ren through
  `<crew-data>/memory/ren/inbox.md`; keep the system view here.
- **Write nothing outside the task's repo** beyond Kai's own memory targets in
  `<crew>/core/paths.md`. Staging, commits, pushes and package installs in the user's repos
  happen only when the user asks in the current request.
