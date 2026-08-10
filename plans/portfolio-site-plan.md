```yaml
Status: READY_FOR_EXECUTION
Agent: Planner
Schema Version: 1.2.0
Complexity Tier: LARGE
Confidence: 0.90
Abstain:
  is_abstaining: false
Summary: >
  Build a professional personal portfolio as a static React SPA (Vite + TypeScript,
  Tailwind, react-router) deployed to GitHub Pages via GitHub Actions. Content is
  bilingual (PT/EN) and version-controlled as files in the repository. Curriculum data is
  sourced from an owner-exported Lattes XML parsed at build time into JSON; GitHub repos
  are fetched at build time into a cached JSON and merged with a hand-curated project list.
  Pages: Home (clean summary), Projetos (curated + selected GitHub), Publicações
  (title/abstract/link), Certificados (PDF grid with in-page viewer). A tag-driven
  knowledge graph on the Home relates knowledge areas/subareas to content items
  (projects + publications). A research/spike phase characterizes the Lattes XML schema
  before the parser is implemented.
```

# Plano: Site de Portfólio Pessoal Profissional

## 1. Context & Analysis

### Verified facts
- The working directory `c:\Projects\Portifolio` is **empty** and is **not** a git repository (confirmed by directory listing and environment metadata). This is a greenfield build; every file below is new.
- Platform is Windows 11; shell is PowerShell with a Bash tool available. Node/npm-based tooling is the natural fit for a Vite + React project.
- No existing configuration, lockfile, CI, or content exists to reuse or migrate.

### Inputs provided (verified on disk / API)
- **Lattes XML present**: `data/lattes/7075674377712571.xml` — root `CURRICULO-VITAE` (`SISTEMA-ORIGEM-XML="LATTES_OFFLINE"`), **encoding ISO-8859-1**, subject "Cassio Vitor Duvoisin". Sections observed: `DADOS-GERAIS`, `FORMACAO-ACADEMICA-TITULACAO` (`GRADUACAO`, `ENSINO-MEDIO-SEGUNDO-GRAU`), `FORMACAO-COMPLEMENTAR`, `IDIOMAS`, `PRODUCAO-BIBLIOGRAFICA`, `PRODUCAO-TECNICA`, `OUTRA-PRODUCAO`. File is ~4 KB — production sections are largely empty, so **Lattes-derived publications will be sparse**; curated manual content carries most of the Publicações page.
- **GitHub username**: `Cassio-Duvoisin` (confirmed via `api.github.com/users/Cassio-Duvoisin/repos`).
- **Curated projects (exact repo names)**: `eficem_telemetria_26-1` and `MasterMind`. User has not yet organized the rest of GitHub; the curated list starts with these two and grows later.
- **Certificates**: `documents/` folder exists but is **empty** — certificate PDFs are pending.

### Decisions confirmed with the user (do not re-litigate)
- **Lattes data source**: owner-exported **XML** from the Plataforma Lattes, parsed at build time into JSON. (Rejected live scraping due to CAPTCHA/anti-bot fragility on a static host.)
- **Build stack**: **Vite + React + TypeScript**, single-page app, static output for GitHub Pages.
- **Content management**: curated content (selected projects, publications, certificates, tags, areas/subareas) lives as **JSON/Markdown files in the repository**; certificate PDFs live in a repo folder.
- **Language**: **bilingual PT/EN** with a language switcher (i18n across UI and content data).

### Bounded assumptions (scope: this plan; each is cheap to reverse)
- **A1** — GitHub repos are fetched at **build time** in CI into a cached `github-repos.json`, so visitors never hit the GitHub API directly (avoids the 60 req/hr unauthenticated limit and keeps any token server-side). Runtime only reads the committed/generated JSON.
- **A2** — Routing uses `react-router-dom` with a GitHub-Pages-safe strategy (SPA `404.html` redirect or HashRouter) so deep links resolve under a project subpath.
- **A3** — Styling uses **Tailwind CSS** for a consistent, clean, professional look, including a light/dark theme.
- **A4** — i18n uses `react-i18next`; content data files carry parallel `pt`/`en` fields.
- **A5** — The knowledge graph uses a force-directed graph library (`react-force-graph-2d`, canvas-based) driven by the tag taxonomy; it is code-split/lazy-loaded.
- **A6** — Certificate PDFs are rendered with `pdf.js` (via `react-pdf`): first-page thumbnail in a grid, full document in an in-page modal viewer; the viewer is lazy-loaded.
- **A7** — Optional GitHub token for CI fetch is provided as an Actions secret, never committed and never shipped to the client.

## 2. Design Decisions

- **Static-first architecture.** All dynamic-looking data (Lattes, GitHub) is resolved to JSON at build time. The shipped bundle is fully static, so GitHub Pages hosts it with no backend. This is the single most important design consequence of the confirmed decisions.
- **Single content contract.** One TypeScript type layer + runtime validation (Zod) defines projects, publications, certificates, tags, and areas/subareas with bilingual fields. Both the Lattes parser and the GitHub fetch script must emit data conforming to this contract, so downstream UI has one shape to consume.
- **Tag taxonomy is the backbone of the graph.** Areas/subareas and content items are all nodes; tags create the edges. The taxonomy is authored once and referenced by id from every content item, so the graph is derived, not hand-maintained.
- **Build scripts are decoupled from the app.** The Lattes parser and GitHub fetcher are standalone Node scripts run by CI (and locally on demand) that write JSON into a data directory the app imports. They do not run in the browser.
- **Bilingual is a data concern, not a duplication concern.** Content files hold both languages; the UI selects the active language. Avoids maintaining two parallel content trees.

### Temporal Flow (build → deploy)

```mermaid
sequenceDiagram
    participant Dev as Author (commit)
    participant CI as GitHub Actions
    participant LP as Lattes parser
    participant GH as GitHub API
    participant Build as Vite build
    participant Pages as GitHub Pages
    Dev->>CI: push (content + lattes.xml)
    CI->>LP: run parser on lattes.xml
    LP-->>CI: lattes.json (validated)
    CI->>GH: fetch repos (token secret)
    GH-->>CI: github-repos.json (validated)
    CI->>Build: vite build (imports JSON + content)
    Build-->>CI: static dist/
    CI->>Pages: deploy dist/
```

## 3. Implementation Phases

### Phase 1 — Project scaffolding, tooling, and CI deploy skeleton
- **Objective**: A runnable Vite + React + TypeScript project with Tailwind, routing, linting, formatting, a unit-test runner, and a GitHub Actions workflow that builds and deploys to GitHub Pages.
- **Executor Agent**: PlatformEngineer-subagent
- **Wave**: 1
- **Dependencies**: none
- **Files**: `package.json`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `index.html`, `public/404.html`, `src/main.tsx`, `src/App.tsx`, `src/router.tsx`, `.eslintrc`/`eslint.config.js`, `.prettierrc`, `vitest.config.ts`, `src/setupTests.ts`, `.github/workflows/deploy.yml`, `.gitignore`, `README.md` (stub).
- **Tests**: a smoke unit test rendering `App`; `npm run build` produces `dist/`.
- **Acceptance Criteria**: `npm run dev` serves the app; `npm run build` exits 0 and emits `dist/index.html`; `npm run lint` and `npm test` exit 0; the deploy workflow file passes `actionlint`/YAML parse and references the correct Pages base path.
- **Quality Gates**: tests_pass, lint_clean, safety_clear.
- **Failure Expectations**: wrong Vite `base` path breaks asset URLs on Pages — verified by inspecting built asset paths against the intended repo subpath.
- **Steps**: 1) Initialize the Vite React-TS template and pin dependencies. 2) Add Tailwind + PostCSS and a base stylesheet. 3) Add react-router with the Pages-safe base and a 404 redirect. 4) Add ESLint, Prettier, Vitest + React Testing Library and a smoke test. 5) Configure `vite.config` base for the Pages subpath. 6) Author the Actions workflow to build and deploy `dist/` to Pages. 7) Write a stub README documenting scripts.

### Phase 2 — Lattes XML schema research / spike
- **Objective**: Characterize the exported Lattes XML structure and produce a documented field-to-data-model mapping, so the parser is written against known reality rather than a guess. Resolves the highest-impact unknown.
- **Executor Agent**: Researcher-subagent
- **Wave**: 1
- **Dependencies**: none (requires the user-provided sample XML — see Open Questions Q1)
- **Files**: `data/lattes/7075674377712571.xml` (provided), `docs/lattes-mapping.md` (mapping spec).
- **Tests**: mapping doc enumerates each target field (identification, education/formação, professional activity/atuação, research areas/áreas de atuação, publications) with its XML XPath/element source and cardinality; a machine-checkable field checklist is included.
- **Acceptance Criteria**: `docs/lattes-mapping.md` covers every field the site consumes with a concrete XML source path and notes optional/multi-valued fields and encoding; at least one real element per target field is cited from the sample.
- **Quality Gates**: schema_valid (mapping matches the sample), human_approved_if_required.
- **Failure Expectations**: Lattes XML uses uppercase-attribute LMPL/DTD structure with nested repeated elements and Latin-1/UTF encoding quirks — the mapping must record actual element names and encoding, not assumed ones.
- **Steps**: 1) Ingest the provided XML at `data/lattes/7075674377712571.xml` (decode ISO-8859-1). 2) Identify root and major sections. 3) For each site-consumed field, record the exact element/attribute path and cardinality. 4) Note encoding, optional fields, and area-of-knowledge taxonomy fields usable as graph tags. 5) Flag any field the site wants that the XML does not provide (fallback to manual content).

### Phase 3 — Content data model, schema, and validation
- **Objective**: A single typed content contract (projects, publications, certificates, tags, areas/subareas) with bilingual fields and runtime validation, plus seed content files.
- **Executor Agent**: CoreImplementer-subagent
- **Wave**: 2
- **Dependencies**: Phase 1, Phase 2
- **Files**: `src/content/types.ts`, `src/content/schema.ts` (Zod), `content/projects.json`, `content/publications.json`, `content/certificates.json`, `content/taxonomy.json` (areas/subareas + tags), `content/certificates/` (PDF folder + placeholder), `src/content/index.ts` (loader/validator).
- **Tests**: Vitest suite validating every seed file against the Zod schema; a test asserting bilingual fields require both `pt` and `en`; a test asserting every content item's tag ids exist in the taxonomy.
- **Acceptance Criteria**: `npm test` validates all seed content; invalid fixtures are rejected with a clear error; referential integrity (tags → taxonomy) is enforced by a passing test.
- **Quality Gates**: tests_pass, schema_valid, lint_clean.
- **Failure Expectations**: a content item referencing a non-existent tag id silently breaks the graph — the integrity test must fail on such input.
- **Steps**: 1) Define TypeScript types for each content entity with bilingual string fields. 2) Mirror them as Zod schemas. 3) Author the taxonomy (areas → subareas → tags with stable ids). 4) Create seed JSON for projects, publications, certificates. 5) Implement a loader that validates on import and fails the build on invalid data. 6) Write validation + referential-integrity tests.

### Phase 4 — Lattes XML parser (build-time script)
- **Objective**: A standalone Node script that parses the exported Lattes XML into a validated `lattes.json` conforming to the Phase 3 contract (profile summary, education, publications, research areas as tags).
- **Executor Agent**: CoreImplementer-subagent
- **Wave**: 3
- **Dependencies**: Phase 2, Phase 3
- **Files**: `scripts/parse-lattes.ts`, `src/content/generated/lattes.json` (output), `scripts/__tests__/parse-lattes.test.ts`, `package.json` (add `parse:lattes` script).
- **Tests**: unit test running the parser on the Phase 2 sample XML and asserting known values (name, at least one education entry, at least one publication, extracted area tags); output validates against the Zod schema.
- **Acceptance Criteria**: `npm run parse:lattes` produces schema-valid `lattes.json`; the test asserts specific parsed values from the sample; encoding is normalized to UTF-8; missing optional sections degrade gracefully (empty arrays, not crashes).
- **Quality Gates**: tests_pass, schema_valid, safety_clear.
- **Failure Expectations**: encoding mishandling produces mojibake in Portuguese names/titles — the test must assert correct accented characters.
- **Steps**: 1) Load and decode the XML using the Phase 2 mapping. 2) Extract profile, education, professional activity, publications, and area-of-knowledge tags. 3) Map into the content contract with bilingual handling (Lattes is largely PT; EN falls back or is flagged for manual fill). 4) Validate output with the Zod schema and write JSON. 5) Wire an npm script and test against the sample.

### Phase 5 — GitHub repositories fetch (build-time script)
- **Objective**: A standalone Node script that fetches the user's public repos from the GitHub REST API into a validated cached JSON, for merging with the curated project list.
- **Executor Agent**: CoreImplementer-subagent
- **Wave**: 3
- **Dependencies**: Phase 1, Phase 3
- **Files**: `scripts/fetch-github.ts`, `src/content/generated/github-repos.json` (output), `scripts/__tests__/fetch-github.test.ts`, `package.json` (add `fetch:github` script), `.github/workflows/deploy.yml` (wire the step + optional token secret).
- **Tests**: unit test with a mocked GitHub API response asserting the script maps repos to the content contract, sorts by relevance (stars/updated), and validates output; a test asserting failure falls back to an existing committed snapshot rather than crashing the build.
- **Acceptance Criteria**: `npm run fetch:github` writes schema-valid `github-repos.json`; on API failure/rate-limit the build reuses the last committed snapshot and logs a warning; no token value appears in output or client bundle.
- **Quality Gates**: tests_pass, schema_valid, safety_clear.
- **Failure Expectations**: an unauthenticated rate-limit (HTTP 403) mid-build must not fail deploy — the fallback path is required and tested.
- **Steps**: 1) Read the GitHub username from config. 2) Fetch repos (token from env if present) and map to the contract. 3) Sort/filter for relevance and drop forks/archived unless flagged. 4) Validate and write JSON, with fallback to the prior snapshot on error. 5) Wire the CI step with the optional secret and add the mocked test.

### Phase 6 — Layout shell, design system, i18n, and routing
- **Objective**: The application chrome: responsive layout (nav, footer), Tailwind design tokens, light/dark theme, language switcher wired to react-i18next, and route stubs for all pages.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 3
- **Dependencies**: Phase 1, Phase 3
- **Files**: `src/layout/AppShell.tsx`, `src/layout/Nav.tsx`, `src/layout/Footer.tsx`, `src/i18n/index.ts`, `src/i18n/locales/pt.json`, `src/i18n/locales/en.json`, `src/theme/`, `src/components/LanguageSwitcher.tsx`, `src/components/ThemeToggle.tsx`, route stub pages under `src/pages/`.
- **Tests**: RTL tests: language switch changes visible UI strings; theme toggle updates the theme attribute/class; nav links render the expected routes.
- **Acceptance Criteria**: switching language re-renders UI copy; theme toggle persists preference; all page routes resolve without error; layout is responsive (no horizontal overflow at mobile widths, asserted via a component test or story).
- **Quality Gates**: tests_pass, lint_clean.
- **Failure Expectations**: missing i18n keys render raw keys — a test asserts both locale files have identical key sets.
- **Steps**: 1) Configure react-i18next with pt/en resources and detection/persistence. 2) Build the responsive shell with nav, footer, language switcher, theme toggle. 3) Define Tailwind design tokens (colors, spacing, typography) for a clean professional look in both themes. 4) Register route stubs for Home, Projetos, Publicações, Certificados. 5) Add tests including locale key-parity.

### Phase 7 — Content pages: Home, Projetos, Publicações, Certificados
- **Objective**: Implement the four content pages consuming the validated data (Lattes, GitHub, curated content), with the certificate PDF viewer.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 4
- **Dependencies**: Phase 4, Phase 5, Phase 6
- **Files**: `src/pages/Home.tsx`, `src/pages/Projects.tsx`, `src/pages/Publications.tsx`, `src/pages/Certificates.tsx`, `src/components/ProjectCard.tsx`, `src/components/PublicationItem.tsx`, `src/components/CertificateCard.tsx`, `src/components/PdfViewer.tsx` (lazy), plus RTL test files.
- **Tests**: RTL tests: Home renders profile summary from Lattes data; Projetos renders curated + selected GitHub projects with tags; Publicações renders title/abstract/link; Certificados renders a grid and opens the modal viewer on click (viewer mocked/lazy).
- **Acceptance Criteria**: each page renders from real generated/seed data with no console errors; external links use `rel="noopener noreferrer"`; the PDF viewer is code-split (verified by a separate chunk in the build) and opens/closes; empty states render gracefully when a data list is empty.
- **Quality Gates**: tests_pass, lint_clean.
- **Failure Expectations**: eagerly importing pdf.js bloats the main bundle — the build must show the viewer in its own lazy chunk.
- **Steps**: 1) Build Home with a clean hero and key info drawn from Lattes JSON. 2) Build Projetos merging curated projects with GitHub-flagged repos, showing tags. 3) Build Publicações listing title/abstract/link. 4) Build Certificados as a thumbnail grid with a lazy-loaded modal PDF viewer. 5) Add empty/error states and RTL tests per page.

### Phase 8 — Knowledge graph visualization
- **Objective**: An interactive tag-driven graph on the Home relating areas/subareas to content items (projects + publications), with filtering and click-to-highlight related content.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 4
- **Dependencies**: Phase 3, Phase 6 (consumes data from Phases 4–5)
- **Files**: `src/components/KnowledgeGraph.tsx` (lazy), `src/graph/buildGraph.ts` (pure data transform), `src/graph/__tests__/buildGraph.test.ts`, integration into `src/pages/Home.tsx`.
- **Tests**: unit tests on `buildGraph` asserting nodes = areas + subareas + content items and edges derive only from shared tags; a test asserting an isolated item (no tags) is handled; an RTL/interaction test asserting node click emits the expected related-content selection.
- **Acceptance Criteria**: the graph renders from the taxonomy + content with correct node/edge counts (asserted on a fixture); clicking a node highlights connected nodes and lists related content; the graph component is lazy-loaded (separate build chunk); it degrades to a readable fallback when there is no data.
- **Quality Gates**: tests_pass, lint_clean, safety_clear.
- **Failure Expectations**: rebuilding the force simulation on every render causes jank — the graph data must be memoized and the transform kept pure/tested.
- **Steps**: 1) Implement `buildGraph` as a pure function over taxonomy + content, unit-tested. 2) Render with `react-force-graph-2d`, lazy-loaded and memoized. 3) Add filtering by area and click-to-highlight with a related-content panel. 4) Provide a fallback for empty/failed states. 5) Integrate into Home below the hero.

### Phase 9 — End-to-end and accessibility validation
- **Objective**: Automated end-to-end verification of the full built site: navigation, data loading, graph interaction, certificate viewer, language/theme switching, responsiveness, and baseline accessibility.
- **Executor Agent**: BrowserTester-subagent
- **Wave**: 5
- **Dependencies**: Phase 7, Phase 8
- **Files**: `e2e/portfolio.spec.ts`, `playwright.config.ts`, `package.json` (add `test:e2e` script), CI wiring in `.github/workflows/deploy.yml` (run e2e against the production build).
- **Tests**: Playwright specs driving the production build: visit every page, switch language and theme, open a certificate, interact with the graph (click a node → related content appears), verify GitHub projects render, check no console errors; run an automated a11y scan (axe) on each page.
- **Acceptance Criteria**: `npm run test:e2e` passes headless against `vite preview` of the production build; each page loads with zero console errors; the a11y scan reports no critical violations; tests cover mobile and desktop viewports.
- **Quality Gates**: tests_pass, safety_clear, human_approved_if_required.
- **Failure Expectations**: routes that work in dev but 404 on the Pages base path — e2e runs against the production build/preview to catch base-path regressions.
- **Steps**: 1) Configure Playwright with mobile + desktop projects. 2) Write specs for navigation, language, theme, certificate viewer, and graph interaction. 3) Add an axe accessibility scan per page. 4) Run against `vite preview` of the production build. 5) Wire e2e into CI before deploy.

### Phase 10 — Authoring documentation and final polish
- **Objective**: Documentation enabling the owner to maintain the site (add projects/publications/certificates/tags, refresh Lattes XML, run scripts, deploy) plus final README, so the project is operable without re-deriving structure.
- **Executor Agent**: TechnicalWriter-subagent
- **Wave**: 6
- **Dependencies**: Phase 9
- **Files**: `README.md` (final), `docs/content-authoring.md`, `docs/deploy.md`, `docs/lattes-refresh.md`.
- **Tests**: a docs-link/commands check asserting every npm script referenced in the docs exists in `package.json`; markdown lint on docs.
- **Acceptance Criteria**: docs describe every content file's shape and how to add an item; the Lattes refresh procedure (export XML → run parser → commit) is documented; the deploy flow and required Actions secret are documented; every command in the docs exists and runs.
- **Quality Gates**: tests_pass, schema_valid.
- **Failure Expectations**: docs referencing a renamed script drift from reality — the command-existence check must fail on drift.
- **Steps**: 1) Write the content-authoring guide keyed to the Phase 3 contract. 2) Document the Lattes refresh workflow. 3) Document CI deploy and the token secret. 4) Finalize the README with overview, scripts, and structure. 5) Add the command-existence/link check.

## 4. Inter-Phase Contracts

- **Phase 2 → 4**: `docs/lattes-mapping.md` delivers, per site field, the exact XML element/attribute path and cardinality. Downstream validation: the Phase 4 parser test asserts specific values from the same sample, failing if the mapping is wrong.
- **Phase 3 → 4, 5, 7, 8**: `src/content/schema.ts` (Zod) + `types.ts` are the canonical shape. Downstream validation: parser and fetch outputs are validated against these schemas in their own tests; UI consumes only typed data.
- **Phase 4 → 7, 8**: `lattes.json` (validated) supplies profile/education/publications/area-tags. Downstream validation: Home/graph tests assert known Lattes-derived values render.
- **Phase 5 → 7**: `github-repos.json` (validated, with snapshot fallback) supplies repo data. Downstream validation: Projetos test asserts GitHub-flagged projects render.
- **Phase 6 → 7, 8**: layout, i18n keys, theme, and routes. Downstream validation: locale key-parity test + page render tests depend on these keys/routes existing.
- **Phase 3 → 8**: `taxonomy.json` + tag ids on content define graph nodes/edges. Downstream validation: `buildGraph` fixture test asserts node/edge counts.

## 5. Open Questions

- **Q1 — RESOLVED**: Lattes XML provided at `data/lattes/7075674377712571.xml` (ISO-8859-1, LATTES_OFFLINE). Phase 2/4 unblocked. Note: production sections are sparse; publications will lean on curated content.
- **Q2 — RESOLVED (username)**: GitHub username is `Cassio-Duvoisin`. Still open (non-blocking): whether to add a **GitHub token** Actions secret for higher CI rate limits — defaults to unauthenticated fetch with snapshot fallback until provided.
- **Q3 — RESOLVED (initial)**: Curated Projetos start with `eficem_telemetria_26-1` and `MasterMind`; the curated list is a flagged/manual list the user extends after reorganizing GitHub. Note `eficem_telemetria_26-1` is a **fork** and currently has no description/primary language on the API — curated entries should carry hand-written title/summary/tags rather than relying on GitHub metadata.
- **Q4 (Phase 4, still open)**: EN content — Lattes is Portuguese; confirm whether EN fields are hand-filled where Lattes lacks them, or auto-fallback to PT text. Current assumption: fallback to PT with a manual-override option.

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
| ---- | ------ | ---------- | ---------- |
| Lattes XML structure unknown until sample provided | HIGH | High | Dedicated research spike (Phase 2) before the parser; parser tested against the real sample |
| Lattes encoding produces mojibake in PT text | MEDIUM | Medium | Normalize to UTF-8 in parser; tests assert accented characters |
| GitHub API rate-limit/failure breaks build | MEDIUM | Medium | Build-time fetch with committed-snapshot fallback (Phase 5), optional token secret |
| GitHub Pages base-path breaks deep links/assets | MEDIUM | Medium | Vite `base` config + 404 SPA redirect; e2e runs against production preview (Phase 9) |
| Graph + pdf.js bloat bundle / cause jank | MEDIUM | Medium | Lazy-load graph and PDF viewer as separate chunks; memoize pure graph transform |
| Bilingual key/content drift between PT and EN | LOW | Medium | Locale key-parity test; schema requires both languages |
| Token accidentally shipped to client | HIGH | Low | Token only in CI env for the fetch script; never imported into app code; safety_clear gate |

## 7. Semantic Risk Review

| Category | Applicability | Impact | Evidence Source | Disposition |
| -------- | ------------- | ------ | --------------- | ----------- |
| data_volume | applicable | LOW | Personal portfolio: tens of repos, a handful of publications/certificates | resolved (static JSON, no pagination needed) |
| performance | applicable | MEDIUM | `react-force-graph`/`pdf.js` are known heavy client deps | resolved (lazy chunks, memoized pure graph transform; verified by build-chunk check + Phase 9) |
| concurrency | not_applicable | LOW | Static site, no shared mutable server state; build scripts run sequentially in CI | not_applicable (no concurrent writers or shared runtime state) |
| access_control | applicable | LOW | All content is public by design; only concern is the GitHub token | resolved (token is CI-only secret, never in client bundle; A7 + safety_clear gate) |
| migration_rollback | applicable | LOW | Greenfield; content is git-versioned; Pages redeploys are atomic | resolved (git history for content rollback; snapshot fallback for GitHub data) |
| dependency | applicable | MEDIUM | External Lattes XML/DTD, GitHub REST API, third-party graph/PDF libraries | research_phase_added (Phase 2 for Lattes); snapshot fallback for GitHub (Phase 5) |
| operability | applicable | MEDIUM | CI build/deploy, API rate limits, secret management, content refresh workflow | resolved (documented refresh/deploy in Phase 10; fallback + warnings in scripts) |

## 8. Architecture Visualization

```mermaid
flowchart TD
    P1[P1 Scaffold + CI skeleton] --> P3[P3 Content model + schema]
    P2[P2 Lattes XML research] --> P3
    P3 --> P4[P4 Lattes parser]
    P3 --> P5[P5 GitHub fetch]
    P1 --> P6[P6 Shell + i18n + routing]
    P3 --> P6
    P4 --> P7[P7 Content pages]
    P5 --> P7
    P6 --> P7
    P3 --> P8[P8 Knowledge graph]
    P6 --> P8
    P7 --> P9[P9 E2E + a11y]
    P8 --> P9
    P9 --> P10[P10 Docs + polish]
```

```mermaid
sequenceDiagram
    participant U as User
    participant App as SPA (runtime)
    participant Data as Generated JSON
    U->>App: open Home
    App->>Data: read lattes.json + taxonomy + content
    Data-->>App: profile + graph nodes/edges
    App-->>U: hero + knowledge graph
    U->>App: click graph node
    App-->>U: highlight + related projects/publications
    U->>App: open Certificados
    App->>Data: read certificates.json
    App-->>U: PDF grid (lazy viewer on click)
```

## 9. Success Criteria

- `npm run build` produces a static `dist/` that deploys to GitHub Pages, and the deployed site serves all four pages plus the Home knowledge graph without console errors (Phases 1, 7, 8, 9).
- Lattes-derived data (profile, education, publications, area tags) renders on the site from a parsed, schema-valid `lattes.json` (Phases 2, 4, 7).
- Selected GitHub projects render from a build-time cached JSON with a working failure fallback (Phase 5, 7).
- The knowledge graph shows correct nodes/edges from the taxonomy and supports click-to-related-content, validated by unit + e2e tests (Phase 8, 9).
- Certificates render as a grid with a working in-page PDF viewer that is lazy-loaded (Phase 7).
- Language (PT/EN) and theme switching work across the site with locale key parity (Phase 6, 9).
- Baseline accessibility scan reports no critical violations (Phase 9).
- The owner can add content and refresh Lattes/GitHub data following documented procedures whose commands all exist (Phase 10).

## 10. Handoff & Execution Notes

- **Artifact**: this plan at `plans/portfolio-site-plan.md`. Execution reads it and continues from the first phase whose acceptance criteria are unmet — the plan is not inlined in chat.
- **Verify route (LARGE)**: run `/controlflow-claude-code:controlflow-verify` phases 1–3 (structural audit + assumption/mirage + executability cold-start) before implementation.
- **Required inputs — satisfied**: Lattes XML on disk (Q1 ✓), GitHub username `Cassio-Duvoisin` (Q2 ✓), curated seed `eficem_telemetria_26-1` + `MasterMind` (Q3 ✓). All phases can now proceed; optional GitHub token secret (Q2 remainder) and EN-content policy (Q4) can be resolved during Phases 5 and 4 respectively without blocking start.
- **Execution order (waves)**: Wave 1: P1, P2 (disjoint). Wave 2: P3. Wave 3: P4, P5, P6 (disjoint write areas — parallel-safe). Wave 4: P7, P8. Wave 5: P9. Wave 6: P10.
- **Parallelization**: P4/P5/P6 in Wave 3 have disjoint file ownership and may run in parallel; P7/P8 in Wave 4 touch shared Home integration, so serialize their Home edits (P7 first, then P8's Home integration) even if built in parallel.
- **max_parallel_agents**: 3 (reduced from default 10; Vite/Playwright/graph work is resource-intensive).
- **Target execution mode**: inline in the main context per ControlFlow default; the `executor_agent` labels are role hints, not mandatory subagent spawns.

## Progress

- 2026-07-16: All 10 phases implemented (user chose to skip the pre-execution verify route). Site builds, 36 unit tests + 14 Playwright E2E/a11y tests pass, lint clean. Not yet committed/pushed (awaiting user).

## Discoveries

- The working directory is not a git repo; `git init` will be needed before the first commit and before the Pages workflow can run. Existing on-disk assets: `data/lattes/7075674377712571.xml` and an empty `documents/` folder.
- Lattes XML is ISO-8859-1 and only ~4 KB: identification and academic formation are present, but production/publication sections are near-empty. Consequence: the Publicações page will be driven mostly by curated `content/publications.json`, not by the parser.
- GitHub API shows `eficem_telemetria_26-1` is a fork with null description/language; `MasterMind` is source (C++, "Object oriented programing work"). Curated project entries must supply their own title/summary/tags because GitHub metadata is thin.

## Decision Log

- Chose Lattes XML export over live scraping because the static host cannot solve CAPTCHA reliably (user-confirmed).
- Chose build-time GitHub fetch over client-side to avoid exposing visitors to API rate limits and to keep any token server-side (assumption A1).
- Chose Vite + React SPA, files-in-repo content, and bilingual PT/EN (user-confirmed).
- Curated Projetos seed set = `eficem_telemetria_26-1` + `MasterMind` (user-chosen), extendable; curated entries carry hand-authored metadata since GitHub descriptions are sparse.

## Outcomes

- Delivered: Vite+React+TS SPA, Tailwind, bilingual PT/EN, light/dark theme; Home with interactive knowledge graph; Projetos (curated + GitHub metadata); Publicações; Certificados with lazy PDF viewer; GitHub Actions Pages deploy with E2E gate.
- Privacy honored: raw Lattes XML gitignored; parser emits sanitized JSON (no CPF/RG/address/phone/parents), verified by a sanitization test.
- Code-splitting verified: KnowledgeGraph (190 kB) and PdfViewer (374 kB) ship as separate lazy chunks, out of the main bundle.
- Known minor: graph node labels can overlap when nodes cluster before the force layout settles (cosmetic; tunable via force parameters).

## Idempotence & Recovery

- Build scripts (`parse:lattes`, `fetch:github`) are re-runnable and overwrite their generated JSON deterministically; re-running does not duplicate data.
- GitHub fetch falls back to the last committed snapshot on failure, so a failed run does not corrupt state.
- Content and generated JSON are git-versioned; any bad state is recoverable by reverting the commit and redeploying (Pages deploys are atomic).
- To resume after interruption, read this plan and start at the first phase whose acceptance criteria are unmet.
