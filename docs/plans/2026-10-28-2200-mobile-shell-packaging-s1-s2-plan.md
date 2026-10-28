# S1+S2 mobile 壳打包与后端可启动计划

> Plan Status: active
> Last Reviewed: 2026-10-28
> Source: `docs/architecture/mobile-shell-flux-json.md`（用户 2026-10-28 架构指令：nop-chaos-next 壳打包进 nop-entropy、/mobile 访问、内容全 flux JSON、零前端业务打包）
> Related: `docs/backlog/mobile-ux-redesign-roadmap.md`（已关闭的 UX 基准）、`docs/logs/2026/10-28.md`
> Audit: required

## Current Baseline

- nop-chaos-next `apps/main`：profile/chromeless/FluxRouteRenderer 已实现（live 验证），`pnpm build` 产物 `dist/`（base './'），无 mall 业务代码。
- mall 侧尚无 mobile 壳打包模块；`app-mall-web` 仅有 AMIS 页面 `_vfs` 资源。
- 后端启动被管理页 schema 漂移阻塞：已修 delta NopAuthUser 两处 + 6 个营销页 `visibleOn`；`LitemallMaterial.view.xml` 在 `loadComponentModel` 时报 `scope-var-is-undefined`（varName=url，loc 11:26）仍退出。启动日志还显示 nop-job 调度器 NPE（orderBiz/systemBiz null）属启动早期噪音，不阻断（此前进程退出由 xdsl 校验引起）。
- flux 仓 `apps/mall-mobile`（TSX app）为行为对照基准；其 API 集成测试（33 端点）继续有效。

## Goals

- S1：`java -jar quarkus-run.jar` 后端在 8081 完整启动（无 xdsl 校验退出），`/r/LitemallAd__findPage` 返回真实数据。
- S2：`/mobile/` 经后端可访问 next 壳（chromeless、siteId=mobile），`SiteMapApi__getSiteMap(siteId="mobile")` 返回 mall mobile 菜单（含首页 flux schema 条目），浏览器打开 `/mobile/` 能渲染 mall 首页 flux 页面（首个端到端回路打通）。

## Non-Goals

- S4 页面全面 flux JSON 化（后续计划，逐页推进）
- `apps/mall-mobile` TSX app 删除（S6）
- WeChat Pay / M4-M9 功能
- nop-entropy / nop-chaos-next 源码改动（仅消费其产物与既有接口；若确需改动走独立流程）

## Task Route

- Type: `architecture change`（架构决策已由用户指令 + `mobile-shell-flux-json.md` 定型；本计划为其 S1+S2 落地）
- Owner Docs: `docs/architecture/mobile-shell-flux-json.md`；next 侧 `docs/design/shell-profiles.md`
- Skill Selection Basis: 非 mall AMIS 前端（nop-frontend-dev 不匹配）；方法源 = next 壳文档 + nop-entropy `*-web` 模块惯例

## Infrastructure And Config Prereqs

- 本地 nop-chaos-next 可 `pnpm --filter @nop-chaos/... build`（apps/main dist）；mall Maven 可构建（-Dmaven.test.skip=true，管理页 testCompile 既有失败独立处理）。
- 无密钥；无数据迁移。回滚 = git revert + 移除新模块。

## Execution Plan

### Phase S1 — 后端可启动（管理页漂移清零）

Status: planned
Targets: `app-mall-web/src/main/resources/_vfs/app/mall/pages/**`（view.yaml/xml 漂移修复）、必要时 `app-mall-delta/**`
Required Skill: `none`（Nop 平台 xdsl 校验排障；方法源：启动日志 + nop-xlang XDslValidator 语义 + 上游同构页面写法）

- Item Types: `Fix | Proof`
- Prereqs: 无

- [ ] **Skill loading gate:** 已读启动日志全文、XDslValidator.java（attr/child 校验语义）、上游 NopAuthUser/NopWfDefinition view.xml 同构写法。
- [ ] 修复 `LitemallMaterial.view.xml`（scope-var-is-undefined：定位 11:26 的表达式，varName=url——对照同族页面修正取值路径或补定义）。
- [ ] 迭代启动直至无 xdsl 退出；每个新漂移独立记录（文件/错误/修法）。
- [ ] Proof: 后端 8081 完整启动；`POST /r/LitemallAd__findPage` 返回 `{status:0,...}`；启动日志无 attr-not-allowed/scope-var-is-undefined。

Exit Criteria:

- [ ] 后端完整启动 + 上述 proof 命令通过
- [ ] `./mvnw -pl app-mall-app clean package -Dmaven.test.skip=true -Dquarkus.datasource.db-kind=h2` BUILD SUCCESS
- [ ] `docs/logs/` 记录全部漂移修法

### Phase S2 — 壳打包 + /mobile 端到端回路

Status: planned
Targets: `nop-chaos-next/apps/main/dist`（消费产物）、mall 新模块 `app-mall-mobile-web/`（`META-INF/resources/mobile/**` + pom，打包进 app-mall-app）、`app.action-auth.xml` 增 `<site id="mobile">`（component=FLUX + `<meta>` schemaPath + noAuth=true）、首页 flux JSON（`META-INF/resources/mobile/pages/home.json`）
Required Skill: `none`（壳消费与 Maven 资源打包；方法源：shell-profiles.md §7 + nop-file-web 模块惯例）

- Item Types: `Add | Decision | Proof`
- Prereqs: S1

- [ ] **Skill loading gate:** 已读 `shell-profiles.md` 全文、next `apps/main/src/{config/profile.ts,router/AppShell.tsx,flux/FluxRouteRenderer.tsx,services/menuMapper.ts}`、SiteMapApiBizModel.java、nop-file-web 打包结构。
- [ ] **Decision D-S2a：** 壳产物进 mall 仓新 Maven 模块（`app-mall-mobile-web`，_vfs/mobile/），而非进 nop-entropy 主仓——理由：mall 侧自持发布节奏、与 app-mall-web 同构；备选「进 entropy 主仓共享」被否决（跨业务耦合）。残留风险：其他 mall 类 app 复用需再复制。
- [ ] **Decision D-S2b：** profile 注入方式——优先 `?profile=mobile` URL 参数（零 HTML 改动）验证回路；生产形态再用 HTML 注入 `window.__NOP_SHELL_PROFILE__`（壳文档标准位）。两者都验证。
- [ ] next 壳构建并拷贝 dist → `app-mall-mobile-web/src/main/resources/_vfs/mobile/`；mall pom 挂新模块；重打 app-mall-app。
- [ ] mobile siteId 站点/菜单注册（依 SiteMapProvider 实现路径：auth 资源数据或 mall delta bean），菜单含 `pageType:"flux"` + `schemaPath`（指向 `_vfs/app/mall/mobile/home.json` 的服务路径）。
- [ ] 首页 flux JSON：mall 首页（搜索条占位 + banner + 金刚区 + 秒杀/推荐楼层，flux-renderers-mobile 组件：pull-refresh/infinite-scroll/countdown），数据源指向既有 `/r/*` 端点（请求下沉）。
- [ ] Proof: 浏览器访问 `/mobile/?profile=mobile` → chromeless 全屏渲染首页 flux 页面并加载真实数据（后端已由 S1 启动）；`SiteMapApi__getSiteMap(siteId:"mobile")` curl 断言返回菜单。

Exit Criteria:

- [ ] `/mobile/` 端到端回路可用（壳 → 菜单 → 首页 flux 渲染 → 真实数据）
- [ ] 壳产物零业务改动（diff 仅构建产物）
- [ ] `docs/architecture/mobile-shell-flux-json.md` 与 live 一致；`docs/logs/` 更新
- [ ] lint/构建门禁通过（涉及仓各自命令）

## Plan Audit

- Status: Round 1 BLOCKED → 修订完成 → Round 2 pending（实施按修订后落点推进）
- Auditor / Agent: independent subagent（general-purpose，fresh context，agent_08fb1781）
- Evidence（Round 1，2026-10-28）：verdict BLOCKED。B1 壳产物落点 `_vfs/mobile/**` 不会被 HTTP 服务——平台真实惯例是 `META-INF/resources/`（nop-web-site 即打包好的 next web 壳，WebConfigs.java 证实 classpath META-INF/resources 走 Quarkus 标准静态映射）；schemaPath 指向 `_vfs` JSON 不可达，须静态放壳同模块或走 PageProvider。M1 匿名 sitemap 会被权限过滤清空——菜单资源须 noAuth=true。M2 站点注册正确路径=mall 已有 `app.action-auth.xml` 静态配置（`<site id="mobile">`，资源字段 component="FLUX"+`<meta>`+noAuth；pageType 是前端 menuMapper 推导而非数据字段）。Minors：profile 默认值实为 `main`；S1 涉及 delta 时的保护区提示；anti-slacking「必要时」措辞；roadmap Work Item 挂靠说明。全部已修订并同步架构文档。

## Closure Gates

- [ ] in-scope behavior is complete
- [ ] relevant docs are aligned
- [ ] verification has run（S1/S2 各自 proof 命令）
- [ ] no in-scope item downgraded to deferred/follow-up
- [ ] plan audit passed before implementation
- [ ] each phase has Required Skill listed（`none`，理由已记录）
- [ ] text consistency verified
- [ ] closure audit was performed by a different agent/session than implementation
- [ ] closure evidence exists in files

## Deferred But Adjudicated

### S4 页面全面 flux JSON 化

- Classification: `out-of-scope improvement`（后续独立计划，逐页推进）
- Why Not Blocking Closure: 本计划只证明回路；页面迁移规模需要独立排期与逐页验收
- Successor Required: `yes`

### TSX app 退役（S6）

- Classification: `out-of-scope improvement`
- Why Not Blocking Closure: 迁移验证通过前保留作行为对照
- Successor Required: `yes`

## Closure

<!-- Closure audit MUST be performed by an independent subagent. Do NOT fill yourself. -->

Status Note: <待填>

Closure Audit Evidence:

- Reviewer / Agent: <待填>
- Evidence: <待填>
