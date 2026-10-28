# Mobile UX 重设计 Roadmap（nop-chaos-flux mall-mobile 重建）

> Last Updated: 2026-10-28
> Source: 用户目标「mall-mobile 的 ui/ux 远达不到拼多多/Temu/Shopee 水准」；`docs/analysis/2026-10-28-mobile-ux-benchmark-pdd-temu-shopee.md`
> 术语：本文遵循 `docs/backlog/00-roadmap-authoring-guide.md`（roadmap → milestone → work item；只有 work item 带状态）

## Purpose

定义 mall-mobile 移动端商城的 UX 重设计路线：以拼多多/Temu/Shopee 的交互与视觉基准重建 `apps/mall-mobile`（nop-chaos-flux monorepo），覆盖调研/验证/落实全部工作。它与 `docs/backlog/mobile-frontend-roadmap.md` 的关系：后者按功能域推进页面覆盖（M4-M9 仍是功能 backlog）；本文按质量基准推进，**优先重建既有功能面（M1-M3 等价物）并达到新 UX 基准**，之后 M4+ 新功能直接按新基准实现。

## Work Item Status

- R1. 基准调研与差距分析: `done`
- R2. 设计系统与设计 tokens 落地: `done`
- R3. 应用重建（脚手架 + 全局壳 + 首页，含瀑布流/秒杀/金刚区）: `done`
- R4. 商品详情 + 购物车重建（新基准）: `done`
- R5. 搜索/分类/品牌/专题 + 登录三页迁移新基准: `done`
- R6. 视觉与交互验证走查（截图对照基准清单 + 四态覆盖）: `done`

## 框架/平台复用

- `@nop-chaos/theme-tokens`：27 个基础 CSS 变量 + data-theme/data-mode 明暗主题（无 ThemeProvider，改 html 属性）——品牌色板落地载体
- `@nop-chaos/ui`（@base-ui 底座）：Button/Sheet/Drawer/Toaster+toast/Empty 等组件，app 内强制优先使用
- `@nop-chaos/flux-renderers-mobile`：pull-refresh/infinite-scroll/swipe-cell/countdown/floating-panel/image-viewer 等 16 组件 + 手势基建（useTouch/VelocityTracker/MomentumAnimator）
- `@nop-chaos/tailwind-preset`：hsl(var(--token)) utility 映射，设计 token → tailwind 类
- playground 脚手架范本：vite workspace alias / createSharedVitestConfig / env 接线（notifyWithToast/createDefaultEnv）

## 当前基线

- **代码现状（live + git 历史核验 2026-10-28）**：M1-M3 代码曾提交于 flux 主仓（`8aa428faa` M1、`f011bd28c` M2+M3），2026-07-04 经 `0d1c3c469` 以「experimental demo app」为由整体删除，磁盘工作副本仅剩 1 个 import 全断的文件。**完整代码在 flux 主仓 git 历史中，可恢复。** `mobile-frontend-roadmap.md` 中 M1-M3 `done` 状态以「git 恢复 + UX 重设计」为延续权威（本文）。
- 重新引入该 app 的授权：用户 2026-10-28 明确要求 mall 的 mobile 应用基于 `~/app/nop-chaos-flux` 达到 PDD/Temu/Shopee 水准（即要求该 app 存续并升级）。残留风险：flux 主仓 owner 若反对落位，迁移面 = 单目录 + 两处根配置。
- 后端 API（消费面不变）：LoginApi（登录/注册/找回/续期）、LitemallAd/Goods/Category/Topic/Brand（frontList/frontDetail）/Comment(getCommentSummary)/Cart/Collect/Footprint，REST RPC `/r/<Biz>__<method>`，信封 `{status:0,msg,data}`。
- 落点：flux 主仓 `~/app/nop-chaos-flux/apps/mall-mobile/`（恢复 + 重设计）。

## Milestones

### Milestone R — mall-mobile UX 重设计重建

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| R1 基准调研与差距分析 | done | `docs/analysis/2026-10-28-mobile-ux-benchmark-pdd-temu-shopee.md` | — | — |
| R2 设计系统与设计 tokens | todo | 同上 §2.1 + flux `docs/guide`/theme-tokens | R1 | theme-tokens / tailwind-preset / ui |
| R3 应用重建（壳+首页） | todo | 基准 §2.2 | R2 | flux-renderers-mobile / playground 范本 |
| R4 详情+购物车重建 | todo | 基准 §2.3-2.4 | R3 | swipe-cell/floating-panel/image-viewer |
| R5 搜索/分类/品牌/专题/登录迁移 | todo | 基准 §2.5 | R3 | useAsync/usePagedList 模式 |
| R6 视觉与交互验证走查 | todo | 基准 §4 | R3-R5 | browser-use / playwright |

## Work Item Details

- **R1（done）**：产出基准分析文档：现状差距表、三应用模式提炼（按页面）、不采纳模式、验证方式定义。
- **R2**：品牌色板/字阶/间距/圆角/按钮/价格/标签组件规范，落成 design tokens（扩展 theme-tokens 的 HostTokenExtension 或 app 级 CSS 变量层）+ 基础组件（GoodsCard/MallButton/PriceText/Tag/Badge 等）与 `styles.css` 设计层；明暗两模式可用。
- **R3**：脚手架（vite/tsconfig/vitest/env/registry/hash 路由/store）+ Tab 壳 + 沉浸式首页（金刚区、秒杀倒计时楼层、双列瀑布流无限滚动、pull-refresh、四态）；auth 层（token/401 单飞续期/半游客 guard）。
- **R4**：商品详情（沉浸画廊+价格区+SKU 半屏面板+吸底双按钮操作栏+加购动效）、购物车（分组卡/左滑删/结算栏）。
- **R5**：搜索（联想/历史胶囊）、分类（rail 指示条）、品牌/专题列表详情按新基准迁移；登录/注册/忘记密码迁移新视觉。
- **R6**：dev server + 移动 viewport 浏览器截图，对照基准文档 §2 清单逐条核验；四态截图；交互走查（刷新/无限滚动/SKU 面板/swipe/倒计时）；业务回归对照 M1-M3 还原清单。

## 横切关注点

- lint 基线：react-hooks/react-compiler 全 error（render-time guarded setState、ref 纪律、React 19 ref-as-prop）；文件 ≤500 行。
- `pnpm check` apps 范围门禁：行数 500/700、i18n 键、console、react19、文件名。
- tailwind.config.ts content 追加 app 路径；knip.json workspaces 追加 `apps/mall-mobile`。
- 治理：flux 侧改动需更新 flux 仓 `docs/logs/`；mall 侧文档/日志同步。

## Rule

- 状态更新只改 Work Item Status 块；`done` 须以 closure audit 通过为准。
- 业务语义（路由/API/store 面）以 M1-M3 还原清单为回归基准；UX 视觉以 R1 基准文档为验收基准。
- M4-M9 功能扩展（`mobile-frontend-roadmap.md`）实施时必须直接按本文 R2 设计系统实现，不再产出旧基准样式。
