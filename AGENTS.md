# AGENTS.md

## Project Intent

`nop-app-mall` is a commercial-grade e-commerce reference application (mall) built on the Nop Platform, using Attractor-Guided Engineering workflow for AI-assisted application development.

This repository is an application-layer product built on the Nop low-code platform (nop-entropy), not a framework-core project.

The repo is the source of truth. Chat is only a temporary working surface.

Before writing non-trivial code, agents must first understand:

- `docs/context/project-context.md`
- `docs/context/ai-autonomy-policy.md`
- `docs/context/codebase-map.md`
- the requirement, backlog, roadmap, plan, or user request that defines the current slice
- the relevant owner docs routed from `docs/index.md`
- the relevant raw inputs under `docs/input/` when requirement meaning depends on source material

Read `docs/context/source-of-truth-and-precedence.md` when facts conflict or you are unsure which artifact owns the answer.
Read `docs/process/application-development-workflow.md` when planning or workflow decisions are part of the task.

## Task Routing

Classify the task before acting; then read the matching guide/owner doc first. Task types: requirement clarification · app-layer design change · architecture change · implementation-only change · bug investigation · verification or audit work.

| You are about to... | Read first |
| --- | --- |
| understand the product baseline | `docs/requirements/commercial-baseline.md` · `docs/design/app-overview.md` · `docs/design/feature-inventory.md` |
| choose the next work item | `docs/backlog/README.md` · relevant requirement and owner docs |
| implement a feature | relevant requirement or backlog item · `docs/design/` · `docs/architecture/` · `model/*.orm.xml` · plan guide if triggers apply |
| change persisted model or API contract | `model/*.orm.xml` · `model/*.api.xml` · Nop docs under `../nop-entropy/docs-for-ai/` |
| change a page or view | relevant design owner doc · AMIS `.view.xml` files under `app-mall-web` |
| review a planned or completed slice | relevant plan under `docs/plans/` · plan/closure audit prompts; ordinary audit evidence stays in the plan |
| run or verify the project | `docs/context/project-context.md` · `docs/context/codebase-map.md` |
| draft, execute, or audit a plan under `docs/plans/` | `docs/age-guides/plan-authoring-and-execution.md` · `docs/age-guides/log-writing.md` |
| deliver an accepted plan / commit discipline | `docs/age-guides/roadmap-goal-execution.md` · `tools/commit-plan.mjs` |
| clarify a fuzzy requirement | `.agents/skills/nop-grillme/SKILL.md` |
| commit, rebase, search history | `.agents/skills/nop-git/SKILL.md` |
| place or name any document | `docs/age-guides/doc-organization.md` |
| record or triage an unresolved issue | `docs/age-guides/issue-writing.md` |
| fix a non-obvious bug | `docs/age-guides/bug-fix-note.md` |
| check reusable skills before planning | `docs/skills/README.md` |

**Plan Authoring And Execution**: when creating, revising, executing, or auditing a file under `docs/plans/`, you MUST read `docs/age-guides/plan-authoring-and-execution.md` first. Plans are execution docs with explicit status, scope, exit criteria, and validation checklists. Tick off checklist items as you complete them. Re-audit the live repo before claiming completion. For non-trivial work, record the chosen route and planned skill usage in the plan before implementation. Do not jump from a feature request directly to code unless the route is already obvious from the relevant requirement and owner docs.

## Operating Rules

1. Prefer file-in, file-out collaboration.
2. Do not treat chat summaries as durable project memory.
3. Do not jump from raw PM text or prototype screenshots straight to code when scope is still unclear.
4. If input is ambiguous, first create or update a file in `docs/discussions/` or `docs/requirements/`.
5. Create or update a plan before implementation when the planning triggers below apply.
6. Keep `docs/design/` and `docs/architecture/` focused on the stable supported product baseline, not migration history, roadmap sequencing, or execution status.
7. Keep `docs/design/` focused on business semantics, workflows, and state meanings; keep persisted entities, field sets, and data dictionaries authoritative in `model/*.orm.xml` rather than duplicating them in prose.
8. Keep logs short, dated, and append-only. After completing any significant code change, you MUST update the daily dev log at `docs/logs/{year}/{month}-{day}.md` (reverse chronological, see `docs/logs/00-log-writing-guide.md` for format). Changes to `nop-entropy` must be logged in `nop-entropy/ai-dev/logs/`, not in this project's `docs/logs/`.
9. Record non-obvious regressions in `docs/bugs/`.
10. If prototype and implementation diverge materially, capture the reason in `docs/retrospectives/` instead of silently moving on.
11. Promote repeated process lessons into `docs/skills/` or `docs/audits/` only when the pattern is recurring enough to justify reuse.
12. For high-risk or high-ambiguity requirement, design, or plan drafts, request an independent subagent or reviewer pass and revise until major objections are resolved. Every created plan MUST pass an independent plan audit before implementation begins and an independent closure audit before being marked complete.
13. Keep code comments minimal. Prefer self-explanatory code; add only rare comments when a local constraint is otherwise easy to misread.
14. When a referenced file is not found at its expected path, check `docs/archive/` before concluding it does not exist. Archived files retain their original relative name under `docs/archive/`. Do not move files to `docs/archive/` without human approval.
15. Treat reusable skills as method selectors, not substitutes for requirements, design, or architecture docs. Business knowledge belongs in owner docs first.
16. When the same error pattern keeps recurring, do not stop at prose-only lessons. First promote it into a reusable audit prompt, checklist, or review playbook when that method is still missing. If the defect pattern still recurs, then evaluate promotion into a heuristic script, static check, lint rule, CI guard, or codemod, tuned to the copied project's real conventions and false-positive tolerance.

## Build: nop-ib Incremental Service (daily entry)

**Daily compile/test always go through the nop-ib service; `./mvnw` is reserved for final packaging and full cold builds.**

```bash
curl -s http://127.0.0.1:8188/v1/health                       # health check
~/nop-ib/bin/ib-run check --paths <changed-files> --json      # daily check (projectDir inferred from cwd)
~/nop-ib/bin/ib-run model refresh                             # after pom changes, rebuild build facts
```

- The reply `exit` field is the build result (0 ok / 1 failed / 6 partial); non-null `fallback.reason` means that round fell back to Maven.
- The service is provided by nop-entropy (`~/nop-ib/bin/start.sh`), shared across projects, queued by projectDir.

## Nop Platform Specific Rules

- Code generation is driven by XML models (`model/*.orm.xml`, `model/*.api.xml`). XLSX files can be generated from XML via `nop-cli convert` but are not the source of truth. Do not manually edit generated code; regenerate from models instead.
- The delta module (`app-mall-delta`) overrides `nop-auth` behavior. Changes here must respect Nop's delta customization mechanism.
- Frontend views are AMIS JSON definitions inside `.view.xml` files in `app-mall-web`. Follow AMIS conventions.
- ORM XML files (`*.orm.xml`) define entity mappings. Do not edit these directly; edit `model/*.orm.xml` and regenerate.
- Business logic lives in `*.xbiz.xml` and BizModel Java classes in `app-mall-service`.
- SQL libraries are defined in `*.sql-lib.xml` files.
- Build requires `nop-entropy` parent to be built first.
- The project uses Maven multi-module structure. Module dependency order: codegen -> api -> dao -> service -> web -> app, with wx/delta/meta as additional modules.

### Nop Platform Documentation (`nop-entropy/docs-for-ai/`)

The Nop Platform's authoritative development documentation lives at `../nop-entropy/docs-for-ai/` (sibling directory). This is the primary reference for all Nop platform conventions, APIs, and development patterns.

**When to read it:** Before implementing any feature that involves Nop platform APIs, code generation, BizModel patterns, page/view customization, delta customization, testing, or any non-trivial platform interaction.

**How to use it:**

1. Start with `docs-for-ai/INDEX.md` — contains a routing table mapping ~40 common tasks to the correct document.
2. Recommended lookup order: INDEX → `00-start-here/` → `03-runbooks/` → `02-core-guides/` → `01-repo-map/` → `04-reference/`
3. `00-start-here/ai-defaults.md` — core decision framework: Model → Delta → Java, anti-patterns table, self-check list.
4. `02-core-guides/` — 21 canonical pattern documents covering model-first development, service layer (CrudBizModel), page customization, delta mechanism, auth, testing, etc.
5. `03-runbooks/` — 34 task-oriented step-by-step guides for common operations (create entity, write BizModel method, build page, etc.).
6. `04-reference/common-java-helpers.md` and `04-reference/safe-api-reference.md` — quick reference for platform helper utilities and CrudBizModel safe APIs.

**Key rules from platform docs that apply to this project:**

- Decision order: Model → Delta → Java. Always prefer model/Delta/customization over writing new Java code.
- Never manually edit generated files (files under `_gen/`, with `_` prefix, or `_app.orm.xml`/`_service.beans.xml`).
- Use `CrudBizModel<T>` for standard entity services; use `@BizQuery`/`@BizMutation` annotations.
- Use platform helpers: `CoreMetrics.currentTimeMillis()` not `System.currentTimeMillis()`, `JsonTool` not third-party JSON libs, `StringHelper` not Apache Commons.
- `@Inject` fields cannot be `private` in Nop's IoC container.
- `@BizMutation` auto-wraps transactions; do not add `@Transactional` unless you need explicit propagation control.
- For page customization, use the three-layer model (grid/form/page) with `bounded-merge` and `x:prototype` patterns.
- **Cross-entity access**: within BizModel, always inject `I*Biz` interfaces for other entities. Use `IDaoProvider` / `IOrmTemplate` / `@SqlLibMapper` only when `I*Biz` cannot satisfy the requirement, and document the reason in a code comment. See `docs-for-ai/00-start-here/ai-defaults.md` anti-patterns table.
- **Exception handling**: all business exceptions MUST extend `NopException` (directly or via module exception class). Never `extends RuntimeException` or `throws RuntimeException`. Use `ErrorCode` + `NopException` for public/GraphQL-facing errors (description in Chinese, i18n handles translation). For non-ErrorCode exceptions use English messages. See `docs-for-ai/02-core-guides/error-handling.md` before writing any throw statement.

## Mandatory Skill Loading

Before doing **any** implementation work, agents **MUST** scan the available skills list and load every skill whose description matches the current task. This rule applies to **all agents** — main agent, subagent, and audit/review agent — without exception.

**Matching rule:** A skill matches when its `description` or trigger words cover the work about to be done (e.g., writing a BizModel method, creating a view.xml page, writing a test class, modifying an ORM model). When multiple skills match, load all of them.

**Why principle-based, not list-based:** Skills can be added or extended by any contributor at any time. Hardcoding specific skill names here would cause new skills to be silently ignored. The available skills list is the single source of truth; this section only enforces the discipline of checking and loading it.

**Execution discipline:**

1. **Before writing code**, scan available skills and load every matching skill. The skill is the single entry point — it contains the required-reading routing table, code patterns, and anti-pattern self-check lists.
2. After the skill is loaded, read the docs it routes you to. The skill does not replace reading platform docs — it selects which docs to read for the current task.
3. After adding or modifying code, use the selfcheck mechanism provided by the loaded skill to verify no anti-patterns. For backend BizModel methods, selfcheck after each method; for frontend and testing code, selfcheck at the end of the file/class.
4. If a task spans multiple phases (e.g., implementing a feature with both backend and frontend), re-scan and load matching skills when entering each new phase.
5. If no skill matches the current task, proceed without loading — but do not skip the scan step itself.

## Read This First

1. `docs/context/project-context.md`
2. `docs/context/ai-autonomy-policy.md`
3. the active requirement / owner doc and the guide for the task, routed via `docs/index.md` and the Task Routing table above; also read `docs/context/codebase-map.md`, the requirement/backlog/roadmap/plan that defines the current slice, and the relevant owner docs.

Read additionally when needed: `docs/context/source-of-truth-and-precedence.md` for ownership or conflict questions · `docs/context/conventions.md` for project-wide conventions · `docs/process/application-development-workflow.md` for workflow questions · `docs/index.md` when you need routing beyond the active files.

## Documentation Map

| Path | Owns |
| --- | --- |
| `docs/index.md` | top-level docs router |
| `docs/context/` · `docs/process/` | mandatory context, precedence, conventions · workflow docs |
| `docs/backlog/` · `docs/input/` · `docs/discussions/` | roadmap/candidates · raw inputs · clarifications |
| `docs/requirements/` · `docs/design/` · `docs/architecture/` | requirements · app behavior baseline · technical structure baseline |
| `model/*.orm.xml` · `model/*.api.xml` | persisted model structure, data dictionaries, and generated contract truth |
| `docs/plans/` · `docs/audits/` · `docs/skills/` | execution/closure · audit methods · reusable prompts |
| `docs/logs/` · `docs/testing/` · `docs/bugs/` · `docs/lessons/` · `docs/analysis/` · `docs/retrospectives/` | dated memory · proof · regressions · lessons · tradeoffs · gap analysis |
| `docs/age-guides/` | AGE method guides（模板分发，`<artifact>-<activity>`）+ Local Additions |
| `.agents/skills/` | operational skills (nop-git · nop-grillme) |
| on-demand: `docs/references/` · `docs/articles/` · `docs/examples/` · `docs/archive/` | lookups · articles · skeletons · archived history |

Do not hide mandatory rules in `docs/references/`; if an AI must apply it by default, put it in `docs/context/` or `AGENTS.md`.

## Default Workflow

1. Gather raw materials in `docs/input/`.
2. If needed, clarify ambiguity in `docs/discussions/`.
3. Synthesize implementation-ready requirements in `docs/requirements/`.
4. Split stable design output into app-layer design under `docs/design/` and technical design under `docs/architecture/`, with the two referencing each other when needed.
5. Route the task and select candidate reusable skills.
6. Write or update a plan when the planning triggers apply, and record skill usage per phase or item when relevant.
7. Audit the plan before implementation.
8. Implement the smallest complete slice.
9. Run verification.
10. Run closure audit for created plans.
11. Record logs and any needed bug notes.

## Optional Workflow Layers

Use these when warranted by task complexity. Plan and closure audits are mandatory for created plans.

- `docs/audits/` for specialized, complex, disputed, reusable, or future-replay-worthy audit evidence; ordinary plan/closure audit evidence belongs in the plan by default
- `docs/testing/` for manual or exploratory proof
- `docs/retrospectives/` for material requirement/prototype gaps
- `docs/skills/` for reusable prompts after repeated failures
- `docs/lessons/` for durable engineering lessons after repeated failures or important recoveries

Use `multi-dimensional-audit-prompt.md` when work must be challenged across several dimensions at once. Use `open-ended-audit-prompt.md` when the standard checklist may miss hidden risks. These prompts are generic defaults and MUST be customized after copy to match the project's real owner docs, protected areas, verification model, and recurring failure patterns.

## Planning Rule

Before drafting a plan, you MUST read `docs/backlog/implementation-roadmap.md` to confirm the current Work Item status, delivery scope, dependencies, and cross-cutting constraints. A plan must not contradict or drift from the roadmap.

When a plan is completed (passes closure audit), you MUST update the corresponding Work Item status in `docs/backlog/implementation-roadmap.md`.

Create a plan when the task has any of these traits:

- changes API, database/model, auth, integration, deployment, or public contract behavior
- changes user-visible behavior across more than one feature surface
- touches multiple modules and changes shared behavior
- is expected to take more than one AI session
- modifies more than 5 total files or is likely to exceed roughly 200 changed lines
- needs staged execution or explicit closure gates
- has unresolved product or technical risk that must not be hidden in chat

Skip a formal plan only for local low-risk edits such as copy changes, small styling fixes, test-only cleanups, and single-file behavior fixes with clear existing tests.

All created plans MUST pass independent subagent or reviewer audit before implementation begins and again before the plan is marked complete. Protected areas, unresolved product risk, and source-of-truth conflicts require human/subagent review or stay open.

## Skill Usage Rule

Before using a reusable skill, confirm all of the following:

- the task type and route are already clear from the requirement and owner docs
- the skill matches the work method, not just a similar business label
- required inputs listed in `docs/skills/README.md` are available
- the expected output is known and can be stored in the correct docs location

For non-trivial plans, each phase or item that depends on a reusable skill should record `Skill: <name>` or `Skill: none`.

## Docs Maintenance

After completing any significant code change, you MUST:

1. **Update the daily dev log** at `docs/logs/{year}/{month}-{day}.md` (reverse chronological, see `docs/logs/00-log-writing-guide.md` for format).
2. **Update relevant owner docs** in `docs/design/` or `docs/architecture/` when the change affects app-layer behavior or technical structure.

When verification passes completely (full green), record the verification status in the log entry and include it in the git commit message. This provides reliable known-good baselines for future debugging.

## Verification Baseline

Do not assume this template's example commands are valid for the copied project.

Use the real commands listed in `docs/context/project-context.md`.

If verification commands are blank or still placeholders, stop and fill them before reporting verification success.
| close a work item / deliver an accepted plan in one commit | `docs/age-guides/roadmap-goal-execution.md` · `docs/backlog/00-roadmap-authoring-guide.md` |
