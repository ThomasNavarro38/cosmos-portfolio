# Deferred work

Open items deferred from Epic 1 story reviews. Verified against the committed
tree on 2026-09-06 with `npm test` green (358/358); items closed by later
stories were dropped, and evidence that had drifted was re-measured rather than
re-copied. Grouped by the mechanism each item belongs to, because that is how
they will be picked up — several were originally recorded separately from
different reviews but close together.

This log is the one deferral register (Thomas, ruling Q1 (a), 2026-10-20, story
4.9): every finding deferred in a review is appended here, under a header naming
its spec. The `deferred:` lists in a spec's frontmatter, which `bmad-build-auto`
writes, are that spec's own copies, not a second register. The rule is stated to
both workflows as a persistent fact in `_bmad/custom/bmad-build.toml` and
`_bmad/custom/bmad-build-auto.toml`: each deferral goes into a new section at the
end of this file. Swept on 2026-10-20: of the specs carrying a `deferred:` list
(4.3 onward), only spec-4-5 and spec-4-6 held items missing here.

## Packaging enforcement

Four rules a README claims and nothing enforces. Deferred from stories 1.1 and
1.2, then explicitly split out of story 1.8's planning to keep that story to a
single mechanism. All four re-verified open today.

- **Exact-pin invariant has no automated check** [package.json:19-38] — all 15
  dependencies are exact with zero carets, but nothing asserts it. A routine
  `npm install <pkg>` writes a caret back and every repo command stays green.
  Wants a `check:pins` script on the gate path.
- **`engines` is advisory** [package.json:6-8] — no `.npmrc` exists, so
  `engine-strict` is unset and the `node >=24 <25` bound is a suggestion, as
  `README.md:9` admits.
- **No `packageManager` field** [package.json:2-4] — a contributor running
  pnpm or yarn ignores the committed lockfile and re-resolves the pins.
- **`npm run validate` is wired into nothing** [package.json:9-17] — `gate`
  runs `src/derive/index.ts --check` and never validates `career.json`. No
  `prebuild`, no git hook, no CI. `npm run build` can ship invalid data.

## Import boundaries: table content

The mechanism landed in story 1.8 and the gate enforces it. What remains is
declared constraints the rule table [src/derive/boundaries.ts:113-161] does not
carry — the drift the story's own thesis argues against, in the rows rather
than in the walker.

- ~~**No `neverPackages` on the `shell` row or `ROOT_RULE`**~~ — **closed by
  story 2.3.** Both rows now ban `three`, `@react-three/fiber` and
  `@react-three/drei`, and `ROOT_RULE` additionally gained
  `dynamicOnly: ['render-scene','render-fallback','colophon']` — the rule
  `src/main.tsx:12-17` said belonged with the story that introduced the first
  renderer. `README.md:45` carries the licensing sentence, and
  `boundaries.test.ts` proves each rejects by mutation. The bans are Three and
  not React: the shell renders the DOM index, so a directory-wide React ban
  would reject `index-nav.tsx`.
- ~~**No `neverPackages` on the `derive` row**~~ — **closed by story 3.13** (three, R3F, drei, react, react-dom). As it read before the fix, anchors pre-3.13: ~~`src/derive/README.md:24`
  declares the pipeline carries no DOM, no React and no Three. The row
  [boundaries.ts:127] carries a `never` list of sibling directories and no
  package ban. One line plus a mutation test.~~
- ~~**`render-fallback` bans `three` but not `@react-three/fiber`**~~ — **closed by story 3.13** (R3F and drei added). As it read before the fix, anchors pre-3.13:
  ~~[boundaries.ts:158] — that package is in `dependencies` and pulls Three in
  transitively, so "never Three on the no-WebGL surface"
  (`src/render-fallback/README.md:5`) is reachable through a package the ban
  does not name. Table content, not a parser gap: `packageOf` handles the
  scoped form correctly.~~
- ~~**No rule forbids the cross-renderer edge**~~ — **closed by story 3.13**, both directions, dynamic form included. As it read before the fix: ~~nothing stops `render-scene/`
  from statically importing `../render-fallback/`, or the reverse. Verified
  clean today. An edge here would defeat the surface split the two directories
  exist to maintain.~~
- ~~**The `UNGOVERNED` exemption for `src/types/` is unasserted**~~ — **closed by story 3.13**: only `.d.ts`/`.d.mts`/`.d.cts` may live there. As it read before the fix, anchors pre-3.13:
  ~~[boundaries.ts:161] — the directory is exempted wholesale on the stated
  grounds that it holds only ambient declarations. Nothing fails if a runtime
  module is added there, which would make `src/types/` the one place under
  `src/` the `src/data/` ban does not reach. Narrowing the exemption to `.d.ts`
  files is a few lines.~~

## Import boundaries: coverage and scope

- ~~**Computed dynamic specifiers escape when the literal prefix resolves nowhere
  governed.**~~ — **closed by story 3.13**: any non-literal `import(...)`, `require` or `createRequire` is unresolvable and fails, outside test files. As it read before the fix: ~~Verified live today: both `` import(`../data/${n}.ts`) `` and
  `import('../data/' + n)` **are** caught, because their literal prefix still
  resolves into `data`. The residual gap is only `import(base + '/data/x.ts')`,
  which yields no usable specifier at all. The honest fix is to *reject*
  computed specifiers rather than resolve them — a new failure class with its
  own wording and mutation test. `src/data/README.md:6` states "A dynamic
  `import(...)` does not escape it" absolutely; narrow it to literal specifiers
  when this lands.~~ (`src/data/README.md:6` now names literal specifiers and the load forms the gate does not read.)
- **`boundaries.test.ts:654` proves only that `treeOf` ran.** The test titled
  "every rule row names a directory that exists in the committed tree" builds
  its fixture via `treeOf`, which creates every `BOUNDARY_RULES` directory
  unconditionally [boundaries.test.ts:57]. Deleting `src/shell/` would leave
  its ban green forever while enforcing nothing — the exact drift direction the
  test's comment claims to guard. Fix is an `existsSync` sweep over `SRC_ROOT`
  instead of a fixture.
- **The network ratchet (NFR-6) is not in the gate.** `auditNetwork` is
  module-local to `maintenance.test.ts:465`; its doc comment concedes it is
  "exported in spirit". A `fetch` under `src/` fails `npm test` but ships
  through `npm run build`. Consistent with story 1.8's AC 10, which scopes it to
  the suite — so not an AC violation, but in tension with the story's thesis
  that enforcement belongs in the gate. The gate already walks `src/`, so the
  marginal cost is one call.

## The bundle assertion

- **The CI bundle assertion over real build output** (story 1.8 AC group 2) —
  the entry chunk's module graph must not reach Three, the solver, or
  `src/data/`, and must stay under a declared byte budget. Independently
  shippable: a `generateBundle` plugin in `vite.config.ts` plus a `checkBundle`
  walker, touching neither the boundary walker nor the pipeline tests. Verified
  feasible with zero new dependencies — a `generateBundle` hook receives
  Rollup's per-chunk `modules` map from Vite 8's vendored Rollup, unlike
  `build.manifest`, which names chunks but carries no module list. Measured
  baseline for the future budget: one chunk, 15 modules, 190,485 bytes, entry
  reaching React only. Split because its subject is thin today — `src/main.tsx`
  is a placeholder Epic 2 replaces wholesale and AD-7's four-chunk split is
  Epic 2/4 work. Should land before Epic 2's chunk split, which is when a stray
  re-export could first hoist a chunk silently.

## Empty and single-entry inputs

Three recordings of one shape: the pipeline treats an empty or single-entry
input as valid and produces a vacuously correct result. `career.json` holds
exactly one Client today, so this is live, not hypothetical.

- **An empty `projects: []` validates and derives to nothing.** `CareerSchema`
  has no `.min(1)`, so `{projects: []}` passes. `Math.min(...[])` is `Infinity`
  and `Math.max(...[])` is `-Infinity`, giving `spanRange: {min: Infinity, max:
  -Infinity}` and `recencyRange: {min: 0, max: -1}`. Harmless only because the
  loop body never runs — verified it returns `{clients: []}`. Either reject at
  the schema or handle it explicitly with a comment saying why.
- **An artifact with empty `clients` and empty `destinations` passes the gate
  as internally consistent.** Both are unconstrained arrays, so an empty
  document validates and `checkDestinations` finds 0 entities against 0
  destinations — agreement by vacuity. Nothing is then reachable by any input
  path, the exact condition the destination set exists to prevent. A `.min(1)`
  on both, or a gate assertion that the set is non-empty, closes this and the
  entry above together.
- **A single-entry set lands at the top of the mote ladder, unpinned.**
  `normalize` returns `1` on a zero-width range, so with one authored entry
  `massRange` is `{min: 4, max: 4}`, `dense` is true, and the sole Project
  emits `mote-dense` — verified in the committed artifact. Defensible for mass
  and recency ("the sole entry is the longest and the most recent") but a
  different claim for a density projection, where the natural single-entry
  answer is arguably the sparse floor. `rules.test.ts`'s single-entry test
  asserts only that the tier is in the declared set, never which one, so either
  reading passes. Wants a stated decision and a test pinning it before the
  inventory grows.
- **The orbit-ownership invariant is vacuous below two Clients.**
  `assertOrbitOwnership`'s inner loop needs a second Client to compare against,
  so a one-Client graph performs no structural check at all — and `career.json`
  holds exactly one Client, so a green suite is not evidence the real data is
  checked. Worth stating in the module doc rather than fixing, until the
  inventory grows.

## Gate content checks

- **The gate detects shape drift but not content drift between `career.json`
  and the committed artifact.** A shape-valid artifact whose `content` no longer
  matches the authored data passes `npm run gate` cleanly. Editing
  `career.json` without re-solving ships stale data on a fresh clone, caught
  only by `npm test`. A content hash of the authored file carried in the
  artifact would close it.
- **`content.weight` defaults to 1 during artifact validation**, so a truncated
  payload passes the parity check for that one field. `ArtifactProjectSchema.content`
  reuses `ProjectSchema`, whose `weight` carries `.default(1)`. Softens FR-22
  parity for exactly one of ten fields. The emitter is well covered; this
  matters only for a hand-edited or externally produced artifact reaching the
  gate.
- **The gate checks the Shot half of the emitter's join and nothing of the
  Dwell half.** `checkStops` asserts `shot.distance > widest`
  [src/derive/index.ts:361], a real content check. No equivalent exists for
  Dwell, though `isDeep` is present per Project in the tree
  [artifact-schema.ts:84] and a tempo could be recomputed without a re-solve.
  Verified: an artifact whose tempos are swapped between two Clients — same
  subject set, same tempo multiset, wrong pairing — returns no failure from
  `checkStops`, `checkEmittedArtifact` or `checkArtifact`. Within AD-1 and
  within the AC, which asks only that drops, duplicates and inventions be
  caught; the join is pinned by `dwell.test.ts:266` and a stale artifact by the
  re-solve byte comparison at `artifact.test.ts:1512`. Recorded because the two
  lists are documented and structured as parallel while only one is
  content-checked.
- **`checkEmittedArtifact`'s schema-before-destinations ordering is pinned by no
  test.** `checkArtifact` received a dedicated ordering test — an artifact
  simultaneously schema-malformed and destination-divergent, asserting the
  schema failure surfaces. The pre-write twin `checkEmittedArtifact`
  [src/derive/index.ts:87] has the identical early-return structure and no
  equivalent coverage. Both paths still reject a bad artifact, so only the
  failure message could regress.
- **`checkDestinations` reports one duplicate line per repeat, not per
  offending ID.** `seen.add` runs after the duplicate check, so N copies of an
  ID yield N-1 identical lines; verified with a triplicated ID. A duplicate
  that also carries a wrong `kind` emits two lines for one entry, because the
  `kind` comparison precedes the `seen` check and neither short-circuits.
  Output noise on an already-failing gate — the verdict is never wrong.

## Solve: latent geometry defects

Both are out of reach at the stated ~15-16 Bodies across ~5-6 Clients, and both
become live as the inventory grows.

- **`ORBIT_MIN_SEPARATION` makes crowding worse at the only counts where it
  activates.** `const angle = slot * Math.max(step, ...)` [solve.ts:468] has no
  modulo, so once the floor binds the angles stop closing the circle and wrap
  onto earlier slots. Measured at radius 1: count 18 gives a minimum chord of
  0.3316 (floor just binding), count 19 gives 0.0168 — twenty times worse than
  the 0.331 a plain even spread would have given. Binds only at >=18 Projects
  for one Client. Fix is a modulo plus a throw when
  `count * ORBIT_MIN_SEPARATION > 2*pi`.
- **`inclination` is unbounded, so a large Client's orbits fold back through
  the plane.** `(slot - (count - 1) / 2) * ORBIT_PITCH` [solve.ts:471] exceeds
  +/-pi/2 once a Client holds more than about 8 Projects, at which point
  `Math.cos(inclination)` turns negative and the Project mirrors to the
  opposite side of its Star at the correct radius. The radius contract still
  holds, so the radius assertions cannot see it. Clamp into (-pi/2, pi/2) or
  scale by `count`.

## Test-suite gaps

- **Nothing asserts the Rail is still in chronological order after the solve.**
  Time order is the Rail's defining property (EXPERIENCE.md 6.2), and
  `RAIL_STRENGTH`/`STAR_CHARGE` are documented as provisional and due for
  greybox tuning. A tuner who lowers `RAIL_STRENGTH` or raises `STAR_CHARGE`
  can permute Stars along the axis with the suite green —
  `assertOrbitOwnership` only catches ownership. An assertion that solved Star
  positions are monotonic in Rail order would close it.
- **Nothing asserts the authored Project record is carried through the graph
  unmodified.** `ProjectEntity.project` is documented as "the validated
  authored record, carried whole — content parity is absolute", the strongest
  claim in the interface, yet the only assertion touching it reads
  `entity.project.company`, and the Shallow-forms test strips `project` out
  before comparing. A `deepEqual` against the parsed input would pin the claim.
- **The graph-mutation test is vacuous on its own fixture.** `'the walk does
  not mutate the graph it was handed'` [destinations.test.ts:358] builds from
  `nominalEntries()`, whose derived graph is already in ID order, so
  `buildDestinations`'s in-place `.sort(byId)` would be a no-op and
  `JSON.stringify(graph)` is unchanged either way — confirmed by making the
  sorts in-place via casts (suite still green). The guarantee is actually held
  by the type system: `EntityGraph.clients` and `ClientEntity.projects` are
  `readonly`, so the natural non-cast version is a compile error. A fixture
  whose graph order opposes ID order would make the test observe what its
  comment claims.
- **The monotonicity assertion on Shot distance does not hold below the
  floor.** `distance = Math.max(widest * FRAMING_MARGIN, MIN_SHOT_DISTANCE)`
  [shots.ts:157] clamps every system whose widest orbit is under ~3.33 units to
  a flat 5. Verified: two Clients at weights 20 and 7 (orbits 0.500 and 1.429)
  both emit `distance: 5`, so `wide.distance > narrow.distance` is false for
  them. The test at [shots.test.ts:196] states the property unconditionally and
  passes only because its fixture (weights 4 and 0.5) straddles the floor; its
  own fixture guard checks that the orbits differ, not that both clear the
  clamp. Containment is never at risk — the floor only raises distance — so
  this is a scope statement, not a defect: the assertion should read "above the
  floor", or the floor should scale rather than clamp. Both constants are
  module-private and greybox-tunable per the spec's Design Notes.
- **The unstopped-simulation mutation guard leaks a live d3 timer and a
  global.** `an unstopped simulation really does drift` [solve.test.ts:749]
  stores nodes on `globalThis.__solveNodes` and deletes the key only on the
  success path, and the mutant's simulation is never stopped — so an assertion
  failure leaves both the global and a running `d3-timer` for the remainder of
  the suite, competing for the event loop. Wrap the cleanup in `try/finally`
  and stop the leaked simulation explicitly. Harmless while the test passes.

## Derive module hygiene

- ~~**The `byId` comparator is now written out five times.**~~ — **closed by story 3.19**: one `byId` is exported from `src/derive/entities.ts`, beside the ID minters, and `destinations.ts`, `dwell.ts`, `shots.ts` and `artifact.ts` (both sorts, the tiebreak included) use it; the ordering tests are unchanged and green. As it read before the fix: The same six-token
  comparator — `(a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0` — appears in
  `destinations.ts:59`, `dwell.ts:108`, `shots.ts:148` and twice in
  `artifact.ts` (`:73`, and as the tiebreak at `:107`). All exist for one
  reason (AD-5: content-derived order, byte-identical output under a source
  re-order) and each is separately pinned by an ordering test, so a drift in
  one would be caught rather than shipped. It was three copies when first
  recorded and is five now — the growth this entry predicted. A shared `byId`
  in a small module, or on `entities.ts` beside the ID minters that define the
  ordering, closes it without adding a dependency any of them lacks.
- ~~**The shared derive test fixture is duplicated across eight suites.**~~ — **closed by story 3.19**: `src/derive/fixtures.test.ts` holds the one copy (`AS_OF`, `FIXTURE_DIGEST`, `seededRandom`, `baseEntry`, `entry`, `careerOf`, `graphOf`, `allProjects`), imported by ten suites (nine held the full copy; `skills.test.ts` imports `AS_OF`, `FIXTURE_DIGEST` and `seededRandom`); `skills.test.ts` keeps its own `entry` and `graphOf`, whose signatures differ. The `.test.ts` suffix keeps it out of every bundle (the boundary gate refuses a shipped import of a test module). As it read before the fix:
  `baseEntry` and its companions (`derive`, `allProjects`, `AS_OF`) are
  redefined in all eight `src/derive/*.test.ts` files; the `built` strings had
  already drifted between the first two copies when this was recorded, and the
  count has since grown from two files to eight.
- **`readonly` on the entity graph is not real.** `ClientEntity.projects` is
  `readonly ProjectEntity[]`, but `deriveEntities` returns the live arrays it
  built — `graph.clients[0].projects.push(...)` succeeds at runtime. The
  module's stated purpose is being the single derivation point no consumer
  re-computes, so `Object.freeze` would make that guarantee enforceable rather
  than advisory. Note the interaction with the graph-mutation test above, whose
  invariant currently rests on this type-level convention.
- **The tunable constants are function-local and unexported.** `MIN_MASS = 1`,
  `MAX_MASS = 4` [rules.ts:123-124] and `BASE_DISTANCE = 10` [rules.ts:162] are
  declared inside function bodies. The README says these endpoints get tuned
  against the greybox in a later epic; tuning them means editing separate
  function bodies with no single place listing the tuning surface, and no test
  can reference them to assert a relationship without pinning absolute values.
- **The luminance band distribution across set sizes is unpinned.**
  `Math.floor(t * 3)` over ordinal ranks distributes unevenly — a 2-entry set
  yields `[stroke-dust, stroke-near]`, never using the middle band; 4 entries
  give `dust/rest/near/near`; 16 give 5/5/6. The existing test asserts only
  monotonicity and `Set(bands).size > 1`. Whether the uneven split is intended
  is undocumented. Relevant as the file grows from 1 to ~16 entries.
- **`deriveLuminanceBand`'s first parameter is misnamed and ranks share a type
  with spans.** The signature reads `deriveLuminanceBand(recency: number, range:
  Range)` but receives an ordinal rank, while `deriveMass` receives a month
  count — two different meanings sharing one `Range` type. A `Rank`/`RankRange`
  distinction would make passing a span where a rank belongs a type error,
  which is the class of confusion the module's own naming rules argue against.
- **`ProjectEntity.mass` is derived but reaches nothing in the solve.** Spec
  1.4's Code Map calls `mass` and `railDistance` "the two solved-layout inputs
  already derived", but `mass` appears in `solve.ts` only in a doc comment.
  Either it belongs to the renderer as Body scale — in which case the README
  should say so, since an unused derived input reads as an oversight — or the
  solve should consume it as a `forceManyBody` strength or per-Body `collide`
  radius.

## Config and packaging scope

- **Decide whether `zod` belongs in `dependencies` or `devDependencies`.** Its
  importers are `src/data/schema.ts` and `src/derive/artifact-schema.ts`, both
  reached only by the Node-executed pipeline; nothing in the browser bundle
  imports it. The root README justifies `@types/node` as build-only but makes
  no equivalent statement for `zod`. Resolve when a renderer first needs the
  artifact schema at runtime — Epic 2.
- **Scope `allowImportingTsExtensions` away from the shared tsconfig**, or lint
  against `.ts` import specifiers outside `src/data/` and `src/derive/`. The
  flag is set repo-wide [tsconfig.json:11] to permit `./schema.ts` imports
  under Node's native type stripping. It also permits `.ts` specifiers in
  browser sources, where Vite resolves differently — a `./x.ts` import in app
  code would typecheck but break the build. Becomes live in Epic 2, when app
  code first exists.
- **Decide whether duplicate `client` + `project` pairs should be rejected.**
  Two byte-identical Project objects validate cleanly. Since `client` becomes a
  Star, a duplicated entry silently produces two overlapping Stars, and error
  labels become ambiguous between identical entries.

## Deferred to Epic 6

- **`vite.config.ts` sets no `base`, `build.target`, or manual chunks**
  [vite.config.ts:12-14] — `base` defaults to `/`, breaking a subpath static
  deploy. AD-7's four-chunk split is Epic 2/4 work; the deploy-path decision is
  Epic 6's.
- **`index.html` carries no `og:`, description, or icon tags**
  [index.html:3-7] — FR-24 shareability. Epic 6 story 6-1 owns the composed
  link preview and `public/preview.png`.
  **Resolved (6.1, 2026-10-21), except the icon:** title, description, `og:`
  and `twitter:` tags pointing at the committed `/preview.png`. The icon half
  stays open, re-appended below.
- **`public/.gitkeep` ships into `dist/`** — Vite copies `publicDir` verbatim.
  Pruning it costs more than the empty file it removes; the marker becomes
  unnecessary once `preview.png` lands, and should be deleted then. Constraint
  is documented in `vite.config.ts:7-11`.
  **Resolved (6.1, 2026-10-21):** deleted; `vite.config.ts`'s comment updated.

## Deferred from 6.1 (2026-10-21)

- ~~**og:image/og:url/twitter:image absolute once the production origin is chosen
  (6.1 Q4 (b)) — 6.5.** `index.html` ships `/preview.png` root-relative; Slack
  resolves it, LinkedIn and Facebook may show no image until the URL is absolute.~~ —
  **closed 2026-10-29** (`spec-github-pages-deploy.md`): the host is GitHub Pages, and
  `index.html` carries `og:url` and absolute `og:image` / `twitter:image` on
  `https://thomasnavarro38.github.io/cosmos-portfolio/` (launch-readiness checklist item 6).
- ~~**No favicon (open, carried from the `og:`/description/icon item).** No
  favicon ruled; `/favicon.ico` 404s. `index.html` carries no icon link.~~ —
  **closed 2026-10-29** (Thomas's ruling 1, `spec-e5-r39-r40-favicon-colophon-layout-and-copy.md`):
  `public/favicon.svg`, a single body on a 32×32 viewBox in three token colours
  (`surface-base-dark`, `ink-lift-dark`, `ink-label-dark`), linked once from
  `index.html`; held by `src/identity-audit.test.ts` "favicon: …" and the
  literal-colour scan's `FAVICON_PATH` admission. No `.ico` ships, and none is
  linked: a browser that still asks for `/favicon.ico` on its own is answered
  by the SPA rewrite with `index.html` and a `200`, not a 404. The stale-chunk
  404's planned `/assets/* 404` line (launch-readiness checklist item 8, still
  open) does not cover it; item 8's honest-404 work should also add a
  `/favicon.ico 404` line before the catch-all. **Since 2026-10-29** (`spec-github-pages-deploy.md`)
  the host is GitHub Pages and `_redirects` is gone: `/favicon.ico` is asked of
  the origin root, outside the base, so neither this build nor its `404.html`
  answers it (review of `spec-github-pages-deploy.md`).

---

## Closed during Epic 1

Recorded here so a future reader does not re-open them from an older revision of
this file.

- **No `solve` script exists** (from 1.1) — closed by story 1.5;
  `package.json:13` defines it.
- **AD-3 import boundary is prose only** (from 1.1) — closed by story 1.8; the
  rule table and gate walker enforce it. What remains are the table-content
  gaps listed above, not the missing mechanism.
- **Only `.ts`/`.tsx` are walked** (from the 1.8 review) — closed;
  `sourceFilesUnder` [boundaries.ts:547] matches `.ts`, `.tsx`, `.mts`, `.cts`,
  `.js`, `.jsx`, `.mjs`, `.cjs`.
- **Duplicate `### The cardinality assertion at the gate` headings in
  `src/derive/README.md`** (from 1.7) — closed; the two sections are now
  retitled "The destination assertion at the gate" [README.md:194] and "The
  Dwell and Shot assertion at the gate" [README.md:240].
- **Interpolated dynamic-import templates escape the boundary walker** (as
  first recorded in the 1.8 review) — never true as stated. Re-verified today:
  both the template and concat forms are caught. The narrower real gap is
  recorded above under "Import boundaries: coverage and scope".

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: `shippedFilesUnder` now exists twice — in `src/derive/maintenance.test.ts:447` and `src/shell/state.test.ts:545` — because the boundary gate forbids `shell/` importing `derive/` and the helper is file-local to a test.
  evidence: Verified: a probe module in `src/shell/` importing from `src/derive/` fails `boundaries.test.ts`, which walks `*.test.ts` too. Sharing it needs a fourth home for test utilities, which is beyond this story. If the two copies drift, the network audit and the setState audit walk different trees.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: `resetNavigation` ships as a production export whose docstring says "exists for tests", so nothing prevents a component calling it and wiping the visitor's position.
  evidence: The source scan cannot catch it because it is a named event, which is what the scan permits. A scan asserting `resetNavigation` appears in no non-test file under `src/` would close it in one line. Left alone here because KEEP-1 forbade redesigning the store and the amendments did not name it.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: ~~`railPosition` has no DOM representation, so a screen-reader user cannot tell which Client the Rail stopped at after activating a Client entry.~~ — **reframed by story 3.19** (Thomas's ruling R1, 2026-10-14): the field and `selectClient` are dropped, so there is no discrete stop to represent. **Still open:** a screen-reader user still cannot tell which Client the scene flew to — no `aria-current` on the flown-to Client or `overview`, and no announcement on mode change (`epic-2-retro-09-30-2026.md:129`). 3.19 does not add it.
  evidence: `selectClient` writes `railPosition` on every Client click and `index-nav.tsx` reflects only `aria-pressed` on Projects. `aria-current` on the selected Client is the standard answer and the new `auditAria` fixture already treats it as permitted state. Story 2.6 owns Client-stop framing and is the natural home; flagged by two review layers.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: ~~`enterFreeFlight`/`enterRail` while a Project is focused leaves `focusOrigin` naming a mode that is no longer current, so the pair `(focusedProjectId, focusOrigin)` can read as contradictory to a consumer that checks only the second.~~ — **closed by 2.10**: every door that changes `mode` (`activateClient`, `pullBack`, `returnToRail`, `goHome`) releases Focus first, so while a Project is focused `mode === focusOrigin`. `activate.test.ts` executes the invariant over every sequence of up to four doors (plus the panel's `releaseFocus` and the scroll input). The raw store events can still produce the pair, and a test pins that they do; no shipped surface calls them for travel.
  evidence: Probed directly: focusing then entering free flight yields `focusedProjectId: 'p-1'` with `focusOrigin: 'rail'`. This is intended per AD-16 (origin stored at entry, never inferred at release) and is documented, but Story 2.10 builds Escape precedence on exactly this field and should read it only in the release path.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: The `getState()`-in-render-loop rule is argued in three places and enforced nowhere; no boundary rule forbids a reactive hook binding under `src/render-scene/`.
  evidence: `state.test.ts` asserts only that `getState` is a function, which is a zustand API fact rather than a project invariant. The rule becomes checkable when the camera lands — a `neverPackages`-style rule banning `zustand/react` under `src/render-scene/` would make it real, and `render-scene/README.md:5` already declares it imports shell state. **Story 2.3 checked the parser and the proposed row cannot be written:** `packageOf` [boundaries.ts] reduces every bare specifier to its package, so `zustand/react` and `zustand/vanilla` are both `zustand`, and a row expressing "no reactive binding" would also ban the store the README permits. The rule is held instead by a source scan in `src/render-scene/scene-model.test.ts` (no `zustand/react` import, no `useStore`, no `useFrame`), with the reason written in `src/render-scene/README.md`. What is still open is the scan's scope: it covers `scene.tsx` only, so a second renderer module added under `src/render-scene/` does not inherit it. A directory-coverage assertion in `scene-model.test.ts` now makes that fail loudly rather than pass silently — it names any module the scans do not cover — but the widening itself is still owed, and 2.5's camera is what owes it.

## Deferred from: code review of spec-2-2-the-navigation-state-machine (2026-09-26)

Review iteration 2. Two of four layers completed; Verification Gap and Acceptance
Auditor were killed mid-probe by an API session limit, so this review is incomplete on
the acceptance-audit axis. Every item below was proven by execution against the real
module, not inferred.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: ~~`focusOrigin` cannot return to `null` through any production path, though its own docstring describes that state as reachable ("`null` before any Focus has happened").~~ — **closed by 2.10, by decision**: release does not record itself. `null` is reachable exactly as documented — before any Focus — and the field is not a Focus-active flag. Escape's release path (`releaseLayer`) reads `focusedProjectId` and `mode`, not `focusOrigin`: with the invariant above, the layer Focus was entered from is the layer it is drawn over, so a release returns there without writing `mode`.
  evidence: Probed — after `focusProject('p-3')` then `releaseFocus()`, `focusOrigin` remains `'rail'` indefinitely; only `resetNavigation()`, documented as existing for tests, clears it. The type `NavigationMode | null` invites reading the field as "is a Focus active", which it is not. Overlaps the already-filed item on the contradictory `(focusedProjectId, focusOrigin)` pair; Story 2.10 owns the release path that reads it and should be the one to decide whether release records itself.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: The nested `<ul>` carries no accessible name, so a Project announced as "pressed" has no announced Client attribution.
  evidence: In `index-nav.tsx` the Client `<button>` is a sibling of the Projects' `<ul>`, not its label, so a screen-reader user hearing "Deep, pressed" is not told whose system it belongs to. `src/shell/README.md` sets the bar that a screen-reader user can answer "which of these is worth reading" from the index alone — depth is solved, attribution is not. Story 2.7 owns the panel and grouping semantics. Related to the already-filed `railPosition`-has-no-DOM-representation item; `aria-pressed` landing in this story is what makes the gap newly visible.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: `aria-pressed` is used for a state the control itself cannot un-press, and the conventional alternative is never argued against.
  evidence: `aria-pressed` denotes a toggle button; a Project button enters Focus and never releases it, since release is `releaseFocus` and belongs to Story 2.10 per this spec's Never list. `aria-current` is the conventional fit for "this is the active one of a set" and already appears in `auditAria`'s permitted fixtures without comment. The diff argues at length why `aria-pressed` is *permissible* given the name-replacement ban — correctly — but never why it is the *right* attribute. Story 2.10 will either make it a real toggle or reveal it never was.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: ~~Three copies of the tree walker now exist and no test asserts the copies agree.~~ — **closed by story 3.14** (one walker, `scripts/source-scan.ts`, which every suite and gate step now reads; there is nothing left to compare).
  evidence: `shippedFilesUnder` in `src/shell/state.test.ts:545` and `src/derive/maintenance.test.ts:447` are verbatim identical, including the `node_modules` and dot-directory skips; `boundaries.ts`'s `sourceFilesUnder` is a third. `maintenance.test.ts` already carries the note that the two walkers must agree or a file exempt from the boundary rules is still audited here. Re-confirmed, and extends the duplication item this story already filed: the gap is not only the duplication but that nothing compares the two walks' output.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-2-the-navigation-state-machine.md`
  summary: The writer-separation audit cannot see a cross-writer write whose value equals what is already there.
  evidence: The probe at `state.test.ts:301` diffs fields by `!==`, so an event that also wrote another writer's field with an identical value reports only its own change as having happened. `populate()`'s docstring claims the probe distinguishes "did not write" from "wrote the value already there" — true for the fields a row declares, not for a stray identical write onto another writer's field. Closing it needs per-key write observation (a `subscribe` recording which keys each update object carried) rather than a before/after value diff. A narrow residual on a ratchet this iteration genuinely strengthened, recorded so the next writer-separation change knows the shape of what is left.

## Deferred from: spec-2-3-bodies-at-rest-in-the-3d-scene (2026-09-27)

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The artifact carries **1 Client and 1 Project** against an acceptance criterion naming ~5–6 Stars and ~10 Planets, so the epic's pacing judgement cannot be made honestly on the real scene.
  evidence: `generated/layout.generated.json` emits one Client (`client:sncf`) with one Project, because `src/data/career.json` holds exactly that. The scene reads and never derives (AD-3), so no code in `src/render-scene/` can close the gap — it is a data question. `buildScene` is proven correct at *any* cardinality instead: `scene-model.test.ts` runs a 5-Client / 10-Project in-memory fixture with an uneven 3/1/2/1/3 distribution (so `clients.length * k` cannot land on fifteen by accident) and asserts exactly 15 Bodies, 5 Stars, 10 Planets. What this story cannot deliver is the *pacing judgement* the epic gates on — whether ~15–16 Bodies at their solved positions read as a career rather than as scatter. That needs real Bodies on screen and should be re-asked once authored career content lands, which is a second, independently shippable deliverable needing facts the repo does not hold.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: ~~The no-connector, no-hook and no-store-write rules for the scene are source scans over `scene.tsx` by name, not over `src/render-scene/` as a directory.~~ — **closed by story 3.14** (the connector, vocabulary, import and coordinate-literal scans read `sceneModules()`, a walk of `src/render-scene/`, with named exemptions).
  evidence: `scene-model.test.ts` resolves `SCENE_TSX` to one path. **Narrowed, not closed:** a directory-coverage test in that file now reads `src/render-scene/` with `readdirSync` and fails naming any module the scans do not know about, the same shape as `checkRuleCoverage` in `boundaries.ts` one level down — so 2.5's camera cannot land unscanned and silently, it lands with a red suite telling its author to widen the scans. What is still deferred is the widening itself: the connector, ARIA, hook and store-write bans still target one filename, so the second module's author must extend them by hand rather than inherit them. Doing that properly means walking the directory the way `state.test.ts`'s `setState` audit walks the tree, and the walker to reuse already exists three times over (`shippedFilesUnder` in `maintenance.test.ts:447` and `state.test.ts:545`, `sourceFilesUnder` in `boundaries.ts`); a fourth copy is worth avoiding, so it is best done together with whatever consolidates those.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: `src/shell/scene-host.tsx` restates the artifact's shape inline rather than importing the scene's `SceneArtifact` type, so the shape now exists in a third place.
  evidence: An `import type` counts as an import to the boundary parser and `src/shell/README.md:5` permits `src/render-scene/` only dynamically, so the type-only edge fails the gate — correctly, since it declares the shell knows the renderer's module graph. The restatement is structurally checked against the scene's own type where `lazy` types the element's props, so the two cannot silently disagree; what is duplicated is the *text*, which now reads once in `artifact-schema.ts`, once in `scene-model.ts` and once here. The same trade `index-model.ts` already accepted, one copy larger.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The default camera frames the solved extent down to a stated narrowest aspect ratio (`NARROWEST_ASPECT = 0.45`), and a viewport narrower than that still loses the outermost Bodies.
  evidence: Three derives the horizontal field of view from the vertical one times the viewport aspect, so a portrait viewport narrows the `x` axis — which is the axis the Rail runs along. A framing fitted to the vertical extent alone was shipped and then caught in a real browser: at 390 x 844 the committed Planet at `x: 10` sat off-frame while the whole suite was green, because a test can only assert a fit at some assumed aspect ratio and the assumed one was square. `frameBodies` now takes the larger of the vertical and horizontal fits, with the horizontal computed at `NARROWEST_ASPECT`, and `scene-model.test.ts` asserts containment at that aspect rather than at 1:1. No finite distance frames every aspect ratio, so a bound exists whether or not one is named; what is deferred is that the renderer does not *read* the live aspect. The honest fix once the camera lands in 2.5 is to reframe on resize from the actual viewport rather than from a constant — at which point the bound disappears instead of being widened.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The Body list's ordering is asserted but carries no meaning yet, and a Star's placeholder size is a number this repo picked rather than one the solver resolved.
  evidence: `buildScene` emits Bodies in `clients[]` order with each Star before its own Planets, and tests pin that against a reversed fixture — but nothing downstream reads draw order, so the guarantee is currently unfalsifiable by observation. Separately, a Client carries no `mass` in the artifact (mass is solved per Project), so `scene.tsx` draws a Star at a fixed `STAR_RADIUS` of 1. Summing its Planets' masses would be a fourth mapping rule in the one directory forbidden to hold any; if a Star's size should mean something, that rule belongs in `src/derive/` and arrives through the artifact. Flagged so Epic 3 does not quietly resolve it in the renderer.

## Deferred from: code review of spec-2-3-bodies-at-rest-in-the-3d-scene (2026-09-27)

Review iteration 1, three layers (blind hunter, edge-case hunter, verification gap),
all three completed. Six findings routed to `bad_spec` and fixed by spec amendment
plus re-derivation; the patch-level items were folded into that re-derivation. The
entries below are real but not caused by this story.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The `colophon` row carries no `neverPackages`, so it is now the only dynamically-reachable directory that may import Three directly.
  evidence: Story 2.3 added `neverPackages: ['three','@react-three/fiber','@react-three/drei']` to `ROOT_RULE` and the `shell` row, and `render-fallback` already banned `three`. `colophon` appears in both `dynamicOnly` lists but its own row (`src/derive/boundaries.ts`) still carries only `never: ['data']` and `dynamicOnly: ['derive']`. The row predates this story, but the inconsistency is new: every sibling it is listed beside now carries the ban.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: ~~`d3-force-3d` is banned in `src/render-scene/` but not on the entry path, though the AD-7 hoist argument is identical.~~ Closed by story 3.13: `ROOT_RULE` and `shell` ban it.
  evidence: This story's own reasoning for banning Three by package name on `ROOT_RULE` and the `shell` row — that a `dynamicOnly` row stops a reach into a directory and stops nothing about a bare package specifier — applies unchanged to the solver's dependency, which the same diff banned one row below. An `import { forceSimulation } from 'd3-force-3d'` in `App.tsx` passes the gate today.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: ~~The scene is mounted with no capability gate in front of it, and nothing records that `src/render-fallback/` is unreachable.~~ — **closed by story 4.1** (`src/shell/entry.ts` runs `detect()` — WebGL2 context creation and a coarse primary pointer — before React loads, and `App` renders `SceneHost` only on the `scene` surface; the `fallback` surface is the index, chrome and panel with no scene host, so `render-scene` is never requested. Story 4.3 swaps that surface for the `render-fallback/` star chart.)
  evidence: `src/shell/scene-host.tsx` renders the scene unconditionally. `src/render-fallback/README.md` describes a no-WebGL surface with absolute content parity, and `scene-host.tsx`'s own header names capability detection as a shell responsibility, but no code routes to it. Story 4.1 owns capability detection in the thin entry; until it lands, a visitor without WebGL reaches a surface that cannot initialise.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: A Project's `clientId` is never cross-checked against the Client it is nested under, though a code comment asserts the gate checks it.
  evidence: `buildScene` carries `project.clientId` verbatim with a comment reading "the field is what the gate checks and the traversal is not". No such check exists in `src/derive/` — grep finds no assertion that `project.clientId === client.id`. A Planet can therefore claim to orbit a Star it is not nested under: exactly the class of silent wrongness the duplicate-ID and finite-coordinate guards exist to refuse. Either the check lands in the derive layer's gate or the comment is corrected.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: Nothing asserts over built output that Three is absent from the entry chunk; the AD-7 guarantee rests on three source-level proxies.
  evidence: The boundary rows and the `lazy()` source scan prove no forbidden *edge* exists. None of them observes the *chunk*. Verified manually at review time — `dist/assets/index-*.js` carries zero occurrences of `WebGLRenderer`, `BufferGeometry`, `PerspectiveCamera`, `THREE` and `Mesh` while the scene chunk carries all five — but a bundler config change (`build.rollupOptions.output.inlineDynamicImports` is one line) would collapse the split with every source-level check still green.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The renderer source scans resolve one hard-coded filename, so a second module under `src/render-scene/` is unscanned the day it lands.
  evidence: Every "the renderer holds no logic" assertion targets `scene.tsx` by path. Story 2.5 adds the camera as a second module in that directory, which would inherit none of the connector, ARIA, store-write or hook bans. The cheap mitigation is a `readdirSync` assertion that the directory contains exactly the files the scans know about — the same shape as `checkRuleCoverage` in `boundaries.ts`, one level down — so an unscanned module fails immediately rather than silently.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The `zustand/react` source scan, which substitutes for a boundary row that cannot be written, misses the subpath and bare-package forms.
  evidence: The scan matches `from 'zustand/react'` and the bare word `useStore`. It does not catch `import { useShallow } from 'zustand/react/shallow'`, nor `import { useStore } from 'zustand'` via the root re-export under an alias, nor `useSyncExternalStore` used directly. `src/render-scene/README.md` presents the scan as the full substitute for the unwritable row, which overstates what it covers. No code imports these today and the camera it guards against is deferred to 2.5/2.6.

## Deferred from: code review of spec-2-3-bodies-at-rest-in-the-3d-scene, round 2 (2026-09-27)

Review iteration 2, three layers, all completed. One finding routed `bad_spec` (the
camera aimed at the world origin) and fixed by spec amendment plus re-derivation;
seven patch-level items were folded into that re-derivation. The entries below are
real but not caused by this story.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: `zod` is unbanned on the entry path, though the AD-7 hoist argument this story makes for Three applies to it identically.
  evidence: Probed directly — appending `import { z } from 'zod';` to `src/App.tsx` passes `npm run gate` clean. `zod` 4.5.4 is a runtime dependency used by `artifact-schema.ts` under `src/derive/`; the `never: ['derive']` row stops the module edge while nothing stops the bare package specifier. Same one-line fix as the Three ban this story added, one package short. Neither round-1 layer found this.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: ~~The scene error boundary never resets and logs nothing, so a transient chunk-fetch failure blanks the scene for the whole session with no diagnosable cause.~~ — **closed by story 4.1** (`componentDidCatch` logs the cause; the capability gate landed and answers *no WebGL2*, a different question from a stale chunk hash, so there is still no reset, by decision — stated in `scene-host.tsx`'s header. The thin entry's own mount import follows the same rule: logged, no retry.)
  evidence: `SceneBoundary` implements `getDerivedStateFromError` only — no `componentDidCatch`, so in a production build the distinction between "malformed artifact threw in `buildScene`" and "chunk 404'd after a deploy" is swallowed, and the two have opposite operator responses. `failed: true` is never cleared and no retry is exposed. This may be the intended posture — the index alone is a legitimate terminal state — but neither the code nor the README says "no retry, deliberately", and story 4.1's capability gate answers *no WebGL*, not a stale chunk hash. Decide and state it, or add a retry keyed on remount.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: ~~The six renderer source scans each resolve one hard-coded filename, so widening them means editing six assertions by hand.~~ — **closed by story 3.14** (the four named-list scans are parameterised over the directory walk and the coverage test is deleted).
  evidence: The directory-coverage test added this story fires when a new module lands (verified by probe with a temporary subdirectory module), so story 2.5's camera arrives with a red suite naming itself rather than silently unscanned — the risk is narrowed, not closed. Parameterising the scans over a `sourceFilesUnder(SCENE_DIR)` walker would close it and make the coverage test unnecessary; the repo already holds three such walkers (`shippedFilesUnder` in `maintenance.test.ts` and `state.test.ts`, `sourceFilesUnder` in `boundaries.ts`), and a fourth copy is the cost the earlier deferral predicted.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: ~~`codeOf` in the scene tests strips comments but not string literals~~ — **closed by the re-derivation**, with one residual stated below.
  evidence: The stripper is now two, each named for what it keeps. `codeOf` blanks comments *and* string literals, matching `stripCommentsAndStrings` in `boundaries.ts` and for the same reason — a forbidden token inside a string is not a use of it. `quotedCodeOf` blanks comments only, and is used by the scans whose subject *is* a string: an import specifier, an `aria-hidden="true"` value, a `kind === 'star'` comparison. Splitting them was not optional once both existed in one file: blanking strings erased the very evidence half the scans assert, which turned four tests red the first time they ran. The residual that stands is the JSX-comment shape — a `{/* … */}` comment still reduces to a bare `{}`, so a future scan reasoning about brace placement would read a mutated tree. No scan does today, and the module says so in the stripper's docstring rather than leaving the next author to find out.

## Deferred from: spec-2-3-bodies-at-rest-in-the-3d-scene, re-derivation after review iteration 2 (2026-09-27)

The iteration-2 `bad_spec` finding (the camera aimed at the world origin) and all seven
patch-level items were folded into the re-derivation and are closed; each is verified by
mutation below the entry that names it. What follows is what the re-derivation itself
leaves open.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The camera's orientation is pinned by *standing the camera on the centre's own `x`/`y` and passing `rotation: [0,0,0]`*, so the framing's correctness now rests on a relation between two returned values rather than on one.
  evidence: The spec offered three ways to pin the aim — supply `rotation`, apply `lookAt` on the camera object, or centre the framing so origin-aiming is correct. The third was taken in the form of the first: `frameBodies` returns an explicit `rotation` of `[0,0,0]` (which R3F therefore does not overwrite with `lookAt(0,0,0)`) *and* a position sharing the Bodies' centre in `x` and `y`, so looking down `-z` is looking at the centre. There is no `target` left unconsumed, which was the iteration-2 defect. The residual is that moving the camera off that centre line — a plausible edit once 2.5 wants an angled default — makes the explicit rotation as wrong as the inherited one was, and only the frustum-containment tests would catch it. A test pins the relation directly (`the camera stands at the Bodies' centre in x and y`), so the trap is named rather than latent; what would close it is a framing that derives `rotation` from the position and the centre rather than asserting they agree. That belongs with 2.5, which is the story that first wants an aim other than straight on.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: `BODY_MARGIN` and the renderer's radii are coupled by a *source scan that parses numeric literals*, not by a shared constant.
  evidence: The iteration-2 patch item asked to "couple or assert"; asserting is what shipped, because coupling them properly means the model importing from the renderer or vice versa, and the model imports nothing at all — which is what makes AD-3 structural here. So `scene-model.test.ts` reads `STAR_RADIUS` and `PLANET_RADIUS` out of `scene.tsx` with a regex over `= <number>` and asserts each is `<= BODY_MARGIN`. It bites (verified: raising `STAR_RADIUS` above 3 turns it red), and it fails loudly if either constant stops being a plain literal — the `assert.equal(radii.length, 2)` guard is there for exactly that. What it cannot see is a radius computed rather than declared, which Epic 3 may well want once a Star's size means something. At that point the honest move is for the radius to arrive through the artifact from `src/derive/`, which is where the deferral above on Star sizing already points.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-3-bodies-at-rest-in-the-3d-scene.md`
  summary: The canvas is sized with a hard-coded `70vh`, which is a layout decision made in the renderer rather than by a design system that does not exist yet.
  evidence: The spec licensed sizing the surface explicitly and distinguished it from the visual identity Epic 3 defers, so this is in scope — but the *value* is arbitrary. `height: 70vh` with `width: 100%` was chosen so the index sits above a surface with real area at both desktop and phone viewports (verified in a browser at 1426x632 and at 390x844). It is inline because the repo holds no CSS at all and introducing a stylesheet would be the styling layer Epic 3 owns. When Epic 3 lands tokens and layout, this constant should move there rather than being tuned in place; a scan pins that the canvas has *a* height, not which one, so the move will not fight a test.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-4-dust-at-rest.md`
  summary: Dust media are camera-facing sprites while the non-overlap and composite-alpha ceiling are proven over world-space spheres, so an oblique camera looking along the line between two Stars stacks two media on screen past `DUST_MEDIUM_PEAK_OPACITY`.
  evidence: The default camera looks down `-z`, and the committed layout has one Star, so this cannot occur in today's data. It is reachable even under the default camera once two Stars are separated mainly in `z`, because their sprites then stack on screen while their spheres stay apart; no fixture covers that case. 2.5/2.6 introduce oblique Shots (`shots[].angle` is 30°), which make screen-space stacking reachable for any layout. Re-check it perceptually then, or cap the alpha in view space.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-4-dust-at-rest.md`
  summary: A medium can extend past the Body-only default framing and is clipped hard at the canvas edge, visible as a rim on the grey wash.
  evidence: Observed in the browser during implementation on the SNCF system; `frameBodies` deliberately frames Bodies only, so the fix belongs with 2.6's Client-stop framing or a medium radius bounded by the frame. **Still open after 2.6.** The stop now contains every Body of its system (each as a `STOP_MARGIN` sphere), but not the Dust: at the SNCF stop the medium's radius is 20.8 while its centre sits only 7.1 (16/9), 12.1 (1:1) and 12.8 (0.45) inside the nearest side plane, so the rim is still cut by the frame edge. Containing the medium would push every stop back by its whole breadth; a medium radius bounded by the stop frame, or a softer falloff, is the remaining option.

## Deferred from: code review of spec-2-4-dust-at-rest.md (2026-09-28)

- `auditDustModel` (`src/render-scene/dust-model.test.ts:489`) strips `//` comments before strings, so a `//` inside a string literal blanks the rest of its line. It has no `eval`, `new Function` or bracket-access (`globalThis['Math']`) bans. It also bans authored fields by a hand-kept list rather than allow-listing the `Body` fields Dust may read, so it goes stale as the schema grows. This is hardening beyond today's source: none of these forms exists in `dust-model.ts`.
- Each particle is its own `<mesh>` with its own `<sphereGeometry>` and `<meshBasicMaterial>` (`src/render-scene/scene.tsx:195`). N particles cost N geometries, N materials and N draw calls, and `buildDust` re-runs on every `Scene` render because hooks are banned there. This is cheap at 6 particles today and 45 at the five-Client scale. Share one geometry and material, or move to an `instancedMesh`, if the ratio or the Body count grows.
- Particles scatter up to `DUST_SCATTER_PADDING` (6) past the Bodies' box, while `frameBodies` leaves only `BODY_MARGIN` (3), so some particles can fall outside the default frame and count toward the ratio unseen. Today all 6 committed particles sit inside the frustum at both a wide and a phone aspect. This belongs with 2.6's framing, next to the medium-rim entry above. **Still open after 2.6**, and now visible at a stop: 2.6 contains Bodies, not Dust, and at the SNCF stop one particle's centre lies 0.1 (1:1) and 1.6 (0.45) outside a side plane, while all six are inside at 16/9. Pad the scatter to `BODY_MARGIN`, or accept that Dust may run off the frame.
- Dust is always drawn before Bodies and writes no depth, so a particle or medium nearer the camera than a Body is covered by that Body. This is intended ("in front of it or behind it"), but once 2.5 moves the camera it may read as a depth inversion. Re-check it perceptually with the first moving camera. **Re-checked in 2.5** (dev server, Chrome, 610×1040 and 1400×800, flying opening frame → SNCF stop → back): with the committed single system no depth inversion reads — the medium and the particles stay behind the Star and the Planet along the whole path. Still worth one more look once a second Client exists, because the oblique Shot then looks *across* a neighbour's medium.
- The scatter is one PRNG sequence over the Bodies' box and target, and particle IDs are indices (`dust:${n}`, `src/render-scene/dust-model.ts:263`). Adding or moving any Body therefore reshuffles every particle. This matters when 2.8 condenses Motes out of specific particles, which will need a stable key per particle.

## Deferred from: spec-2-5-backward-time-rail-traversal (2026-09-28)

- The wheel listener over the scene calls `preventDefault` for every event that is the Rail's — ctrl+wheel (pinch-zoom) and horizontal-only wheels are left to the browser since review — including at either end of the Rail (progress 0 wheeling up, progress N wheeling down) and on an empty Rail. Over the 70vh canvas the page therefore never scrolls with the wheel; the index above it still does. Passing the event through when the clamped progress does not change would free the page at the ends, at the cost of momentum scrolling spilling into the page as the camera arrives. A UX call for 2.6/2.7, not made here.
- `SHOT_REFERENCE_ASPECT` (16/9) is the aspect a Shot's `distance` is taken to frame; narrower viewports back off by `reference / aspect`. With the committed Shot (distance 15 = 1.5 × a 10-unit orbit, fov 50) the Planet sits near the frame edge at a wide aspect — contained, but only just. Stop-framing containment is 2.6's, and the reference is the constant to tune then. **Closed by 2.6:** a stop's distance is now `max(shot.distance, contain(aspect))`, the closed-form smallest distance that keeps the Star and every Planet of that Client inside the frustum as `STOP_MARGIN` spheres, so the Shot's distance is a floor rather than the framing; the constant, renamed `DESKTOP_ASPECT` in 2.6's review, now only bounds the dense aspect grid `railFarPlane` samples, and keyframes no longer store a position at all. At SNCF the committed stop stands at 16.8 rather than 15 at 16/9, and `rail-model.test.ts` checks every stop against a `three` frustum densely across aspects 0.45–3, then at 4, 10 and 1000.
- The opening keyframe keeps its own reach at every aspect (2.6's review removed `aspectScale`, which was 1 everywhere), so at every aspect it is exactly `frameBodies(bodies)` (the `camera` prop) — framed for a phone, and therefore further back than it needs to be on a desktop. Framing it for the live aspect (`frameBodies(bodies, fov, aspect)`) would tighten it, at the cost of the camera prop and the rig's first frame disagreeing until the aspect spring settles.
- `rail-input.ts`'s `railStopCount` counts distinct IDs in `rail`, while `buildRail` throws on a rail Client with no Star or Shot — and, since 2.6, with no Dwell list, a missing or duplicated Dwell entry, or an unknown tempo. A test in `rail-model.test.ts` pins the two counts equal on every document the gate accepts (the committed artifact and the fixtures, a duplicated Client included); on a hand-edited one the scene throws (the boundary keeps the index) and the wheel keeps clamping to a count nothing renders. Harmless today because the boundary renders nothing to wheel over.
- The coordinate-literal scan (`coordinateLiterals` in `scene-model.test.ts`) matches the shapes a literal pose takes today (`{ x: 0 }`, numeric `.set(`/`lookAt(`/`Vector3(`, a numeric triple). A literal hidden behind a named constant (`const HOME = 40; camera.position.set(HOME, …)`) passes. The honest guarantee is the executed one: `rail-model.test.ts` asserts every pose translates with the Bodies.
- ~~The scans are widened by naming the two Rail files in each list, not by walking the directory; the directory-coverage test still makes a fourth module fail loudly. The walker consolidation recorded above is still owed, and `scene-model.test.ts` now carries one more `readdirSync({ recursive: true })` walk for the Rail-importer scan.~~ — **closed by story 3.14** (the scans walk the directory, and the Rail-importer scan reads the shared walker).

- source_spec: `_bmad-output/implementation-artifacts/spec-2-5-backward-time-rail-traversal.md`
  summary: Damping the aspect means a *narrowing* resize is framed too tight for about a second.
  evidence: R3F applies the new projection aspect to the camera immediately on resize, while the rig eases the distance scale toward it over `RAIL_SPRING_SECONDS` (settling in roughly five time constants). Until it settles, a narrower viewport shows the stop with the old, closer distance under the new, narrower horizontal field of view, so its outer Bodies can sit past the frame edge for that interval. Easing is spec-mandated ("the rig damps that aspect rather than jumping to it") and the effect is perceptual; re-check it with 2.6's stop-framing containment, which may want to damp only a widening resize or to bias the scale toward the narrower of the live and damped aspects.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-5-backward-time-rail-traversal.md`
  summary: `railPose` allocates its knot arrays (targets, scaled offsets, per-axis monotone tangents) on every call, so the rig allocates a handful of small arrays per frame.
  evidence: At today's counts (two keyframes committed, six in the five-Client fixture) this is a few dozen numbers per frame and invisible next to the render. If the stop count or the frame cost ever matters, cache the aspect-independent parts per Rail and recompute only when the damped aspect changes.


## Deferred from: code review of spec-2-5-backward-time-rail-traversal (2026-09-28)

- The Rail's aim is a uniform Catmull-Rom over the Stars (`src/render-scene/rail-model.ts:510`), and progress is uniform in stops. Wheel travel per stop is fixed, so a long gap between two Clients is crossed much faster in world space than a short one, and uniform parameterisation can cusp on very uneven spacing. Centripetal or chord-length parameterisation would fix both. This is perceptual tuning for 2.6.
- Nothing checks containment along the path (`railPose`, `src/render-scene/rail-model.ts:303`). The tests pin C1, the z side and the far plane, but no test proves the camera never passes through or within `BODY_MARGIN` of a Body between stops. Neighbouring systems with short Shot distances make it plausible. Belongs with 2.6's framing containment. **Narrowed by 2.6, not closed:** containment *at rest at a stop* is now proven (every Body of that Client inside the frustum at any aspect ≥ 0.45, executed against a `three` frustum). Between stops nothing is proven still; 2.6's spec defers containment along the path explicitly.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-6-client-stop-framing-and-derived-dwell.md`
  summary: A stop's containment is solved only against its own system, so at rest the camera can sit inside or clip a neighbouring Client's Body that lies between it and its subject.
  evidence: `containDistance` covers the Star plus Planets whose `clientId` matches the stop; nothing checks foreign Bodies near the resolved camera. With one committed Client it cannot occur, but 2.6 moved stops further out (SNCF 15 → 16.8 at 16/9, ~62 at 0.45), which widens the reach into neighbouring systems once several Clients exist. Pairs with 2.5's containment-along-path entry.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-6-client-stop-framing-and-derived-dwell.md`
  summary: Containment holds only at aspects ≥ `NARROWEST_ASPECT` (0.45); a canvas narrower than that is framed as if it were 0.45 while R3F projects at the live aspect, so outer Planets can fall outside the side planes.
  evidence: `containDistance` floors the aspect (per spec, to keep a collapsed canvas from flinging the camera away). A 70vh canvas on a 390×844 phone is ~0.66, so it is unreachable on common devices; a split-screen or embedded sliver is not.

## Deferred from: code review of spec-2-6-client-stop-framing-and-derived-dwell (2026-09-28)

- AC3's felt pace ("a stop slows perceptibly without reading as a stall") cannot be observed on the committed data. The Rail has one Client, so SNCF is the Rail's end: the camera arrives at it and clamps at progress 1, and never wheels *through* a stop. A browser run on `1607533` confirmed framing at SNCF at desktop (aspect 2.5) and phone (0.63), and the running module gives warp rate 0.45 at the stop against 1.55 mid-segment. Re-check by feel in `npm run dev` once a second Client is authored. Reason: needs data that does not exist yet.

## Deferred from: spec-2-7-focus-entry-the-panel-shell-and-scroll-s-two-meanings (2026-09-29)

- `FOCUS_SECONDS` (0.8) and `FOCUS_EASING` (`cubic-bezier(0.65, 0, 0.35, 1)`, symmetric so release is the same curve reversed) are greybox values. DESIGN.md and EXPERIENCE.md route every duration to M1 tuning ("shape and ratio, never milliseconds"); what 2.7 fixes is that there is one of each, shared by the CSS slide and the camera. ~~Reduced motion (2.10) shortens both from the same constants.~~ — **done in 2.10**: both run on `FOCUS_SECONDS × pace` (`motion-preference.ts`, `REDUCED_MOTION_PACE` 0.25, itself greybox).
- `FOCUS_REACH` (3) is the sphere the focus pose keeps inside the free region. It covers the drawn Planet and leaves room for 2.8's Motes, but its size relative to Condensation is untested. Re-tune it when Motes exist.
- The panel's share of the width is `panelFraction(size.width)` in the rig (R3F's canvas width) and `min(560px, 46vw)` in CSS (the viewport). The canvas is `width: 100%` of `<main>`, so the two differ by the body margin, a few pixels. Epic 3's layout, which gives the scene the full viewport, removes the gap.
- At phone widths the panel is 46% of the viewport (179px at 390×844), which is a narrow reading column. DESIGN.md's own `[ASSUMPTION]` on panel width below ~1200px is unratified; the spec fixes the rule, and M1 should judge the result.
- A resize while focused moves the focus pose with the *damped* aspect but the *live* width, so the panel share can step while the aspect eases. It is invisible at desktop sizes and small elsewhere. Damp the share too if it reads as a jump.
- `focusPose` throws inside the frame loop for a focused ID no Planet carries. R3F's loop is not under the scene's error boundary, so the throw surfaces in the console rather than removing the canvas. No production path writes such an ID: the index and `activateBody` only hand over artifact IDs. The panel draws itself closed for the same ID.
- The scene's wheel handler scrolls the panel with an instant `scrollBy`, while a wheel over the panel scrolls natively (and smoothly, where the browser does). The two feel slightly different. Pass `behavior: 'smooth'` if M1 wants them matched, at the cost of queued smooth scrolls on a fast wheel.
- ~~Escape to release~~ and ~~restoring focus when the release button itself is removed~~ — **closed by 2.10**: `Escape` releases the innermost layer through `releaseLayer()`, and a Focus release returns DOM focus to the released Project's entry as before. The panel's release button is inside the panel, which stays in the document (hidden, not unmounted), and DOM focus has already moved to the entry by the time it hides; the return button, which *does* unmount, hands focus to `overview` from a ref cleanup. The `aria-pressed` versus toggle question filed under 2.2 stays deferred.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-7-focus-entry-the-panel-shell-and-scroll-s-two-meanings.md`
  summary: At narrow widths the fixed full-height Focus panel covers the right side of the DOM destination index as well as the scene.
  evidence: The panel is `position: fixed; top: 0; bottom: 0; right: 0` over the whole viewport; at 390×844 the Project entry's button is half under the open panel (browser check, 2026-09-29). Layout belongs with Epic 3's panel and Epic 4's narrow-viewport routing.

## Deferred from: code review of spec-2-7-focus-entry-the-panel-shell-and-scroll-s-two-meanings (2026-09-29)

- Touch and swipe input get neither meaning of scroll. The Rail and the focused panel are both driven by `wheel` only (`src/shell/scene-host.tsx`), so on a phone a swipe over the scene neither travels the Rail nor scrolls the open panel. This has been true since 2.5; it needs a touch story.
- ~~A drag that ends over a Planet counts as a click~~ — **closed by 2.9**: `activateBody` returns after stopping propagation when R3F's `event.delta` exceeds `PICK_DRAG_PX` (`src/render-scene/scene-pick.ts`), and `scene-pick.test.ts` drives it at and past the threshold.
- A wheel over a Focus panel whose content does not overflow (a short Shallow Project) can chain to document scroll. `overscroll-behavior: contain` only holds on a box that can actually scroll. `scrollProgress` stays untouched, but the page can scroll under a focused reader.
- The focus ease blends position and aim linearly and separately (`stepFocus`). Only the rest poses are proven to contain the Planet. Nothing asserts that the Planet stays on screen and in front of `near` mid-transition between a wide Rail pose and a tight focus pose.

## Deferred from: spec-2-8-condensation-and-decay (2026-09-29)

- The orbit a Skill sits on is greybox composition by list index: Skill `i` (deduplicated, in the Project's `skills` order) goes to orbit `i mod 3`, slot `2⌊i/3⌋`. 3.5 replaces this with the artifact's derived Mote tier. Nothing in `src/render-scene/` reads `moteTier` yet.
- When a label is blocked and no free slot keeps the no-adjacency rule, the Mote stays and its label stays hidden. That happens on a crowded orbit, where every free slot is next to an occupied one. At 390×844 it hides `technical leadership` and `code review` on the committed Project (browser check, 2026-09-29). Re-checked after the review made re-slotting happen in flight, with the temporary two-Project fixture: Project A hides only `Spring Boot`. The fix belongs with 3.5's tiering and typography, not with more slots.
- Only right-hand labels are checked, and only against the panel edge. A left-hand label can run off the canvas's left edge: at 390×844, `Spring Boot` and `Tomcat` start at negative x. In the fixture re-check, `technical leadership`, `Cloudera` and `code review` do. The spec checks the panel edge only. A left-edge rule would mirror `labelPlacement`.
- Label width is estimated as `chars × 0.6em` (a monospace advance at 12px). A different monospace font, or Epic 3's typography, changes the real width. Re-derive `MOTE_LABEL_CHAR_PX` from the font that ships.
- drei's `<Html>` projects its position in its own frame callback. R3F runs that callback before `MoteField`'s, because a child subscribes first. So a label trails its dot by one frame while the camera moves. It is invisible at the orbit's spin speed.
- The orbits turn continuously, so on a Project with long labels a Mote that turns into the region by the panel is blocked, then glides to a free slot. That repeats as the orbits turn. Tune `MOTE_ORBIT_RADIANS_PER_SECOND` and `MOTE_RESLOT_SECONDS` at M1 by looking.
- Orbits tilt about world `x`, not about the focus camera's axis. Under a steep Shot angle the +26° orbit reads flatter than the other two (−16° and −46°).
- Decay always takes `FOCUS_SECONDS`. When a release reverses a panel slide that is still running, the camera's ease is shortened by the reversing factor, but the Motes' decay is not. The spec fixes `FOCUS_SECONDS` for both directions.
- `stepMotes` throws for a focused ID the artifact does not carry, inside the frame loop, like `focusPose`. The same caveat applies: no shipped path writes such an ID.
- After an A → B cross-fade, the outgoing panel layer stays mounted at opacity 0 until the next Focus change. It is `aria-hidden`, `inert`, clipped to the panel and ignores the pointer, so it holds no scroll, focus or reading position.
- The A → B browser check needs a second Project, and the committed artifact has only one. The hand-off, concurrency and cross-fade rules are executed in `mote-model.test.ts` and `panel-model.test.ts` over in-memory fixtures. The two-Project fixture was not viewed in a browser, because adding it means editing `career.json`, which the spec marks Ask First.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: Mote labels on different orbits can project to nearly the same screen point and overlap; the quota is per orbit only.
  evidence: 2.8 review — MOTE_ORBIT_PHASES separates only each orbit's first slot; no cross-orbit screen check exists (3.5 legibility).
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: Mote labels are checked only against the panel edge, not the canvas's top and bottom edges.
  evidence: 2.8 review — labelPlacement tests the right-hand panel edge alone; the left edge is already recorded.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: A label sitting at the panel-edge threshold switches visibility instantly and can flicker between frames; no fade or hysteresis.
  evidence: 2.8 review — labelVisibility toggles 'visible'/'hidden' directly as the orbits turn.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: Dust sources are guaranteed visible by alpha only, not on screen, in front of the camera, or clear of the panel.
  evidence: 2.8 review — dustSource clamps into the medium's opaque region with no view check.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: The A → B hand-off flies a shared Mote in a straight line between Planets with no check that the path stays framed and clear of Bodies.
  evidence: 2.8 review — blendMote is linear between slots; the fixture Clients are ~30 units apart.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: Skill identity is the exact string, so "Java", "java" and "Java " become three Motes.
  evidence: 2.8 review — motePool keys on the raw string; the schema allows any non-blank string (a normalisation would be a derive/schema change).
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: stepMotes allocates heavily every frame (motePool rebuilt, planetOf linear finds, spread copies, Maps).
  evidence: 2.8 review — steady GC pressure in the render loop; not yet measured.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: A second Focus change during a running cross-fade (B → C during A → B) swaps the outgoing layer's content abruptly.
  evidence: 2.8 review — one unkeyed outgoing layer; A vanishes from its partial opacity.
- source_spec: `_bmad-output/implementation-artifacts/spec-2-8-condensation-and-decay.md`
  summary: The panel cross-fade's DOM behaviour is verified by source audits only; nothing renders FocusPanel.
  evidence: 2.8 review — no DOM test runner in the closed dependency set; auditPanel is a regex over the source.

## Deferred from: code review of spec-2-8-condensation-and-decay.md (2026-09-29)

- Scrolling the panel during an A→B cross-fade moves the absolute outgoing layer with the incoming content, so A's ghost slides out of alignment for the rest of the 0.8s fade (`src/shell/panel-model.ts` `crossFadeLayerStyle`).
- `MoteField`'s `field.current` is never reset when `artifact`, `bodies` or `media` change identity; only HMR does that today, but stale `planetId`s would throw in `planetOf` (`src/render-scene/mote-field.tsx:56`).
- During a re-slot glide a Mote occupies only its target slot in `reslot`'s `occupied` set, so a second blocked Mote may re-slot beside its old, still-visually-near slot — transient label adjacency (`src/render-scene/mote-model.ts` `reslot`).
- `labelChars` counts code points at 0.6em each; emoji, CJK and ZWJ sequences render wider, so such a label could cross the panel edge unblocked. Authored Skills are Latin today (`src/render-scene/mote-model.ts` `labelChars`).
- The Mote pool holds one mesh and one drei `Html` per distinct Skill in the whole artifact; each `Html` projects and `applyMoteDraw` writes styles every frame, even at rest. Cost grows with `career.json`, not with the focused Project (`src/render-scene/mote-field.tsx`).
- A focused Project's Skills are visual only (labels live in the `aria-hidden` canvas) until the panel's Skills list lands in 3.5.
- The Motes' orbits spin indefinitely while a Project is focused (`MOTE_ORBIT_RADIANS_PER_SECOND`) — auto-playing motion over 5s with no pause (WCAG 2.2.2). 2.10's reduced-motion work must stop or pause it. — **Partly addressed by 2.10, still open:** under `prefers-reduced-motion: reduce` the orbit clock does not advance, so the Motes hold their angles (WCAG 2.3.3, Animation from Interactions). WCAG 2.2.2 (Pause, Stop, Hide) needs a control for everyone, and at full motion there is none; see the 2.10 section below.

## Deferred from: spec-2-9-free-flight-in-three-layers (2026-09-29)

- ~~`selectClient` has no caller now.~~ — **closed by story 3.19** (Thomas's ruling R1, 2026-10-14): `railPosition` and `selectClient` are dropped from the code, AC 2.2, AD-4a and AD-9; `scrollProgress` alone says where the Rail is, and every audit and mutation row that used `selectClient` now uses another real event. As it read before: The index's Client button flies (`activateClient` → `enterFreeFlight`) instead of selecting a stop, and nothing else wrote `railPosition`, so the field stays at `null` in every shipped path. The event stays exported and in the writer audit. Whether the Rail should follow a Client flown to, or `railPosition` should go, is an open question for the story that next reads it.
- ~~`↩ resume the journey` renders while a Project is focused too, and pressing it calls `enterRail()` without releasing Focus. `focusOrigin` then still says `freeflight` while `mode` is `rail`, and releasing lands on the Rail (the goal beneath Focus is the live Rail pose). The stale origin is 2.10's to settle with Escape precedence.~~ — **closed by 2.10**: `returnToRail()` releases Focus first, then enters the Rail. `goHome()` goes through it, defensively — the keyboard never reaches Home while focused.
- `flightPose` throws inside the frame loop for a `flightTarget` the Rail has no stop for, like `focusPose`. No shipped door writes such an ID: the index and `activateBody` only hand over artifact Client IDs, and the store rejects an empty one.
- The flight move blends position and aim linearly and separately, as the focus ease does. Only the rest poses are proven to frame their systems; nothing asserts containment mid-flight, e.g. between the opening frame and a close stop.
- `FLIGHT_SECONDS` (1.6s) is greybox and not tied to `FOCUS_SECONDS`, so a Project activated in free flight moves the flight layer for 1.6s under a 0.8s Focus ease; the camera arrives at the focus pose on time, but the pose beneath it keeps moving until the flight settles. Tune at M1 by looking.
- The keyboard listener is on `window` and never reads the event target, per the spec. So ↑/↓/Home are taken from any focused control while unfocused — a `<button>` in the index has no native use for them, but a future text field or `<select>` in the shell would. Revisit when one exists.
- The wheel in free flight is swallowed over the scene only; a wheel over the index still scrolls the page natively, as on the Rail.
- ~~Reduced motion (2.10) must shorten or drop the flight ease as it will the Focus ease.~~ — **closed by 2.10**: the flight ease runs at `FLIGHT_SECONDS × pace` (time dilated after the frame clamp), as the Focus ease, Condensation and the Rail spring do.

## Deferred from: code review of spec-2-9-free-flight-in-three-layers (2026-09-30)

- A travelled release is told from a plain one by the flight key changing in the same render (`flightKey`, `focusMove(previous, next, travelled)` in `src/shell/panel-model.ts`). Re-activating the Client already being flown to, with one of its Projects focused (the Client's index button or its Star), releases Focus without changing the key, so DOM focus still returns to the released entry, as a plain release does (browser check, 2026-09-30). Closing it needs the release itself to carry its cause, which is 2.10's to settle with Escape precedence.

## Deferred from: spec-2-10-escape-precedence-and-reduced-motion (2026-09-30)

- `REDUCED_MOTION_PACE` (0.25) is greybox, like every duration it scales. Tune at M1 by looking; it must stay above 0 — no cut.
- A running CSS transition keeps the duration it started with, so toggling the preference mid-slide desyncs the panel from the camera by a few frames for that one move. Accepted in the spec.
- The same-key travelled release (above, `flightKey`) and the `aria-pressed` versus toggle question stay deferred; 2.10 does not change either.
- `Escape` is bound on `window` and never reads the event target, as ↑/↓/Home are. A future text field or dialog in the shell that wants `Escape` for itself must prevent it first (`keyAction` leaves a prevented key alone).
- WCAG 2.2.2 (Pause, Stop, Hide) is not met: at full motion the Motes still orbit with no pause control, and 2.2.2 asks for one on auto-playing motion over 5s. Reduced motion stops them (2.3.3), which is not the same thing; a visible pause for everyone is not in 2.10's scope.

- source_spec: `_bmad-output/implementation-artifacts/spec-2-10-escape-precedence-and-reduced-motion.md`
  summary: ~~The reduced-motion preference's one writer is the `matchMedia` effect in `SceneHost`, so a surface that renders the panel without the 3D host (story 4.1's Fallback) would read `reducedMotion()` as `false` forever.~~ — **closed by story 4.1** (the writer moved to `src/shell/mount.tsx`, page-wide, and runs before the first render on both surfaces; `PREFERENCE_ROLES` names `mount.tsx` the writer.)
  evidence: `focus-panel.tsx` reads the preference through `useSyncExternalStore`, but only `scene-host.tsx` calls `setReducedMotion`; the preference is page-wide, not the scene's. Move the writer to the app root when 4.1 lands a second surface.

## Deferred from: M1 pacing judgement (2026-09-30)

- source_spec: none
  summary: A focused Project's Client Star draws as an egg, not a circle — perspective stretch from the wide lens. Story 3.2 owns the fix: its "Bodies and Motes are true circles" must be drawn as screen-parallel circles (billboards facing the image plane), which stay round at any lens width.
  evidence: `DEFAULT_FOV = 50` (`src/render-scene/scene-model.ts:298`) gives a ~79° horizontal field at 16:9, and `focusPose` (`src/render-scene/focus-model.ts:94-141`) closes in and shifts the Planet left of the panel, leaving the Star near the frame edge. Measured over every Project on the committed layout: the Star stretches radially by up to 29% at 1366×768 (39° off-axis, `transilien/train-information-chain-administration`), 12% at 390×844; the focused Planet by at most 6%. Seen by Thomas in the browser; the pacing itself passed. Narrowing the lens instead was declined — it flattens the whole scene and would reopen the pacing judgement.

## Deferred from: code review of spec-3-1-generated-design-tokens-from-a-single-source (2026-09-30)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Scene materials do not render their token's exact value. R3F's default renderer applies ACES tone mapping and sRGB→linear conversion to material colours, so `meshBasicMaterial color={token}` is not the hex the DOM draws. Story 3.2 must decide colour management (`flat` / `toneMapped={false}`) before the stroke ladder and contrast floors can be asserted on screen.
  evidence: `src/render-scene/scene.tsx` passes token hexes to `meshBasicMaterial`/`spriteMaterial` with no `toneMapped={false}` and a default `<Canvas>`; AD-12's "cannot drift" holds for the source values only.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Every consumer reads a `-dark` key directly (`tokens.colors['stroke-dust-dark']` etc.), so shipping the light theme means editing each call site rather than one token swap. A resolved theme view or a shared accessor would make it a swap.
  evidence: `src/render-scene/dust-model.ts`, `mote-model.ts` and `scene.tsx` each name `-dark` keys; nothing selects a theme.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: The literal-colour ban covers `#hex`, `rgb[a](` and `hsl[a](` only (the AC's list). Named colours (`'white'`), `hwb/lab/lch/oklab/oklch/color()/color-mix()`, and `0x` numbers in colour positions (`new Color(0xffffff)`, `setHex`) pass. Candidate for story 3.9's identity audit.
  evidence: `scripts/colour-literals.ts` pattern; `DUST_SEED = 0x2a5d17` is why numeric hex was excluded wholesale rather than by position.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: The shared single-pass stripper mis-tracks two constructs, which now affect the colour scan as well as the boundary scan. A nested template inside an interpolation (`` `a ${`b`} // x` ``) ends the outer literal early. An apostrophe in JSX text (`<p>Don't</p>`) opens a string to the end of the line.
  evidence: `src/derive/boundaries.ts` `stripCommentsAndStrings` string handling predates 3.1. `maskTemplateText` tracks brace depth but not inner backticks, and JSX text is not distinguished from code.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: `src/derive/index.ts` guards `main()` with a plain `process.argv[1]` comparison, so on Windows a path mismatch (drive-letter case, junction, subst) would make `npm run gate` exit 0 without checking the layout artifact. `scripts/tokens.ts` now compares real paths case-insensitively; the derive entry needs the same.
  evidence: Found while fixing the identical guard in `scripts/tokens.ts` during the 3.1 review; the derive guard predates 3.1.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: ~~A flaky test. `solve.test.ts` writes and deletes `src/derive/.mutant-*.ts` while other suites run, and the import-boundary walker reads dot-files, so `artifact.test.ts` can fail with ENOENT. The colour scan now skips dot-files; the boundary walker does not.~~ — **closed by story 3.14** (mutants are written under `os.tmpdir()` by `scripts/mutant.ts`; the walkers now read dot-files on purpose).
  evidence: Seen once during 3.1 implementation ("the gate fixture passes before it is broken…"); `sourceFilesUnder` in `boundaries.ts` skips dot-directories only.

## Deferred from: code review of spec-3-1-generated-design-tokens-from-a-single-source (2026-10-01)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Mote labels take `stroke-active-dark` (a stroke token) while DESIGN.md §6 requires labels at `ink-label` or above and the ladders never borrow each other's tokens. Same hex as `ink-prose-dark` today, so nothing renders differently; story 3.5 should split dot and label colours.
  evidence: `src/render-scene/mote-model.ts:116` `MOTE_COLOR` documented as "dot and label"; `moteLabelStyle().color === MOTE_COLOR` in the test.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: `tokens.ts` emits stroke weights, radii, letter-spacing and font sizes as unit strings (`'0.7px'`, `'50%'`, `'9.5px'`); scene materials need numbers. Story 3.2, the first numeric consumer, should emit or derive numeric views rather than parse units at call sites.
  evidence: `src/tokens/tokens.ts` `components`/`rounded`/`typography` blocks.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Colour-scan coverage gaps beyond the AC's list. Not scanned: `.svg`, `.html` (and root `index.html`). Scanned though they are tests: `*.test.tsx`, `*.spec.ts`. False positive: CSS id selectors made only of hex letters (`#face {`). Missed: a CSS string containing `/*` opens a phantom comment, and a `}` inside a string within `${...}` ends `keepTemplateText`'s span early. Candidate for story 3.9's identity audit.
  evidence: `scripts/colour-literals.ts` `isScanned`, `stripCssComments`; `src/derive/boundaries.ts` `keepTemplateText` naive brace depth.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Generator hardening outside DESIGN.md's current shape. Plain scalars `True`/`NULL`, a nested `- - x` and integers beyond 2^53 are read without rejection; a closing fence with trailing whitespace or an earlier `---x` line gives a misleading "no closing fence"; ramp field types/units are not validated; 16/24 spacing written as `1rem` or `calc()` passes the ban.
  evidence: `scripts/tokens.ts` `extractFrontmatter`, plain-scalar parsing, `validate`.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Write and gate robustness. `writeTokens` renames the two temporaries in sequence, so a locked `tokens.ts` (EPERM on Windows) leaves a new CSS beside a stale TS. A crashed run leaves `*.<pid>.tmp` that the gate then reports as "not a generated file". `gate` chains with `&&`, so a derive failure hides the token check. A non-ENOENT scan error throws and loses failures already collected. A repeated `--out=` silently wins. Each case fails loudly or heals on a rerun.
  evidence: `scripts/tokens.ts` `writeTokens`, `checkTokens`, `parseArgs`; `package.json` `gate`.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-1-generated-design-tokens-from-a-single-source.md`
  summary: Nothing enforces "nothing under `src/` imports `scripts/`". The README states it; no boundary rule or test checks it.
  evidence: `src/derive/boundaries.ts` rules cover `src/` directories only.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-2-the-stroke-and-ink-ladders-applied-to-the-scene.md`
  summary: The oldest Planets (`luminanceBand: stroke-dust`) share one colour with the Dust particles and the Rail, and sit inside a brighter `stroke-rest` orbit, contradicting DESIGN.md §2 ("stroke-dust — not used for any Body") and inverting the distance ladder between a Planet and its own orbit; needs a design decision for the 3.9 audit (re-band derive's resting range, or tie each orbit's step to its Planet's band).
  evidence: `src/derive/rules.ts` RESTING_BANDS includes `stroke-dust`; `stroke-model.ts` draws every orbit at `stroke-rest`; the epic AC binds the band to `stroke-dust … stroke-near`, so 3.2 followed the AC as its spec Design Notes record.

## Deferred from: code review of spec-3-2-the-stroke-and-ink-ladders-applied-to-the-scene.md (2026-10-01)

- ~~Source-tree audits race mutant files: tests that write mutants into `src/` (`loadMutant`-style, e.g. `src/shell/*.test.ts`) run in parallel with walks such as `sourceFiles()` in `scene-model.test.ts`; one run in four failed `only the pacing surfaces reference the reduced-motion preference`. Pre-existing — write mutants outside `src/` or exclude them from the walk.~~ — **closed by story 3.14** (no test writes a mutant under `src/`; `scripts/mutant.ts` writes under `os.tmpdir()`).

## Deferred from: code review of spec-3-3-the-deep-shallow-signal-moon-and-ring.md (2026-10-01)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-3-the-deep-shallow-signal-moon-and-ring.md`
  summary: A Deep Planet's Ring (2.2 × r) and Moon (2 × r out, radius 0.27 × r or more under the pixel floor) are visible marks outside the Body's hit sphere (`bodyRadius(body)`), so clicking either does nothing; decide with 3.4's hover/keyboard affordance whether the hit target grows to cover the Ring and the Moon.
  evidence: `body-field.tsx` hit sphere is `sphereGeometry args={[bodyRadius(body), …]}`; 3.3's spec puts click semantics under Ask First, so it was not changed here.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-4-the-hover-and-keyboard-focus-affordance.md`
  summary: Body hit spheres have no on-screen minimum size, so distant Planets are a few pixels wide and impractical to hover or click.
  evidence: The hit sphere uses the Body's world radius (src/render-scene/body-field.tsx), unlike the Moon which got a pixel floor in 3.3; 3.4's hover reuses this 3.2 click target, making the gap more visible.

## Closed by: spec-3-5-mote-tiering-and-label-legibility.md (2026-10-09)

These 2.8 and 3.1 Mote items are closed by 3.5. The entries above are left as they were written.

- 2.8 — "The orbit a Skill sits on is greybox composition by list index": closed. The artifact now emits `skills: [{ name, tier }]` (schema v6), and `mote-model.ts` seats each Mote on its tier's orbit by rank. It still reads no `moteTier`.
- 2.8 — "Label width is estimated as `chars × 0.6em` (a monospace advance at 12px)": closed. Labels are drawn in the `mote-label` token, and `MOTE_LABEL_CHAR_PX` is re-derived from it: `9.5 × (0.6 + 0.16)` ≈ 7.2px. It is still an estimate (see below).
- 2.8 review — "Mote labels on different orbits can project to nearly the same screen point and overlap; the quota is per orbit only": closed. `moteLabelPass` hides any label whose box comes within `MOTE_LABEL_CLEARANCE_PX` of a label already shown, across orbits.
- 2.8 review — "Mote labels are checked only against the panel edge, not the canvas's top and bottom edges": closed. All four canvas edges are checked, as well as the panel edge.
- 2.8 — "A focused Project's Skills are visual only … until the panel's Skills list lands in 3.5": closed. The panel now carries a static `<ul aria-label="Skills">`.
- 2.8 — "When a label is blocked and no free slot keeps the no-adjacency rule … the fix belongs with 3.5's tiering and typography": addressed, not removed. Labels are smaller and the slots are tiered. A label with no free slot still stays hidden, and the panel list now carries that Skill.
- 3.1 review — "Mote labels take `stroke-active-dark` (a stroke token)": closed. Dot and label are now separate. The dot is `MOTE_DOT_COLORS` per tier, and the label is `MOTE_LABEL_COLOR` = `ink-label-dark`.

Still open after 3.5:

- ~~2.8 review: a label at a threshold still switches visibility instantly. 3.5 adds new thresholds (the cap, overlap, and the four edges), so a label may flicker as the orbits turn. There is no fade and no hysteresis. Judge this in a browser.~~ — **closed by 3.18** (Thomas's ruling 1a, 2026-10-14): `moteLabelPass` visits last frame's shown labels before newcomers; an incumbent keeps its place down to a gap of 0, a newcomer needs `MOTE_LABEL_CLEARANCE_PX + MOTE_LABEL_HYSTERESIS_PX` (4 + 8). Still no fade (Never). The canvas and panel edges still hide at once, by ruling. Sweeps at 7, 12 and 25 Skills (`mote-model.test.ts`) hold the toggles at or below the stateless rule's, strictly fewer at 25 Skills and wherever the stateless rule toggles a label no bound explains.
- The width estimate assumes Latin text (`labelChars`). It is conservative: a sans face averages under 0.6em, so the estimate can hide a label that would have fitted. Tune it by looking.
- `MOTE_RADIUS` (the mesh radius) is still what the `FOCUS_REACH` and innermost-orbit-clearance assertions use. The drawn dot is now screen-constant (2.6 / 2.1 / 1.8px), so its world size depends on depth. Those assertions no longer bound the drawn dot exactly.
- `SceneArtifact` (`scene-model.ts`) does not restate `skills`. The slice is `MoteArtifact`'s, which the scene's prop already intersects. Adding it to `SceneArtifact` would have forced every unrelated scene fixture to carry it.
- The panel's `<ul>` gets the browser's default list styling. Its type and rhythm belong to 3.6 (the information panel).

## Deferred from: code review of spec-3-5-mote-tiering-and-label-legibility (2026-10-09)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: On a crowded orbit (k ≥ 4 Motes, slots = max(8, 2k)) every even slot is taken, so a panel-blocked label has no free non-adjacent slot and stays hidden; tiering now puts up to 12 Motes on the outer orbit.
  evidence: The slot rule predates 3.5 (2.8's "no such slot: it stays"); `reslot` needs a free slot with no occupied neighbour, which 2k slots with k occupied evens never leave.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: The label width estimate (9.5px × (0.6 + 0.16) per code point) errs wide on average only; capital-heavy names (`AWS`, `MongoDB`) can render wider than their box, so two shown labels may touch or run past the panel edge.
  evidence: No test measures rendered text; the sweep compares estimated boxes only. Re-derive from the shipped font in 3.9's audit.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: The per-Project `moteTier` (`MOTE_TIERS`) is still emitted but no renderer reads it now that Motes use the per-Skill `SKILL_TIERS`; decide whether to drop it (a schema change) and rename to avoid the near-identical names.
  evidence: `src/render-scene/README.md` states `moteTier` is "not read by the Motes"; `MOTE_TIERS` and `SKILL_TIERS` both use `mote-*` values.

## Deferred from: code review of spec-3-5-mote-tiering-and-label-legibility.md (2026-10-10)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: The label pass visits decaying Motes too, after the focused Project's, and holds the panel edge until the last one has gone. The spec names only "the focused Project's Motes". This is kept so a decaying label fades with its dot rather than vanishing on release.
  evidence: `stepMotes` hands every placed Mote to `moteLabelPass` (`focused: false` for decaying ones). The review (2026-10-10) brought the orbit lines back to the spec, but left this as it was.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: `moteLabelPass` checks Mote labels against each other, the canvas and the panel, but not against the 3.4 hover/keyboard-focus label and leader. Both sit at `zIndexRange={[1, 1]}`, so they can overlap. — **closed by 3.18** (ruling 2a, the affordance wins): `affordanceObstacles` (`affordance-model.ts`) hands the pass the label block, grown by the keyboard outline (3 + 1px), and the leader's bounding box, seeded as already shown; any Mote label within `MOTE_LABEL_CLEARANCE_PX` of them is hidden. `mote-field.tsx` binds it from the same `getState()` snapshot (`auditMoteField`).
  evidence: The pass's `LabelBounds` carries no affordance box; no test hovers a Planet while a Project is focused.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: `reslot` accepts a free slot by the panel test alone. The pass now also checks the top, bottom and left edges, so a Mote can glide to a slot where its label is still hidden.
  evidence: The spec keeps re-slotting as it was; `reslot`'s candidate filter does not call `labelBox`.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-5-mote-tiering-and-label-legibility.md`
  summary: Skill names are counted by exact string. Case or whitespace variants (`Java`/`java`) become separate Skills, splitting the share count and lowering the tier.
  evidence: `shareCounts` (`src/derive/skills.ts`) keys a Map by the raw name; `NonBlankString` rejects only blank names. A normalisation or near-duplicate warning belongs to the content gate.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-6-the-information-panel.md`
  summary: Below about 1217px the panel is `46vw`. At a 390px phone width that is a column of about 180px, which drops to about 148px once the 16px phone padding is taken off. The field-label column (74px plus a 28px gap, about 102px) takes about 70% of that, leaving roughly 46px for a value. The overflow part is fixed: the 3.6 review added `overflow-wrap: anywhere` on the panel, so long words break instead of spilling out. The cramped phone layout remains.
  evidence: `panelWidthCss()` is `min(560px, 46vw)` (2.7, D-A3), and DESIGN.md gives no phone layout. 3.6's Never list forbids width changes, so a phone layout (a full-width panel, or labels stacked above values) needs a design ruling first.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-7-the-notable-and-the-editorial-rule-line.md`
  summary: The Focus panel's rendered reading position (`p.panel-prose`, `span.panel-lift`, `p.panel-rule`) is held only by source-text regex audits, never by an executed render.
  evidence: `node --test` strips types and has no JSX transform, so `focus-panel.tsx` cannot be imported by a test; a render check needs a JSX path (e.g. `react-dom/server` over a non-JSX entry) or a runner change. 3.6 set the source-audit pattern.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-7-the-notable-and-the-editorial-rule-line.md`
  summary: A stale test comment says `career.json` "holds one Client with one Project and that Project is already Deep".
  evidence: `src/derive/maintenance.test.ts:274`; the committed file now holds 8 Projects (1 Deep, 7 Shallow).

- source_spec: `_bmad-output/implementation-artifacts/spec-3-8-corner-chrome-and-the-stateful-instruction-slot.md`
  summary: The fixed left-top identity line overlaps the still-unstyled greybox destination index on a white page, and the vertical scrollbar shifts the 40px inset.
  evidence: Seen in the 3.8 browser check at 1440×900 — the page outside the scene has no layout yet, so the chrome sits over the in-flow `<nav>` list; the fix is page layout, not chrome.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-8-corner-chrome-and-the-stateful-instruction-slot.md`
  summary: ~~`src/derive/solve.test.ts` writes and deletes `src/derive/.mutant-N.ts` inside the tree while concurrent tests scan `src/`, so `npm test` intermittently fails with ENOENT on a mutant file.~~ — **closed by story 3.14** (mutants are written under `os.tmpdir()` by `scripts/mutant.ts`).
  evidence: Observed during 3.8 verification — 1 of 3 full runs failed (`ENOENT … src\derive\.mutant-4.ts`) with `src/derive/` untouched by the diff; passes with `--test-concurrency=1`. Fix: write mutants to an OS temp directory.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-8-corner-chrome-and-the-stateful-instruction-slot.md`
  summary: The corner slot's runtime behaviour — the focus hand-back to `overview` after a resume (and never after a release), the in-place release → resume element reuse, and the multi-click/repeat guards — is pinned only by source-text audits; no test renders `CornerChrome`.
  evidence: 3.8 review (verification gap) — `node --test` has no JSX transform or DOM, the same gap deferred in 3.7; checked live in the browser only. A jsdom-backed harness or a scripted browser check would close it.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-8-corner-chrome-and-the-stateful-instruction-slot.md`
  summary: The Rail instruction `scroll ↓ — time runs backward` reads only `mode`/`focusedProjectId`, so it still shows when the scene chunk fails and the error boundary leaves the DOM index alone.
  evidence: 3.8 review — `chromeSlot` has no input for renderer availability; the Fallback's own chrome (Epic 4, DESIGN.md §7.10) is where the slot's wording for a scene-less surface belongs.

## Deferred from: code review of spec-3-8-corner-chrome-and-the-stateful-instruction-slot.md (2026-10-11)

- The slot's `right` is `calc(min(560px, 46vw) + var(--space-xl))` while Focused; a window resize recomputes it and starts the `FOCUS_SECONDS` transition, so the slot lags the panel edge (which follows at once). Belongs to the page layout pass. (`src/shell/chrome-model.ts` `slotStyle`)
- The fixed chrome is inset `--space-xl` only, ignoring `env(safe-area-inset-*)`; on notched or rounded devices the bottom-right control can sit under the home indicator. (`src/shell/corner-chrome.css`)
- The identity line is a bare `<p>` inside `<main>`, after the index; it is in no `<header>`/banner landmark. (`src/shell/corner-chrome.tsx`)
- The chrome's 4.5:1 contrast is computed against `surface-base-dark` only; both lines sit fixed over the live scene (Stars, Motes, lit Planets) with no backing or exclusion zone. (`src/shell/chrome-model.test.ts`)

## Deferred from: code review of spec-3-9-identity-definition-of-done-audit.md (2026-10-11)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md`
  summary: The revealed index entry (`white-space: nowrap`, bottom-left at `--space-xl`) has no max-width, so on a narrow viewport a long title can run into the bottom-right slot (which moves left while Focused) or off-screen.
  evidence: `src/shell/index-nav.css` `.index-nav button`; the slot's `right` is `calc(min(560px, 46vw) + var(--space-xl))` while Focused (`chrome-model.ts` `slotStyle`). Belongs to the responsive pass with the 3.8 safe-area deferral.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md`
  summary: `html, body { overflow: hidden }` makes anything beyond the viewport unreachable at 200% zoom or 320px width (WCAG 1.4.4 / 1.4.10), and touch has no wheel to advance the Rail.
  evidence: `src/shell/page.css`; mobile routes to the Fallback (AD-8), but a zoomed desktop does not. Responsive/Epic 4 pass.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md`
  summary: Non-text contrast (WCAG 1.4.11) is unaudited: the chrome's focus underline, the `release` hairline, the affordance's `stroke-focus` outline and resting Body strokes against the ground.
  evidence: `src/identity-audit.test.ts` measures text roles only; `stroke-rest-dark #2C2C33` on `#08080A` is well under 3:1 by design (DESIGN.md's restraint), so this needs a design ruling, not a patch.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md` (second review)
  summary: `parseCss` in the identity audit treats a blockless statement at-rule (`@import …;`, `@layer a, b;`) as the next rule's prelude and handles one at-rule nesting level only.
  evidence: `src/identity-audit.test.ts` `parseCss`; holds over `page.css` and `index-nav.css` today, breaks the first time either gains such a rule.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md` (second review)
  summary: The contrast table reads `color` only from top-level rules sharing the role's selector; an `@media` override or an inherited ink is not measured.
  evidence: `src/identity-audit.test.ts` `declared`; no such override ships.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md` (second review)
  summary: `.json`/`.webmanifest` under `public/` are not governed by the colour ban, so a manifest `theme_color`/`background_color` would bypass the tokens.
  evidence: `scripts/colour-literals.ts` `languageOf`; there is no `public/` yet.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md` (second review)
  summary: Markup's inline `<script>` and `<style>` are scanned as markup, not in their own language — their comments are read as code and the numeric arm never runs.
  evidence: `scripts/colour-literals.ts` `codeOf`; `index.html` has neither today.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md` (second review)
  summary: A programmatically focused index entry may not match `:focus-visible`, leaving focus on an invisible button; the revealed entry draws no pressed (Focused) state.
  evidence: `src/shell/index-nav.css`; ruling 8a reveals on keyboard focus only. Check under manual protocol P1.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-9-identity-definition-of-done-audit.md` (second review)
  summary: `src/shell/contrast.ts` is test support but named and classified like a shipped module; the Code Map asked for a shared test helper.
  evidence: imported only by `chrome-model.test.ts` and `identity-audit.test.ts`; both scans count it as shipped.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-10-ci-pipeline-and-packaging-enforcement.md`
  summary: `packageManager: npm@11.6.2` is declared and format-checked but not enforced; CI runs the npm bundled with whichever Node 24 `setup-node` resolves from `.nvmrc` (`24`), which was npm 11.19.0 in the `node:24` container.
  evidence: `.github/workflows/ci.yml` has no corepack or `npm install -g npm@…` step; `scripts/check-pins.ts` checks only the field's shape. Enforcing it needs a ruling (corepack, a pinned global install, or an exact `.nvmrc`).
- source_spec: `_bmad-output/implementation-artifacts/spec-3-10-ci-pipeline-and-packaging-enforcement.md`
  summary: Story 3.11's bundle assertion should also ban `zod` from the entry chunk, and CI should run `npm run build` once that assertion lives in `vite build`.
  evidence: `zod` moved to `devDependencies` (3.10), but Vite bundles a devDependency if runtime code imports it; `ci.yml` runs test, typecheck and gate only, so a `generateBundle` check would never run in CI.

## Deferred from: code review of spec-3-10-ci-pipeline-and-packaging-enforcement.md (2026-10-12)

- `packageManager` and the Node version are declared but not enforced, and `.nvmrc` holds the floating major `24`. See the 3.10 implementer's entry above; enforcing either needs a ruling (corepack, a pinned global npm install, or an exact `.nvmrc`).
- `scripts/check-pins.ts` does not read `package-lock.json`, so a lockfile entry whose `resolved` URL points at git or a tarball rather than the npm registry passes the pin ratchet.
- `isEntryPoint` in `scripts/check-pins.ts:208` is a copy of the one in `scripts/tokens.ts`; a shared script helper would keep the two from drifting (a candidate for 3.14 test infrastructure).

## Deferred from: code review of spec-3-11-the-bundle-assertion-over-bundler-output.md (2026-10-12)

- ~~`scripts/bundle-assertion.test.ts:223` asserts the shipped app's entry measures over 100,000 bytes, to prove the app rather than a fixture was measured. Story 4.1 takes React off the entry and will break that floor for the wrong reason; retune it with the budget in 4.1.~~ — **closed by story 4.1** (the floor is replaced by asserting the entry is `index.html` reaching exactly `src/shell/entry.ts`, `detect.ts`, `page.css` and `tokens.css`, and that no entry-graph module is React; the budget is 4,000 bytes over a measured 2,777, first measured at 2,704 before the review patches.)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-12-data-validation-on-the-build-path-and-the-gate-s-content-checks.md`
  summary: Bound a closed engagement's `duration.end` against `asOf` in `CareerSchema`, as story 3.12 bound `duration.start`.
  evidence: Two 3.12 reviewers found an `end` later than `asOf` still validates; only `AUTHORING_HORIZON` caps it, so a closed engagement can read as more recent than the reference month. This was pre-existing, and epic-1 retro item 3 asked only for the `start` bound.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-12-data-validation-on-the-build-path-and-the-gate-s-content-checks.md`
  summary: Have the gate re-assert each entity ID from its content: a Project's `id` against `projectIdOf(content.client, content.project)`, and a Client's `id` against `clientIdOf` of its Projects' `content.client`.
  evidence: Story 3.12's `checkContent` checks the `clientId` back-reference but not the IDs themselves, so a hand-edited `content.client`/`content.project` passes the gate. The digest catches career-side drift, not artifact-side hand edits, and this case was not in the story's listed cases.

## Deferred from: code review of spec-3-12-data-validation-on-the-build-path-and-the-gate-s-content-checks.md (2026-10-12)

- `src/derive/artifact.test.ts`: the "checkSource never solves, derives or writes" test scans the source text between `checkSource` and `main`, so an aliased import (`writeFileSync as w`) or a call through an unlisted helper passes. A behavioural check (stubbed `node:fs` writes, or an unchanged mtime) belongs with the 3.14 test infrastructure.
- `FIXTURE_DIGEST = 'f'.repeat(64)` and its doc comment are copied into `artifact.test.ts`, `artifact-schema.test.ts` and `skills.test.ts`; move it to the 3.14 shared test helpers.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-13-boundary-table-and-boundary-parser-hardening.md`
  summary: `import.meta.glob(...)`, `import.meta.resolve`, `new URL(…, import.meta.url)` / `new Worker(…)`, string-built loads (`eval`, `new Function`) and member forms (`module.require`, `globalThis.require`, `System.import`) load modules the boundary parser does not read at all.
  evidence: Story 3.13 made `require`, `createRequire` and computed `import(...)` unresolvable, but these Vite/web forms are neither an import statement nor an `import(` call, so `import.meta.glob('../data/*.json', { eager: true })` in a shipped module passes the gate with no finding (verified by the edge-case review). `src/data/README.md` now says so. A literal glob could be resolved by its prefix; a computed one should be unresolvable.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-13-boundary-table-and-boundary-parser-hardening.md`
  summary: The gate's entry-path package bans are narrower than the bundle assertion's: `zod` and the `@react-three/*` family beyond fiber/drei are not banned on `ROOT_RULE` or `shell`.
  evidence: `scripts/bundle-assertion.ts` (story 3.11) bans `@react-three/*` and `zod` on the entry graph, so the build still catches them — but only at bundle time, not at the gate with a `file:line`. `packageOf` cannot express a scope wildcard today; banning `zod` by name is one row entry.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-13-boundary-table-and-boundary-parser-hardening.md`
  summary: `render-fallback` bans Three by name but not packages that depend on it (`three-stdlib`, `three-mesh-bvh`, `troika-three-text`, installed transitively via drei) or the solver `d3-force-3d`.
  evidence: The edge-case review noted these are hoisted into `node_modules` and importable. A ban by dependency rather than by name would need the gate to read `package.json` graphs — a design decision, not a row.

- source_spec: `_bmad-output/implementation-artifacts/spec-3-13-boundary-table-and-boundary-parser-hardening.md`
  summary: A `.tsx` under `src/derive/` using JSX with the automatic runtime would pull in `react/jsx-runtime` with no specifier written, bypassing the derive row's React ban.
  evidence: No `.tsx` exists under `src/derive/` today. Rejecting `.tsx`/`.jsx` files in a directory whose `neverPackages` include `react` would close it.

## Deferred from: code review of spec-3-13-boundary-table-and-boundary-parser-hardening.md (2026-10-12)

- ~~`TEST_FILE` (`src/derive/boundaries.ts`) excuses only `*.test.*`. A `*.spec.*` file, a `__tests__/` directory, or a non-suffixed shared test helper (the 3.14 helpers) is a governed shipped file, so a computed `import()` or `createRequire` there — the mutant loader's pattern — fails the gate. Decide the helper naming convention with 3.14 and widen the excuse to match.~~ — **closed by story 3.14** (the shared helpers live in `scripts/`, outside `src/`, so no boundary row governs them and `TEST_FILE` needs no widening for them; this repo authors no `*.spec.*` file or `__tests__/` directory, so those stay governed as shipped files by design).

## Deferred from: story 3.14 verification-gap pass over src/derive/*.test.ts (2026-10-12)

- Three tuning constants are pinned only by the committed-artifact comparison (`the committed artifact matches what the pipeline produces now` and `the CLI exits 0 and rewrites the artifact identically` in `artifact.test.ts`): `MAX_MASS` in `rules.ts`, `FRAMING_MARGIN` in `shots.ts` and the recency `range.max` in `entities.ts:recencyRanks`. Each mutation was probed and only those two golden tests went red. A golden comparison cannot tell a regression from a deliberate re-tune: `npm run solve` regenerates the artifact and the suite goes green again with the changed value. Pinning each as a stated rule (a unit assertion on the constant's effect, as `MIN_SHOT_DISTANCE` now is in `shots.test.ts`) is a judgement on which values are design and which are tuning, so it is deferred rather than decided here.

## Deferred from: code review of spec-3-14-test-infrastructure.md (2026-10-13)

- `scripts/source-scan.ts` `strip` is not width-preserving for astral characters: `blank` (`:144`) and `maskTemplateText` (`:351`, `:356`) iterate with `for (const char of …)`, which yields code points, so a non-BMP character (an emoji) in a comment or string becomes one space for two UTF-16 units and every later column on that line shifts. Line numbers survive. Pre-existing — moved verbatim from `src/derive/boundaries.ts` — but every scan now shares it. Fix: iterate by index over code units; add an astral case to the parity test.
- A shipped `src/` module may import `scripts/` (Node-only code such as `scripts/source-scan.ts`, which pulls `node:fs`) and the import-boundary gate does not see it: targets outside `src/` were never governed. Pre-existing class; the shared module under `scripts/` makes the edge more tempting. Fix: fail any non-test file under `src/` whose relative import resolves into `scripts/` (gate change — Ask First).

## Deferred from: code review of spec-3-15-navigation-and-panel-correctness-fixes.md (2026-10-13)

- No test renders a `.tsx` binding: `SceneHost`'s `sceneMounted` lifecycle (pending chunk → resolved → boundary drop / re-suspend) and `FocusPanel`'s slide mirror (open, release at 0.3 × `FOCUS_SECONDS`, the `<aside>`'s visibility delay; a re-render not recording a flip) are pinned only by source-text audits. A behaviour that keeps the audited text but changes at runtime (React's re-suspend path, a model identity change re-recording `at`) passes every test. Pre-existing project-wide policy ("every `.tsx` binding is pinned by its source audit"); a DOM harness (`react-dom/client` + `act` + a light DOM shim under `node --test`) is new infrastructure.
- `sceneMounted` means "`<Scene>` committed", not "the camera can be driven": a WebGL context lost after mount, or an R3F failure that is reported rather than rethrown to `SceneBoundary`, leaves the flag `true` and the Rail swallowing ↑/↓/wheel with nothing drawn. The spec scoped the mount signal to commit and boundary unmount. Fix: clear the flag on `webglcontextlost` (restore on `webglcontextrestored`), or report readiness from the canvas's `onCreated`.
- `A → null → B` mid slide-out: the panel's content switches from A to B in one frame as the panel slides back in — `crossFade` names an outgoing Project for `A → B` only, and the focus effect last recorded `null`. Pre-existing 2.8 behaviour, now more visible because the camera takes the full journey while the panel lands early.
- The two slide mirrors read a mid-slide pace change differently: the camera advances its `FocusSlide` by `clamp(dt) / motionPace(reduced)` at the current pace every frame (unchanged from 2.10), while `panelSlide` reads elapsed time at the pace recorded when the slide began (as a running CSS transition keeps its duration). A reduced-motion toggle mid-slide gives the camera a different reversing factor from the panel. Fix with F-4 (clamped `dt` vs wall clock), which owns the camera's clock.

## Deferred from: code review of spec-3-16-scene-colour-management.md (2026-10-14)

- No automated check renders the scene and reads a pixel: "token in equals pixel out" under `<Canvas flat>` is pinned by the source audit (`auditColourManagement`), the R3F dist text contract (`gl.toneMapping = flat ? …`, `gl.outputColorSpace = linear ? …`) and a manual 1440×900 pixel read (242 / 182 / 69 / 8). A three or R3F change outside the two matched lines — `LineMaterial`'s fragment chunks, the colour-space chunk, a renderer path the regex does not see — would drift the drawn colour (e.g. 242 → 222) under a green run. Pre-existing source-audit policy; a headless WebGL harness (mount `Scene` with one `stroke-focus-dark` Body, read the canvas pixel, assert 242±1) is new infrastructure. Until then, repeat the pixel read on any three / R3F / drei bump.

## Deferred from: code review of spec-3-17-no-technology-names-in-field-values.md (2026-10-14)

- The field-value check catches only names that appear verbatim in the Skills vocabulary. A technology written under another spelling (`Cordova` for `Apache Cordova`, `Spring-Boot`, `SpringBoot`) or not listed as a Skill at all (`MDM`, `UWP`, `PDF`, `RFID`) passes, while AC 3.6 reads "no technology name appears in the field table anywhere". Today's shipped `role`/`built` values were swept by hand and are clean of Skill names; the residual words (`PDF`, `RFID`) describe the product, not its stack. Fix if it recurs: an authored alias list beside `skills` (schema change — Ask First), or reconcile AC 3.6's wording to "names no Skill" in 3.19. — **Closed by story 3.19** (Thomas's ruling R2, 2026-10-14): AC 3.6 now reads "no field value names a Skill from the Skills vocabulary", which is what the 3.17 check enforces; no alias list.

## Closed by 3.18, and deferred from it (2026-10-14)

- Epic 2 F-6 (`epic-2-retro-09-30-2026.md:120`, "under reduced motion a blocked Mote label is hidden for the entire Focus"), routed to 3.5 and never given an AC there: **closed by 3.18** as an accepted case (ruling 3a). While the orbit clock holds, a label the pass hides stays hidden; the panel's Skills `<ul>` lists every Skill, so nothing is lost. No new behaviour; the sweeps at 7, 12 and 25 Skills under `reduced = true` pin the shown set constant after condensation, at most 12.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: The split could not leave every test file byte-unmodified: `mote-model.test.ts`'s purity audit allow-lists `mote-model.ts`'s imports, and the required re-export from `./mote-label.ts` is an import it rejected. One line was added to that allow-list (no other test changed for the split; `npm test` was otherwise green before any behaviour change).
  evidence: `auditMoteModel` matches every `from '…'` specifier, so no re-export form passes it unchanged.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: "Strictly fewer toggles wherever the stateless count is non-zero" does not hold on the raw total at 7 Skills × 390×844 (14 = 14) and 12 Skills × 390×844 (20 = 20): every stateless toggle there is a canvas- or panel-edge crossing, which the ruling leaves instant. The test asserts ≤ at every size and strictly fewer at 25 Skills and wherever the stateless rule toggles a label that stays placed and inside the bounds on both frames.
  evidence: measured over one turn after condensation; 25 Skills: 2 vs 20 (1440×900), 66 vs 101 (390×844); 12 Skills × 1440×900: 14 vs 16. Edge toggles would need an edge hysteresis, which the ruling rejects (Ask First).
- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: From every committed focus pose no neighbouring Planet's affordance reaches the focused Project's Motes on screen, so the affordance sweeps hover a stand-in: another Project's Planet moved to the focused Planet's position, run through the real `affordanceObstacles`. The real-neighbour case is exercised by the pass's matrix rows only.
  evidence: `busiestObstacles` in `mote-model.test.ts` tries every real Planet first; all six sweeps found none crowding.
- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: Review fix (3.18): an incumbent hidden by the affordance alone is *held* — it keeps its incumbency and also its box and slot under the cap, so no other label takes its place while the hover lasts. Keeping incumbency alone was not enough for the shown set to return exactly: a better-ranked newcomer could take the freed place and then win as an incumbent by rank. The reservation is an addition to the frozen wording ("seeded as already shown", "hidden"); a held label is never drawn.
  evidence: `moteLabelLayout` in `mote-label.ts`; `mote-model.test.ts` "a passing hover, under reduced motion at 25 Skills"; the no-carry mutation reshuffles at 1440×900 only (at 390×844 the shown labels sit 12px or more apart).
- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: The manual check (1440×900, focus `sncf/client-referential`, one turn, hover another Planet) has not been run in a browser.
  evidence: implementation verified by `npm test`, `npm run typecheck` and `npm run gate` only.
  resolution: closed 2026-10-14 (commit 14e0951) — run in Chrome at 1440×900 and recorded in the spec's Change Log: 12 labels on every frame, 2 toggles over one turn, no return within 500ms; the hover step is unreachable from that pose (no other Planet on the frame).

## Deferred from: code review of spec-3-18-the-mote-label-pass-and-the-degradation-ruling (2026-10-14)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: Affordance obstacles carry no hysteresis — every Mote label clears them at a flat `MOTE_LABEL_CLEARANCE_PX` (4px) — so a newcomer orbiting near the affordance's edge can still toggle while a Planet is hovered.
  evidence: The frozen spec fixes the obstacle clearance at 4px for every label (ruling 2a); `moteLabelLayout` checks obstacles with that one gap. Brief (only while hovering) and a ruling change, so not patched in 3.18.

## Deferred from: code review of spec-3-18-the-mote-label-pass-and-the-degradation-ruling (2026-10-14, second pass)

- source_spec: `_bmad-output/implementation-artifacts/spec-3-18-the-mote-label-pass-and-the-degradation-ruling.md`
  summary: The affordance obstacle is sized by the character-count estimate (`labelBox(text)`, erring wide) rather than by the drawn text, so a string of wide capitals could draw past its obstacle and let a Mote label sit under the edge of the affordance.
  evidence: `affordance-model.ts:296` `labelBox`; the drawn layout and the obstacle share the estimate, and the house rule forbids measuring the DOM. The same estimate already sizes the affordance and the Mote labels.

## Deferred from: code review of spec-4-1-capability-detection-in-the-thin-entry.md (2026-10-15)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-1-capability-detection-in-the-thin-entry.md`
  summary: ~~Until story 4.3 lands, the fallback surface is the scene's DOM surface without the scene host, and it is unusable on a phone and keyboard-poor on a desktop without WebGL2 — Thomas accepted the interim (review ruling A, 2026-10-15) on the condition that `main` is not published between 4.1 and 4.3.~~ — **closed by story 4.3** (`App` renders `src/shell/fallback-host.tsx` alone on the `fallback` surface — the `render-fallback/` star chart — so the index's scene doors, the corner chrome and its `scroll ↓` / `esc — release` copy, and the panel are no longer rendered there; `page.css` locks scrolling only under `html:has(.scene-host)`, so the chart scrolls natively on a phone and a desktop; its index is a table of links to the records, and every record is in the document at full length.)
  evidence: `src/shell/index-nav.css` clips every index entry except the one holding `:focus-visible`, so a touch visitor sees only the ground and the corner chrome with nothing to tap; `src/shell/page.css:22` keeps `overflow: hidden` on both surfaces, so the page cannot scroll; ↑/↓/Home/Escape and the wheel listener live in `src/shell/scene-host.tsx`, so on the fallback — a desktop without WebGL2 included — the wheel and ↑/↓/Home do nothing and Escape no longer releases Focus, while the corner chrome still reads `scroll ↓ — time runs backward` and `esc — release` (`src/shell/chrome-model.ts:41-43`; the release button still works by click); the panel's `min(560px, 46vw)` width is a narrow column on a phone. Before 4.1 a WebGL2 phone got a working scene. 4.3 replaces this surface with the `render-fallback/` star chart and must leave none of these behind.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-1-capability-detection-in-the-thin-entry.md`
  summary: ~~Rule whether `getContext('webgl2', { failIfMajorPerformanceCaveat: true })` belongs in `detect()` — a software-only WebGL2 (SwiftShader, a blocklisted GPU) currently counts as capable and gets the scene.~~ — **closed by story 4.6, ruling Q2a (Thomas, 2026-10-19):** no `failIfMajorPerformanceCaveat`; `detect()` is unchanged. Capability routes, and performance offers: a software renderer gets the scene, and the sustained-framerate monitor (`src/shell/chart-offer.ts`) offers the chart through the `the chart` link once it runs below the floor.
  evidence: The flag is a context-creation attribute, not a timing probe, so it does not breach AC 4.1's "no performance probe"; but AD-8 says capability routes and performance offers, and a software renderer is arguably a performance case for 4.6's offer rather than a capability case for the entry. A ruling for Thomas; story 4.6 is the natural home.

## Deferred from: code review of spec-4-2-surface-routing-with-real-history.md (2026-10-16)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: Leaving `/` by a browser Back or Forward between same-document entries does not save the scene's position into the departing entry, so a later return restores the position from the last `navigate` — Thomas deferred it to 4.5 (2026-10-16), the first story that calls `navigate`.
  evidence: `src/shell/router.ts` saves only in `navigate` and on `pagehide`; a `popstate` fires after the entry has changed, so the departing entry can no longer be written. Sequence: `/` at 2.4 → `navigate('colophon')` → Back (2.4) → scroll to 4 → Forward → Back restores 2.4. Unreachable in 4.2 (no caller of `navigate`; a typed URL is a new document, covered by `pagehide`). A fix keeps the current entry's state current while scrolling, throttled against Safari's `replaceState` rate limit.
  update (story 4.5, 2026-10-19): **closed.** The router hears the position hooks' `subscribe` (`mount.tsx`: the store's `scrollProgress` changes) and saves the current entry on a trailing schedule, one pending write at a time flushed by `RouteHistory.later` after `SAVE_INTERVAL_MS = 300`, so the entry a Back or Forward leaves already holds its position. `router.test.ts` runs the sequence above, against a fake position and the real store.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: The entry chunk measures 3,938 of its 4,000-byte budget (3,970 after the second review round's guarded canonical rewrite, 30 bytes of headroom) because `mount.tsx` shares `router.ts` with the entry, so the whole router ships on the entry chunk; the next addition to the entry graph will likely break the build.
  evidence: `npm run build` on 2026-10-16 (`dist/assets/index-*.js` 3.93 kB); a module cannot be split across chunks. Options: raise the budget, or move `resolveRoute`/`ROUTE_PATHS` to a module the mount does not share (contradicts the spec's "the entry imports only `resolveRoute` from it [router.ts]") — a ruling.
  update (story 4.3, 2026-10-16): **realised.** The chart chunk reuses the shell's `panel-model.ts`, `focus-motion.ts`, `chrome-model.ts` and `focus-panel.css`, which the mount also loads. Kept off the mount chunk (so the chart reaches no react-dom chunk, as 4.3's AC requires) they form a shared chunk the mount imports statically, and the entry's `__vite__mapDeps` preload list for the mount grows by its file names: the entry measures **4,036 of 4,000 bytes** with the `shared` group in `vite.config.ts`, 4,005 with Vite's default chunking (where the chart chunk also imports the mount chunk, failing the AC). `npm run build` fails on the budget; every other 4.3 bundle assertion passes with the budget lifted. Needs Thomas's ruling: raise `ENTRY_BUDGET_BYTES`, or shorten chunk file names, or another layout.
  update (story 4.3, 2026-10-18): **back inside the budget, 7 bytes of headroom.** The group was reshaped instead of the budget raised: renamed `ui` (its name is spelled twice in the preload list), React's JSX runtime taken out of it (matching a CommonJS module split Rolldown's runtime helpers into a chunk of their own, one more listed file), and `corner-chrome.css` and `index-nav.css` put in beside `focus-panel.css` (so the mount has no stylesheet of its own and the list holds one CSS file). The list is now four files — mount, jsx-runtime, `ui` js, `ui` css — and the entry measures **3,993 of 4,000 bytes**. The original risk stands, sharper: the next byte on the entry graph, or one more file the mount loads statically, breaks the build. Levers left for a ruling then: raise `ENTRY_BUDGET_BYTES`, or `build.modulePreload.polyfill: false` (about 700 bytes of the entry are Vite's modulepreload polyfill).
  update (story 4.5, 2026-10-19): **closed** by Thomas's ruling Q3: `src/shell/route.ts` holds `Route`, `ROUTE_PATHS` and `resolveRoute` and is the entry's only router import, so `createRouter`, `surfaceOf` and `browserHistory` ship with the mount. The entry measures **3,028 of 4,000 bytes**, budget unchanged; the bundle assertion's entry module list names `route.ts`.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: What `App` renders per route is verified only by source-text regexes; no test renders `App` against a router, so a route change that fails to re-render would pass every audit.
  evidence: `auditMount` in `src/shell/panel-model.test.ts`, `src/render-scene/scene-model.test.ts` App rows, and the `mount.tsx` regexes in `src/shell/router.test.ts` match text only; `.tsx` cannot load under `node --test`. A pure plain-TS model of "what shows for (route, surface)" tested beside `surfaceOf`, or a server-render check in the bundle assertion, would close it.
  update (story 4.7, 2026-10-19): **closed.** `src/App.test.ts` renders `App` through the test-only render harness (`scripts/render.ts`: Vite's own `ssrLoadModule`, inline config, and `react-dom/static`'s `prerenderToNodeStream`) on every (surface, route) pair with a fake router — the scene's index, chrome, scene host and panel in that order at home, the chart alone on `/chart` and on a `fallback` machine, the Colophon alone on `/colophon` — each check red against a router returning the wrong route. `auditMount`'s order, nesting, each-once and host-alone clauses are retired with their rows; its structural clauses moved to `src/App.test.ts`, and the R half of `scene-model.test.ts`'s App rows is retired. A route change re-rendering is still the `useSyncExternalStore(router.subscribe, router.route)` call, pinned structurally: a static render has no subscription.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: A route change updates neither `document.title` nor focus and announces nothing, so a screen-reader visitor gets no signal on an in-document route change once 4.5 adds one.
  evidence: `src/App.tsx` swaps `<main>` content on `router.subscribe`; nothing moves focus to the new heading. Unreachable in 4.2 (no `navigate` caller), real from 4.5.
  update (story 4.5, 2026-10-19): **still open, by the spec's Never list.** 4.5 adds the first callers (`the chart`, `the scene`, `the model`), so the gap is now reachable; the announcement and focus move stay deferred.
  update (story 4.10, 2026-10-20): **closed.** `App` renders `src/shell/surface-main.tsx` as every branch's root: one `<main aria-label={SURFACE_NAMES[shown]} tabIndex={-1}>`, kept across surface changes. An effect with no deps array calls, after every render, one tracker created for the component's lifetime (`createArrival` in `src/shell/arrival.ts`, pure, executed over call sequences by `arrival.test.ts`; the wiring audited by `surface-main.test.ts`): `document.title` names the shown surface on every render (`Thomas Navarro · the scene` / `· the chart` / `· the model`, ruling Q2), and focus moves to `<main>` with `preventScroll` only when the shown surface changes (never on first load, a re-render, or `/` ↔ `/chart` on a fallback machine; never over a fragment landing's focus strictly inside `<main>`; blurred and refocused when `<main>` already holds focus, so the move is announced again). No live region: the focus move onto the labelled `<main>` is the one announcement. `main:focus` draws no outline (`page.css`). `App.test.ts` renders the label and `tabindex` on every (surface, route) pair.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: That the scene's first drawn frame is the restored stop rests on R3F running `useFrame` callbacks before the first draw; nothing pins it, and per-frame work keyed off the `camera` prop (keyframe 0) may compute one frame against a pose never shown.
  evidence: `src/render-scene/rail-model.ts` seeds the rig at the clamped goal; `rail-model.test.ts` pins the model only. The 4.2 browser check confirmed the restored stop on screen but not the very first frame.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: After a redeploy, a request for a stale hashed chunk on a host reading `public/_redirects` is answered with `index.html` and a 200, so the chunk fails as a MIME or parse error instead of a 404.
  evidence: `public/_redirects` is `/* /index.html 200` with no `/assets/*` exception. The host's own boundary still logs the failed chunk and keeps the root mounted; a `/assets/* 404` line before the catch-all would make the failure an honest 404.
  resolution: closed 2026-10-29 by `spec-github-pages-deploy.md` (launch-readiness checklist item 8): the host is GitHub Pages, `public/_redirects` is deleted, and the build's `404.html` answers a stale chunk with a 404.

## Deferred from: code review of spec-4-2-surface-routing-with-real-history.md, second round (2026-10-16)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: `navigate`'s `save` and `push` are unguarded, so a throwing `replaceState`/`pushState` (Safari's rate limit, a `SecurityError`) propagates into the caller, and a save can land without its push.
  evidence: `src/shell/router.ts:159-164`. Unreachable in 4.2 (no caller of `navigate`); 4.5 adds the first and should decide the guard.
  update (story 4.5, 2026-10-19): **closed.** Every `replaceState`/`pushState` the router makes is caught and logged; a refused push leaves the route, the URL and the subscribers unchanged and `navigate` returns normally (`router.test.ts`, the save-throws and push-throws rows).

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: A pop to a `home` entry holding no saved position keeps the store's last `scrollProgress` instead of opening at 0, so the scene remounts at a stop from another entry.
  evidence: `src/shell/router.ts:143-149` restores only from a well-formed state; `navigate('home')` pushes `null` state (`browserHistory().push`). Unreachable in 4.2; real from 4.5's `navigate('home')`.
  update (story 4.5, 2026-10-19): **closed.** `navigate` pushes its entry with the current `{ scrollProgress }` (`RouteHistory.push(path, state)`), so no entry the router pushes carries `null`, and the keep-current save keeps it right afterwards.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: Widens the App-rendering deferral above: the mount and entry wiring — the router's hooks bound to `scrollProgress`/`advanceScroll`, `resolveRoute(location.pathname)` handed to `mount` — and the colophon boundary's failure path are also verified only by source-text regexes.
  evidence: `src/shell/router.test.ts` (mount hook regexes), `src/shell/rail-input.test.ts` `auditPreferenceWriter`, `src/shell/detect.test.ts` `auditEntry`, the colophon-host audit; `router.test.ts` drives its own copy of the hooks, not `mount.tsx`'s.
  update (story 4.7, 2026-10-19): **narrowed.** The colophon host now renders through the render harness (`src/shell/colophon-host.test.ts`: the lazy Colophon inline, its one `<h1>` alone), so its passing path is held by a render; its audit moved there, rows unchanged. Still open: the mount and entry wiring (`mount.tsx` is never rendered — it calls `createRoot` — and `entry.ts` is not loaded), and the hosts' failure path, which a server render cannot reach: React's server renderer runs no error boundary, so a failing chunk surfaces as an unresolved boundary the harness rejects rather than as the boundary's `null`. Both stay held by source scans.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: ~~Widens 4.1's interim-fallback deferral: `/chart` makes the interim fallback reachable on a capable desktop, where the corner chrome still reads `scroll ↓ — time runs backward` with no scene to scroll.~~ — **closed by story 4.3** (`/chart` shows the flat chart alone on any machine; no corner chrome renders on the `fallback` surface, and the chart requests no `render-scene`.)
  evidence: `src/App.tsx:78-84` renders `CornerChrome` for `fallback`; `src/shell/chrome-model.ts:41-43`. 4.3 replaces the surface.

- source_spec: `_bmad-output/implementation-artifacts/spec-4-2-surface-routing-with-real-history.md`
  summary: Thomas ruled (2026-10-16) that the position is saved on every route, not only `/`, so a pop to `/chart` or `/colophon` restores the position that entry was left with — picked up with the 4.5 pop-departure deferral above.
  evidence: `src/shell/router.ts:133,150,161` save on every route; `:143-148` restore on any route-changing pop. Sequence: `/` at 2.4 → `/chart` → Back to `/`, scroll to 5 → Forward to `/chart` restores 2.4 → a later `navigate('home')` opens at 2.4, not 5. Unreachable in 4.2 (no `navigate` caller); 4.5 resolves it together with keeping the current entry's state current while scrolling.
  update (story 4.5, 2026-10-19): **closed** with the pop-departure item above: every route's entry is kept current, so a pop to `/chart` or `/colophon` restores the position that entry was left at.

## Deferred from: code review of spec-4-3-the-fallback-star-chart.md, first round (2026-10-18)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-the-fallback-star-chart.md`
  summary: Landing on a `/chart#<id>` fragment scrolls the record into view but does not move focus or the sequential-focus starting point, so keyboard and screen-reader visitors still start at the top of the document.
  evidence: the chart is lazy, so the browser's own fragment navigation runs before the target exists; the landing calls `scrollIntoView()` only (`src/render-fallback/chart.tsx`, the ref callback). Fixing it means `tabindex="-1"` on the targets and a `focus({ preventScroll: true })`, which is a markup and focus-ring decision for the UX spec.
  update (story 4.10, 2026-10-20): **closed.** Every Client `<section>` and Project `<article>` carries `tabIndex={-1}` (`chart.tsx`), and `landOnFragment` focuses the target with `{ preventScroll: true }` right after `scrollIntoView()` (`chart-model.ts`; `chart-model.test.ts` holds once, after the scroll, never for no target or a re-attached root). `.chart-section:focus, .chart-record:focus` draw no outline, so a pointer visitor sees no ring. `chart.test.ts` renders the `tabindex` on every target.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-the-fallback-star-chart.md`
  summary: At 640px and below, `chart.css` sets the index table's and the record field table's `table`/`tbody`/`tr`/`td`/`th` to `display: block`, which WebKit drops table semantics for, so cells lose their column and row headers.
  evidence: the phone rules follow the mock (`keyscreen-fallback.html`: rows stacked). Restoring semantics needs explicit `role="table"`/`row`/`cell`/`columnheader`/`rowheader` in `chart.tsx` and the shared `focus-panel` field markup, plus the audits that pin that markup.
  update (story 4.10, 2026-10-20): **closed.** `chart.tsx` gives both tables explicit ARIA roles at every width — the index `table`/`rowgroup`/`row`/`columnheader`/`cell`, each record's field table `table`/`rowgroup`/`row`/`rowheader`/`cell` — so the phone width's `display: block` (kept, per the mock) no longer costs the cells their headers. The field markup is the chart's own (`chart.tsx`'s `fields` case); `focus-panel.tsx` is untouched, since the scene never reaches the phone width and `focus-panel.css` has no `display: block`. `chart.test.ts` renders every role, red against a dropped or wrong one.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-the-fallback-star-chart.md`
  summary: The chart's native document scroll is not saved or restored across same-document history (e.g. `/chart` scrolled → `/colophon` → Back reopens the chart at its top, or mid-page if the departing document was scrolled), since the router saves only `scrollProgress`.
  evidence: `src/shell/router.ts` saves and restores `{ scrollProgress }` only; the chart scrolls the document natively (`page.css` locks only `html:has(.scene-host)`). Belongs with the 4.5 pop-departure deferral above.
  update (story 4.5, 2026-10-19): **still open, by the spec's Never list.** 4.5 keeps `{ scrollProgress }` current on every entry but restores no document scroll; the chart reached by `the chart` or Back opens wherever the browser leaves it.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-the-fallback-star-chart.md`
  summary: The identity audit checks the chart's new text roles against the page ground, but not the non-text indicators it draws there: the link underline and the focus outline/border, against the 3:1 floor (WCAG 1.4.11, 2.4.11).
  evidence: `src/identity-audit.test.ts` `ROLES` covers text roles; `src/render-fallback/chart.css:128-143` draws the index link's underline as a `border-bottom` in `--color-stroke-near-dark` and its `:focus-visible` outline in `--color-stroke-focus-dark`, with no contrast row for either.
  update (story 4.10, 2026-10-20): **closed.** `identity-audit.test.ts` gains `NON_TEXT_ROLES`, read off `chart.css` at a 3:1 floor on the page ground: the index and chrome link underline at rest and raised, their focus outline (`stroke-focus-dark`, 17.90:1), the Ring and the Notable glyph marker; each moved back to `stroke-near-dark` fails with its own line. By Thomas's ruling Q1 (b) the underline moved from `stroke-near-dark` (2.11:1) to `ink-label-dark` (5.85:1); `stroke-near-dark`'s value is unchanged. DESIGN.md's contrast table carries the non-text rows.

## Deferred from: code review of spec-4-3-the-fallback-star-chart.md (2026-10-18)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-the-fallback-star-chart.md`
  summary: Nothing renders `Chart`, or `App` on the `fallback` surface. The DOM ids against `chart.ids`, the index `href`s resolving to elements, the ref-callback fragment wiring, and "the host alone on fallback" are checked only by source-text regexes.
  evidence: `src/render-fallback/chart-model.test.ts` (`chart.tsx draws the model` regexes), `src/shell/panel-model.test.ts` `auditMount`; `node --test` cannot load `.tsx`. A `renderToStaticMarkup` script test would close it. This widens the 4.2 "App's text-only verification" deferral.
  update (story 4.7, 2026-10-19): **closed, but for the ref.** `src/render-fallback/chart.test.ts` renders `Chart` over the committed artifact through the render harness: every index `#id` names one element of the same markup, every Client a `section` and every Project an `article` carrying its `id` once, `the model` to `/colophon` in the one `<h1>`, `the scene` on the route line exactly on a capable machine, and handed links drawn with their own `href` and text; `src/shell/fallback-host.test.ts` renders the host passing the artifact and the machine's links through; `src/App.test.ts` renders the chart alone on the `fallback` surface. The ref-callback fragment wiring is not run by a server render (refs attach on the client) and stays a source audit in `chart.test.ts`; the landing itself is `landOnFragment`'s, executed in `chart-model.test.ts`.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-3-the-fallback-star-chart.md`
  summary: The plate geometry has no fallback for a dense row or an over-long word. Three or more Projects at close `timeAxis` in one row put labels i and i+2 on the same depth (`LABEL_DEPTHS[index % 2]`). A single word wider than the down plate's room overflows the viewBox.
  evidence: `src/render-fallback/chart-model.ts:249`, `:259-274`. Today's committed data is clean. The label-box non-intersection and inside-viewBox tests run on the committed artifact, so data that triggers either case fails the suite instead of shipping.

## Deferred from: code review of spec-4-4-the-deep-shallow-signal-on-a-flat-chart.md (2026-10-18)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-4-the-deep-shallow-signal-on-a-flat-chart.md`
  summary: A Deep Project tied on `timeAxis` with a Shallow Project in the same Client is drawn on the same spot, so one Ring encircles both coincident markers and the plate can't say which one carries the Notable. The Shallow Project's leader also starts inside that Ring.
  evidence: `src/render-fallback/chart-model.ts` `acrossPlate`/`downPlate` place tied Projects at one centre (4.3), and the ring-clearance test exempts marks at the same centre. The committed artifact has no such tie. The index's Notable column still gives each row its own glyph, so the signal survives in the table. Fixing it needs a tie-separation rule in the plate geometry (4.4's Ask First).
- source_spec: `_bmad-output/implementation-artifacts/spec-4-4-the-deep-shallow-signal-on-a-flat-chart.md`
  summary: The Ring and the index and legend glyph marks are hairlines at `stroke-near` on the page ground, with no 3:1 non-text contrast check (WCAG 1.4.11). This extends the 4.3 deferral on the index link's non-text contrast.
  evidence: `src/identity-audit.test.ts` `ROLES` measures text roles only (the legend's text was added in 4.4); `.chart-ring` is `stroke: var(--color-stroke-near-dark)` at `--stroke-hairline`. The Notable column's accessible name and the legend phrases carry the signal redundantly, so the Ring isn't the only carrier.
  update (story 4.10, 2026-10-20): **closed.** By Thomas's ruling Q1 (b), `.chart-ring` and `.chart-marker` stroke at `ink-label-dark` (5.85:1 on `surface-base-dark`), one rule each still colouring the plate, the index glyph and the legend glyph; DESIGN.md records the chart's Ring as `components.ring-notable-chart` (stroke `{colors.ink-label-dark}`), and the scene's `ring-notable` keeps `stroke-near-dark`. `identity-audit.test.ts` measures both at the 3:1 non-text floor (`NON_TEXT_ROLES`).

## Deferred from: code review of spec-4-5-one-click-movement-between-surfaces.md (2026-10-19)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-5-one-click-movement-between-surfaces.md`
  summary: The 4.5 surface links (the chart, the model, the scene) and their wiring through App, FallbackHost, Chart and CornerChrome are checked only by source-text regexes; nothing renders them or clicks a mounted anchor.
  evidence: The pure layer (followRoute, chartRoutes, chartLinks) is executed in route-link.test.ts, but auditChrome (chart-model.test.ts, chrome-model.test.ts), auditFallbackHost (router.test.ts) and auditMount (panel-model.test.ts) match text only; node --test cannot load .tsx. A wrong prop or a rebound navigate that keeps the audited text would pass. This widens the existing 4.2/4.3 render deferrals (deferred-work.md "What App renders per route" and "Nothing renders Chart"); a renderToStaticMarkup script test over Chart with chartLinks('scene'|'fallback') would close it.
  location: src/shell/fallback-host.tsx, src/render-fallback/chart.tsx, src/shell/corner-chrome.tsx, src/App.tsx
  severity: medium
  update (story 4.9, 2026-10-20): filed here late: `bmad-build-auto` wrote this deferral only to the spec's `deferred:` frontmatter, so it never reached the log. The evidence's "What App renders per route" is the 4.2 entry beginning "What `App` renders per route"; "Nothing renders Chart" is the 4.3 code-review entry.
  update (story 4.7, 2026-10-19): **closed.** The links are now rendered through the render harness (`scripts/render.ts`): `src/render-fallback/chart.test.ts` renders the chart's links on capable and incapable machines and checks every `href` handed in; `src/shell/fallback-host.test.ts` renders the host's pass-through; `src/App.test.ts` renders every route × surface; `src/shell/corner-chrome.test.ts` renders the chrome's `the chart` link, and its "clicked" rows (`:210-214`) drive the rendered `onClick`.
  update (follow-up review, 2026-11-27): correction to the 4.7 line above. The chrome's "clicked" rows in `src/shell/corner-chrome.test.ts`, which drive the rendered `onClick`, were added by story 4.8 (`b77eb64`), not 4.7: the render harness recorded no handler until 4.8's element recorder. The closure stands (`review-followup-12-flags-2026-11-27.md`).

## Deferred from: code review of spec-4-6-performance-offers-never-forces.md (2026-10-19)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-6-performance-offers-never-forces.md`
  summary: The 4.6 wiring (FrameSampler inside the Canvas, scene-host's resets, CornerChrome's useSyncExternalStore read into chartRouteClass) is held only by source-text audits; nothing renders it or drives a real frame loop or visibilitychange.
  evidence: chart-offer.test.ts executes the monitor on synthetic deltas and chrome-model.test.ts executes chartRouteClass, but auditSamplerMount, auditFrameSampler, auditResets and the auditChrome additions match source text only; node --test cannot load .tsx and the repo has no DOM harness. This widens the 4.3/4.5 render deferrals ("Nothing renders Chart", "links verified by source scans only"); a renderToStaticMarkup or DOM-harness test of CornerChrome before and after the latch would close the chrome half.
  location: src/render-scene/frame-sampler.tsx, src/render-scene/scene.tsx, src/shell/scene-host.tsx, src/shell/corner-chrome.tsx
  severity: medium
  update (story 4.9, 2026-10-20): filed here late: `bmad-build-auto` wrote this deferral only to the spec's `deferred:` frontmatter, so it never reached the log. The evidence's "links verified by source scans only" is the spec-4-5 section above.
  update (stories 4.7 and 4.8, 2026-10-19): **narrowed.** The chrome half was closed by story 4.7: `src/shell/corner-chrome.test.ts:97-112` renders `CornerChrome` before and after the latch. The subscription was closed by story 4.8 (P3): `corner-chrome.test.ts:235-242` checks that the chrome subscribes to the offer. Still open: `FrameSampler`'s feed from inside `<Canvas>` and `scene-host.tsx`'s resets, carried as D2 of the 4.8 follow-up section below.

## Deferred from: follow-up code review of spec-4-5 and spec-4-6 (story 4.8, 2026-10-19)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-6-performance-offers-never-forces.md`
  summary: (D1, medium) A stall over `MAX_FRAME_SECONDS` resets sampling, warm-up included, and any frame within the cap clears the gap run, so a scene alternating 1.5 s and 0.5 s frames, or running at 2 fps with a 1.2 s stall every 5 s, is never offered the chart. Fixing it changes ruling Q3's warm-up and window semantics, so it needs Thomas's ruling.
  evidence: `src/shell/chart-offer.ts:110-117` — a delta above `MAX_FRAME_SECONDS` counts a gap and resets the warm-up and the window; the next in-cap delta sets `gaps = 0`, so `SUSTAINED_GAPS` in a row never accrue and the 5 s window never fills between stalls. Found by the follow-up review's edge-case lens over `6582786^..cd61915`.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-6-performance-offers-never-forces.md`
  summary: (D2, medium) `FrameSampler`'s feed from inside `<Canvas>` and `scene-host.tsx`'s resets (the effect run, the `visibilitychange` listener on `document`) are held only by source audits. Rendering inside `<Canvas>` is out of scope and there is no DOM harness. Story 4.8 (P3) closed the subscription half of 4.6's own deferral: the chrome's subscription to the offer is now rendered.
  evidence: `src/render-scene/frame-sampler.tsx:18-23` (`useFrame` → `sampleFrame(delta)`), `src/shell/scene-host.tsx:259-306` (`resetFrameSampling()` on the effect and on `visibilitychange`); the render harness (`scripts/render.ts`) never renders inside `<Canvas>` and has no `document`. The subscription row is `src/shell/corner-chrome.test.ts` (`subscribesToOffer`).
- source_spec: `_bmad-output/implementation-artifacts/spec-4-6-performance-offers-never-forces.md`
  summary: (D3, low) A lost WebGL context stops `useFrame`, so no delta arrives and the offer never latches exactly when it is most needed. The `the chart` link itself is always present, so the chart stays one click away.
  evidence: `src/render-scene/frame-sampler.tsx` samples only frames R3F delivers; nothing listens for `webglcontextlost`. `src/shell/corner-chrome.tsx:117` renders the link in every state.
- source_spec: `_bmad-output/implementation-artifacts/spec-4-5-one-click-movement-between-surfaces.md`
  summary: (D4, medium) The chart's window scroll on Back and Forward is unmanaged. The chart re-renders lazily after a pop, so the browser's `auto` scroll restoration can run before the content exists and leave the visitor at the top. There is no `history.scrollRestoration` decision. (Related to the 4.3 document-scroll deferral above, which concerns saving the position; this one concerns when the browser restores it.)
  evidence: no `scrollRestoration` anywhere under `src/`; `src/shell/fallback-host.tsx` loads the chart through `lazy(() => import('../render-fallback/chart.tsx'))` behind `<Suspense fallback={null}>`, so the document is momentarily short when the pop's restoration runs.

## Deferred from: code review of spec-4-9-deferred-work-register-housekeeping.md (2026-10-20)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-9-deferred-work-register-housekeeping.md`
  summary: Nothing checks that every item in a spec's `deferred:` frontmatter also has an entry here, so a run that ignores the register fact would let the two registers drift apart again unnoticed.
  evidence: the register rule is a persistent fact read by the model (`_bmad/custom/bmad-build-auto.toml`), while the shipped `bmad-build-auto` step-04 defer branch still names only the frontmatter; the 4.9 refile was a one-time manual reconciliation. A lightweight check (a script comparing each spec's `deferred:` summaries against this file's `summary:` lines) would catch it; a generator was ruled out (ruling Q1 (a)).
  location: _bmad/custom/bmad-build-auto.toml, .claude/skills/bmad-build-auto/step-04-review.md
  severity: low

## Deferred from: code review of spec-4-10-fallback-accessibility.md (2026-10-20)

- source_spec: `_bmad-output/implementation-artifacts/spec-4-10-fallback-accessibility.md`
  summary: The script-focused fragment targets (`.chart-section`, `.chart-record`) draw no outline at all, so a keyboard visitor who follows an index link `#id` lands on the record with nothing showing where focus is.
  evidence: Story 4.10 added `tabIndex={-1}` to every fragment target so the landing could focus it, and the spec's Always rule says script-focused containers draw no outline (`:focus { outline: none }`, `chart.css`), so that a pointer visitor never sees a forced ring on a `/chart#<id>` load (AC 3). The targets now also take native focus when an index link is followed by keyboard. Switching to `:focus:not(:focus-visible)` would keep the ring for keyboard users, but Chrome treats a script focus on load with no prior input as focus-visible, which would bring the ring back on the landing. So this needs a UX ruling (an indicator for the record, or `focus({ focusVisible: false })` where supported), not a patch.
  location: src/render-fallback/chart.css (.chart-section:focus, .chart-record:focus), src/render-fallback/chart.tsx
  severity: medium

## Deferred from: code review of spec-5-1-the-colophon-as-a-fourth-lazy-chunk.md (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-the-colophon-as-a-fourth-lazy-chunk.md`
  summary: ~~The default Colophon's effect wiring (`startExhibits` as the effect, its stop the cleanup, the files drawn from the held state) is held only by a source-text audit, because the render harness runs no effects.~~ — **closed 2026-10-28** (Epic 5 retro item 42, `spec-e5-r42-client-render-harness.md`): the harness has a client path (`mount` in `scripts/render.ts`, happy-dom, test-only), and `src/colophon/colophon.test.ts` executes the default — `executed: the default Colophon fetches both files once, and draws them…`, `executed: a visitor who leaves before the files arrive aborts both requests…`, `executed: a missing file is logged once, and no <pre> is drawn…` — and the press (5.5), `executed: pressing solve it again marks the button aria-disabled, then draws the result…`; each driven red once (the stop not returned; the press not wired). `auditEffect` and `auditLiveSolve` stay beside them.
  evidence: (at the time) `scripts/render.ts` renders with `react-dom/static`, which runs no effects, so `colophon.test.ts` audits the effect as regexes (`auditEffect`) while `startExhibits` itself is executed in `exhibits.test.ts`; a semantically equivalent rewrite the regexes do not anticipate could ship a `/colophon` that fetches but never draws, or updates after unmount. The same limitation holds every effect in the codebase (cf. 4.10's executed-tracker approach); closing it needs a client-render path in the harness.
  location: (at the time) src/colophon/colophon.tsx:43-45, src/colophon/colophon.test.ts (auditEffect), scripts/render.ts
  severity: medium

## Deferred from: code review of spec-5-2-the-three-mapping-rules-worked-on-real-entities.md (2026-10-21)

- source_spec: `_bmad-output/implementation-artifacts/spec-5-2-the-three-mapping-rules-worked-on-real-entities.md`
  summary: ~~No executed test shows that a `derivationRows` throw during the Colophon's render is caught by `ColophonBoundary` (root kept, null drawn, one error logged); only the throw escaping `ColophonPage` is executed.~~ — **closed 2026-10-28** (Epic 5 retro item 42, `spec-e5-r42-client-render-harness.md`): `src/shell/colophon-host.test.ts`, `executed: a layout derivationRows cannot read is caught by ColophonBoundary — nothing drawn, the root kept, one error logged, nothing escaping`, mounted through the harness's client path; driven red once with the boundary removed. `auditColophonHost` stays beside it.
  evidence: (at the time) `colophon.test.ts` ("a layout the rows cannot be read from fails the render") asserts only that the harness render rejects naming the field; `colophon-host.test.ts` renders the host without exhibits, so it never reaches `derivationRows`, and `auditColophonHost` holds the boundary by regex. The harness (`scripts/render.ts`, `prerenderToNodeStream`) runs no client error boundaries; closing it needs the same client-render path as the 5.1 effect-wiring deferral above. The build gate rejects a malformed artifact, so the path is unreachable in a shipped build today.
  location: (at the time) src/colophon/colophon.tsx (Derivations), src/shell/colophon-host.tsx:30-44, scripts/render.ts
  severity: medium
- source_spec: `_bmad-output/implementation-artifacts/spec-5-5-the-live-re-solve-honestly-framed.md`
  summary: ~~The press (`solve it again`) is held only by a source-text audit (`auditLiveSolve`); no test clicks the rendered button and sees the run in flight and its result drawn.~~ — **closed 2026-10-28** (Epic 5 retro item 42, `spec-e5-r42-client-render-harness.md`; recorded here at its closing, it had no entry of its own): `src/colophon/colophon.test.ts`, `executed: pressing solve it again marks the button aria-disabled, then draws the result, named, solved by the real solver` — `aria-disabled` recorded going `false` → `true` → `false`, the result named `layout, solved in this browser`; driven red once with the press not wired and once with `aria-disabled` not set. `auditLiveSolve` stays beside it.
  severity: medium
- source_spec: `_bmad-output/implementation-artifacts/spec-6-3-the-contact-route.md`
  summary: ~~The copy button's label is held only by a source-text audit (`auditBinding`); no test clicks the rendered button and reads `copied` / `not copied`.~~ — **closed 2026-10-28** (Epic 5 retro item 42, `spec-e5-r42-client-render-harness.md`; recorded here at its closing, it had no entry of its own): `src/shell/contact-route.test.ts`, `executed: a click reads copied under a clipboard that takes the address, not copied under one that refuses it, one without writeText, or none at all — nothing logged`; driven red once with the setter not handed to the tracker. `auditBinding` stays beside it.
  severity: medium

## Deferred from: code review of spec-6-2-preview-drift-guard.md (2026-10-21)

- source_spec: spec-6-2-preview-drift-guard.md
  summary: ~~src/derive/README.md still says the gate lives in src/ because "a scripts/ directory would escape typecheck entirely", but tsconfig.json now includes scripts/.~~ — **closed 2026-10-23** (Epic 6 retro action item 5): the sentence is removed from `src/derive/README.md`, and the same claim from `src/derive/index.ts`'s header.
  evidence: Pre-existing at HEAD (53e5fb5); tsconfig.json include is ["src", "scripts", "vite.config.ts"] and `npm run typecheck` checks scripts/preview-drift.ts. Surfaced by the 6.2 blind-hunter review, not caused by it.
  location: src/derive/README.md:169
  severity: low

## Deferred from: spec-6-3-the-contact-route.md (2026-10-22)

- source_spec: spec-6-3-the-contact-route.md
  summary: ~~The contact route ships with the placeholder address `address@example.invalid`; Thomas must supply the real address before the 6.5 launch pass.~~ — **closed 2026-10-22**: Thomas supplied `t.navarro9@laposte.net`; swapped at every listed place, and the `todo` came off `the real address is supplied`, which now runs as a normal assertion.
  evidence: Ruling Q1 (deferred). The reserved `.invalid` TLD cannot deliver, so a premature launch dead-links visibly rather than mailing a stranger. `src/shell/contact.test.ts` carries `test('the real address is supplied', { todo: 'Thomas to supply before 6.5' }, …)`, reported pending in every `npm test` (it also checks the real address has a plain shape, `/^[^@\s]+@[^@\s]+\.[^@\s.]+$/`). Swapping it in touches every place the placeholder literal is written: (1) `CONTACT.address` in `src/shell/contact.ts` (the literal, and the header doc's sentence naming the placeholder); (2) the matching `VISIBLE_COPY` row in `src/identity-audit.test.ts`; (3) the placeholder literals in `src/shell/contact.test.ts` — the copy-literal test's `deepEqual` and its source regex, and the two `board.written` assertions — and its header doc; (4) the placeholder named in EXPERIENCE.md §7.5 ("The address is deferred"), which then records the real address as ruled; (5) the `contact.ts` row of `src/shell/README.md`; (6) EXPERIENCE.md's E-A8 decision-log row and `epic-6-context.md`'s Requirements bullet, which name the placeholder too. Once swapped, the `todo` option comes off the test so it runs as a normal assertion.
  location: src/shell/contact.ts (CONTACT.address), src/identity-audit.test.ts (VISIBLE_COPY), src/shell/contact.test.ts (placeholder literals, the todo), _bmad-output/planning-artifacts/ux-designs/ux-cosmos-portfolio-2026-09-01/EXPERIENCE.md §7.5, src/shell/README.md
  severity: high (launch blocker for 6.5)

## Deferred from: spec-6-4-first-paint-verified-on-target-hardware.md (2026-10-23)

- source_spec: spec-6-4-first-paint-verified-on-target-hardware.md
  summary: First Paint has not been measured on the target hardware. Protocol P1 in `first-paint-6-4.md` must be run by a human on NFR-4's profile (a three-year-old laptop with integrated graphics at 1080p, never the dev machine or Apple silicon), three runs filled in its P1 runs table (display, GPU backend, connection, `startTime`, the step-6 count before and after `/chart` → Back) and the median recorded against the carried 2.5 s figure, before the 6.5 launch pass.
  evidence: The record's row 2 Result and its P1 runs table are empty; no value, connection speed or machine was invented. `src/first-paint.test.ts` carries `test('First Paint is measured on the target hardware', { todo: 'Thomas, before launch' } (relabelled 2026-10-28 from 'Thomas, before 6.5', 6.5 being done), …)`, reported pending on every `npm test` until the runs table holds three filled runs and the row holds a measured value in seconds other than the carried `2.5 s`. A miss over 2.5 s is a decision point for Thomas, not a failure (the number is not ratified).
  location: _bmad-output/implementation-artifacts/first-paint-6-4.md (row 2, P1), src/first-paint.test.ts (the todo)
  severity: high (owed before 6.5)
- source_spec: spec-6-4-first-paint-verified-on-target-hardware.md
  summary: The NFR-1a viewer run (an unprompted viewer of the first fifteen seconds registers a real, organised, deliberately designed work history) has not been run. It is identity-audit-3-9.md's protocol P3, to be run against the built site, at least three viewers.
  evidence: `first-paint-6-4.md` row 7 points at 3.9's P3 and leaves the Result empty; 3.9's P3 Result is also still empty. No viewer result was invented.
  location: _bmad-output/implementation-artifacts/first-paint-6-4.md (row 7), _bmad-output/implementation-artifacts/identity-audit-3-9.md (P3)
  severity: high (owed before 6.5)
  resolution: waived 2026-10-30 by Thomas's ruling, not run (`launch-readiness-6-5.md`, "Ruling: launch without the reader runs"; checklist item 5 closed).

## Deferred from: spec-6-5-launch-readiness-pass.md (2026-10-23)

- source_spec: spec-6-5-launch-readiness-pass.md
  summary: The three human runs of the launch-readiness pass are owed before launch: L1 (the M2 gate on the scene, at least three technical readers who have never seen the site), L2 (the same gate on `/chart` alone, with readers who did not take L1) and L3 (a deployment to a static host, with one rollback rehearsed by redeploying the previous commit). The full list of what is still open before the CV links to the site — these three, 6.4's P1, NFR-1a, the absolute `og:` URLs, the favicon and the stale-chunk 404 — is the record's **Pre-launch checklist**; it is not copied here.
  evidence: The record's rows 1–3 Results and its `### M2 runs — scene`, `### M2 runs — Fallback` and `### Deployment` tables are empty; no reader, verdict, URL or commit was invented, and nothing was deployed. `src/launch-readiness.test.ts` carries `the M2 gate passes on the scene`, `the M2 gate passes on the Fallback alone` and `the site is deployed to a static host and rolled back once` as `{ todo: 'Thomas, before launch' }`. node:test reports a todo as todo whether its body passes or fails, and a todo never fails `npm test`: it keeps each run visible, it does not enforce it. Once a table is filled and its todo test's body passes, remove the `{ todo }` option so the test runs as a normal assertion (as 6.3's `the real address is supplied` was promoted).
  location: _bmad-output/implementation-artifacts/launch-readiness-6-5.md (rows 1–3, L1–L3, the run tables, the Pre-launch checklist), src/launch-readiness.test.ts (the todos)
  severity: high (owed before launch)
  resolution: L3 passed 2026-10-29; L1 and L2 waived 2026-10-30 by Thomas's ruling, not run (`launch-readiness-6-5.md`, "Ruling: launch without the reader runs"), their todos replaced by `the M2 gate passes …, or is waived beside the ruling`. Every checklist item is closed.

## Deferred from: code review of spec-e5-r38-colophon-corner-chrome.md (2026-10-23)

- source_spec: `_bmad-output/implementation-artifacts/spec-e5-r38-colophon-corner-chrome.md`
  summary: When the colophon chunk fails to load (e.g. a stale hashed chunk after a redeploy), `ColophonHost`'s boundary renders `null`, so `/colophon` again has no route out but Back; the route line lives inside the lazy chunk.
  evidence: `src/shell/colophon-host.tsx` boundary `this.state.failed ? null : this.props.children`; the same holds for `FallbackHost` and the chart. Pre-existing pattern, not caused by this change; tied to pre-launch checklist item 8 (the stale-chunk 404) in `launch-readiness-6-5.md`. A fix would draw the route line from the host on failure.
  location: src/shell/colophon-host.tsx, src/shell/fallback-host.tsx
  severity: low

## Deferred from: code review of spec-5-1-the-colophon-as-a-fourth-lazy-chunk.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-the-colophon-as-a-fourth-lazy-chunk.md`
  summary: The colophon-chunk assertion filters out every `node_modules/` id, so "the colophon chunk holds only `src/colophon/` modules" is held for `src/` modules alone; package code bundled into the chunk passes unnoticed (react-dom is still banned by `lazySurface`).
  evidence: `scripts/bundle-assertion.test.ts` `exhibitFailures` filter `!id.startsWith('src/colophon/') && !/\/node_modules\//.test(...)`. A fix bans `node_modules` ids from the chunk or names an allow-list, checked against a fresh build.
  location: scripts/bundle-assertion.test.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-5-1-the-colophon-as-a-fourth-lazy-chunk.md`
  summary: `/career.json` and `/layout.generated.json` are published at fixed, unhashed names, so after a redeploy a host or CDN cache can serve the previous files beside the new hashed bundle; the host's cache and `Content-Type` for both paths are recorded nowhere.
  evidence: `scripts/exhibits.ts` `emitFile({ fileName: exhibit.path.slice(1), … })`; the dev handler sets `application/json`, the host's answer is unchecked. Belongs with pre-launch checklist item 8 (the stale-chunk 404) and L3 in `launch-readiness-6-5.md`.
  location: scripts/exhibits.ts
  severity: low

## Deferred from: code review of spec-5-5-the-live-re-solve-honestly-framed.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-5-5-the-live-re-solve-honestly-framed.md`
  summary: The bundle assertion's `rendererCarries` follows dynamic imports only from chunks holding a `src/render-*` module; a shared chunk a renderer imports statically that itself dynamically imports the solver (or data) would pass.
  evidence: `scripts/bundle-assertion.test.ts` `rendererCarries`; the mutation rows cover the renderer's own edges only. No such shared chunk exists today. A fix follows dynamic edges from every chunk a renderer reaches statically, exempting the mount's Colophon edge by name.
  location: scripts/bundle-assertion.test.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-5-5-the-live-re-solve-honestly-framed.md`
  summary: `solveLive` runs `solveArtifact` synchronously on the main thread; on a slow device the page freezes for the solve and the running state may not paint first. Nothing measures or bounds the duration.
  evidence: `src/derive/live.ts` → `src/derive/pipeline.ts` `solveArtifact`. Options: measure it on the target laptop alongside 6.4's P1, yield a frame before the solve, or move it to a Worker.
  location: src/derive/live.ts
  severity: low

## Deferred from: code review of spec-6-2-preview-drift-guard.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-6-2-preview-drift-guard.md`
  summary: The drift guard's `'git failed'` fallback — `status` or `log` failing after `rev-parse` succeeds, or a git timeout — has no test; only `not a git work tree` and `git unavailable` are reached.
  evidence: `scripts/preview-drift.ts` `gitTimes` / `runGit` (`failure: 'other'`); the `git` seam takes an executable name, and a fake git on Windows would be a `.cmd` that `execFileSync` refuses without a shell. A fix injects the git runner itself, or a node-script fake run through `process.execPath`.
  location: scripts/preview-drift.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-6-2-preview-drift-guard.md`
  summary: Any non-zero exit of `git rev-parse --is-inside-work-tree` is reported as `not a git work tree`, including git refusing a real repository (`safe.directory` / dubious ownership, plausible in CI containers and on another user's drive) or a corrupt one; the fallback note then misstates its basis.
  evidence: `scripts/preview-drift.ts` `runGit` (stderr `'ignore'`) maps every non-zero exit to `'exited'`, and `gitTimes` maps that to `not a git work tree`. A fix reads stderr and keeps that label only for `not a git repository`, else `git failed`.
  location: scripts/preview-drift.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-6-2-preview-drift-guard.md`
  summary: On a shallow clone (CI's `actions/checkout`) the guard cannot compare history yet prints the plain pass line, so a quiet CI log reads as a clean preview; the blind spot is documented only in the header and README.
  evidence: `scripts/preview-drift.ts` header "Known blind spots"; `git rev-parse --is-shallow-repository` would let the output name it, as the other fallbacks do.
  location: scripts/preview-drift.ts
  severity: low

## Deferred from: code review of spec-6-3-the-contact-route.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-6-3-the-contact-route.md`
  summary: The copy button's only feedback is its own label changing (`copied` / `not copied`) while focused; whether screen readers re-announce a focused element's name change is asserted in a comment and checked nowhere. Several reader/browser pairs do not, and a mouse click in Safari does not focus the button.
  evidence: `src/shell/contact-route.tsx` header ("a screen reader hears the new name on the focused button"); no live region by ruling. A manual protocol (NVDA, VoiceOver, JAWS) in the pre-launch checklist would record it.
  location: src/shell/contact-route.tsx
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-6-3-the-contact-route.md`
  summary: The identity audit's `VISIBLE_COPY` admits `copy`, `copied` and `not copied` everywhere under `src/`, not only through `CONTACT` in `contact-route.tsx`, so another surface could draw them unflagged.
  evidence: `src/identity-audit.test.ts` `VISIBLE_COPY`; the closed allowlist is not scoped per file.
  location: src/identity-audit.test.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-6-3-the-contact-route.md`
  summary: The render-fallback purity scan's `PERMITTED_SPECIFIER` admits `../shell/contact-route.tsx` for the whole directory, so the pure `chart-model.ts` could import the React component without failing.
  evidence: `src/render-fallback/chart-model.test.ts` `PERMITTED_SPECIFIER`; the spec admitted it for `chart.tsx`'s sake.
  location: src/render-fallback/chart-model.test.ts
  severity: low

## Deferred from: code review of spec-6-4-first-paint-verified-on-target-hardware.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-6-4-first-paint-verified-on-target-hardware.md`
  summary: The mount audit says `<FirstFrameMark />` is an unconditional direct child of the Canvas but does not reject a wrapping element (`<Suspense fallback={null}>`, `<group>`), which could delay or condition the mark.
  evidence: `src/render-scene/scene-model.test.ts` mount audit; no mutation row wraps the mark.
  location: src/render-scene/scene-model.test.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-6-4-first-paint-verified-on-target-hardware.md`
  summary: "The site collects nothing" scans shipped source (`src/`, `index.html`), not the built output; a bundled dependency's request or default CDN URL, or a file in `public/`, would ship unscanned.
  evidence: `src/first-paint.test.ts` `shippedSources`. A scan of `dist/` after `npm run build` would close it.
  location: src/first-paint.test.ts
  severity: low
- source_spec: `_bmad-output/implementation-artifacts/spec-6-4-first-paint-verified-on-target-hardware.md`
  summary: Protocol P1 does not require a foreground-tab load; in a background tab requestAnimationFrame is paused and the first-frame mark arrives arbitrarily late.
  evidence: `first-paint-6-4.md` protocol P1; add the step before the run is made.
  location: _bmad-output/implementation-artifacts/first-paint-6-4.md
  severity: low

## Deferred from: code review of spec-6-5-launch-readiness-pass.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-6-5-launch-readiness-pass.md`
  summary: Every `git ls-files` failure, not only git being absent, turns the server-and-secret-path audit into a skip, so a broken git call in CI drops the check silently.
  evidence: `src/launch-readiness.test.ts` `tracked` and the 3b test's runtime `skip`.
  location: src/launch-readiness.test.ts
  severity: low

## Deferred from: spec-e5-r42-client-render-harness.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-e5-r42-client-render-harness.md`
  summary: `happy-dom@20.14.6`, the test-only DOM of the render harness's client path, carries a high-severity advisory (GHSA-834v-8h66-3h79, an incomplete fix for CVE-2026-33943: an unsanitized import alias can run code on the host); accepted by Thomas (2026-10-28) as test-only, with the move to 21.x owed once it is two weeks old.
  evidence: `npm audit` flags it; `npm audit --omit=dev` finds 0 vulnerabilities and no `dist/` chunk holds happy-dom; `scripts/render.ts` disables JavaScript evaluation and JS/CSS file loading in its window and renders only the repo's own components. The fix is `21.0.4` (2026-10-20), a major bump; re-pin after 2026-11-03 and rerun `npm test`.
  location: package.json
  severity: medium

## Deferred from: code review of spec-2-10-escape-precedence-and-reduced-motion.md (2026-10-28)

- source_spec: `_bmad-output/implementation-artifacts/spec-2-10-escape-precedence-and-reduced-motion.md`
  summary: The reduced-motion writer's guards (a throwing or `null` `matchMedia`, the legacy `addListener` fallback, the initial read before `createRoot`) are held only by `auditPreferenceWriter`, a text audit of `mount.tsx`; nothing executes `writeReducedMotion`, which is private to a module `node --test` cannot load (it imports `App` and its CSS).
  evidence: `src/shell/rail-input.test.ts` `auditPreferenceWriter` reads `MOUNT_TSX` as text. Moving the writer into a pure `.ts` module taking `window` (as `detect.ts` takes `browserEnv()`) would let it run under fake `matchMedia` objects.
  location: src/shell/mount.tsx
  severity: low

## Deferred from: code review of spec-github-pages-deploy.md (2026-10-29)

- **The entry's base strip is held by a source-text audit alone.** `src/shell/entry.ts` hands the mount `resolveRoute(appPath(location.pathname))`; `detect.test.ts`'s entry audit pins the line by regex, with a mutation row, and `appPath`, `resolveRoute` and `browserHistory().pathname()` are executed on their own, but nothing executes the entry and observes the route it hands the mount at `/cosmos-portfolio/chart`. An executed check (the render harness's `mount` path, or the entry loaded with a stubbed `location` and a recording `./mount.tsx`) would close it. L3 step 3's direct loads cover it by hand.
- **A direct load of `/cosmos-portfolio/chart/index.html` resolves home.** It is a real file Pages serves, but `appPath` gives `/chart/index.html`, which `resolveRoute` reads as unknown, so the router canonicalizes to the base. No link writes that URL.
- **A stale chunk after a redeploy has no recovery.** It is now an honest 404, but a visitor holding the old page still gets a failed lazy import, logged, with the ground alone (the entry never retries, by decision). Pre-existing.

## Deferred from: code review of spec-7-1-the-depth-spike.md (2026-11-04)

- source_spec: spec-7-1-the-depth-spike.md
  summary: 7.6 needs to look at orbits and the Rail where they cross a fill, because flicker there was not measured.
  evidence: The ruling hid those lines from the comparator that decides a pass; they run through a Planet's centre, and lostAsWritten changes with the bias (depth-spike-7-1.md, Not shown).
  status: Measured in 7.6, on this machine only, with no verdict, and still open (realism-fills-7-6.md). No threshold says how many flipping pixels are acceptable, and the Rail figure is not separated from the true crossing point.
- source_spec: spec-7-1-the-depth-spike.md
  summary: The bias's depth margin has no check, so a re-solve could break it silently.
  evidence: At 1e-6 the gap reaches 10 units near distance 1,409, against 893 today, and closer Bodies shrink the 10; neither npm run gate nor the tests look at it. Candidate owners: 7.6 or 7.10.
  status: Passed on to 7.10 by 7.6, whose scope adds no gate check. Still open.
- source_spec: spec-7-1-the-depth-spike.md
  summary: No story owns repeating the depth spike on a target-profile laptop, or says what happens if it disagrees.
  evidence: The result is from an RTX 4080 SUPER only; the record and memlog state it does not show the bias holds on integrated graphics, and spikes/depth-bias/README.md gives the rerun, which is only valid with both controls. Phones and tile-based GPUs, other browsers and backends, and depth buffers below 24 bits are likewise untested and unowned; no story in epics.md names this work. 7.6's recheck ran on the same machine, so this stays open and unowned.
- source_spec: spec-7-1-the-depth-spike.md
  summary: 7.6 should recheck its own marks against real fills in the focused and subject states, and with its final FILL_RADIUS_RATIO.
  ruling: On 2026-11-05 Thomas accepted that the own-marks test cannot fail at any Focus pose on 390×844 or at focus-deep on 1920×1080, and attributed no pixel to a Ring or Moon, with this recheck covering it. So it must include a Ring and a Moon at their closest, at both viewports.
  evidence: The spike draws resting strokes at every pose, and at focus-deep no outline overlaps a 0.96 fill, so a larger ratio or a heavier stroke puts marks at risk that the spike never tested. 7.6 must also keep the fill flattened to the Billboard's plane, because 1e-6 was measured only on that fill, and should check show-through on the Rail under real camera motion and the glow sprite's depth test.
  resolution: Done in 7.6 for fills, with FILL_RADIUS_RATIO 0.995: 0 lost at both viewports, each pose with a control (realism-fills-7-6.md). A Ring never reaches its own fill at any pose sampled, and a Moon only with the Planet a few pixels across. The Rail offered no show-through with a testable pixel, since no Star has a fill yet, so 7.7 inherits that check, and the glow's depth test.
  status: 7.7 measured both. The glow's depth test rejects 0 / 7 pixels across 16 whole frames, the 7 untraced, and an audit holds it on. Show-through on the Rail had 412 testable pixels at 1920×1080 with 0 showing, and 0 testable at 390×844, which stays open (realism-glow-7-7.md).

## Deferred from: code review of spec-7-2-the-realism-tokens-and-the-draw-order.md (2026-11-04)

- source_spec: spec-7-2-the-realism-tokens-and-the-draw-order.md
  summary: The achromatic audits inspect only -dark keys, so a hued bare (light) token under any name passes.
  evidence: auditAchromatic and auditCast filter on the -dark suffix, as they did before this story. Bare stroke-dust and ink-faint (#BCB6A8) are about chroma 0.0206, above the 0.02 threshold, so holding bare keys to it would fail real light values and needs its own ruling. The AC reads "a hued token under any other name"; its mutation rows are all -dark.
  location: src/identity-audit.test.ts:88
  severity: low
  resolution: Thomas ruled on 2026-11-05 that AC3 covers -dark keys, as bare values are unused placeholders in a dark-only scene. AC3 and epics.md were reworded.

## Deferred from: code review of spec-7-3-the-map-library.md (2026-11-04)

- source_spec: spec-7-3-the-map-library.md
  summary: NASA's media guidelines summarise the permission behind the Moon and Jupiter entries as non-commercial use, and those entries' recorded licence wording leaves that out.
  evidence: https://www.nasa.gov/nasa-brand-center/images-and-media/ permits texture maps on Internet and personal Web pages for educational or informational purposes, summarises this as for non-commercial use, has separate commercial-use rules, and asks that NASA be acknowledged. AD-21's admission test (NASA or USGS, no third-party copyright, a recorded credit) is met, so nothing here failed it, but whether a personal portfolio counts as educational or informational is Thomas's ruling. src/derive/README.md states the full wording; the licence screen refuses non-commercial wording, so recording the summary line in the entries would refuse them. Settle before Epic 8's credits and the merge.
  location: src/derive/map-library.ts:31
  severity: medium
  resolution: Thomas ruled on 2026-11-04 that this personal portfolio counts as informational use, so the Moon and Jupiter entries stand. The credits must still acknowledge NASA. Jupiter's credit naming the Space Science Institute was not part of this ruling.

## Deferred from: code review of spec-7-2-the-realism-tokens-and-the-draw-order.md (2026-11-05)

- source_spec: spec-7-2-the-realism-tokens-and-the-draw-order.md
  summary: 7.7 should settle how a Star's glow and a farther Planet's fill overlap, because drawing the glow first lets that fill paint over a nearer Star's glow.
  evidence: GLOW_RENDER_ORDER is 1.25, before FILL 1.5 and BODY 2, and the glow writes no depth. A fill or outline farther than the Star therefore passes its depth test and draws over the glow. At 1.25 only Dust has drawn in the transparent pass, and Dust writes no depth, so the glow's depth test has nothing to reject unless the opaque list wrote some. Nothing draws a glow yet, so this cannot be seen today.
  resolution: Settled in 7.7: the draw order stands by AD-19, so a farther fill paints over a nearer Star's glow. Measured at 0 pixels at every stop and Focus, and 842 / 0 on the Rail, at worst 549 at rail(p=2.8333). The look is for Thomas's judgement in Epic 8, with the screenshot beside realism-glow-7-7.md; reversing the order needs a ruling.
  location: src/render-scene/scene-model.ts:380
  severity: medium

## Deferred from: code review of spec-7-3-the-map-library.md (2026-11-05)

- source_spec: spec-7-3-the-map-library.md
  summary: Thomas settles in 8.2, before the credits ship, whether Jupiter's credit naming the Space Science Institute stands.
  evidence: AD-21 admits a map only if its page shows no third-party copyright. Jupiter's credit is 'NASA/JPL/Space Science Institute', and the 2026-11-04 ruling on NASA's guidelines left this out, closing the only deferred entry that mentioned it.
  location: src/derive/map-library.ts:67
  severity: medium

## Deferred from: code review of spec-7-4-a-planet-s-appearance-in-the-artifact.md (2026-11-05)

- source_spec: spec-7-4-a-planet-s-appearance-in-the-artifact.md
  summary: The Colophon's "only career.json is authored" and the artifact banner's "from src/data/career.json" no longer say all of it, since the layout now carries map and meanLuminance from map-library.ts.
  evidence: src/colophon/absences.ts:35 and BANNER in src/derive/artifact.ts. Changing the banner now would move artifact bytes beyond appearance and the version. AD-21 and AR-M3-14 leave the Colophon's wording to Thomas's ruling in the story adding the statement and credits, so settle the banner with it, before the merge.
  location: src/colophon/absences.ts:35
  severity: medium
- source_spec: spec-7-4-a-planet-s-appearance-in-the-artifact.md
  summary: Jupiter is worn by no Planet (moon 5, io 2, mars 1, jupiter 0), yet jupiter.webp ships, counts against the budget and needs a credit.
  evidence: generated/layout.generated.json. This is correct rendezvous output, and AD-21 forbids a per-Body override, so the levers are the library or the salt. For Thomas's on-screen judgement in Epic 8.
  location: generated/layout.generated.json
  severity: low

## Deferred from: code review of spec-7-5-realism-s-owner-and-failing-silently.md (2026-11-05)

- source_spec: spec-7-5-realism-s-owner-and-failing-silently.md
  summary: `uploaded` stays true when the WebGL context is lost and restored under the same Canvas, so textures would be gone with the status saying otherwise.
  evidence: AD-25 resets `uploaded` only with a new Canvas, and nothing uploads until 7.6, so nothing can go wrong yet. 7.6 owns the upload, and should settle whether a context restore resets the flag or fails the document.
  resolution: Settled in 7.6: it does neither, and three re-uploads from the kept images on its next draw. Confirmed in Chrome, 0 pixels differing after a restore with no request (realism-fills-7-6.md). Revisited and closed by 7.8, which leaves it so: the explicit warm-up (initTexture, compileAsync) is a new Canvas's, and a restore under one Canvas is three's own re-upload and re-compile on its next draw, with no request and no fade, `uploaded` staying true. Written in realism-status.ts's header and in realism-arrival-7-8.md, Lost context.
  location: src/render-scene/realism-status.ts
  severity: medium
- source_spec: spec-7-5-realism-s-owner-and-failing-silently.md
  summary: `scripts/bundle-assertion.ts` still calls 3,033 the entry's figure of record, while the entry measured 3,271 at this story's baseline and 3,278 now.
  evidence: The figure was already out of date at 007106e; 7 of the bytes are this story's, one export binding for `BASE`. The budget of 4,000 still holds.
  location: scripts/bundle-assertion.ts:54
  severity: low

## Deferred from: code review of spec-7-6-planets-lit-by-their-own-star.md (2026-11-05)

- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: Show-through under real Rail motion has no evidence, because no Rail frame overlaps a farther Body's marks on a testable pixel while only Planets have fills. 7.7 should measure it once Stars draw.
  evidence: realism-fills-7-6.md, 0 testable pixels at both viewports; the 7,400 and 3,264 pixels recorded come from a staged pose.
  resolution: In part, by 7.7: with Star fills, 412 testable pixels at 1920×1080, 0 showing through, against a control of 412. At 390×844 there were still 0 testable pixels, so that viewport passes on, tracked by one entry only: "Show-through under Rail motion is untested at 390×844", under spec-7-7 below. Rail flicker reads 1,819 / 2,184 against a control of 2,755 / 2,459, not separated from the true crossing, with no threshold and no verdict; held on a Star it reads 0 to 4 against about 100 / 55 (realism-glow-7-7.md).
  location: spikes/realism-fills/harness.ts
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: The context-loss AC's "no console line" is not met as written, since three logs its own Context Lost and Context Restored lines; Thomas decides whether the AC means the site's code.
  evidence: realism-fills-7-6.md, Context loss. The lines appear with or without realism. Leaving after a restore also logs WebGL delete warnings, in the baseline too.
  location: src/render-scene/realism/fill-layer.ts
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: A fill's tilt is about world x, while src/derive/appearance.ts documents it as about the Billboard's horizontal, and they differ with the camera's heading. The spec's Design Notes put the map through a world-space normal, which the implementation follows; settle the wording, or the axis, at Thomas's on-screen judgement in Epic 8.
  evidence: mapFromWorld in src/render-scene/realism/fill-model.ts; src/derive/appearance.ts:18.
  location: src/render-scene/realism/fill-model.ts
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: A shader failing to compile, or a map failing to upload, happens inside three's render and does not reach the owner, so it would not reach markFailed. Three would log a compile failure, so it would not be silent either. No shader here fails on the tested GPU, and an integrated part was not run. 7.8's compileAsync and initTexture own this.
  evidence: three reports program errors through its own console.error during render, after the owner's frame has returned. Spec: any failure in building ends in markFailed, nothing logged.
  resolution: Closed by 7.8 for the compile and for a synchronous upload throw: the layer's warm-up calls initTexture per texture and compileAsync over its detached group, then reads each program's LINK_STATUS from the context, before anything is attached, so three's logging first-use check never runs on a program that failed; a program not linked rejects warm, which ends in markFailed with nothing logged (arrival-model.test.ts, over a fake renderer: "under the real owner, a program that did not link ends in markFailed, with nothing attached and nothing logged"). Not closed: a GPU upload that fails without throwing (a WebGL error, not an exception) is not read, and no real GPU was made to fail; an integrated part was still not run.
  location: src/render-scene/realism/fill-layer.ts
  severity: medium
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: The record's Focus frame holds no Mote over the disc, so what a Mote crossing a fill does, now that fills write depth, is unmeasured. Worth a look at full motion in 7.9's check or Epic 8.
  evidence: realism-fills-7-6.md, Focus with Motes. 0 pixels differ from the baseline outside the disc, at one held clock.
  resolution: Passed on by 7.9 in part. No Mote label met a realism pixel at any measured Focus at either viewport (realism-labels-7-9.md); Mote dots crossing a fill in motion were not separated.
  location: src/render-scene/mote-field.tsx
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: The fill's seam and pole handling are unmeasured on screen.
  evidence: realism-fills-7-6.md, The ceiling. Source audits hold the text only.
  location: src/render-scene/realism/fill-shader.ts
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: Every Planet reads as a half-disc at every stop and Focus, since the light's in-plane share is 0.995 or 1 at all of them. For Thomas's on-screen judgement in Epic 8.
  evidence: realism-fills-7-6.md, Lit by its own Star.
  location: src/render-scene/realism/fill-model.ts
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: All compiles and uploads land on one frame, inside frame-time sampling, until 7.8 adds the resets.
  evidence: resetFrameSampling is 7.8's by AD-22, and no framerate was measured. The branch does not merge before Epic 8.
  resolution: Closed by 7.8 in the model: the owner resets sampling when upload begins and when the first visible frame begins, through a port realism-mount.tsx binds to resetFrameSampling. Driven through the real sampleFrame and resetFrameSampling, a 0.8 s frame and ten 0.1 s frames after the upload reset on a 30 fps machine do not latch the offer and, without the resets, do; 20 fps sustained still latches (realism-status.test.ts). Passed on: no framerate was measured on any machine, so whether real uploads stay inside the 2 s warm-up on the target profile is Epic 8's framerate record.
  location: src/render-scene/realism-mount.tsx
  severity: low
- source_spec: spec-7-6-planets-lit-by-their-own-star.md
  summary: Firefox and Safari have not run the fills, and no story owns that run; a browser ignoring imageOrientation 'flipY' would turn every map upside down with nothing to detect it.
  evidence: Every browser check ran in Chrome on the dev machine. No epic story names another browser.
  location: src/render-scene/realism/decode-maps.ts
  severity: low

## Deferred from: implementation of spec-7-7-stars-that-glow.md (2026-11-05)

- source_spec: spec-7-7-stars-that-glow.md
  summary: A trusted click on a Planet behind a Star's fill flies to that Client rather than entering Focus, in this build and in the baseline; Thomas decides whether the AC means this case.
  evidence: The Star's M2 hit sphere is nearer and takes the click, and a fill has no handler. A Planet in a Star's glow does enter Focus. The Rail scan found no Planet in front of a Star's fill. Changing it means changing hit spheres, which the story forbids (realism-glow-7-7.md, The click).
  location: src/render-scene/body-field.tsx
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: At rest a Star's stroke-rest outline and core dot read as a dark ring and a dark spot on a fill near the ceiling. For Thomas's on-screen judgement in Epic 8, and 7.9 may lower the value.
  evidence: realism-glow-7-7-overlap-worst.png. The tokens and body-field.tsx stay, by the spec's Design Notes.
  resolution: Passed on by 7.9 unchanged. Its labels are held by the affordance's plate (Thomas's ruling), so no Star value was lowered and the dark ring is as 7.7 left it, still for Epic 8's look (realism-labels-7-9.md, Deferred entries).
  location: src/render-scene/realism/star-model.ts
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: In production the rise was read frame by frame at one stop change only, where the rising Star is confounded by the camera's move; the second Canvas's first frame, and so the seed with no ramp, was not captured.
  evidence: realism-glow-7-7.md, The mount's wiring and Remount. The model and layer tests hold the seed and the step.
  location: spikes/realism-fills/harness.ts
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: Harness and click scan restate RISE_SECONDS, RISE_MAX_FRAME_SECONDS and GLOW_RADIUS_RATIO, because the reach audit admits that directory the facade alone, so changing those constants will not move what they state.
  evidence: spikes/realism-fills/harness.ts and screen-positions.ts. The rise run's frame count would show a disagreement; the click scan would not.
  location: spikes/realism-fills/harness.ts
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: Show-through under Rail motion is untested at 390×844: no overlap there had a testable pixel, even with Star fills. This is the one open entry for it; the 7.6 entry's resolution points here.
  evidence: realism-glow-7-7.md, Flicker: 0 testable pixels at 390×844 against 412 at 1920×1080. Owner: 7.10, or the target-profile run if 7.10 adds no gate check.
  location: spikes/realism-fills/harness.ts
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: Flicker where a line crosses a fill on the Rail has no verdict and no threshold.
  evidence: realism-glow-7-7.md, Flicker: 1,819 / 2,184 pixels flip against a control of 2,755 / 2,459, not separated from the true crossing moving with the camera. Held on a Star it reads 0 to 4 against about 100 / 55.
  location: spikes/realism-fills/harness.ts
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: The Star edge check has no Focus row at 390×844, since no Star's centre is in frame at any Focus pose there.
  evidence: realism-glow-7-7.md, The edge: the cell is empty, not passing.
  location: spikes/realism-fills/harness.ts
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: Three anomalies were left untraced: one of the overdriven-glow ceiling controls did not catch, at one pose with a glow on screen at 1920×1080 (and one risen control likewise); the glow depth test rejected 7 pixels at keyframe 0 at 390×844; and a first draw after a camera move differed from the next by one level at 3 pixels.
  evidence: realism-glow-7-7.md, The ceilings, The glow and its depth test.
  location: spikes/realism-fills/harness.ts
  severity: low

## Deferred from: code review of spec-7-7-stars-that-glow.md (2026-11-06)

- source_spec: spec-7-7-stars-that-glow.md
  summary: A Star that stops being the subject stays above stroke-active's luminance for the length of its fall, 0.35 s at full motion and 0.083 s under reduced motion, because the fill's ceiling follows the rise. The implementation reads the intent's "at rest" as settled, since the intent also forbids a cut. Thomas decides whether that reading stands.
  evidence: STAR_FILL_FRAGMENT_SHADER's limit is mix(REST_CEILING, SUBJECT_CEILING, uRise); realism-glow-7-7.md, The ceilings, says "at rest" means settled. Any other reading needs either a cut or a fall that never passes the rest ceiling, which a rise from 0.7 to 0.36 cannot do.
  location: src/render-scene/realism/star-shader.ts
  severity: medium
- source_spec: spec-7-7-stars-that-glow.md
  summary: Three rest glows summed on encoded values decode above the rest ceiling by arithmetic, and nothing in the code limits how many glows overlap. The ceiling holds only at the sampled poses of the committed layout (at most two glows overlapped there, 0.4536 against 0.47119), so a re-solved layout or an unsampled pose can break it. Candidate fixes are a lower GLOW_REST_PEAK, for Thomas's look in Epic 8, or a layout check in scripts/ that counts on-screen glow overlaps.
  evidence: realism-glow-7-7.md, The ceilings; star-model.test.ts bounds one and two rest peaks only.
  resolution: Passed on by 7.9 unchanged: no peak was lowered, since the labels are held by the affordance's plate (realism-labels-7-9.md, Deferred entries). Still open for Epic 8.
  location: src/render-scene/realism/star-model.ts
  severity: medium
- source_spec: spec-7-7-stars-that-glow.md
  summary: The mount's per-frame wiring (pace from motionPace over the one preference read, and the subject thunk over sceneSubject and the rail prop) is held only by MOUNT_LINES' exact-text audit and one production stop change. No test runs the frame callback. Moving the draw's construction into a pure function would let node --test drive it, but realism-status.ts naming motionPace would need a PREFERENCE_ROLES row, which AD-19's allowances do not grant.
  evidence: realism-status.test.ts MOUNT_LINES and its mutation rows read text; owner and layer tests feed hand-built pace and subject values.
  location: src/render-scene/realism-mount.tsx
  severity: low
- source_spec: spec-7-7-stars-that-glow.md
  summary: Free flight to a Client or to the overview, a Mote crossing a Star's fill or glow, and a label over a glow were not run. sceneSubject returns the flight target, so a Star should rise in free flight, and nothing on screen shows it. Labels are 7.9's; free flight and Motes go with 7.9's check or Epic 8.
  evidence: realism-glow-7-7.md, Not run.
  resolution: The label over a glow was measured by 7.9 and missed the floor. After Thomas's ruling the affordance stands on a surface-base plate, and it holds (realism-labels-7-9.md, After the ruling). Free flight was still not run.
  location: spikes/realism-fills/harness.ts
  severity: low

## Deferred from: implementation of spec-7-8-arriving-after-the-first-frame.md (2026-11-06)

- source_spec: spec-7-8-arriving-after-the-first-frame.md
  summary: At Rail progress 2.8, 8 of 27 line pixels inside realism's reach do not read their token value on the fade's first visible frame; they move from stroke-rest toward the fill's colour over the fade instead of holding and being hidden when it ends. The other 19, and 2 of 2 at the opening frame, hold.
  evidence: realism-arrival-7-8.md, Line-work during the fade. No glow reaches them, every body-field line draws after every fill, and no fill writes depth during the fade, so the cause is not traced. The settled frame is identical to 7.7's.
  resolution: At review (2026-11-06), most likely Dust and not line-work. The medium billboard is coloured stroke-rest-dark (44, 44, 51) and draws at DUST_RENDER_ORDER, before every fill, so a fill fading over it and hiding it once settled is AD-19's order. Concluded from colour and draw order, not rerun with the Dust hidden (realism-arrival-7-8.md).
  location: spikes/realism-fills/prod-arrival.mjs
  severity: low
- source_spec: spec-7-8-arriving-after-the-first-frame.md
  summary: A program that fails to link was tested only over a fake renderer, and an upload that fails without throwing (a WebGL error rather than an exception) is not read by the warm-up at all.
  evidence: arrival-model.test.ts drives LINK_STATUS false through the real owner; no real GPU was made to fail, and warm checks link status only.
  location: src/render-scene/realism/fill-layer.ts
  severity: low
- source_spec: spec-7-8-arriving-after-the-first-frame.md
  summary: The arrival was read on a 165 Hz display, so the fade took about 164 frames rather than the AC's "about FADE_SECONDS × 60"; the duration (1.0 s, and 0.25 s reduced) is what matched. No 60 Hz display, other viewport, other GPU, Firefox or Safari was run, and no framerate was measured.
  evidence: realism-arrival-7-8.md, The arrival.
  location: spikes/realism-fills/prod-arrival.mjs
  severity: low

## Deferred from: code review of spec-7-8-arriving-after-the-first-frame.md (2026-11-06)

- source_spec: spec-7-8-arriving-after-the-first-frame.md
  summary: A warm-up that never settles leaves the Canvas's arrival in warming for good, with the document decoded and no failure. Three's compileAsync polls COMPLETION_STATUS until each program reports ready, and a context lost mid-poll answers null, so it may poll on and never resolve.
  evidence: node_modules/three/src/renderers/WebGLRenderer.js, compileAsync's checkMaterialsReady; the owner sets no timer by design, so nothing ends the wait. Only a context lost inside the compile's own window triggers it; not seen in any run.
  location: src/render-scene/realism-status.ts
  severity: medium
- source_spec: spec-7-8-arriving-after-the-first-frame.md
  summary: Nothing tests what the fade meets while it runs. A subject change during the fade starts a Star's rise under a part-faded layer, and a click into Focus during the fade picks against hit spheres while fills write no depth.
  evidence: arrival-model.test.ts and realism-status.test.ts drive the fade with a fixed subject and no navigation. Hit spheres are unchanged by realism, so picking should not differ, but it is not shown.
  location: src/render-scene/realism/fill-layer.ts
  severity: low

## Deferred from: implementation of spec-7-9-labels-and-the-signal-survive-realism.md (2026-11-14)

- source_spec: spec-7-9-labels-and-the-signal-survive-realism.md
  summary: Resolved. The implementation halted `label floor needs a ruling`: the affordance's title and secondary line fell to about 1:1 over Star fills and glows at both viewports, and only Stars at about the ground could clear it from realism's side.
  evidence: realism-labels-7-9.md, Results per label and Why no value came down (partly superseded, as marked there), and After the ruling; spikes/realism-fills/results/prod-labels-plate.txt and prod-labels-plate-390.txt.
  resolution: Ruled 2026-11-14, option (b): the affordance's label block stands on an opaque surface-base plate reaching 1px past the text (affordance-model.ts, DESIGN.md §7.3). Rerun at both viewports: no realism pixel under any label, 0 misses, every control failing. No realism value changed.
  location: src/render-scene/affordance-model.ts
  severity: high (closed)

## Deferred from: code review of spec-7-9-labels-and-the-signal-survive-realism.md (2026-11-14)

- source_spec: spec-7-9-labels-and-the-signal-survive-realism.md
  summary: The label driver waits fixed times (9 s after load, 4.5 s per stop, 6 s per Focus) and never reads the fade, the subject's rise or the camera's arrival it says it waits for.
  evidence: spikes/realism-fills/prod-labels.mjs, drive(); Blind Hunter.
  location: spikes/realism-fills/prod-labels.mjs
  severity: low
- source_spec: spec-7-9-labels-and-the-signal-survive-realism.md
  summary: No capture shows the affordance under keyboard focus. With the plate, a band of scene (possibly a lit Star) shows between the plate and the 3px-offset stroke-focus outline; unjudged.
  evidence: realism-labels-7-9.md, After the ruling; Blind Hunter.
  location: src/render-scene/affordance-model.ts
  severity: low
- source_spec: spec-7-9-labels-and-the-signal-survive-realism.md
  summary: The label driver's realism mask is the pose models' static projection of each fill and glow. A pixel that differs from the baseline outside every projected disc is classed M2 ground and never failed, though an orbiting fill out of its projected place would land there. One such pixel was seen: Mote label PostgreSQL at focus-decathlon, 390×844, (60, 753), #65656d against #3d3d43, 1.69.
  evidence: realism-labels-7-9.md, After the ruling; spikes/realism-fills/prod-labels.mjs placed(); Blind Hunter.
  location: spikes/realism-fills/prod-labels.mjs
  severity: medium

## Deferred from: implementation of spec-7-10-the-realism-definition-of-done.md (2026-11-14)

- source_spec: spec-7-10-the-realism-definition-of-done.md
  summary: The definition of done closed three instrument gaps additively (check-pins's closed list of runtime dependencies, an added-draws check that fails on nothing to draw, and checkRoutes with a Chrome driver for the Fallback and the Colophon), and ran M2's tests against this tree: 9 failures, each admitted by an AD-19 allowance or 7.4's mandate, none missing. Left open: the routes run saw this machine's antivirus inject a script and poll its own origin on every page; the driver tells those requests apart by the document Chrome received, and a run on a machine without web protection has not been made.
  evidence: realism-done-7-10.md, The routes run and Limits; spikes/realism-failure/results/routes.txt and m2-tests-at-head.txt.
  location: spikes/realism-failure/routes.mjs
  severity: low
- source_spec: spec-7-10-the-realism-definition-of-done.md
  summary: checkRoutes finds a map request only by the textures/ fragment map-urls.ts builds URLs from, and does not follow the shell's dynamic imports (the router's choice of surface). The pipeline scan reads names, not behaviour, so a pass reached through an alias would evade it; a new package would still fail check-pins.
  evidence: realism-done-7-10.md, Limits; scripts/bundle-assertion.ts routeClosure; src/render-scene/realism/done.test.ts PIPELINE.
  location: scripts/bundle-assertion.ts
  severity: low

## Deferred from: code review of spec-7-10-the-realism-definition-of-done.md (2026-11-15)

- source_spec: spec-7-10-the-realism-definition-of-done.md
  summary: The routes driver picks random server and debugging ports with no collision retry, hard-codes the Chrome path, and waits a fixed 9 s per load instead of reading page state. (Deferred at implementation in the spec's frontmatter; registered here by the review.)
  evidence: spikes/realism-failure/routes.mjs repeats the fixed-wait pattern 7.9's review deferred for prod-labels.mjs; a port collision could attach to a foreign server or browser.
  location: spikes/realism-failure/routes.mjs
  severity: low
- source_spec: spec-7-10-the-realism-definition-of-done.md
  summary: checkRoutes reads chunk code only, so a textures/ URL in a surface's stylesheet or in its emitted index.html (a preload link) passes the static half.
  evidence: routeClosure walks ChunkView chunks; the plugin builds the view from output.type === 'chunk' alone. The Chrome run would still see such a request. Edge Case Hunter, Blind Hunter.
  location: scripts/bundle-assertion.ts:317
  severity: low
- source_spec: spec-7-10-the-realism-definition-of-done.md
  summary: CI's default shallow checkout leaves out the M2 revision, so the unchanged-sets test and the M2-manifest-from-git test skip there; AC4 and the git half of AC3 hold only on a full clone.
  evidence: .github/workflows/ci.yml checks out with no fetch-depth; both tests skip when the M2 commit is absent. Blind Hunter.
  location: .github/workflows/ci.yml:13
  severity: low
- source_spec: spec-7-10-the-realism-definition-of-done.md
  summary: The routes driver ignores Runtime.exceptionThrown, has no timeout on CDP replies, and kills Chrome without its process tree on Windows.
  evidence: A surface that throws after its title is set still reports PASS; a missing CDP reply hangs the run with no output. Edge Case Hunter, Blind Hunter.
  location: spikes/realism-failure/routes.mjs
  severity: low

## Deferred from: implementation of spec-8-1-the-worst-window-on-the-visitor-s-own-timeline.md (2026-11-16)

- source_spec: spec-8-1-the-worst-window-on-the-visitor-s-own-timeline.md
  summary: Decided in 8.1 (Epic 7 retro item 55, R4), open for Thomas to overturn. Realism's frame path is not held to "allocates nothing per frame" in 8.1; only the sampler is. The spec's reason is that realism's per-frame draw literal and subject thunk in realism-mount.tsx, and the mapFromWorld array in fill-layer.ts, are settled 7.x code, verified in the browser and pinned by realism audits, and hoisting them would reopen that layer outside 8.1's ACs. Their GC cost is what a target run's scene-worst-window entry would expose, so that run is the evidence for overturning this.
  evidence: spec 8.1 Design Notes, "Realism's frame path"; src/render-scene/realism-mount.tsx; src/render-scene/realism/fill-layer.ts.
  location: src/render-scene/realism-mount.tsx
  severity: low

## Deferred from: code review of spec-8-2-the-colophon-credits-the-maps.md (2026-11-16)

- source_spec: spec-8-2-the-colophon-credits-the-maps.md
  summary: The 7.10 route record says /colophon/ requests no solver chunk on load; since ruling Q4 it requests the solver chunk (live-*.js) on open.
  evidence: spikes/realism-failure/results/routes.txt records /colophon/'s requests from 7.10, and colophon.tsx now runs startCredits(loadSolver, ...) on mount. checkRoutes still passes, since the solver chunk holds no textures/ reference and no realism module. 8.5's live check should re-record /colophon/'s requests.
  location: spikes/realism-failure/results/routes.txt
  severity: low
- source_spec: spec-8-2-the-colophon-credits-the-maps.md
  summary: A failed solver-chunk import on open is cached by the browser, so a later "solve it again" press fails as well.
  evidence: The credits and the press share loadSolver = () => import('../derive/live.ts'). A rejected dynamic import of the same specifier stays rejected for the document, so a transient failure on open now disables the live re-solve until reload. Each failure is one console.error, silent by design.
  location: src/colophon/colophon.tsx
  severity: medium
- source_spec: spec-8-2-the-colophon-credits-the-maps.md
  summary: colophon.test.ts loads /src/derive/live.ts at top level, before any mounted window, so d3-timer binds Node's timers; without it the file never exits.
  evidence: The test process hung once the mounted default loaded the solver inside a happy-dom window. The cause (d3-timer binding the first window's timers) is a guess, not proven, and the workaround depends on load order.
  location: src/colophon/colophon.test.ts
  severity: low

## Deferred from: code review of spec-9-2-the-rulings.md (2026-11-18)

- source_spec: spec-9-2-the-rulings.md / summary: The ruled crossfade does not say how the belt and ring disc are occluded while the fills write no depth during the fade, nor that the earlier-drawn nebula shows through fills below opacity 1. / evidence: AD-22 (unamended) has no depth written during the fade. The 2026-11-18 order relies on the belt and disc being depth-tested against the fills. / location: ARCHITECTURE-SPINE.md AD-19 2026-11-18 block, AD-22; owner 9.10 / severity: medium
- source_spec: spec-9-2-the-rulings.md / summary: AD-19's amendment says line-work fades 'as each arrives', while AD-22's says 'together, whole'. Failure after the crossfade starts is unstated. / evidence: Both texts are approved verbatim from Proposals 3 and 4. A builder could take either reading. / location: ARCHITECTURE-SPINE.md AD-19/AD-22 amendments; owner 9.10 / severity: medium
- source_spec: spec-9-2-the-rulings.md / summary: The luminance ceiling's original sentence allows only the subject's Star above stroke-active. The amended subject Planet rim turning white, and the subject core's pulse at stroke-focus, are not reconciled with it. / evidence: AD-20's original ceiling sentence stands beside the amendment, which adds the rim as a white carrier and a pulse on every Star. / location: ARCHITECTURE-SPINE.md AD-20; owner 9.4 and 9.9 / severity: medium
- source_spec: spec-9-2-the-rulings.md / summary: The five Star tints differ in luminance, so unless each is normalised to equal luminance before the band, an old white Star can outshine a recent red one. Whether the subject core turns white or keeps its tint at stroke-focus is unstated. / evidence: red #FF9A5C is darker than white #F4F1EA. FR-3 needs the ladder order across carriers. / location: DESIGN.md §2 tint rows, AD-21; owner 9.5 / severity: medium
- source_spec: spec-9-2-the-rulings.md / summary: Proposal 7's approved Colophon statement omits the belt as a recency carrier, describes realism carriers that a Fallback or schematic visitor never sees, and says a rim 'glows' where DESIGN §5/§8 admit glow only on the Star sprite and nebula. / evidence: The approved text was applied verbatim to EXPERIENCE.md. It ships in 9.5 and needs Thomas's ruling to change. / location: EXPERIENCE.md copy place 4; owner 9.5 / severity: medium
- source_spec: spec-9-2-the-rulings.md / summary: The occlusion of the moon sphere at MOON 3 behind a semi-transparent ring disc at 1.75 is unstated. / evidence: The moon sphere draws later than the disc, so a far-side Moon may draw over the disc. / location: ARCHITECTURE-SPINE.md AD-19 2026-11-18 block; owner 9.8 / severity: low
- source_spec: spec-9-2-the-rulings.md / summary: The spine does not carry the nebula drift stopping under reducedMotion() or the belt having no motion and no particles, both of which are in epics.md ACs 9.6/9.7 and the epic context. / evidence: AD-20's amendment names only granulation and pulse. / location: ARCHITECTURE-SPINE.md AD-20; owner 9.6 and 9.7 / severity: low
- source_spec: spec-9-2-the-rulings.md / summary: DESIGN §6's four-item shape vocabulary and AD-19's 'contrast floor over a fill or glow' are not extended to the ribbon, belt, ring disc and spheres. / evidence: Proposal 6 amends only §6's circle, so the older sentences stand. / location: DESIGN.md §6, ARCHITECTURE-SPINE.md AD-19; owner 9.3 and 9.6–9.8 / severity: low

## Deferred from: code review of spec-9-3-client-names-on-the-stars.md (2026-11-18)

- source_spec: spec-9-3-client-names-on-the-stars.md / summary: An incumbent Mote label under a shown Client name is held by moteLabelLayout (it keeps its box and a cap place) for as long as the name is shown, and is never re-slotted. The held rule was ruled for a passing hover, not a persistent obstacle. / evidence: mote-label.ts:235-244,269-280; mote-model.ts:827-828 re-slots from labelPlacement only. The fix needs files still frozen by realism/done.test.ts. / location: src/render-scene/mote-label.ts:235-280, src/render-scene/mote-model.ts:827 / severity: medium
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: mote-model.ts's doc comments still name affordanceObstacles as moteFrame's obstacles; mote-field.tsx now passes sceneLabelObstacles. / evidence: mote-model.ts:53-54, :676; the file is frozen. / location: src/render-scene/mote-model.ts:53,676 / severity: low
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: The Client names are proven on the pure model at integer Rail stops and on flat tokens only. Poses between stops, Focus, hover, real glyph widths and rendered pixels are unmeasured. / evidence: No test mounts the R3F tree or captures pixels; the 7.9 driver was not extended; the 0.72em capital estimate is unmeasured against the shipped font. / location: src/render-scene/client-label-model.test.ts; spikes/realism-fills/prod-labels.mjs / severity: low

## Deferred from: code review of spec-9-3-client-names-on-the-stars.md (2026-11-18, follow-up)

- source_spec: spec-9-3-client-names-on-the-stars.md / summary: The Client names have no hysteresis at the edge, the 4px clearance or a depth tie, unlike the Mote pass (incumbent 0px, newcomer 4 + 8px). A name can toggle at a threshold, and two names can swap where their depths cross. / location: src/render-scene/client-label-model.ts:245-254 / severity: low
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: clientLabelSize gives every non-capital, non-digit 0.6em, which is narrow for m, w, CJK and emoji. No committed name triggers it. / location: src/render-scene/client-label-model.ts:151 / severity: low
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: CSS adds the 0.36em tracking after the last glyph, so under translateX(-50%) the glyphs sit about 2px left of the Star's centre. / location: src/render-scene/client-label-model.ts:263,337 / severity: low
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: The name bounds switch on focusedProjectId !== null, not on the panel's slide, as the affordance's do. A name near the right edge appears or disappears at once while the panel moves. / location: src/render-scene/client-label-model.ts:232; affordance-model.ts:453 / severity: low
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: 9.3 spent about 3.2 KB of the scene headroom, leaving 3,791 B. 9.10 and the scene-side exports of 9.6–9.8 share it, and no re-plan is recorded. / location: spec-9-3 Verification; 9.1 memlog / severity: medium
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: The hand-built matrix tests run at 1920×1080 only; Task 1 asked for 1920×1080 and 3840×1080. Only the committed sweeps loop over viewports. / location: src/render-scene/client-label-model.test.ts / severity: low

## Deferred from: code review of spec-9-5-a-colour-per-star.md (2026-11-18)

- source_spec: spec-9-5-a-colour-per-star.md / summary: The Colophon statement is ahead of the build. "A Planet's rim glows" ships in 9.9, and the ring and moon in 9.8. Outside realism (First Paint, the Fallback, phones) no Star has a colour. Re-verify the statement in 9.8–9.10. / location: src/colophon/credits.ts / severity: low
- source_spec: spec-9-5-a-colour-per-star.md / summary: colophon-claims.test.ts pins only "one of five colours" and "from its ID alone". Three claims have no test tying them to the copy: recency is brightness, only the subject turns white, and colour and texture encode nothing. / location: src/derive/colophon-claims.test.ts / severity: low
- source_spec: spec-9-5-a-colour-per-star.md / summary: AD-21 is a base rule ("A Star has no appearance") followed by three amendment blocks (2026-11-17, 9.4, 9.5) that partly repeat and contradict it. Fold them into one current rule. / location: ARCHITECTURE-SPINE.md AD-21 / severity: low

- note (2026-11-19, story 9.6): the spec-9-2-the-rulings.md deferral "The spine does not carry the nebula drift stopping under reducedMotion() or the belt having no motion and no particles" is addressed for the belt by 9.6: AD-20's 2026-11-19 note states the belt is static, with no time uniform, no particles and no threshold, and unchanged by reducedMotion(). The nebula half stays 9.7's.
- note (2026-11-19, story 9.6): the spec-9-2-the-rulings.md deferral "DESIGN §6's four-item shape vocabulary and AD-19's 'contrast floor over a fill or glow' are not extended to the ribbon, belt, ring disc and spheres" is addressed for the belt by 9.6: DESIGN §6's ellipse item has a 2026-11-19 note, and AD-19's 2026-11-19 note says a belt is not a Body's mark and cannot lower a label's contrast (labels are DOM overlays on opaque plates). The ribbon, ring disc and spheres stay 9.7's and 9.8's.

## Deferred from: code review of spec-9-6-orbits-as-debris-belts.md (2026-11-19)

- source_spec: spec-9-6-orbits-as-debris-belts.md / summary: The belt uses normal blending at up to full alpha in a near-void colour, drawn after fills and glows, so its centreline can lay a dark stripe across its own Planet's near half and carve a dark band through a Star's glow halo where an orbit passes behind its Star. / evidence: AD-19's 2026-11-18 order puts BELT 1.6 after GLOW 1.25 and FILL 1.5, and the glow writes no depth. The ceiling tests bound brightening only. A max-blend (lighten) would never darken and is order-independent, but it would change the ruled "near side passes over its Planet". / location: src/render-scene/realism/belt-layer.ts, belt-shader.ts; owner 9.11 (on-screen judgement) or a blending ruling by Thomas / severity: medium

## Deferred from: code review of spec-9-6-orbits-as-debris-belts.md (2026-11-19, follow-up)

- The realism draw-budget tests (`done.test.ts`, `arrival-model.test.ts`) count `Mesh` objects, not GL draw calls. A transparent `DoubleSide` material without `forceSinglePass` passed every count, and only a source pin in `belt-layer.ts` guards it now. A generic check (no realism material is transparent, `DoubleSide` and multi-pass) or a renderer-side count (`renderer.info.render.calls`) would close it.
- Sibling belts of one Star overlap whenever `r1 · (1 + BELT_HALF_WIDTH_RATIO) > r2 · (1 − BELT_HALF_WIDTH_RATIO)`, and a small orbit's inner edge can sit inside its Star's glow. Neither is checked or noted for the committed artifact. This is for 9.11's on-screen judgement, with the belt width.
  - note (2026-11-26, Epic 9 retro item 6): the sibling overlap that matters, a belt reaching another Planet's fill, is now bounded for the committed artifact by `src/render-scene/realism/belt-crossing.test.ts`. The test measures every belt's annulus against every other Planet's `BELT_JUNCTION_RADIUS` ball. Its crossings must be exactly the 4 directed co-orbital pairs of `client:transilien` and `client:sncf` accepted at 9.11, so a re-solve cannot add one silently. The nearest Planet of another Star was 59.74 units from any belt on 2026-11-26. The look is accepted (`nfr-2-record-8-3.md:235`). Each accepted pair's two belts are the same annulus (same Star, radius and normal), so they overlap along the whole orbit, not only at the Planets; that is part of the accepted look. The overlap between belts and the inner edge in the glow are not checked. This item stays open as a ruling (belt width).
- The belt noise's seam at x = 0 / 1, its continuity and its n ∈ [0, 1] are pinned only by regexes on `belt-shader.ts`. `beltAlpha` takes `noise` as an input, so nothing executes the density as the shader computes it.
- `StarMarks` / `fadeStarMarks` (`line-fade.ts`) now also type and fade the orbit `Line2`s, so the names have drifted from their role. Rename them (and `auditBodyField`'s mutation strings) when 9.10 extends the fade.
- AD-19's rule body ("exactly Body fills and Star glow sprites", the five-step order), AD-20 (now five amendments) and DESIGN's realism family count ("two tokens", then notes saying six and seven) carry stacked dated amendments that contradict the text they amend. Fold them in, as already noted for AD-21.

- note (2026-11-19, story 9.7): the spec-9-2-the-rulings.md deferral "The spine does not carry the nebula drift stopping under reducedMotion() or the belt having no motion and no particles" is now closed: 9.6 addressed the belt, and AD-20's 2026-11-19 note for 9.7 states the nebula's one motion, its drift, holds while reducedMotion() is true, read as spin is (not motionPace), and wraps on a periodic field so it never jumps.
- note (2026-11-19, story 9.7): the spec-9-2-the-rulings.md deferral "DESIGN §6's four-item shape vocabulary and AD-19's 'contrast floor over a fill or glow' are not extended to the ribbon, belt, ring disc and spheres" is addressed for the ribbon by 9.7: DESIGN §6's Rail sentence has a 2026-11-19 note (the ribbon is not a fifth shape and not a mark), and AD-19's 2026-11-19 note for 9.7 says the nebula precedes the fills, labels are DOM plates, and a Mote label, which has no plate, is held to 4.5:1 over the nebula's peak by test. The ring disc and spheres stay 9.8's.

## Deferred from: code review of spec-9-7-the-rail-as-a-nebula.md (2026-11-19)

The spec's own residual risks, recorded here so 9.11 does not depend on re-reading the spec.

- **Self-overlap brightness is unbounded.** The ribbon is additive and writes no depth, so where it covers itself on screen the layers stack. Every brightness bound in `nebula-model.test.ts` is for one layer. The camera passes within about 5 units of the curve, so looking along the Rail is a normal pose, not a tight-bend edge case. No worst-case layer count at the opening pose has been estimated. 9.11 measures it on real pixels.
- **The JS fbm mirror runs in float64, the GPU in float32.** `nebulaFbm` is exact to the shader's arithmetic only up to precision, and the hash is precision-sensitive near 2e4 (it needs highp). Nothing compares the two numerically. 9.11's on-screen check is the only evidence.
- **`scene` headroom is 2,244 B** (957,756 of 960,000 B) for 9.8 to 9.10. The `RealismArtifact` field and the `NEBULA_RENDER_ORDER` export landed in `scene`. The next stories have little room before the budget needs a ruling.

## Deferred from: code review of spec-9-8-deep-planets-wear-a-ring-and-a-moon.md (2026-11-20)

- source_spec: spec-9-8-deep-planets-wear-a-ring-and-a-moon.md / summary: `realism` has about 563 B of headroom left (about 23,430 of 24,000 B after 9.8) for 9.9's atmosphere rim, which lives in the fill shader in this chunk, and there is no plan yet. Candidate savings: share the GLSL hash (Hoskins' `hash12`, now written twice) between `nebula-shader.ts` and `ring-shader.ts`, or shorten the shader text; otherwise a memlog ruling with a measured figure. / evidence: `npm run build` prints "realism is 23,437 of 24,000 bytes" on the 9.8 working tree; 9.7 was 19,593 B.
- source_spec: spec-9-8-deep-planets-wear-a-ring-and-a-moon.md / summary: During the fade the fills write no depth, so a far ring disc or moon sphere shows over a nearer Planet's fill until the fade reaches 1, as the belt's far side does. Owner: 9.10 (the crossfade). / evidence: `depthWrites(fade)` is false below 1 (`arrival-model.ts`); the disc and moon are depth-tested against the fills only (`ring-layer.ts`).
- source_spec: spec-9-8-deep-planets-wear-a-ring-and-a-moon.md / summary: During the fade the M2 Moon dot (`moon-field.tsx`) and the moon sphere share `MOON_RENDER_ORDER` at the same place, so three sorts them by object depth and can flicker between them until the dot has faded out. Owner: 9.10 (the crossfade). / evidence: both meshes carry `renderOrder = MOON_RENDER_ORDER`; the dot sits at the Moon's centre in its billboard, the sphere at `planet + facing · center`.
- source_spec: spec-9-8-deep-planets-wear-a-ring-and-a-moon.md / summary: At the opening frame (stop 0) the ring disc's projected minor half-axis is about 1.1 px, against about 1.4 px for the M2 Ring it replaces: realism lowers Deep/Shallow legibility at the first view. Not tested; held to 9.11's on-screen judgement. / evidence: `signal.test.ts` "the committed layout at 1920 × 1080: at every integer Client stop..." pins the opening figure at about 1.1 px without a floor.

## Deferred from: code review of spec-belt-soft-planet-junction.md (2026-11-22)

- source_spec: spec-belt-soft-planet-junction.md / summary: A belt is still depth-tested against every sibling Planet's flat fill disc, so a belt that crosses another Planet of its Star is still cut straight across that Planet, at full fade too; only its own Planet is faded against. / evidence: `junction(vView, vCentre)` takes the one `aPlanet` centre per belt; the fills write depth as camera-facing discs (`fill-shader.ts` z = 0). Sibling crossings are possible where `r1 · (1 + BELT_HALF_WIDTH_RATIO)` reaches a sibling's orbit. / owner: 9.11 (on-screen judgement), or a ruling to fade against all Planets of the Star / severity: medium
  - note (2026-11-26, Epic 9 retro item 6): now bounded by `src/render-scene/realism/belt-crossing.test.ts`. On the committed artifact the sibling cut occurs exactly at the 4 directed co-orbital pairs of `client:transilien` and `client:sncf`, where each belt runs through its sibling's centre. Thomas accepted that look at 9.11 (`nfr-2-record-8-3.md:235`). The test fails on any added crossing (Planets of other Stars included) and on any accepted pair that stops crossing. It names the belt, the Planet and the distance. Shipped code is unchanged. The cut itself is not fixed, so this deferral stays open as a ruling: fade against every Planet of the Star, or keep the look.
- source_spec: spec-belt-soft-planet-junction.md / summary: `BELT_JUNCTION_SOFTNESS` is 0.2 world units, not scaled to the Planet's radius or to pixels, so the fade can look very different at the opening frame, a Client stop and Focus; and the footprint edge (the silhouette) has no anti-aliasing term like the rim's `RIM_MIN_PX × fwidth`. / evidence: `belt-model.ts` constant; `belt-shader.ts` returns 1 off the footprint with no smoothing. / owner: 9.11 / severity: low

## Resolved by spec-9-10-the-handover.md (2026-11-25)

The crossfade is now written in one place: `realism-mount.tsx`'s frame callback calls `owner.frame(...)`, then `fadeLineWork(lineWork, owner.lineWorkFade())`, so the line-work and the layer change on the same frame from one read. The resolutions (a)–(d) are recorded on AD-22 (2026-11-25 note) and in the architecture memlog.

- source_spec: spec-9-2-the-rulings.md / item: "AD-19's amendment says line-work fades 'as each arrives', while AD-22's says 'together, whole'. Failure after the crossfade starts is unstated." / resolution: **(a)** every replacement arrives on the one fade, so each stroke falls as its replacement rises, and all of them together; there is no per-Body arrival. **(b)** on failure after the crossfade starts, the layer goes and the line-work returns to 1 on that same frame, with no error and no message (`realism-status.test.ts`, "a layer frame that throws at fade 0.4 ..."). / status: closed.
- source_spec: spec-9-2-the-rulings.md / item: "The ruled crossfade does not say how the belt and ring disc are occluded while the fills write no depth during the fade, nor that the earlier-drawn nebula shows through fills below opacity 1." / resolution: **(c)** two cases until the fade reaches 1. By depth: fills write no depth while the fade runs (AD-22 as ruled), so a far ring disc, a moon sphere and a belt behind a sibling Planet show over a nearer fill. By blending: the nebula draws at 1.1, before the fills, so it shows through a fill below opacity 1. Both accepted for at most `FADE_SECONDS × pace`, and 9.11's to judge on screen. / status: closed (accepted).
- source_spec: spec-9-8-deep-planets-wear-a-ring-and-a-moon.md / item: "During the fade the fills write no depth, so a far ring disc or moon sphere shows over a nearer Planet's fill until the fade reaches 1." / resolution: **(c)**, the depth case, as above; `ring-layer.ts`'s note now says it is accepted under AD-22 (2026-11-25) and 9.11's. / status: closed (accepted).
- source_spec: spec-9-8-deep-planets-wear-a-ring-and-a-moon.md / item: "During the fade the M2 Moon dot and the moon sphere share `MOON_RENDER_ORDER` at the same place, so three sorts them by object depth and can flicker between them until the dot has faded out." / resolution: **(d)** the shared order is AD-19 as amended 2026-11-18; their sort may alternate while both are partly drawn, accepted under the same `FADE_SECONDS × pace` window and 9.11's to judge, since changing the ruled order needs a ruling. / status: closed (accepted).
- source_spec: spec-9-6-orbits-as-debris-belts.md / item: "`StarMarks` / `fadeStarMarks` (`line-fade.ts`) now also type and fade the orbit `Line2`s, so the names have drifted from their role." / resolution: renamed `ReplacedMarks` and `fadeMarks`, behaviour unchanged; `auditBodyField`'s and `auditMoonField`'s strings and mutations follow. / status: closed.
- source_spec: spec-9-5-a-colour-per-star.md / item: "The Colophon statement is ahead of the build ... Re-verify the statement in 9.8–9.10." / resolution: `src/colophon/credits.ts` `APPEARANCE.statement` re-verified against 9.8 (ring disc and moon sphere carry Deep/Shallow) and 9.9 (a Planet's rim carries recency) as shipped; it needs no change. The statement still describes realism carriers a schematic or Fallback visitor does not see, which is the separate 9.2 deferral awaiting Thomas's ruling. / status: closed.
- note: the belt-against-a-sibling-Planet cut at full fade (spec-belt-soft-planet-junction.md deferral) is not a fade-time artefact and is not closed by (c); it stays 9.11's.

## Deferred from: code review of spec-9-10-the-handover.md (2026-11-25)

- ~~source_spec: spec-9-10-the-handover.md / summary: The 2026-11-25 effects-scan allowance (`textShadow` in `client-label-model.ts`, AD-19) and the label restyle's ~500 B of `scene` have no memlog entry.~~ — **closed 2026-11-26 by epic-9 retro item 4**: the memlog records Thomas's ruling, and the cost is measured at +507 B (scene 957,958 → 958,465 of 960,000 B). / evidence: Commit d157b65 amended AD-19 and DESIGN.md, but `.memlog.md` has no 2026-11-25 entry before 9.10's; AD-23 says a budget or allowance changes only by a ruling recorded in the memlog. / location: _bmad-output/planning-artifacts/architecture/architecture-cosmos-portfolio-2026-09-01/.memlog.md / severity: low

## Deferred from: code review of the Epic 7 and Epic 9 follow-up (review-epic-7-9-followup-2026-11-26.md, 2026-11-26)

- source_spec: spec-9-6-orbits-as-debris-belts.md / summary: The belt's hash is the sine hash `fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)`, with arguments near 1.4e4. On a mediump-only fragment stage the belt's density would band. The nebula and ring use Hoskins' bounded `hash12` for this reason. / evidence: `belt-shader.ts:56`; `nebula-shader.ts:15-23`. three declares highp where the GPU has it. Fold into the shared GLSL noise chunk (epic-9 retro item 8).
- source_spec: spec-7-5-realism-s-owner-and-failing-silently.md / summary: `RealismMount` and `holdLineWork` are checked only against a verbatim copy of their source text (`auditRealismMount`). No executed test drives a frame through the mount, the remover, or a second Canvas's enter and leave. / evidence: `realism-status.test.ts:962-1009`; the mount's header calls it "the one unexecuted residual". A `node --test` harness with stubbed `useFrame`, `useEffect` and `useMemo` would close it.
- source_spec: spec-9-3-client-names-on-the-stars.md / summary: The Client-label placement runs at least twice per frame, in `ClientLabelField` and again through `sceneLabelObstacles` in `MoteField` (which also repeats `affordanceObstacles`). / evidence: `mote-field.tsx:100`; `client-label-field.tsx`. Invisible at today's counts. Share one per-frame result if they grow.
- source_spec: spec-9-6-orbits-as-debris-belts.md / summary: The belt's noise has no JS mirror, so its wrap where the orbit closes is not exercised under `node --test`. / evidence: `belt-model.ts:189` takes the noise value as an input. The nebula mirrors `nebulaFbm` line for line.

## Open from: Epic 9 retro item 3 (2026-11-26)

- ~~source_spec: spec-9-6-orbits-as-debris-belts.md, spec-9-7-the-rail-as-a-nebula.md / summary: **The Mote labels (`ink-label`, no plate, no halo) fall below 4.5:1 over realism in the worst-case model.** Sweep: every Planet Focused, at 1920×1080, 3840×1080 and 1440×900, over a full turn of the orbits. The model takes the belts and the ribbon at full density and counts every ribbon pass. Results: over a belt's strip a label reads 2.77:1 at worst, and with the ribbon on top 1.46:1. Over 2 ribbon passes alone it reads 3.71:1, and over 1 it reads 4.91:1 (the one-layer case the nebula test holds). A label sits on a belt often, since the Motes orbit the Planet that sits on its own belt. 9.6's AD-19 note reads "labels are DOM overlays on opaque plates, so the belt cannot lower their contrast", which is not true of the Mote labels. Fixes measured at the worst point (a glow, a belt and 2 ribbon passes): `ink-prose` with the Client halo reads 4.38:1, and only `ink-lift` with the halo reaches 7.89:1. So a fix probably also needs realism to recede under the labels, or the belt and ribbon to thin near a Focused Planet. That is Thomas's design call. The real density noise (the belt's floor of 0.35 and the ribbon's smoothstep) makes the on-screen worst case lower than the model's. Thomas's 9.11 pass did not flag it. **Measured on real pixels the same day** (`spikes/realism-fills/prod-mote-ground.mjs`, results in `results/prod-mote-ground.txt`; RTX 4080, 1920×1080 and 1440×900; every Project Focus the driver reaches, 8 per viewport, each read at 6, 14, 22 and 30 s; a pixel counts when it differs from the chunk-404 baseline, fails the floor, and the baseline pixel met it): 76 of 685 label reads fail. 7 of the 8 Focuses fail at some read, and 26,982 of 383,121 pixels under the labels are realism-caused misses, up to the whole box. The worst is 3.32:1 (`#3c3a37` over a baseline `#111114`). **The cause is the Focused Planet's own belt, not the nebula** (corrected the same day; `c004caa`'s message blamed the ribbon). Every failing pixel is warm grey, the belt's `#6E6A62` hue: the near band at full density encodes to `#484540`, and the worst pixel `#3c3a37` is that belt at about three quarters alpha. The nebula is blue, `#4A5A7A`. The close Focus camera puts the Planet's orbit arc, the belt's strip, across the Mote orbits. A shader change that thinned the ribbon end-on moved nothing (75 failing against 76; `results/prod-mote-ground-facing.txt`) and was reverted. The belt at its densest reads 2.77:1 against `ink-label`, as the model said. On the measured worst ground `ink-prose` would read 5.63:1. 3840×1080 was not run. / evidence: sweep code kept with the Client-name check's helpers (`client-label-ground.test.ts`: `skyFor`, `readOver`); `mote-model.ts:196` `MOTE_LABEL_COLOR`, `:462` `moteLabelStyle`; `nebula-model.test.ts:108-121`~~ **Resolved 2026-11-26:** Thomas ruled the Mote labels to `ink-prose` (5.63:1 at worst on the measured pixels). See the architecture and UX memlogs.

## Deferred from: code review of spec-e9-r6-no-belt-crosses-a-sibling-planet.md (2026-11-26)

- source_spec: spec-e9-r6-no-belt-crosses-a-sibling-planet.md / summary: Star fills write depth too, so a belt that reaches a Star's fill (another Client's, or its own on a small orbit) is cut the same way. `belt-crossing.test.ts` measures Planets only. / evidence: `star-layer.ts` `writeDepth` sets `depthWrite` on every Star fill (radius `FILL_RADIUS_RATIO * STAR_RADIUS`). `crossings()` iterates `client.projects` only. No committed belt is near a Star fill today. / location: src/render-scene/realism/belt-crossing.test.ts, star-layer.ts:129-131 / severity: low

## Deferred from: Epic 9 retrospective, action item 7 (2026-11-26)

Exactly the ten findings named by action item 7, in that item's order, filed from the retro's findings table (`epic-9-retro-11-26-2026.md`, "Findings") by `spec-e9-r7-file-the-deferred-edge-batch.md`. The retro gave no severity, so none is given here. Locations are re-anchored to HEAD `57493d6`. F-L6 is not filed, because the retro accepted it.

- source_spec: epic-9-retro-11-26-2026.md (F-L1) / summary: An artifact with Clients but no Projects decodes no maps, and `images.size === 0` sends it to `fail()`. The Stars then never get cores or glows. The committed data has Projects. / evidence: Verified (edge-case lens). The empty-result guard treats "no maps to decode" as a failure, which is wrong only for a Project-less artifact. / location: src/render-scene/realism-status.ts:259 (`if (images.size === 0)`)
- source_spec: epic-9-retro-11-26-2026.md (F-L2) / summary: The nebula's two end fades overlap on a Rail shorter than 2 × `NEBULA_END_UNITS` (16 units), so a short Rail's ribbon never reaches full alpha. Not reachable on the committed Rail. / evidence: Verified (edge-case lens). The two end smoothsteps each span `NEBULA_END_UNITS` from their end, so their product stays below 1 everywhere once the Rail's length is under 16 units. / location: src/render-scene/realism/nebula-model.ts:60 (`NEBULA_END_UNITS = 8`), :169 (the two end smoothsteps); src/render-scene/realism/nebula-shader.ts:96 (the drawn end fade, `float ends = smoothstep(0.0, END_UNITS, ...)`)
- source_spec: epic-9-retro-11-26-2026.md (F-L3) / summary: `nebulaArrays` throws on a zero tangent (repeated Rail knots). `createFillLayer` calls it before any mesh is built, so one degenerate sample fails the whole realism layer instead of the ribbon alone. The failure is safe (the line-work stays) but too wide. / evidence: Verified (adversarial lens). / location: src/render-scene/realism/nebula-model.ts:101-113 (the zero-tangent throw); src/render-scene/realism/fill-layer.ts:138 (`nebulaArrays(artifact.railLine)`, after the plan builders and before any mesh is built); src/render-scene/rail-model.ts:485-494
- source_spec: epic-9-retro-11-26-2026.md (F-L4) / summary: When a Canvas re-enters a document that is already `shown`, `layer.arrive(false)` makes realism whole at once. The line-work goes from 1 to 0 in one frame after the warm-up frames: a cut, against "never `0`, so nothing ever cuts" (`motion-preference.ts`). / evidence: Plausible (code verified, not observed; adversarial lens). **Thomas to check on screen.** / location: src/render-scene/realism-status.ts:304 (`layer.arrive(document !== 'shown')`); src/shell/motion-preference.ts:41 ("never `0`, so nothing ever cuts")
- source_spec: epic-9-retro-11-26-2026.md (F-L5) / summary: `enterCanvas()` resets arrival to `none` without releasing the old layer, so for one frame `lineWorkFade()` can return 1 over a realism layer that is still attached. / evidence: Plausible (edge-case lens). / location: src/render-scene/realism-status.ts:325-328 (`enterCanvas()` sets `arrival = 'none'`; within it, `release()` runs only in the returned cleanup)
- source_spec: epic-9-retro-11-26-2026.md (F-L7) / summary: The realism moon shares `MOON_RENDER_ORDER` 3 and is depth-tested only against fills, so it paints over a nearer Mote dot or orbit line in Focus. / evidence: Plausible (adversarial lens). / location: src/render-scene/realism/ring-layer.ts:89 (`moon.renderOrder = MOON_RENDER_ORDER`); src/render-scene/scene-model.ts:430 (`MOON_RENDER_ORDER`)
- source_spec: epic-9-retro-11-26-2026.md (F-L8) / summary: The belt is drawn after the fill and crosses its own Planet's limb, where the 9.9 rim (the Planet's only state carrier now) is partly overwritten. / evidence: Plausible (adversarial lens). The retro's `belt-shader.ts:168` is stale (the file is 86 lines); the belt's own-Planet fade is `junction`. / location: src/render-scene/scene-model.ts:397 (`FILL_RENDER_ORDER = 1.5`), :405 (`BELT_RENDER_ORDER = 1.6`); src/render-scene/realism/fill-shader.ts:25-27 (the 9.9 rim); src/render-scene/realism/belt-shader.ts `junction` (:66, applied at :83)
- source_spec: epic-9-retro-11-26-2026.md (F-L9) / summary: The Star core writes depth from edge ≥ 0.5, so a semi-transparent band of the limb cuts later draws (belts, discs, moons) at a hard circle. / evidence: Plausible (adversarial lens). / location: src/render-scene/realism/star-shader.ts:83 (`ALPHA_FLOOR`), :91 (`discard` below it); src/render-scene/realism/star-layer.ts:130 (`writeDepth` sets the fill's `depthWrite`)
- source_spec: epic-9-retro-11-26-2026.md (F-L10) / summary: From 9.10 the mount writes `visible` and `opacity` on all held line-work every frame, forever, even after failure, and spreads two Maps into a new array each frame. Any other writer of those properties is silently overwritten. / evidence: Verified (adversarial lens). / location: src/render-scene/line-fade.ts:93-107 (`fadeLineWork` writes every mark on every call); src/render-scene/realism-mount.tsx:91 (called from `useFrame` every frame)
- source_spec: epic-9-retro-11-26-2026.md (F-V6) / summary: While the fade runs, a far disc, moon or belt draws over a nearer fill. This is accepted under AD-22, but no test bounds it: nothing asserts that depth writes switch on at fade 1 on the committed layout. / evidence: Verified (verification-gap lens). The look itself is accepted as resolution (c) in "Resolved by spec-9-10-the-handover.md (2026-11-25)" above; what is deferred is the missing test. / location: src/render-scene/realism/fill-layer.ts:196-200 (`writeDepth`), :230 (`writeDepth(depthWrites(fade.value))`)

## Deferred from: Epic 9 retrospective, action item 8 (2026-11-27)

This section holds the one finding named by action item 8. It is filed from the retro's findings table (`epic-9-retro-11-26-2026.md`, "Findings") by `spec-e9-r8-defer-the-shared-glsl-noise-chunk.md`. The retro gave no severity, so none is given here. Locations are re-anchored to HEAD `74f8fcf`, where the three GLSL copies are still separate and no shared chunk exists.

- source_spec: epic-9-retro-11-26-2026.md (F-A2) / summary: The GLSL `hash`/`noise` helpers are written three times, once each in the belt, nebula and ring shaders, and their JS twins, `smoothstep`, are written three times, in the nebula, rim and ring models. Each story wrote its own copy. One shared GLSL chunk would also give back `realism` bytes (F-A4; `realism` is at 24,819 of 25,000 B after retro item 5). / evidence: Verified at `74f8fcf`. The copies are not identical, so an extraction must reconcile them. The belt's `hash` is the sine hash, while the nebula and ring use Hoskins' `hash12` (the same text in both). The belt and nebula `noise(vec2 p, float period)` share one body (2D, x-periodic), but the ring's is `noise(float x)` (1D). Shader text pins an extraction must keep true or move to the chunk: `nebula-model.test.ts:333` (the nebula's `hash12` body) and `:334` (no `sin(`), `ring-model.test.ts:267` (the ring's `hash12` line) and `:258` (no `sin`/`cos`). The nebula's JS mirror, `hash` and `noise` at `nebula-model.ts:212` and `:224`, follows the shader line for line, so it moves with any change to the nebula's text. The `smoothstep` twins are TypeScript, so a GLSL chunk cannot remove them; they need their own shared TS helper. The sine hash's mediump banding is filed separately in "Deferred from: code review of the Epic 7 and Epic 9 follow-up" (`deferred-work.md:1726`, "Fold into the shared GLSL noise chunk (epic-9 retro item 8)"), and folding it into this chunk would close that entry. That fold replaces the belt's hash, so it changes the belt's density pattern on screen, which was passed at 9.11 and would need Thomas's check. The next entry in that section (the belt's noise has no JS mirror, `belt-model.ts:189`) would also close if the chunk ships with a shared JS mirror. The retro's anchors are stale: belt `55-58` is `55-65`, nebula `68-81` is `68-80`, ring `58-63` is `58-68`, and `nebula-model.ts:155` is `:156`. / location: src/render-scene/realism/belt-shader.ts:55-57 (`hash`, sine), :58-65 (`noise(vec2 p, float period)`); src/render-scene/realism/nebula-shader.ts:68-72 (`hash`, `hash12`), :73-80 (`noise(vec2 p, float period)`); src/render-scene/realism/ring-shader.ts:58-62 (`hash`, `hash12`), :63-68 (`noise(float x)`); src/render-scene/realism/nebula-model.ts:156, src/render-scene/realism/rim-model.ts:49, src/render-scene/realism/ring-model.ts:145 (`smoothstep`); src/render-scene/realism/nebula-model.ts:212, :224 (JS `hash`/`noise` mirror); src/render-scene/realism/nebula-model.test.ts:333, :334, src/render-scene/realism/ring-model.test.ts:258, :267 (the shader text pins)

## Deferred from: Epic 9 retrospective, action item 9 (2026-11-27)

This section holds the one mechanical guard that Thomas deferred when he ruled the scope of action item 9 (question 6: prose now, the guard deferred). The rule itself is stated in `CLAUDE.md` and in the `persistent_facts` of `_bmad/custom/bmad-build-auto.toml` and `_bmad/custom/bmad-build.toml`. No code changed.

- source_spec: spec-e9-r9-off-story-rulings-need-a-spec-and-a-memlog-entry.md / summary: Add a test-based guard that fails a commit that hits any of the rule's four triggers (an AD ruling in `ARCHITECTURE-SPINE.md`; AD-19's list or an enforcing allowlist; a ruled section or token in `DESIGN.md`; a `budgets.ts` limit, or a chunk growth of 20% or more of the headroom or to under 2,000 B free) and adds no RULING line to the matching memlog, unless the change is covered by an epic story's spec. A check that the `CLAUDE.md` and two `persistent_facts` copies of the rule agree could go with it. Today the rule (a spec and a dated RULING memlog entry before an off-story ruling, allowance or budget change lands) is prose only, carried by `CLAUDE.md` and the two build skills' persistent facts. / evidence: `d157b65` amended AD-19 and `DESIGN.md` and spent 507 B of `scene` (24.8% of the 2,042 B then free) with no spec and no memlog entry (F-P2). The guard would read the commit's diff: a change to `src/render-scene/realism/budgets.ts`, to an allowlist in `src/render-scene/scene-model.test.ts` (the effects scan, `PREFERENCE_ROLES`), `scripts/bundle-assertion.test.ts` (the chunk module lists) or `src/render-scene/realism/done.test.ts` (`UNCHANGED`, `SINCE_M2`), or to a token value in `DESIGN.md`, with no added RULING line in the architecture or UX `.memlog.md`, fails. / location: src/render-scene/realism/budgets.ts; src/render-scene/scene-model.test.ts; scripts/bundle-assertion.test.ts; src/render-scene/realism/done.test.ts; _bmad-output/planning-artifacts/ux-designs/ux-cosmos-portfolio-2026-09-01/DESIGN.md

## Deferred from: code review of review-followup-12-flags-2026-11-27.md (2026-11-27)

The follow-up review of the twelve held flags (spec-4-8, 4-9, 4-10, spec-8-1 … 8-4, spec-e9-r6 … r10) deferred these five findings. Locations are anchored to HEAD `9ae0dc0`.

- source_spec: spec-4-10-fallback-accessibility.md / summary: No executed test drives `SurfaceMain`'s arrival through a real surface change. The title and focus move on a route change are held only by source-text audits (`surface-main.test.ts`, `App.test.ts` `auditMount`) and the pure tracker's tests. / evidence: A remount that resets `createArrival`'s tracker, or a change in effect order against the chart's fragment landing, would leave every test green. The repo has no DOM harness (compare 4.8's D2). / location: src/shell/surface-main.tsx:18, src/App.tsx / severity: low
- source_spec: spec-4-8-follow-up-review-of-stories-4-5-and-4-6.md / summary: Nothing tracks the scene's `the chart` link having no cue before the chart is offered. 4.8 handed it to 4.10, and 4.10 never took it up. / evidence: `spec-4-8-…md:139` says "4.10 owns these: no rest cue on the scene's `the chart` (ruling Q1a, already flagged in 4.5)". `spec-4-10` has no row for it. Ruling Q1a (4.6) adds the cue only once the chart is offered, so 4.5's discoverability risk (`spec-4-5-…md:193`) has no owner. This is a UX question for Thomas. / location: src/shell/corner-chrome.tsx / severity: low
- source_spec: spec-8-3-the-record-says-not-yet-passed.md / summary: The NFR-2 target-run protocol does not fix the scroll input, the pace, or how many runs decide the status. / evidence: Step 4 names no input device (wheel, trackpad with momentum or keys) and does not define "a steady reading pace". "Repeat the run" has no limit, and nothing says whether one passing run flips the status or how failed and void runs count. Settle this before the target-profile run. / location: _bmad-output/implementation-artifacts/nfr-2-record-8-3.md, Target-run protocol / severity: low
- source_spec: spec-e9-r10-hold-the-merge-on-follow-up-flags.md / summary: A green pull-request flag check goes stale when `main` moves after the check ran. / evidence: `ci.yml` runs the check on `pull_request` events only, against the merge ref of the last event. A flag that lands on `main` afterwards leaves the PR green, unless branch protection requires branches to be up to date. That setting is outside the repo. `deploy.yml` still runs the check before the build. / location: .github/workflows/ci.yml:3 / severity: low
- source_spec: spec-8-2-the-colophon-credits-the-maps.md / summary: The Colophon's credits list sets `list-style: none` without `role="list"`, so Safari and VoiceOver drop the list semantics. / evidence: `ul.colophon-credits` has `list-style: none` (`colophon.css`). WebKit then stops announcing "list, N items". The markup audit in `colophon.test.ts` rejects any extra attribute, so adding `role="list"` needs an audit change. / location: src/colophon/colophon.css, src/colophon/colophon.test.ts / severity: low

## Deferred from: Epic 8 retrospective, action item 3 (2026-11-28)

This section holds F4 from `epic-8-retro-11-28-2026.md` ("Findings"). Both entries follow from 8.2's ruling (Q4) to load the solver chunk when the Colophon opens, so that the credits can read `MAP_LIBRARY`. Locations are anchored to HEAD `dd5a64e`. The retro gave no severity, so none is given here.

- source_spec: spec-8-2-the-colophon-credits-the-maps.md / summary: The ruled thesis says the layout "is solved from it and from the map list below", but a failed credits load draws no list, so the sentence is then untrue on the page. / evidence: `ABSENCES.thesis` is static ruled copy (`absences.ts:41`, pinned by `absences.test.ts:215`). `Colophon` sets `library` only when `startCredits` succeeds (`colophon.tsx:276`). On a failure it logs "the colophon could not load its map credits." and the credits section draws nothing. No test renders the exhibits loaded with the library failed against the thesis. Either fix changes ruled copy or the ruled page, so it needs Thomas's ruling first: drop the phrase while `library === null`, or draw a fallback list. / location: src/colophon/absences.ts:41, src/colophon/colophon.tsx:276, src/colophon/absences.test.ts:215
- source_spec: spec-8-2-the-colophon-credits-the-maps.md / summary: One failed load of the solver chunk on open can also disable the live re-solve, because the credits and the "solve it again" press share one `loadSolver`, and browsers keep a failed dynamic import for that specifier. / evidence: Before 8.2 the solver was first fetched at the press, so a press after a transient failure could still succeed. Since 8.2, `startCredits(loadSolver, …)` runs on open (`colophon.tsx:276`) and `createLiveSolve(loadSolver, …)` reuses the same import (`colophon.tsx:277`). Chrome caches a rejected `import()` per module specifier, so a CDN hiccup or a deploy that swaps hashes during the open leaves the press failing too. A retry with a cache-busting specifier, or a re-import on the next call, would close it. A colophon.test.ts case where the credits fail and then the press runs would pin it. / location: src/colophon/colophon.tsx:276-277
