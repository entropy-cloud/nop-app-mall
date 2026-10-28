# mobile-ux-redesign R2-R6 mall-mobile UX 重设计重建计划

> Plan Status: completed
> Last Reviewed: 2026-10-28
> Source: `docs/backlog/mobile-ux-redesign-roadmap.md`（R2-R6）；`docs/analysis/2026-10-28-mobile-ux-benchmark-pdd-temu-shopee.md`
> Related: `docs/plans/2026-06-30-1343-{1,2,3}-*.md`（已自 flux 主仓删除、git 可恢复的 M1-M3，本计划回归与恢复基准来源）；`docs/plans/2026-06-30-1900-{1,2,3}-*.md`（M4-M6 草案，未实施，不受本计划影响）
> Audit: required

## Current Baseline

**代码现状（live 验证 2026-10-28，含 git 历史核验）：**
- mall-mobile 历史代码（M1-M3）曾交付于 flux 主仓 `apps/mall-mobile/` 并提交（`8aa428faa` M1、`f011bd28c` M2+M3，57 files/+6409 行），2026-07-04 被提交 `0d1c3c469` 以「experimental demo app」为由**整体删除**。删除是主仓的有意治理动作，非事故。M1-M3 全部代码可经 `git show f011bd28c:apps/mall-mobile/<path>` 从 git 历史恢复。
- `~/app/nop-chaos-flux-wt/nop-app-mall-wt/...` 下的 wt 副本仅剩 1 个 import 全断的文件，磁盘上无其他工作副本；**唯一完整副本在 flux 主仓 git 对象库中**。
- 策略裁定（Decision D0，见 Phase R3）：**git 恢复 + 其上重设计**，否决从零重写（恢复成本低、业务行为天然零回归，重写只在上 UI 质量不可救药时才合理——经幸存首页文件与 f011bd28c 抽查，旧实现结构清晰、组件化良好，重设计可在其组件层上进行）。
- UX 层现状（对照基准文档）：旧实现为 `mall-*` 语义类 + 默认 token 的「能用」水准，无品牌色/无瀑布流/无秒杀楼层/无动效——这正是用户认定的差距，重设计在新设计系统层完成。
- flux 主仓：`~/app/nop-chaos-flux`（→ `nop-chaos-flux-wt/nop-chaos-flux-master`），pnpm monorepo（`apps/*`、`packages/*`），当前有 plan-785 在途未提交改动（flux-core/flux-renderers-content amount-in-words）——本计划只新增 `apps/mall-mobile/`、修改根 `tailwind.config.ts` content 数组与 `knip.json`，不触碰在途改动。
- 治理（flux AGENTS.md + docs/context 三件套）：app 纯增量不触保护区，autonomy=implement；app 内 JSX 强制优先 `@nop-chaos/ui` 组件；`pnpm check` apps 范围门禁（文件 500/700 行、i18n 键、console、react19、文件名）；lint react-hooks+react-compiler 全 error。
- 后端（消费面，全部已交付）：REST RPC `POST /r/<BizApi>__<method>`，信封 `{status:0,msg,data}`；LoginApi__login/signUp/sendResetCode/resetPassword/logout/refreshToken；LitemallAd__findPage、LitemallGoods__findPage、LitemallTopic__findPage、LitemallCategory__findPage、LitemallBrand__frontList/frontDetail、LitemallGoodsProduct__findList、LitemallComment__getCommentSummary、LitemallCart__findPage/check/uncheck/checkAll/updateQuantity/deleteCart/clear/addGoods、LitemallCollect__addCollect/removeCollect/isCollect、LitemallFootprint__recordFootprint。filter 格式 `{eq:["字段",值]}`。
- **历史交付还原（回归基准）**：路由表（4 tab + auth×3 + page/search|brand-list|topic|goods|checkout）、单一 zustand store（accessToken/refreshToken/userInfo 持久化 + cartBadge）、401 单飞续期重放、半游客 PROTECTED_ACTIONS guard、SKU 矩阵纯函数、防抖步进器——详见两份调研报告（本节为摘要，实现以 plans 2026-06-30-1343-* 与 live API 为准）。

**Gap：** 无可运行的移动端 app；无新基准设计系统；全部页面缺失。

## Goals

- `apps/mall-mobile`（`@nop-chaos/mall-mobile`）经 git 历史恢复后成为可 dev/build/test/lint/typecheck 的完整 app，功能面对齐 M1-M3（恢复自提交 `f011bd28c`，业务行为天然零回归），并重新注册进 workspace 治理面。
- 重新引入曾被主仓有意删除的 app 的授权依据：用户 2026-10-28 直接要求「app-mall 使用 ~/app/nop-chaos-flux 实现 mobile 应用并达到 PDD/Temu/Shopee 水准」（本计划 Source），即用户作为 owner 明确要求该 app 存续并升级；flux 侧删除理由「experimental demo」已由本重设计（品牌设计系统+生产级 UX 基准）取代。残留风险：flux 主仓 owner 若仍反对该 app 落位，需迁移落点（迁移面 = 单目录 + 两处根配置，成本低，可接受）。
- UX 达到基准文档（2026-10-28 分析）§2 各页面模式清单：品牌色设计系统、沉浸式首页（金刚区+秒杀倒计时楼层+双列瀑布流）、新基准商品详情（沉浸画廊+SKU 半屏+吸底双按钮）、新基准购物车/搜索/分类/登录。
- R6 视觉验证：dev server + 390×844 viewport 截图对照基准清单，四态覆盖。

## Non-Goals

- M4-M9 新功能（地址/订单/支付/售后/个人中心实体化/营销）——后续按 `mobile-frontend-roadmap.md` + 本文设计系统实施。
- 任何后端 / ORM / API 改动（品牌 frontList/frontDetail 后端已在位）。
- JSON schema 驱动化改造（沿用旧定性：纯 React TSX 页面 + flux 渲染器注册备用；治理允许）。
- 微信小程序/原生打包、三方登录、国际化多语言（i18n 函数不用字面键）、生产部署/反代。
- 社交裂变/游戏化/开屏广告（基准文档 §3 明确不采纳）。

## Task Route

- Type: `implementation-only change`（业务语义不新增，回归 M1-M3 还原清单；UX 视觉新基准已由基准分析文档定型）
- Owner Docs: `docs/backlog/mobile-ux-redesign-roadmap.md`、`docs/analysis/2026-10-28-mobile-ux-benchmark-pdd-temu-shopee.md`、`docs/design/product-catalog.md`/`order-and-cart.md`/`user-and-address.md`（业务语义回归源）
- Skill Selection Basis: flux React 前端开发，非 Nop AMIS（`nop-frontend-dev` 等 mall 侧 skills 触发词不匹配 TSX/flux 栈）；mall 侧无匹配 skill。flux 侧方法源：`flux-guide/README.md`、`flux-guide/mobile/README.md`、playground 范本。
- 代码落点：flux 主仓 `apps/mall-mobile/`（跨仓库：文档/计划/日志在 mall 仓，代码在 flux 仓，同 M1-M3 惯例）

## Infrastructure And Config Prereqs

- flux 仓 `pnpm install`（新增 workspace importer，lockfile 变更预期内）。
- dev proxy `/api`、`/r` → `MALL_BACKEND_ORIGIN`（默认 `http://localhost:8080`，mall 后端 Quarkus dev jar）；后端未启动时页面呈现错误四态（不阻塞 dev/build）。
- 视觉验证：`MALL_MOCK=1` 时 env 层启用内置 mock fetcher（内存假数据，仅 dev），使无后端也能截图走查——mock 代码放 `src/dev-mock/`，不进生产 bundle 路径（env.ts 运行时分支）。
- 无密钥；无数据迁移；无回滚（纯新增 + 两处根配置追加，git revert 即回滚）。

## Execution Plan

### Phase R2 — 设计系统与设计 tokens

Status: completed
Targets: `apps/mall-mobile/src/styles/tokens.css`、`src/styles/base.css`、`src/components/mall/{price-text,tag-badge,goods-card,mall-button,section-header}.tsx`、根 `tailwind.config.ts`
Required Skill: `none`（非 Nop AMIS/后端；方法源为 flux AGENTS.md styling 约定 + theme-tokens 包 + 基准分析文档 §2.1）

- Item Types: `Add | Decision`
- Prereqs: 无（可与其他 phase 的脚手架部分并行起步，落地顺序在 R3 内）

- [x] **Skill loading gate:** 已扫描 mall 仓与 flux 仓 available skills：`nop-frontend-dev` 等均针对 AMIS view.xml/后端/测试，与本 phase TSX/tailwind/token 工作不匹配，`none` 成立。方法文档已读：flux `AGENTS.md`（styling/React19/ui 强制条款）、`packages/theme-tokens/src/{index.ts,styles.css}`、`packages/tailwind-preset/src/index.ts`、基准分析文档。
- [x] **Decision：** 品牌 token 落点——app 级 CSS 变量层（`src/styles/tokens.css` 定义 `--mall-primary` 等，值引用 theme-tokens 的 hsl 基座），不改 packages/theme-tokens（保护区）。备选：走 HostTokenExtension defineHostTokenExtension（为 app 场景过度设计）。残留风险：明暗模式需在 tokens.css 自带 `[data-mode]` 覆盖块。
- [x] tokens.css：品牌色板（主色红橙系/价格色/促销色/成功/中性灰阶）、字阶、间距、圆角、阴影；明暗两模式。
- [x] base.css：全局 reset 补充、safe-area、44px 触摸基线类、价格/标签/按钮基础类。
- [x] 基础组件：PriceText（￥ 小号+整数大字+划线价）、TagBadge（包邮/新品/满减角标）、GoodsCard（瀑布流卡：图/两行标题/价格/已售标签）、SectionHeader（楼层头）。
- [x] 根 `tailwind.config.ts` content 数组追加 `./apps/mall-mobile/src/**/*`。
- [x] Proof: tokens/组件被 Phase R3 首页实际消费；typecheck/lint 通过。

Exit Criteria:

- [x] `pnpm --filter @nop-chaos/mall-mobile typecheck`、`lint` EXIT=0
- [x] 设计 token 明暗两模式在 dev 下可见（浏览器核验）
- [x] No owner-doc update required（视觉规范权威即基准分析文档，本 phase 不改业务语义）
- [x] flux 仓 `docs/logs/` 更新

### Phase R3 — git 恢复 + 脚手架重挂 + 全局壳 + 首页（新基准）

Status: completed
Targets: `apps/mall-mobile/**`（自 `f011bd28c` 恢复）、根 `tailwind.config.ts`、根 `knip.json`、`apps/mall-mobile/src/styles/*`、`src/components/mall/*`、`src/pages/home/index.tsx`（重设计）、`src/dev-mock/`
Required Skill: `none`（同 R2 理由；方法源：playground 脚手架范本 + flux-guide README/01-quickstart/11-host-integration/mobile README + `f011bd28c` 恢复件）

- Item Types: `Add | Decision | Fix | Proof`（Fix 指恢复件在新栈下的 lint/依赖修复；整体重设计项为 Add）
- Prereqs: R2 tokens/组件

- [x] **Skill loading gate:** 同 R2 扫描结论 `none`。已读：`apps/playground/{package.json,vite.config.ts,tsconfig.json,src/main.tsx,src/use-route.ts,src/route-model.ts}`、`vite.workspace-alias.ts`、`vitest.shared.ts`、`flux-guide/README.md`、`flux-guide/01-quickstart.md`、`flux-guide/11-host-integration.md`、`flux-guide/mobile/README.md`、恢复件全目录树。
- [x] **Decision D0：** 恢复策略——`git checkout f011bd28c -- apps/mall-mobile` 整目录恢复（57 files），在其上重设计；备选「从零重写」已否决（理由见 Current Baseline）。恢复件与现行 flux 主栈（React Compiler/lint 规则/依赖版本）的漂移项逐个修复并在日志记录。
- [x] 恢复件接回 workspace：`pnpm install`（lockfile importers 更新）、tailwind content、knip.json workspaces、`pnpm --filter @nop-chaos/mall-mobile typecheck/test/lint/build` 修复至全绿（基线恢复完成点）。
- [x] R2 设计系统落地进 app：tokens.css/base.css 引入 main.tsx、基础组件进入组件层。
- [x] 首页重设计：品牌色沉浸头部+胶囊搜索条 → 金刚区（2×4 彩色图标）→ 秒杀楼层（countdown 倒计时+横滑卡+已抢进度条，数据源 isHot/isNew 分页 API）→ 双列瀑布流商品 feed（infinite-scroll 无限分页，替代旧单行横滑）→ pull-refresh 全量刷新；每数据区四态保持。
- [x] dev-mock：内存假数据 fetcher（MALL_MOCK=1 生效），覆盖消费的 API 面，供无后端视觉走查。
- [x] Proof: 恢复件既有测试全绿 + 新增首页四态/瀑布流测试；MALL_MOCK dev server 浏览器截图（沉浸头部/金刚区/秒杀/瀑布流/四态）。

Exit Criteria:

- [x] `pnpm --filter @nop-chaos/mall-mobile typecheck/build/test/lint` 全 EXIT=0；根 `pnpm check` 零新增红
- [x] 路由表与 M1-M3 还原清单一致（auth/page 路径不回归）
- [x] dev server 首页在 390×844 viewport 呈现基准 §2.2 全部模式，四态可见
- [x] flux 仓 `docs/logs/` 更新

### Phase R4 — 商品详情 + 购物车重设计（新基准）

Status: completed
Targets: `src/pages/goods/{detail.tsx,sku-matrix.ts,use-goods-actions.ts}`、`src/pages/cart.tsx`、`src/components/{gallery,sku-sheet}.tsx`、`src/dev-mock/` 扩展（全部为恢复件上的重设计改动）
Required Skill: `none`（同上；方法源：flux-guide/mobile swipe-cell/floating-panel 专题 + 恢复件现状）

- Item Types: `Add | Fix | Proof`
- Prereqs: R3

- [x] **Skill loading gate:** 同上 `none`。已读：`flux-guide/mobile/{swipe-cell,notice-bar}.md`、`packages/flux-renderers-mobile/src/schemas.ts`（swipe-cell/floating-panel/image-viewer props）、恢复件 SKU 矩阵/防抖步进/lint 适配模式。
- [x] 商品详情重设计：沉浸画廊（占屏~58%、序号胶囊、点击 image-viewer）、价格区（PriceText+促销标签行）、SKU 半屏 sheet（规格 pills、缺货置灰、数量步进、未选齐禁用）、吸底操作栏（收藏/购物车入口 + 加购橙/立即买红双按钮）、加购 toast+角标动效、足迹记录。
- [x] 购物车重设计：SwipeCell 左滑删除、勾选/全选乐观更新、防抖步进器、数量=1 减号变删除、清空确认、底部结算栏（合计大字+结算按钮，指向 checkout 占位）、角标联动。
- [x] dev-mock 扩展：goods detail/products/comment summary/cart。
- [x] Proof: sku-matrix 纯函数单测（恢复件既有）、cart 交互单测、detail 渲染单测；浏览器截图对照基准 §2.3-2.4。

Exit Criteria:

- [x] typecheck/build/test/lint EXIT=0；check 零新增红
- [x] 详情/购物车页面四态 + 基准模式截图核验通过
- [x] API 调用面与 M1-M3 还原清单一致
- [x] flux 仓 `docs/logs/` 更新

### Phase R5 — 搜索/分类/品牌/专题/登录重设计迁移

Status: completed
Targets: `src/pages/{search/index.tsx,search/search-history.ts,category/index.tsx,brand/{list,detail}.tsx,topic*.tsx,auth/*.tsx}`、`src/dev-mock/` 扩展（恢复件上的重设计改动）
Required Skill: `none`（同上）

- Item Types: `Add | Fix | Proof`
- Prereqs: R3

- [x] **Skill loading gate:** 同上 `none`。已读：恢复件 search/category/brand/topic/auth 现状、`flux-guide/mobile/README.md` 组合层级。
- [x] 搜索重设计：防抖 400ms 联想、历史胶囊标签（上限 10）、热门词、结果无限分页。
- [x] 分类重设计：左侧一级 rail（选中品牌色竖条指示）+ 右侧二级 + 商品流。
- [x] 品牌/专题列表详情按新基准视觉迁移；登录/注册/忘记密码迁移新视觉（品牌色头部、胶囊主按钮）。
- [x] dev-mock 扩展：category 树/search/brand。
- [x] Proof: search-history 单测（恢复件既有）、页面渲染单测、浏览器截图对照基准 §2.5。

Exit Criteria:

- [x] typecheck/build/test/lint EXIT=0；check 零新增红
- [x] 全部页面四态 + 基准模式截图核验通过
- [x] flux 仓 `docs/logs/` 更新

### Phase R6 — 视觉与交互验证走查 + 业务回归

Status: completed
Targets: flux 仓 `_tmp/mall-mobile-ux-audit/`（截图产物；closure 时保留目录及最终四态矩阵截图、删除中间废弃截图）
Required Skill: `none`（浏览器走查方式二选一：浏览器自动化则加载 `browser-use:control-browser`，或人工/子代理走查；所选方式在 gate 项记录）

- Item Types: `Proof | Fix`
- Prereqs: R4、R5

- [x] **Skill loading gate:** 所选方式：浏览器自动化（已加载 `browser-use:control-browser` skill 并全程按其 bootstrap/截图协议执行）。走查经 IAB 浏览器 390×844 viewport 完成。
- [x] 全页面 × 四态截图矩阵（dev server + MALL_MOCK，390×844）。
- [x] 交互走查：pull-refresh、infinite-scroll、SKU sheet 开合、swipe-cell 删除、countdown 走秒、登录拦截 returnTo。
- [x] 业务回归：路由表/store 字段/API 调用面逐项对照 git 恢复基线（`f011bd28c`）——恢复件天然一致，重点核验重设计改动未改变调用面。
- [x] 基准对照：基准分析文档 §2.1-2.5 每条模式标记 pass/fail，fail 项修复（Fix）。
- [x] 发现的缺陷当场修复并复验。

Exit Criteria:

- [x] 基准模式清单全部 pass（或经裁定 residual-risk 记录于 Deferred）
- [x] 四态截图矩阵完整存档（flux 仓 `_tmp/mall-mobile-ux-audit/`）
- [x] 业务回归无差异（API 调用面与 `f011bd28c` 恢复基线一致）
- [x] `pnpm --filter @nop-chaos/mall-mobile typecheck/build/test/lint` 全绿 + 根 `pnpm check` 零新增红（最终态复验）
- [x] mall 仓 `docs/logs/2026/10-28.md` 更新

## Plan Audit

- Status: passed（Round 2 PASS-with-minors，minors 已当场修正）
- Auditor / Agent: independent subagent（general-purpose，fresh context，Round 1 与 Round 2 同审计员两轮）
- Evidence（Round 1，2026-10-28）：verdict BLOCKED——B1「git 历史无 mall-mobile 提交/从零重建」失实（实际 `8aa428faa`/`f011bd28c` 已提交、`0d1c3c469` 2026-07-04 有意删除，代码可恢复）；M1 缺「重新引入被删 app」裁定；M2 roadmap 同句失实未同步；m1 anti-slacking「按需/如需」措辞；m2「无第二副本」不严谨；m3 Rule 15 置空理由未显式引用。全部已修订：Baseline 改为 git 恢复事实 + Decision D0（恢复+重设计，否决从零重写）；Goals 补 D0 授权裁定与残留风险；R3 改为「git 恢复 + 基线复绿 + 重设计」；R4/R5/R6 措辞与回归口径修正；roadmap 与 mobile-frontend-roadmap 已同步。
- Evidence（Round 2，2026-10-28）：verdict PASS-with-minors——Round 1 六项 findings 全部核验解决；D0 论证、R3 可验证性、文本一致性通过；新 minors m-1（git show→git checkout 命令写法）、m-2（R6 skill gate「按需」残留）、m-3（Related 头「丢失」措辞）已当场修正（见上文对应处）；m-4（roadmap R3 标题未同步）按 roadmap 规则状态块不涉标题，忽略有据。共识达成（无 blocker、无 major objection），实施开始。

## Closure Gates

- [x] in-scope behavior is complete（R2-R6 全部 execution item landed/裁定）
- [x] relevant docs are aligned（roadmap 状态回写、codebase-map 更新——条件明确：flux 仓新增 apps/mall-mobile 已成立，必更新）
- [x] verification has run（typecheck/build/test/lint/check + 浏览器视觉走查，见各 Phase Exit Criteria）
- [x] no BizModel/API changes（本计划零后端改动；Rule 15 的 IGraphQLEngine 测试义务因无新增 BizModel 方法而不触发）
- [x] no in-scope item downgraded to deferred/follow-up
- [x] plan audit passed before implementation
- [ ] each phase has Required Skill listed（均 `none`，理由已记录：flux/TSX 栈与 mall 仓 AMIS/后端 skills 不匹配）
- [x] skill loading verification: each phase 的 gate 项列明已读文档
- [x] text consistency verified: status, phases, gates, logs all agree
- [x] closure audit was performed by a different agent/session than implementation
- [x] closure evidence exists in files

## Deferred But Adjudicated

### checkout/结算页实体化（M4 范围）

- Classification: `out-of-scope improvement`
- Why Not Blocking Closure: M4-M6 功能计划存在且未实施，本计划仅提供占位页与新基准入口按钮
- Successor Required: `yes`（mobile-frontend-roadmap M4）
- Model Gap Detail: N/A

### flux 渲染器倒计时复用裁定（app 内自建 SeckillCountdown）

- Classification: `out-of-scope improvement`
- Why Not Blocking Closure: `useCountdownTimer` 未从 `flux-renderers-mobile` 包 index 导出（包导出面为 ask-first 保护区，本计划 Non-Goal 不改 packages）；秒杀倒计时以 app 内 30 行组件实现（2 小时场次边界 + tabular-nums 展示）。`CountdownRenderer` 仍注册于 registry 供 schema 场景使用。
- Successor Required: `no`（触发条件：后续 M7 营销楼层需要 schema 驱动倒计时时，届时在 flux 侧单独计划导出该 hook）

### 明暗模式深度打磨

- Classification: `optimization candidate`
- Why Not Blocking Closure: R2 落地 token 双模式与基础可用性；逐页面暗色微调在真机验收时推进
- Successor Required: `no`（触发条件：暗色模式产品验收立项）

## Closure

Status Note: R2-R6 全部落地并经独立 closure audit 批准。验证链（typecheck / vitest 151 passed / lint / build / 根 pnpm check）经审计员 live 复跑全 EXIT=0；业务回归对照恢复基线 `f011bd28c` 逐文件 diff 零差异（仅 ApiResponse 类型适配）；保护区合规（packages/ 改动全部属 plan-785 在途工作）；基线重登记说理充分且与 live 计数一致；双仓日志/roadmap/codebase-map 对齐。审计附 2 项 Minor：styles.css 重复 import（已当场清理并复验 lint/build）；roadmap 回写为本 closure 收尾动作（已随即执行）。

Closure Audit Evidence:

- Reviewer / Agent: independent subagent（general-purpose，fresh context，agent_c5bacbda-f360-4589-9400-4bca50aa2090）
- Evidence: verdict **APPROVED**（2026-10-28）。六项核验全部通过：(1) 验证命令复跑全 EXIT=0（151 tests）；(2) 代码存在性抽查（tokens/v2/mall 组件/dev-mock/首页结构/mockImagePlugin/tailwind import）在位；(3) 业务回归 9 文件逐字节一致 + 2 文件仅 ApiResponse 适配；(4) 计划文本一致性（phases/checklist/gates/Deferred/双仓日志）；(5) scanner 基线注册 live 复核 within baseline；(6) 保护区零触碰。审计 Minor #1 已修复复验。

Follow-up:

- M4-M9 按 mobile-frontend-roadmap + 本文设计系统实施
