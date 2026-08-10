```yaml
Status: READY_FOR_EXECUTION
Agent: Planner
Schema Version: 1.2.0
Complexity Tier: LARGE
Confidence: 0.90
Abstain:
  is_abstaining: false
Summary: >
  Six changes to the existing portfolio: (1) load the 12 real certificate PDFs from
  documents/Certificados_Atividades_Complementares into the Certificados page, compressing
  the two ~63 MB scanned files; (2) add a Currículo page that embeds a swappable CV PDF;
  (3) re-theme to a grey/black dark mode and a neutral light mode with an amber/orange
  accent replacing blue; (4) switch typography to a serif (Times New Roman) stack site-wide;
  (5) rework layouts to use the horizontal space better (kill the right-side dead space);
  (6) replace the force-network knowledge graph with a hierarchical circle-packing
  (nested bubbles) visualization where each project appears inside every tag it carries.
  A spike establishes a working PDF-compression method before ingesting certificates.
```

# Plano: Revamp do Portfólio (tema, tipografia, currículo, certificados, grafo)

## 1. Context & Analysis

### Verified facts (read from the repo)
- The site is the existing Vite + React + TS SPA at `c:\Projects\Portifolio` (Tailwind v4, bilingual PT/EN, light/dark via a `dark` class). Build/lint/tests are green as of the previous plan.
- **Design tokens are centralized**: `src/index.css` defines `--color-brand: #2563eb`, `--color-brand-accent: #38bdf8`, `--color-ink`, and `--font-sans: 'Inter'…`. Tailwind v4 compiles `text-brand`/`bg-brand`/`from-brand` to `var(--color-brand)`, so overriding the variable (globally and under `html.dark`) re-themes those usages. `text-brand` and accent utilities appear across ~18 files; neutral greys use hardcoded `slate-*`.
- **Certificates source**: `documents/Certificados_Atividades_Complementares/` holds **12 PDFs**. Ten are ≤3.2 MB; **two are ~63 MB each** (`DEMIBAV_…pdf`, `Instrumentação_de_moldes…pdf`) — over GitHub's 50 MB warning threshold and slow on Pages.
- **Certificates page** already exists with a lazy `react-pdf` modal viewer and reads `content/certificates.json` (currently `[]`). PDFs are served from `public/certificates/`.
- **Graph today**: `src/graph/buildGraph.ts` (pure, tested) + `src/components/KnowledgeGraph.tsx` using `react-force-graph-2d` (canvas, ~190 kB lazy chunk). Data is Area→Subarea→Content links. `src/setupTests.ts` mocks `react-force-graph-2d`.
- **Routing/nav**: `src/router.tsx` (routes under `AppShell`), `src/layout/Nav.tsx` (LINKS array), i18n keys in `src/i18n/locales/{pt,en}.json`.
- **Tooling for compression**: Ghostscript, qpdf, PyMuPDF, pikepdf are **absent**. Present: Python 3 with `pypdf 6.12.2` and `Pillow 12.2.0`; `winget 1.29` is available. `pypdf` alone cannot downsample scanned images meaningfully.

### Decisions confirmed with the user (do not re-litigate)
- **Graph** = hierarchical **circle-packing / nested bubbles** (Área ⊃ Ferramenta/Subárea ⊃ Projeto), implemented with `d3-hierarchy` rendered as **SVG**, replacing `react-force-graph-2d`.
- **Multi-tag** = a project appears as a leaf **inside each tag it has** (duplicated leaves).
- **Big PDFs** = **compress** the two 63 MB files to a reasonable size.
- **Typography** = **serif (Times New Roman) site-wide** (headings + body).

### Bounded assumptions (scope: this plan; cheap to reverse)
- **A1 — Palette**: light theme uses near-black ink text with an **amber/orange accent** (`--color-brand` ≈ `#c2410c` orange-700, chosen for AA contrast on white); dark theme uses **greys/near-black surfaces** (`#0a0a0a`/`#141414`) with a brighter amber accent (`#f59e0b`) via a `.dark` variable override. Exact hues tunable; a11y tests gate contrast.
- **A2 — Serif stack**: `'Times New Roman', Times, Georgia, 'Nimbus Roman', serif` — all system/local fonts, so no external font request (keeps CSP/offline-clean). No web-font download.
- **A3 — CV file**: the Currículo page reads `public/curriculo/curriculo.pdf`; the owner swaps this file to update. If absent, the page shows a graceful "indisponível" state with guidance.
- **A4 — Certificate metadata**: titles/issuers/dates/tags are inferred from filenames as a first pass; the owner refines them in `content/certificates.json`.
- **A5 — Inline CV viewer**: the Currículo page embeds the PDF inline (not only a modal), with a download link and an "open in new tab" fallback, reusing the pdf.js setup.
- **A6 — Compression target**: reduce each 63 MB file to well under 10 MB while keeping it legible; if no method achieves a usable result, fall back to an external link for those two certificates only (page still lists them).

## 2. Design Decisions

- **Theme via CSS variable overrides.** Keep using `text-brand`/`bg-brand` and add a `.dark` override block that redefines `--color-brand` and background/ink variables. This re-themes the whole site from `index.css` without touching every component. Hardcoded `slate-*` greys already suit a grey/black scheme and mostly stay.
- **Serif from one place.** Change `--font-sans` value (and/or `html { font-family }`) to the serif stack; every component inherits. Optionally rename the token to `--font-serif` for clarity, but changing the value alone is the minimum viable change.
- **Circle-packing replaces the force graph.** `d3-hierarchy`'s `pack()` produces exactly the "big circle containing smaller circles" the user described. A project with N tags becomes N leaves (one per tag path), so it visibly belongs to multiple areas. Rendered as SVG for crisp text, interactivity, and accessibility (no canvas). This removes the heavy `react-force-graph-2d` dependency.
- **Compression is a spike, not an assumption.** No image-capable PDF tool is installed, so a research phase establishes a working method (install Ghostscript via winget, or `pip install pymupdf` and downsample images) before certificate ingestion, with an external-link fallback so the feature ships regardless.
- **Layout: content-first widths.** Replace narrow `max-w-2xl` text columns with two-column arrangements (main content + right rail for education/languages/links) and wider grids, so the right side is used. `AppShell` keeps a sane max width but sections fill it.

### Temporal Flow (build/runtime interactions)

```mermaid
sequenceDiagram
    participant Owner
    participant Repo
    participant Build as Vite build
    participant Site
    Owner->>Repo: drop curriculo.pdf + certificate PDFs (2 compressed)
    Owner->>Repo: edit certificates.json + taxonomy.json
    Repo->>Build: import content + generated JSON
    Build->>Build: validate (Zod) + build pack hierarchy
    Build-->>Site: static dist (SVG graph, serif theme)
    Site->>Site: Currículo embeds public/curriculo/curriculo.pdf
```

## 3. Implementation Phases

### Phase 1 — Theme tokens: grey/black + amber/orange, serif typography
- **Objective**: Re-theme the whole site (colors + fonts) from the design tokens, with AA-safe accents in both themes.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 1
- **Dependencies**: none
- **Files**: `src/index.css` (tokens, `.dark` overrides, body/ink colors, `font-family`), `public/favicon.svg` (recolor to accent), possibly `src/components/ThemeToggle.tsx`/`LanguageSwitcher.tsx` if any hardcoded blue remains, `index.html` (lang/font meta only).
- **Tests**: an extended a11y/theme check is deferred to Phase 8; here, a Vitest snapshot/assertion that `getComputedStyle` on `:root` exposes the new `--color-brand`, or a simple test asserting `index.css` contains the serif stack and no `#2563eb`.
- **Acceptance Criteria**: `--color-brand` is amber/orange in light and a brighter amber under `.dark`; body/surfaces are grey/near-black in dark; `font-family` resolves to the serif stack; `npm run build` emits CSS containing the serif family and the new accent; no remaining `#2563eb`/blue brand token.
- **Quality Gates**: tests_pass, lint_clean, schema_valid.
- **Failure Expectations**: orange text on white easily fails AA (orange-600 ≈ 3.8:1) — the chosen light accent must be dark enough (orange-700+) and is verified by the Phase 8 axe scan.
- **Steps**: 1) Replace `--font-sans` value with the serif stack (A2). 2) Set light `--color-brand` to an AA-safe amber/orange and `--color-brand-accent` to a warm secondary. 3) Add a `html.dark` block overriding `--color-brand` (brighter amber) and background/ink to greys/near-black. 4) Recolor the favicon accent. 5) Sweep components for any hardcoded blue and route it through the token.

### Phase 2 — Spike: establish a PDF compression method for the 63 MB files
- **Objective**: Produce a reproducible way to shrink the two ~63 MB scanned certificates to <10 MB while legible, or conclude that the external-link fallback is required.
- **Executor Agent**: PlatformEngineer-subagent
- **Wave**: 1
- **Dependencies**: none
- **Files**: `scripts/compress-pdf.md` (documented method/command) or `scripts/compress-pdfs.py`; compressed outputs staged for Phase 3; `docs/certificates.md` (draft note).
- **Tests**: a check asserting each produced file is <10 MB and opens (page count > 0 via `pypdf`); a visual spot-check recorded in the doc.
- **Acceptance Criteria**: both large PDFs are reduced to <10 MB and remain readable, with the exact command/script documented and re-runnable; OR a clear determination that compression is infeasible with available tooling, triggering the A6 external-link fallback (recorded).
- **Quality Gates**: safety_clear, human_approved_if_required.
- **Failure Expectations**: `pypdf` re-save barely shrinks scanned image PDFs — the method must downsample images (Ghostscript `-dPDFSETTINGS=/ebook` or PyMuPDF image re-encode), not just re-serialize.
- **Steps**: 1) Attempt `winget install ArtifexSoftware.GhostScript`; if it lands, use `gs -dPDFSETTINGS=/ebook` to downsample. 2) Else `pip install pymupdf` and re-encode/downsample page images to ~150 DPI. 3) Verify sizes and legibility; document the exact command. 4) If neither yields a usable file, mark those two for the external-link fallback and record it.

### Phase 3 — Certificates ingestion (12 PDFs) + content
- **Objective**: Place all certificate PDFs (compressed where needed) in `public/certificates/` and populate `content/certificates.json` with all 12 entries.
- **Executor Agent**: CoreImplementer-subagent
- **Wave**: 2
- **Dependencies**: Phase 2
- **Files**: `public/certificates/*.pdf` (copied + renamed to slugs), `content/certificates.json`, external-link fields for any fallback items.
- **Tests**: extend `src/content/content.test.ts` to assert every `certificates.json` entry validates, each `file` path exists under `public/certificates/` (or has an `url` when using the external fallback), and tags resolve in the taxonomy.
- **Acceptance Criteria**: 12 certificates render on the Certificados page from real files; each opens in the viewer (or via external link for fallback items); no PDF in `public/certificates/` exceeds ~10 MB; `npm test` passes the file-existence + integrity checks.
- **Quality Gates**: tests_pass, schema_valid, safety_clear.
- **Failure Expectations**: a filename/path mismatch silently yields a broken viewer — the file-existence test must fail on any missing `file`.
- **Steps**: 1) Copy the 10 small PDFs and the 2 compressed ones into `public/certificates/` with clean kebab-case names. 2) Author `certificates.json` entries (bilingual title, issuer, date, tags) inferred from filenames (A4). 3) For any fallback item, set `url` instead of a local `file` and adjust the card. 4) Add the file-existence test.

### Phase 4 — Currículo page with embedded, swappable CV PDF
- **Objective**: A new `/curriculo` route that embeds `public/curriculo/curriculo.pdf` inline with download + graceful missing state, linked from the nav.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 2
- **Dependencies**: Phase 1
- **Files**: `src/pages/Curriculo.tsx`, `src/components/PdfInline.tsx` (or extend `PdfViewer` with an inline mode), `src/router.tsx`, `src/layout/Nav.tsx` (add link), `src/i18n/locales/{pt,en}.json` (nav + page keys), `public/curriculo/.gitkeep`.
- **Tests**: RTL test that the Currículo route renders its heading and, when no PDF is present, shows the "indisponível" state with a documented path; nav includes the Currículo link; locale key parity holds.
- **Acceptance Criteria**: `/curriculo` resolves, renders the CV inline when the file exists and a graceful fallback + download link when it does not; the pdf.js worker stays in its own lazy chunk; nav shows the new link in both languages.
- **Quality Gates**: tests_pass, lint_clean.
- **Failure Expectations**: eager PDF import bloats the main bundle — the inline viewer must remain lazy-loaded (separate chunk in the build output).
- **Steps**: 1) Build an inline pdf.js viewer (lazy) reusing the existing worker setup. 2) Create the Curriculo page consuming `public/curriculo/curriculo.pdf` with missing-file handling and a download button. 3) Register the route and nav link; add i18n keys (with PT/EN parity). 4) Add the `public/curriculo/` folder placeholder. 5) Add RTL tests.

### Phase 5 — Hierarchy data model: taxonomy + pack builder (project per tag)
- **Objective**: Expand the taxonomy toward Área → Ferramenta/Subárea, re-tag projects accordingly, and produce a pure, tested hierarchy builder that duplicates each project under every tag it holds.
- **Executor Agent**: CoreImplementer-subagent
- **Wave**: 2
- **Dependencies**: none (schema already supports Area→Subarea; content edits only)
- **Files**: `content/taxonomy.json` (broader areas + tool/skill subareas), `content/projects.json` (re-tag), `src/graph/buildPack.ts` (+ `src/graph/buildPack.test.ts`), retire or repurpose `src/graph/buildGraph.ts`/`buildGraph.test.ts`.
- **Tests**: unit tests asserting the hierarchy has area→subarea→project levels, a project with K tags yields K leaves, an untagged project is handled, and counts match a fixture; referential integrity still holds.
- **Acceptance Criteria**: `buildPack` returns a d3-consumable hierarchy (root→areas→subareas→project leaves) derived purely from taxonomy + tagged content; a multi-tag project appears once per tag; `npm test` covers counts and edge cases.
- **Quality Gates**: tests_pass, schema_valid, lint_clean.
- **Failure Expectations**: a project tagged with an unknown subarea would vanish from the pack — the builder must surface/skip it deterministically and a test must assert the behavior.
- **Steps**: 1) Reshape `taxonomy.json` so areas are broad (e.g., Eletrônica, Computação, Mecânica) with tool/skill subareas (e.g., KiCad, Python). 2) Re-tag `projects.json` to the new subareas. 3) Implement `buildPack` producing the nested hierarchy with per-tag leaf duplication. 4) Port/retire the old `buildGraph`. 5) Write the hierarchy unit tests.

### Phase 6 — Circle-packing knowledge graph (SVG), replacing the force graph
- **Objective**: A hierarchical nested-bubble visualization using `d3-hierarchy` in SVG, interactive and lazy, wired into the Home; remove `react-force-graph-2d`.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 3
- **Dependencies**: Phase 1, Phase 5
- **Files**: `src/components/KnowledgeGraph.tsx` (rewrite), `package.json` (add `d3-hierarchy` + `@types/d3-hierarchy`, remove `react-force-graph-2d`), `src/setupTests.ts` (drop/adjust the force-graph mock), `src/pages/Home.tsx` (integration), possibly `src/graph/pack.ts` for the layout call.
- **Tests**: RTL test that the graph renders area/subarea/project circles from a fixture and that clicking an area focuses it / clicking a project surfaces its details (DOM-driven, since SVG is testable unlike canvas); build shows the graph in its own lazy chunk.
- **Acceptance Criteria**: Home shows nested bubbles (areas containing subareas containing projects) themed with the new palette; clicking a bubble zooms/focuses and lists related content; component is lazy-loaded; `react-force-graph-2d` is gone from the bundle; empty/degenerate data renders a fallback.
- **Quality Gates**: tests_pass, lint_clean, safety_clear.
- **Failure Expectations**: circle-packing needs a non-zero container size; a 0-width mount collapses the layout — sizing must be measured (ResizeObserver) with a sensible default, asserted by a render test.
- **Steps**: 1) Add `d3-hierarchy`; remove the force lib and its mock. 2) Compute `pack()` layout from `buildPack` output, memoized. 3) Render nested `<circle>` + labels in SVG with area colors; add hover/click focus and a related-content panel. 4) Make it lazy and responsive with a fallback. 5) Integrate into Home; add RTL/interaction tests.

### Phase 7 — Layout rework: use the horizontal space
- **Objective**: Eliminate the right-side dead space by moving to content-first two-column layouts and wider grids across pages.
- **Executor Agent**: UIImplementer-subagent
- **Wave**: 4
- **Dependencies**: Phase 1, Phase 4, Phase 6
- **Files**: `src/pages/Home.tsx`, `src/pages/Projects.tsx`, `src/pages/Publications.tsx`, `src/pages/Certificates.tsx`, `src/pages/Curriculo.tsx`, `src/layout/AppShell.tsx`, `src/components/Section.tsx`.
- **Tests**: a responsive assertion (component test or Playwright in Phase 8) that main content spans the container at ≥lg widths and there is no persistent empty right column; no horizontal overflow at mobile widths.
- **Acceptance Criteria**: at desktop widths, hero and sections use the full content width (e.g., text + right rail), removing the large blank right region; mobile remains single-column with no horizontal scroll; visual review confirms improved density.
- **Quality Gates**: tests_pass, lint_clean.
- **Failure Expectations**: widening text lines hurts readability — long-form text keeps a comfortable measure via a right rail rather than full-bleed paragraphs.
- **Steps**: 1) Restructure the Home hero into two columns (intro + quick facts/links) and place the graph full-width. 2) Move education/languages into a right rail. 3) Widen Projetos/Certificados grids and align headers. 4) Audit each page for dead right space and mobile overflow.

### Phase 8 — Tests, E2E and accessibility for the revamp
- **Objective**: Update and extend automated verification for the new page, new graph, new theme, and layout.
- **Executor Agent**: BrowserTester-subagent
- **Wave**: 5
- **Dependencies**: Phase 3, Phase 6, Phase 7
- **Files**: `e2e/portfolio.spec.ts` (add Currículo, certificate open, new-graph interaction, dark greyscale), unit test updates across changed modules, `playwright.config.ts` if needed.
- **Tests**: Playwright — Currículo renders/serves the CV (or fallback), a certificate opens in the viewer, the circle-packing graph renders SVG and responds to a click, language/theme still work, and axe reports no serious/critical violations with the new amber/serif palette on every page including `/curriculo`.
- **Acceptance Criteria**: `npm test` and `npm run test:e2e` pass on desktop + mobile; axe shows zero serious/critical violations across all pages with the new palette; the certificate viewer and CV embed work end-to-end.
- **Quality Gates**: tests_pass, safety_clear, human_approved_if_required.
- **Failure Expectations**: the new amber accent on light backgrounds is the most likely contrast regression — the axe scan must cover it and fail if it slips below 4.5:1.
- **Steps**: 1) Update unit tests for the removed force graph and new modules. 2) Add E2E for Currículo and certificate opening. 3) Add an SVG-graph interaction test. 4) Re-run axe on all pages; fix any contrast regressions from the new palette.

### Phase 9 — Documentation update
- **Objective**: Refresh docs for the new page, populated certificates, taxonomy hierarchy, PDF-compression procedure, and CV update flow.
- **Executor Agent**: TechnicalWriter-subagent
- **Wave**: 6
- **Dependencies**: Phase 8
- **Files**: `docs/content-authoring.md`, `docs/certificates.md` (compression + adding certs), `README.md`, possibly `docs/deploy.md` (large-asset note).
- **Tests**: the existing docs-consistency test (`scripts/__tests__/docs.test.ts`) still passes and covers new referenced files/scripts.
- **Acceptance Criteria**: docs describe how to add/swap the CV PDF, add certificates (incl. compressing large scans), and author the hierarchical taxonomy; every referenced path/command exists (docs test green).
- **Quality Gates**: tests_pass, schema_valid.
- **Failure Expectations**: docs referencing a renamed file/script drift — the consistency test must fail on drift.
- **Steps**: 1) Document the CV update flow (swap `public/curriculo/curriculo.pdf`). 2) Document certificate authoring + the compression command from Phase 2. 3) Document the new taxonomy hierarchy and graph. 4) Update the README feature list. 5) Ensure the docs test covers new references.

## 4. Inter-Phase Contracts

- **Phase 2 → 3**: the spike delivers compressed PDFs (<10 MB) or a documented external-link fallback. Downstream validation: Phase 3's file-existence/size test.
- **Phase 1 → 4, 6, 7**: the token/theme layer. Downstream validation: axe contrast (Phase 8) and visual density (Phase 7).
- **Phase 5 → 6**: `buildPack` output shape (root→areas→subareas→project leaves). Downstream validation: Phase 6 render test asserts levels/circles from the same fixture.
- **Phase 3/4/6 → 7**: pages/components to lay out. Downstream validation: Phase 7 layout + Phase 8 no-overflow tests.
- **All → 8/9**: complete UI + content. Downstream validation: E2E/a11y suite and docs-consistency test.

## 5. Open Questions

- **Q1 (Phase 4)**: The CV PDF is not yet in the repo. The page ships with a graceful missing state; the owner drops `public/curriculo/curriculo.pdf` to activate it.
- **Q2 (Phase 3)**: Certificate titles/issuers/dates/tags are inferred from filenames initially; the owner should refine `certificates.json` for accuracy.
- **Q3 (Phase 5)**: The exact new taxonomy (which broad areas and which tools/skills as subareas) will be proposed and is expected to be refined by the owner.
- **Q4 (Phase 1)**: Exact accent hues (amber vs orange) are an assumption; tunable after seeing them, constrained by AA contrast.

## 6. Risks

| Risk | Impact | Likelihood | Mitigation |
| ---- | ------ | ---------- | ---------- |
| No image-capable PDF compressor installed | HIGH | High | Spike (Phase 2): winget Ghostscript or `pip install pymupdf`; external-link fallback if infeasible |
| 63 MB PDFs committed by mistake | MEDIUM | Medium | Compress before adding; Phase 3 size test rejects >10 MB in `public/certificates/` |
| New amber accent fails AA contrast on light bg | MEDIUM | High | Use orange-700+ for text; axe scan gate (Phase 8) |
| Circle-packing can't place multi-tag projects | LOW | Low | Duplicate project as a leaf per tag (confirmed approach); unit-tested builder |
| Removing react-force-graph breaks tests/mocks | MEDIUM | Medium | Update `setupTests` mock and graph tests in the same phase (6/8) |
| Serif body text hurts readability/density | LOW | Medium | Tune size/line-height; layout phase keeps comfortable measure |
| Taxonomy re-tag breaks referential integrity | MEDIUM | Medium | Integrity test already enforces tag→taxonomy; runs in Phase 5 |

## 7. Semantic Risk Review

| Category | Applicability | Impact | Evidence Source | Disposition |
| -------- | ------------- | ------ | --------------- | ----------- |
| data_volume | applicable | MEDIUM | 12 PDFs incl. two 63 MB scans (`documents/…`) | resolved (compress in P2/P3; size test) |
| performance | applicable | MEDIUM | SVG circle-packing (small N) + PDF weight on Pages | resolved (compressed assets, lazy viewers/graph, memoized pack) |
| concurrency | not_applicable | LOW | Static site, no shared mutable runtime state | not_applicable (no concurrent writers) |
| access_control | applicable | LOW | All content public by design; CV PDF intentionally public | resolved (public assets; no secrets added) |
| migration_rollback | applicable | MEDIUM | Taxonomy re-tag + graph library swap change existing data/deps | resolved (Zod + integrity tests; git rollback; atomic Pages redeploy) |
| dependency | applicable | MEDIUM | Add `d3-hierarchy`; remove `react-force-graph-2d`; compression tooling absent | research_phase_added (P2); dep swap contained in P6 |
| operability | applicable | MEDIUM | Reproducible PDF compression, large-asset handling, deploy | resolved (documented command in P2/P9; fallback path) |

## 8. Architecture Visualization

```mermaid
flowchart TD
    P1[P1 Theme tokens + serif] --> P4[P4 Curriculo page]
    P1 --> P6[P6 Circle-packing graph]
    P1 --> P7[P7 Layout rework]
    P2[P2 PDF compression spike] --> P3[P3 Certificates ingestion]
    P5[P5 Taxonomy + pack builder] --> P6
    P3 --> P7
    P4 --> P7
    P6 --> P7
    P3 --> P8[P8 Tests + E2E + a11y]
    P6 --> P8
    P7 --> P8
    P8 --> P9[P9 Docs]
```

```mermaid
sequenceDiagram
    participant U as User
    participant Home
    participant Pack as buildPack
    participant Cert as Certificados
    U->>Home: open
    Home->>Pack: taxonomy + tagged projects
    Pack-->>Home: root→areas→subareas→project leaves
    Home-->>U: nested bubbles (SVG)
    U->>Home: click a project bubble
    Home-->>U: focus + related content
    U->>Cert: open a certificate
    Cert-->>U: PDF (compressed) in viewer
```

## 9. Success Criteria

- The Certificados page lists all 12 certificates from real files, none over ~10 MB, each viewable (or via external link for any fallback item) (P2, P3, P8).
- A `/curriculo` page embeds the CV PDF inline with download, updatable by swapping one file, with a graceful missing state (P4, P8).
- The site reads as grey/black in dark mode and neutral-with-amber/orange in light mode, in a serif typeface site-wide, with zero serious/critical a11y violations (P1, P8).
- The Home graph is a hierarchical nested-bubble visualization where projects appear inside each of their tags, interactive and lazy, with `react-force-graph-2d` removed (P5, P6, P8).
- Pages use the horizontal space with no large right-side dead area, and no mobile horizontal overflow (P7, P8).
- Docs cover the CV/certificate/taxonomy/compression workflows; the docs-consistency test passes (P9).

## 10. Handoff & Execution Notes

- **Artifact**: this plan at `plans/portfolio-revamp-plan.md`. Execution reads it and continues from the first phase whose acceptance criteria are unmet — not inlined in chat.
- **Verify route (LARGE)**: run `/controlflow-claude-code:controlflow-verify` phases 1–3 before implementation.
- **Required inputs**: CV PDF (Q1) to fully light up Phase 4; certificate metadata refinement (Q2) and taxonomy shape (Q3) can be iterated after a first pass. Phases 1, 2, 5 can start immediately.
- **Execution order (waves)**: Wave 1: P1, P2. Wave 2: P3, P4, P5 (disjoint files — parallel-safe). Wave 3: P6. Wave 4: P7. Wave 5: P8. Wave 6: P9.
- **Parallelization**: P3 (certs/content), P4 (curriculo page/router/nav), P5 (taxonomy/graph-data) touch disjoint files and may run in parallel; P7 serializes after them since it edits the same pages.
- **max_parallel_agents**: 3.
- **Target execution mode**: inline in the main context per ControlFlow default; `executor_agent` labels are role hints.

## Progress

- 2026-07-21: All 9 phases implemented (user skipped the pre-execution verify route). 41 unit tests + 16 Playwright E2E/a11y tests pass; lint and build clean. Not yet committed.

## Discoveries

- Compression tooling gap: Ghostscript/qpdf/PyMuPDF/pikepdf absent; only `pypdf` + `Pillow` present (Python) and `winget` available — hence the Phase 2 spike.
- Two certificate PDFs are ~63 MB (scanned), the dominant asset risk for a Pages repo.
- Theme is centralized on `--color-brand`/`--font-sans`, so recolor + serif switch are low-blast-radius from `index.css`.

## Decision Log

- Chose circle-packing (d3-hierarchy, SVG) over grouped force-graph or tree — best matches the user's "circle that contains smaller circles" and removes a heavy canvas dep (user-confirmed).
- Chose to duplicate a project as a leaf under each of its tags (user-confirmed).
- Chose to compress the two 63 MB PDFs, with an external-link fallback if tooling can't (user-confirmed direction; fallback is planner's risk control).
- Chose serif site-wide (headings + body) per explicit user request.

## Outcomes

- Theme: serif (Times) site-wide, neutral grey/black surfaces, amber/orange accent (blue removed), theme-aware via `.dark` variable overrides.
- Certificates: all 12 ingested to `public/certificates/` — two 63 MB scans compressed to ~0.1 MB (PyMuPDF, 130 DPI), two CPF-bearing PDFs redacted (verified no leak). `documents/` gitignored.
- New `/curriculo` page with a lazy inline PDF viewer + graceful missing-file state (owner drops `public/curriculo/curriculo.pdf`).
- Graph replaced with SVG circle-packing (d3-hierarchy): area ⊃ subarea ⊃ item, item duplicated per tag, empty branches pruned. Chunk shrank 190 kB → 9.8 kB (react-force-graph removed).
- Layout: two-column hero with an info card removes the right-side dead space.
- Privacy win surfaced during execution: CPF found on 2 certificates → redacted before publishing.
- Known minor: a couple of graph subarea labels can still overlap for small/adjacent areas (cosmetic).

## Idempotence & Recovery

- Content and generated JSON are git-versioned; taxonomy/certificate edits are revertible by reverting the commit and redeploying (atomic Pages deploy).
- PDF compression is a one-time asset transform with a documented, re-runnable command; originals remain in `documents/` (gitignored working area) for re-compression.
- The graph library swap is contained to Phase 6; if the SVG graph regresses, reverting that phase restores the prior force graph from git history.
- To resume after interruption, read this plan and start at the first phase whose acceptance criteria are unmet.
```
