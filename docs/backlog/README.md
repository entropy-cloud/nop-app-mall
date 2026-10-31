# Roadmap And Backlog

## Purpose

This file is a stable index that routes agents to the correct requirement, owner doc, and roadmap.

Dynamic status (Work Item todo/ready/done) lives in `docs/backlog/implementation-roadmap.md`. This file does NOT track status.

The backlog is not a replacement for requirements, design owner docs, architecture owner docs, or plans. It only answers what to consider next and where to find it.

## Work Items

| Priority | Item | Requirement | Owner Doc | Notes |
| -------- | ---- | ----------- | --------- | ----- |
| P0 | Commercial baseline alignment | `docs/requirements/commercial-baseline.md` | `docs/design/app-overview.md` | Stable docs now use commercial baseline framing |
| P1 | Design-to-code gap implementation | `docs/requirements/commercial-baseline.md` | `docs/design/*.md` | Roadmap: `docs/backlog/implementation-roadmap.md`; First Commercial Loop = Milestone 1-5c + 6; start with Milestone 1 |
| P2 | Feature gap analysis | `docs/input/litemall-requirements.md` | `docs/design/feature-inventory.md` | Synthesize missing commercial capability gaps |
| P3 | Enhanced features (backend + AMIS) | `docs/design/*.md` | `docs/design/*.md` | Roadmap: `docs/backlog/enhanced-features-roadmap.md`; Milestone 15-38 |
| P4 | Mobile frontend (nop-chaos-flux) | `docs/design/*.md` | `docs/design/*.md` | Roadmap: `docs/backlog/mobile-frontend-roadmap.md`; M1-M9. UX redesign: `docs/backlog/mobile-ux-redesign-roadmap.md`; R1-R6 (M4+ must follow its design system) |
| P4 | Mobile pages flux.yaml migration | `docs/architecture/mobile-shell-flux-json.md` | `docs/design/*.md` | Roadmap: `docs/backlog/mobile-flux-migration-roadmap.md`; F1-F8（通用壳+flux.yaml 全量页面迁移） |
| P4 | Mobile visual fidelity | `docs/backlog/mobile-flux-migration-roadmap.md` | `docs/design/*.md` | Roadmap: `docs/backlog/mobile-visual-fidelity-roadmap.md`; V0-V7（对照 TSX 基准的视觉还原：诊断通道/截图对照管线/CSS v2 tokens/逐页保真/MySQL 四态补验/扩展渲染器决策） |

## Selection Rule

1. Read `docs/backlog/implementation-roadmap.md` to check current Work Item status and dependencies.
2. Choose the highest-priority item whose Work Item status allows work to proceed.
3. Before implementation, confirm the linked requirement, owner doc, autonomy policy (from `docs/context/ai-autonomy-policy.md`), and planning triggers are still valid. Do not infer readiness from chat alone.
4. If the roadmap status appears stale, downgrade or ask before implementation.

Agents must not upgrade Work Item status, change autonomy to `implement`, or clear blockers without human confirmation or human-approved owner-doc evidence.
