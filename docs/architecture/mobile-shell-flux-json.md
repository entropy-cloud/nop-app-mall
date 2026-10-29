# Mobile Shell 架构决策：nop-chaos-next 通用壳 + flux JSON（零前端业务打包）

> Date: 2026-10-28
> Status: accepted（用户 2026-10-28 明确指令：前端完全复用 nop-chaos-next 的 mobile 壳，内容必须完全使用 flux 实现；壳打包进 nop-entropy，经 /mobile 类链接访问，与 web 标准前端同构）
> Supersedes: `apps/mall-mobile`（Vite + React TSX 自建 app 形态）作为移动端交付形态；其代码保留至迁移完成后移除
> Related: `docs/backlog/mobile-frontend-roadmap.md`、`docs/backlog/mobile-ux-redesign-roadmap.md`（UX 基准继续有效）

## 1. 目标架构

```
浏览器 ──GET /mobile/──> nop-entropy Quarkus
                          │  静态服务 META-INF/resources/mobile/**（nop-chaos-next 壳构建产物，通用、零业务代码；Quarkus 标准静态映射，同 nop-web-site 惯例）
                          │  URL ?profile=mobile（开发）或 HTML 注入 window.__NOP_SHELL_PROFILE__（生产）
                          ▼
                    next 壳 bootstrap（profile=mobile → siteId=mobile, chromeMode=chromeless）
                          │  SiteMapApi__getSiteMap(siteId="mobile")
                          ▼
                    后端菜单（component="FLUX" + <meta>{"schemaPath":...}</meta> + noAuth=true；前端 menuMapper 推导 pageType=flux）
                          ▼
                    FluxRouteRenderer 全屏渲染 flux schema（flux-renderers-mobile 组件）
```

要点：
- **壳**：nop-chaos-next `apps/main` 构建产物（`base:'./'` 相对路径，可挂任意子路径），不含任何 mall 业务；经 `/mobile` 链接访问，与 web 标准前端的部署形态同构。
- **内容**：全部为 flux JSON schema，由后端 `_vfs`（或 API）提供；新增页面 = 新增 flux.yaml/JSON 文件，**前端零打包**（view.xml 仅用于 web 端 CRUD，mobile 不使用）。
- **交互组件**：一律使用 `flux-renderers-mobile`（pull-refresh/infinite-scroll/swipe-cell/countdown/notice-bar/floating-panel 等 16 组件）——这是「完全使用 flux」的字面落地。
- **登录态**：复用 next 壳 auth 体系（authStore + shared tokenManager，401 刷新合同已内建），对接 Nop 登录 API；mall 的 LoginApi 与 Nop 契约同构（已在 M1 验证）。

## 2. 平台能力现状（live 验证 2026-10-28）

- next 壳 profile 机制**已实现**：`config/profile.ts`（URL `?profile=` / HTML 注入 / 默认 `main`）、`AppShell.tsx` chromeless 分支、`FluxRouteRenderer`、`pageType:"flux"` + `schemaPath` 菜单合同（`docs/design/shell-profiles.md` §7 完整流程）。
- nop-entropy `SiteMapApi__getSiteMap(siteId)` 已支持多 siteId（`SiteMapApiBizModel.java:38`），siteId 缺省 `main`；未知 siteId 抛 `ERR_AUTH_UNKNOWN_SITE`——**需要注册 `mobile` 站点**。
- `*-web` Maven 模块打包模式是平台既有惯例（nop-file-web 等把资源放 `_vfs` 由 Quarkus 服务）。

## 3. 迁移工作分解（顺序即依赖）

> 执行 roadmap：`docs/backlog/mobile-flux-migration-roadmap.md`（F1-F8 工作项状态以该文件为准）。

| # | 工作 | 仓库 | 说明 |
|---|---|---|---|
| S1 | 后端可启动：修复 app/mall/pages 管理页新平台 schema 漂移（LitemallMaterial `scope-var-is-undefined` 等，delta 两处已修） | mall | 一切真机验证的前提 |
| S2 | 壳打包：next `pnpm build` 产物 → mall 新 Maven 模块 `app-mall-mobile-web`（`_vfs/mobile/`）+ HTML 注入 profile + `/mobile` 可访问 | next(构建)/mall | 壳零业务改动 |
| S3 | `mobile` siteId 站点注册：菜单（home → 首页 flux schema） | mall | pageType=flux 合同 |
| S4 | 页面 flux JSON 化：按 M1-M3 功能面逐页产出 schema（首页/分类/搜索/品牌/专题/商品详情/购物车/登录），全部使用 flux-renderers-mobile 组件 + 请求下沉 | mall | 主体工作；UX 基准（2026-10-28 分析）继续作为视觉验收标准 |
| S5 | auth 对接验证（壳登录 ↔ mall LoginApi）+ token 注入 flux 请求 | mall | 壳 authStore 合同 |
| S6 | `apps/mall-mobile` TSX app 退役（保留期间用于行为对照），迁移验证通过后删除 | flux | 移除前端打包能力依赖 |

## 4. 与既有决策的关系

- UX 重设计（R2 设计系统）的**视觉标准继续有效**：flux JSON 页面通过 className/主题 token 达成同等视觉（品牌色经壳 theme 体系或 schema class 注入）。
- flux 仓 `apps/mall-mobile` 的 TSX 实现降级为「行为对照基准」；其 API 层集成测试继续有效（协议不变）。
- `mobile-frontend-roadmap.md` 的 M4-M9 功能扩展在 S4 完成后继续，但实现形态改为 flux JSON。

## 5. 风险

- flux JSON 表达力边界：瀑布流双列/SKU 矩阵等复杂交互若 schema 原生组件不足，需扩展 renderer（flux 侧、保护区流程）或以 layout 组合降级——S4 逐页验证时暴露。
- next 壳在 `/mobile` 子路径 + chromeless 下的 e2e 尚无先例（next 侧以 web profile 为主），S2 需实测。
- 管理页漂移修复（S1）可能连环暴露更多不兼容点。
