# Multitenant SaaS Roadmap — 多租户 SaaS 商城增强

> Last Updated: 2026-10-28
> Source: Gitee GVP 调研 2026-10-28（对标 CRMEB / GVP 多用户商城类项目）

## Purpose

本文定义将现有单商户商城（app-mall）演进为多租户 SaaS 商城的 roadmap，并补齐对标 CRMEB 仍缺失的营销玩法（三级分销佣金）与会员体系增强。

编写规则遵循 `docs/backlog/00-roadmap-authoring-guide.md`：**里程碑 (milestone) 是分组容器，没有状态；只有工作项 (work item) 携带 `todo` / `ready` / `done`**。

**范围边界：**

- 营销玩法：拼团、秒杀、优惠券、会员等级已在现有仓库实现（见"当前基线"），本 roadmap 仅补**分销佣金**与**会员体系增强**，并对其进行 SaaS 化适配核验。
- 多租户 SaaS 化：租户套餐、商户入驻、数据隔离核验、平台/商户两级运营——全部为新增能力。
- 前端渲染器族：`../nop-chaos-flux`（商品卡/SKU 选择器/营销倒计时等商城渲染器）**仅作为外部依赖引用**，在本项目中只产出需求清单，不在本项目内修改。

## Work Item Status

> **状态更新只改这里，不改 Work Item Details 中的状态行。**

- SAAS-01 CRMEB 功能盘点: `todo`
- SAAS-02 差距分析: `todo`
- SAAS-03 调研阶段深度审计: `todo`
- SAAS-04 调研阶段开放审计: `todo`
- SAAS-05 营销玩法域增量设计: `todo`
- SAAS-06 多租户 SaaS 架构设计: `todo`
- SAAS-07 商城渲染器依赖契约设计: `todo`
- SAAS-08 设计阶段深度审计: `todo`
- SAAS-09 设计阶段开放审计: `todo`
- SAAS-10 分销关系与三级分销模型: `todo`
- SAAS-11 佣金计算与结算提现: `todo`
- SAAS-12 会员体系增强: `todo`
- SAAS-13 多租户基座（租户模型与数据隔离）: `todo`
- SAAS-14 租户套餐与商户入驻: `todo`
- SAAS-15 平台/商户两级运营后台: `todo`
- SAAS-16 开发阶段深度审计: `todo`
- SAAS-17 开发阶段开放审计: `todo`
- SAAS-18 营销玩法与佣金结算验证: `todo`
- SAAS-19 多租户隔离与两级运营验证: `todo`
- SAAS-20 渲染器联动验证: `todo`
- SAAS-21 验证阶段深度审计: `todo`
- SAAS-22 验证阶段开放审计: `todo`

## Status Values

| Status | 含义 |
|--------|------|
| `todo` | 未开始 |
| `ready` | 已通过草案审查，排队待实施 |
| `done` | 已完成并通过结束审计 |

## Nop Platform / Framework Reuse

| 能力 | 来源 | 引入状态 | 本 roadmap 复用方式 |
|------|------|----------|---------------------|
| ORM / BizModel / Delta 定制 | nop 平台（`app-mall-dao` + `app-mall-service`） | 已引入 | 分销、租户等新实体沿用 BizModel + `_vfs` ORM 模型模式 |
| 认证与 RBAC | nop-auth | 已引入 | 商户入驻账号、平台/商户两级角色复用 |
| 系统配置 / 字典 | nop-sys | 已引入 | 租户套餐参数、分销等级比例配置 |
| 定时任务调度 | nop-job-local | 已引入 | 佣金结算批处理、套餐到期、分销关系冻结 |
| 通知模板 | nop-sys NopSysNoticeTemplate | 已引入 | 入驻审核通知、佣金到账通知 |
| 钱包/余额账户 | `wallet-and-assets.md`（已实现） | 已引入 | 佣金入账复用钱包流水，提现复用余额语义 |
| 支付通道 | 多支付通道（已实现） | 已引入 | 平台分账/商户结算基于现有支付回调 |
| 拼团/秒杀/优惠券/会员等级 BizModel | `LitemallPinTuanActivityBizModel` / `LitemallFlashSaleBizModel` / `LitemallCouponBizModel` / `LitemallMemberLevelBizModel` | 已实现 | SaaS 化时加租户维度改造，不重建 |
| **商城渲染器族（外部依赖）** | `../nop-chaos-flux`（flux-renderers-* 族） | **外部仓库，只引用不修改** | 商品卡、SKU 选择器、营销倒计时、拼团进度等商城渲染器需求清单（见 SAAS-07 / SAAS-20） |

## Current Baseline

**已实现（经 live repo 核对，`app-mall-service/src/main/java/app/mall/service/entity/`）：**

- 拼团：`LitemallPinTuanActivityBizModel`、`LitemallGrouponBizModel`、`LitemallGrouponRulesBizModel`、`LitemallGrouponExpireBizModel`（含过期处理）
- 秒杀：`LitemallFlashSaleBizModel`、`LitemallFlashSaleSessionBizModel`（含场次调度）
- 优惠券：`LitemallCouponBizModel`、`LitemallCouponUserBizModel`
- 会员体系：`LitemallMemberLevelBizModel`、`LitemallMemberBenefitsBizModel`
- 积分/钱包/支付：积分兑换、余额支付、多支付通道、组合支付/退款拆分均有 BizModel 与测试覆盖
- 运营后台：营销活动管理、用户/订单运营工作台、Dashboard、报表（见 `enhanced-features-roadmap.md` work item 15-38，多为 `done`）

**缺失 / 差距：**

- **分销佣金**：全仓库无分销关系、三级分销、佣金计算/结算/提现实体（仅订单统计中有 AOV 分布等统计 DTO，与分销无关）。
- **多租户**：无 tenantId 字段、无租户模型、无租户套餐、无商户入驻流程、无平台/商户两级运营隔离；现有 `LitemallOrder.sql-lib.xml` 等均为单商户语义。
- **移动端模块**：`app-mall-mobile` 目前为空壳，无源码。
- **商城渲染器**：`nop-chaos-flux` 尚无商品卡/SKU 选择器/营销倒计时等商城渲染器族（该需求在彼仓库落地，本项目仅输出需求清单）。

**模块盘点：** `app-mall-api`（API/pay 契约）、`app-mall-app`（应用装配）、`app-mall-service`（BizModel/pay/scheduler）、`app-mall-dao`（ORM/SQL）、`app-mall-web`（AMIS Web/Admin 资源）、`app-mall-wx`（微信）、`app-mall-mobile`（空壳）、`app-mall-meta/codegen/delta`（元数据/代码生成/Delta）。

---

## Milestones

### Milestone — 阶段一：调研（CRMEB 功能盘点 + 差距分析）

| # | Work Item | Owner Doc | 依赖 | Reuse |
|---|-----------|-----------|------|-------|
| SAAS-01 | CRMEB 功能盘点 | `docs/analysis/`（新盘点文档） | — | — |
| SAAS-02 | 差距分析 | `docs/analysis/`（新分析文档） | SAAS-01 | 现有 `docs/analysis/2026-09-22-oss-ref-*.md` 方法论 |
| SAAS-03 | 调研阶段深度审计（deep audit） | 审计报告（对照 live repo 核对盘点/差距结论与 contract drift） | SAAS-02 | — |
| SAAS-04 | 调研阶段开放审计（open audit） | 审计报告（独立 fresh sub-agent 开放评审） | SAAS-03 | — |

### Milestone — 阶段二：设计

| # | Work Item | Owner Doc | 依赖 | Reuse |
|---|-----------|-----------|------|-------|
| SAAS-05 | 营销玩法域增量设计（分销/会员增强 + 已有玩法租户化适配） | `docs/design/marketing-and-promotions.md`、`docs/design/user-and-address.md`（增量章节） | SAAS-04 | 已有拼团/秒杀/优惠券/会员 BizModel |
| SAAS-06 | 多租户 SaaS 架构设计（租户套餐/商户入驻/数据隔离/两级运营） | `docs/design/system-configuration.md` + 新租户架构设计文档 | SAAS-04 | nop-auth RBAC、nop-sys 配置 |
| SAAS-07 | 商城渲染器依赖契约设计（对 nop-chaos-flux 的需求清单） | 新渲染器需求清单文档 | SAAS-04 | `../nop-chaos-flux`（外部，只引用） |
| SAAS-08 | 设计阶段深度审计（deep audit） | 审计报告（对照 live repo 核对设计与既有 contract drift） | SAAS-05/06/07 | — |
| SAAS-09 | 设计阶段开放审计（open audit） | 审计报告（独立 fresh sub-agent 开放评审） | SAAS-08 | — |

### Milestone — 阶段三：开发（原子工作项）

| # | Work Item | Owner Doc | 依赖 | Reuse |
|---|-----------|-----------|------|-------|
| SAAS-10 | 分销关系与三级分销模型 | `marketing-and-promotions.md`（分销章节） | SAAS-09 | nop ORM/BizModel |
| SAAS-11 | 佣金计算与结算提现 | `marketing-and-promotions.md`、`wallet-and-assets.md` | SAAS-10 | 钱包流水、nop-job-local、支付回调 |
| SAAS-12 | 会员体系增强 | `user-and-address.md` | SAAS-09 | `LitemallMemberLevelBizModel`、`LitemallMemberBenefitsBizModel` |
| SAAS-13 | 多租户基座（租户模型与数据隔离） | 租户架构设计文档 | SAAS-09 | nop ORM 全局过滤 |
| SAAS-14 | 租户套餐与商户入驻 | 租户架构设计文档、`system-configuration.md` | SAAS-13 | nop-sys 配置、通知模板、nop-auth |
| SAAS-15 | 平台/商户两级运营后台 | `system-configuration.md` | SAAS-13 + SAAS-14 + SAAS-10/11/12 | nop-auth RBAC、AMIS Admin |
| SAAS-16 | 开发阶段深度审计（deep audit） | 审计报告（对照 live repo 核对实现与 contract drift） | SAAS-10~15 | — |
| SAAS-17 | 开发阶段开放审计（open audit） | 审计报告（独立 fresh sub-agent 开放评审） | SAAS-16 | — |

### Milestone — 阶段四：验证

| # | Work Item | Owner Doc | 依赖 | Reuse |
|---|-----------|-----------|------|-------|
| SAAS-18 | 营销玩法与佣金结算验证 | 验证报告 + 测试 | SAAS-17 | 既有 e2e/单测体系 |
| SAAS-19 | 多租户隔离与两级运营验证 | 验证报告 + 测试 | SAAS-17 | 既有 e2e/单测体系 |
| SAAS-20 | 渲染器联动验证（依赖 nop-chaos-flux 渲染器落地） | 验证报告 | SAAS-17 + 外部渲染器就绪 | `../nop-chaos-flux`（外部，只引用） |
| SAAS-21 | 验证阶段深度审计（deep audit） | 审计报告（对照 live repo 核对验证覆盖与 contract drift） | SAAS-18/19/20 | — |
| SAAS-22 | 验证阶段开放审计（open audit） | 审计报告（独立 fresh sub-agent 开放评审） | SAAS-21 | — |

## Work Item Details

- **SAAS-01 CRMEB 功能盘点** — 逐模块盘点 CRMEB（营销玩法、多商户/多租户、会员、分销、两级运营）功能面，产出结构化功能清单。
- **SAAS-02 差距分析** — 将盘点结果映射到本仓库已有能力，输出"已有/需增强/缺失"三分类差距表，划定本 roadmap 的交付边界。
- **SAAS-03 调研阶段深度审计（deep audit）** — 对照 live repo 逐条核对盘点/差距结论：已有能力判定是否有代码证据、缺失判定是否有全仓库检索证据，标记 contract drift。
- **SAAS-04 调研阶段开放审计（open audit）** — 由独立 fresh sub-agent 对调研结论做开放评审（不预设结论），输出接受/修正意见。
- **SAAS-05 营销玩法域增量设计** — 设计三级分销关系、佣金比例、结算/提现规则；会员体系增强（付费会员/权益扩展方向以差距分析为准）；已有拼团/秒杀/优惠券的租户化适配点。
- **SAAS-06 多租户 SaaS 架构设计** — 租户模型、套餐（功能/配额）、商户入驻流程与审核、数据隔离策略、平台/商户两级角色与权限边界。
- **SAAS-07 商城渲染器依赖契约设计** — 产出对 `../nop-chaos-flux` 的商城渲染器需求清单：商品卡、SKU 选择器、营销倒计时、拼团进度、优惠券领取入口等；明确数据契约与本项目职责边界（本项目不改彼仓库）。
- **SAAS-08 / SAAS-09 设计阶段深度审计 / 开放审计** — 同 SAAS-03/04 模式，对象为三份设计产出。
- **SAAS-10 分销关系与三级分销模型** — 分销员绑定关系（三级）、邀请码/链路、关系冻结；ORM 模型 + BizModel + 单测。
- **SAAS-11 佣金计算与结算提现** — 订单佣金计算（按三级比例）、结算批处理、提现申请与打回；复用钱包流水入账。
- **SAAS-12 会员体系增强** — 按 SAAS-05 设计扩展会员等级/权益，保持与现有 MemberLevel/Benefits BizModel 兼容。
- **SAAS-13 多租户基座** — 租户实体、全局租户过滤（数据隔离）、现有核心表加租户维度的迁移策略。
- **SAAS-14 租户套餐与商户入驻** — 套餐定义与配额、入驻申请/审核流程、套餐与功能的映射生效。
- **SAAS-15 平台/商户两级运营后台** — 平台侧租户/套餐/入驻管理视图；商户侧运营视图按租户隔离裁剪。
- **SAAS-16 / SAAS-17 开发阶段深度审计 / 开放审计** — 同前模式，对象为 SAAS-10~15 的实现。
- **SAAS-18 营销玩法与佣金结算验证** — 拼团/秒杀/优惠券回归 + 分销佣金计算/结算/提现场景测试（含并发与边界）。
- **SAAS-19 多租户隔离与两级运营验证** — 跨租户隔离负向测试、套餐配额生效、入驻全流程、两级权限边界测试。
- **SAAS-20 渲染器联动验证** — 依赖 nop-chaos-flux 渲染器落地后，验证商品卡/SKU/倒计时与本项目契约的一致性。
- **SAAS-21 / SAAS-22 验证阶段深度审计 / 开放审计** — 同前模式，对象为验证覆盖完整性；开放审计通过即整份 roadmap 收口。

## 依赖图

```mermaid
graph TD
  S01[SAAS-01 CRMEB 盘点] --> S02[SAAS-02 差距分析]
  S02 --> S03[SAAS-03 深度审计] --> S04[SAAS-04 开放审计]
  S04 --> S05[SAAS-05 营销增量设计]
  S04 --> S06[SAAS-06 租户架构设计]
  S04 --> S07[SAAS-07 渲染器契约设计]
  S05 --> S08[SAAS-08 深度审计] --> S09[SAAS-09 开放审计]
  S06 --> S08
  S07 --> S08
  S09 --> S10[SAAS-10 三级分销模型]
  S09 --> S12[SAAS-12 会员增强]
  S09 --> S13[SAAS-13 租户基座]
  S10 --> S11[SAAS-11 佣金结算提现]
  S13 --> S14[SAAS-14 套餐与入驻]
  S13 --> S15[SAAS-15 两级运营后台]
  S14 --> S15
  S10 --> S15
  S11 --> S16[SAAS-16 深度审计]
  S12 --> S16
  S15 --> S16
  S16 --> S17[SAAS-17 开放审计]
  S17 --> S18[SAAS-18 营销/佣金验证]
  S17 --> S19[SAAS-19 隔离/运营验证]
  S17 --> S20[SAAS-20 渲染器联动验证]
  S18 --> S21[SAAS-21 深度审计] --> S22[SAAS-22 开放审计]
  S19 --> S21
  S20 --> S21
```

## 横切关注点

- **审计模式**：每个阶段里程碑内的「深度审计 + 开放审计」为强制工作项；深度审计由执行会话对照 live repo 做 contract drift 核对，开放审计必须由独立 fresh sub-agent 承担，执行者不得自审。
- **数据隔离**：所有新增实体自 SAAS-13 起必须携带租户维度；已有实体在 SaaS 化改造时逐表核对迁移。
- **外部依赖边界**：`../nop-chaos-flux` 渲染器需求只在本项目沉淀清单，实施发生在彼仓库；SAAS-20 的排期受制于彼仓库交付。
- **兼容性**：营销增强（SAAS-10~12）必须在单租户模式下向后兼容现有行为。

## 规则

1. 状态只存在于 Work Item Status 块的工作项上；里程碑无状态。
2. 实施顺序按依赖图；AI 取第一个 `todo`/`ready` 工作项执行，不重排优先级。
3. 工作项完成必须通过对应结束审计后才可置 `done`。
4. 本 roadmap 与 `implementation-roadmap.md`、`enhanced-features-roadmap.md` 并列，不改动它们的状态。
