# 2026-09-22-1400-next-gen-p0-core-extension-plan

> Plan Status: active
> Last Reviewed: 2026-09-22
> Source: `docs/backlog/2026-09-22-next-gen-improvement-roadmap.md` (P0 Milestone, work items 39-42)
> Related: `docs/analysis/2026-09-22-oss-ecommerce-reference-index.md`, 12 份 OSS 分析报告
> Audit: required

## Current Baseline

- nop-app-mall 基于 Nop Platform 2.0.0-SNAPSHOT，Java 17+ / Quarkus / AMIS 前端 / XML model-first
- Work items 1-38 全部 `done`（`docs/backlog/implementation-roadmap.md`）
- `app-mall-service/pom.xml` 已引入 `nop-sys-dao`、`nop-biz-auth-core`、`nop-auth-dao`、`nop-report-core` 等平台模块（`nop-auth` 可直接通过 `nop-auth-dao` 使用）
- `app-mall-service/pom.xml` **尚未引入** `nop-rule`、`nop-wf`、`nop-task`、`nop-tcc`、`nop-plugin`、`nop-retry`、`nop-batch`、`nop-network`、`nop-credential`
- ORM 模型 `model/app-mall.orm.xml` 包含 57 个实体（商品/订单/促销/用户/地址/购物车等）
- 57 个 IBiz 接口 + 57 个 BizModel 实现，遵循 CrudBizModel 模式
- 促销体系为活动类型硬编码（满减送/优惠券/秒杀/拼团/限时折扣/团购/积分/签到/钱包）
- 库存管理仅有 `LitemallGoodsProduct.stock` 单一字段，无预留机制
- 订单状态通过硬编码状态码 + BizModel 方法推进，无可配置 FSM
- 系统为单渠道设计，无渠道隔离

## Goals

- 将促销体系升级为基于 nop-rule 的规则-动作引擎（Work Item 39）
- 建立库存预留与防超卖机制，基于 nop-sys 分布式锁 + nop-batch（Work Item 40）
- 支持多渠道/多店作用域，基于 nop-sys EAV + nop-auth 多租户（Work Item 41）
- 将硬编码订单状态机升级为基于 nop-wf 的可配置 FSM（Work Item 42）
- 所有改进优先复用 nop-entropy 平台模块，避免重复造轮子

## Non-Goals

- 不改变 Nop Platform 基线（XML model-first + Delta + BizModel）
- 不引入微服务架构（遵守 `project-vision.md` 单体 Quarkus 约束）
- Work Item 41（多渠道）为重大范围变更，需 human 决策确认后方可实施
- 不新建规则引擎/工作流引擎/批处理引擎——全部复用平台已有模块
- 不修改现有 work item 1-38 的行为（向后兼容）

## Task Route

- Type: implementation-only change
- Owner Docs: `docs/design/rule-action-promotion.md`, `docs/design/stock-reservation.md`, `docs/design/multi-channel.md`, `docs/design/order-fsm-configurable.md`
- Skill Selection Basis: `nop-backend-dev`（BizModel/IBiz 开发）、`nop-orm-modeler`（ORM 模型变更）、`nop-frontend-dev`（AMIS 页面）、`nop-testing`（集成测试）

## Infrastructure And Config Prereqs

- `nop-entropy` parent POM 必须在本地 Maven 仓库（`./mvnw dependency:resolve -DskipTests` 验证）
- 需在 `app-mall-service/pom.xml` 添加 nop-rule、nop-wf、nop-task、nop-tcc、nop-retry、nop-batch、nop-network、nop-credential 依赖
- 数据库需支持分布式锁行锁（MySQL 行锁，nop-sys `NopSysLock` 基于数据库实现）
- 无外部服务依赖（全部为平台内部模块）
- H2 测试数据库已配置（`@NopTestConfig(localDb=true)`）

## Execution Plan

### Phase 1 - P0 Infrastructure (平台模块引入与基础设施)

Status: planned
Targets: `app-mall-service/pom.xml`, `app-mall-dao/src/main/java/app/mall/biz/`, `model/app-mall.orm.xml`
Required Skill: `nop-backend-dev`, `nop-orm-modeler`

- Item Types: `Fix | Add | Decision`
- Prereqs: `nop-entropy` parent POM 已安装

- [ ] **Skill loading gate:** Scan available skills and load `nop-backend-dev`, `nop-orm-modeler`. Read ALL mandatory docs from each skill's routing table.
  - Docs read: `nop-entropy/docs-for-ai/02-core-guides/service-layer.md`, `nop-entropy/docs-for-ai/02-core-guides/error-handling.md`, `nop-entropy/docs-for-ai/04-reference/safe-api-reference.md`, `nop-entropy/docs-for-ai/03-runbooks/create-new-entity.md`
  - Selfcheck: 每写完/修改一个方法后，用 `nop-entropy/docs-for-ai/04-reference/bizmodel-method-selfcheck.md` 19 项校验
- [ ] **Add platform module dependencies to `app-mall-service/pom.xml`**: `nop-rule-core`, `nop-wf-core`, `nop-task-service`, `nop-tcc-core`, `nop-retry-engine`, `nop-batch-core`, `nop-http-client-apache`, `nop-credential-api`
  - Decision: `nop-sys-dao` 已引入（pom.xml line 85），无需重复添加
  - Decision: `nop-auth` 已通过 `nop-auth-dao`（pom.xml line 73）直接引入，无需重复
  - Decision: `nop-sys-core` 不存在，无需添加；`nop-sys-dao` 已提供 `INopSysLockBiz` 和 `NopSysLock`
- [ ] **Verify compile**: `./mvnw compile -DskipTests` 确认新依赖无冲突
  - Proof: compile succeeds with no errors

Exit Criteria:

- [ ] 所有 P0 平台模块依赖已添加到 `app-mall-service/pom.xml`
- [ ] `./mvnw compile -DskipTests` 通过
- [ ] 无冲突的传递依赖

---

### Phase 2 - Work Item 39: 规则-动作促销引擎（基于 nop-rule）

Status: planned
Targets: `app-mall-service/pom.xml`, `app-mall-dao/src/main/java/app/mall/biz/IPromotionRuleBiz.java`, `app-mall-service/src/main/java/app/mall/service/entity/PromotionRuleBizModel.java`, `app-mall-web/src/main/resources/_vfs/app/mall/pages/PromotionRule/`
Required Skill: `nop-backend-dev`, `nop-frontend-dev`, `nop-testing`

- Item Types: `Add | Decision | Proof`
- Prereqs: Phase 1 完成

- [ ] **Skill loading gate:** Load `nop-backend-dev`, `nop-frontend-dev`, `nop-testing`. Read ALL mandatory docs.
  - Docs read: `nop-entropy/docs-for-ai/05-examples/ibiz-and-bizmodel.java`, `nop-entropy/docs-for-ai/05-examples/dto-and-errors.java`, `nop-entropy/docs-for-ai/05-examples/test-examples.java`, `nop-entropy/docs-for-ai/02-core-guides/view-and-page-customization.md`
  - Docs read: `nop-entropy/docs-for-ai/03-modules/nop-rule.md`（已读）
  - Selfcheck: 每写完/修改一个方法后，用 `bizmodel-method-selfcheck.md` 19 项校验；每个 `.view.xml` 完成后用前端自检
- [ ] **Create `IPromotionRuleBiz` interface**: 声明 `@BizQuery` 查询促销规则列表、`@BizMutation` 启用/禁用规则
  - 复用 `NopRuleDefinition` + `NopRuleNode` 作为规则定义基础（`io.nop.rule.dao.entity`）
  - 不新建 PromotionRule/PromotionRuleCondition/PromotionRuleAction 实体
- [ ] **Create `PromotionRuleBizModel`**: 继承 `CrudBizModel<NopRuleDefinition>`，封装促销规则管理
  - `@BizQuery` 查询促销规则（按类型、状态、优先级）
  - `@BizMutation` 启用/禁用规则
  - `txn().afterCommit` 发布规则变更事件
- [ ] **Create xbiz 促销动作逻辑**: 在 `*.xbiz.xml` 中通过 nop-rule 的 `beforeExecute`/`afterExecute` XPL 钩子实现促销动作（减金额/打折/发券/送积分/送赠品）
  - Decision: 促销动作作为 nop-rule 的 `afterExecute` 钩子实现，不新建独立动作引擎
- [ ] **Add AMIS page for PromotionRule management**: 复用 nop-rule 已有 Web 层页面，定制促销风格皮肤
  - `LitemallGoods/LitemallGoods.view.xml` 样式的 bounded-merge 模式
- [ ] **Create error codes**: 在 `AppMallErrors.java` 中新增促销规则相关 ErrorCode
- [ ] **Create tests**: 通过 `IGraphQLEngine`（`JunitAutoTestCase`）测试 `IPromotionRuleBiz` 的 `@BizQuery`/`@BizMutation` 方法
  - Proof: `_cases/app/mall/service/entity/TestPromotionRuleBizModel/` 目录
  - 至少覆盖：规则创建、规则查询、规则启用/禁用、规则执行（evaluateRule）

Exit Criteria:

- [ ] `IPromotionRuleBiz` 接口声明完整，`PromotionRuleBizModel` 实现完整
- [ ] 促销规则通过 `NopRuleDefinition` + `NopRuleNode` 管理，无自建规则表
- [ ] `afterExecute` 钩子实现促销动作（至少减金额/打折两种）
- [ ] AMIS 管理页面可访问（规则列表/编辑/预览）
- [ ] 所有 `@BizQuery`/`@BizMutation` 方法通过 `IGraphQLEngine` 测试
- [ ] `./mvnw compile -DskipTests` 通过
- [ ] `docs/design/rule-action-promotion.md` 已创建

---

### Phase 3 - Work Item 40: 库存预留与防超卖

Status: planned
Targets: `app-mall-dao/src/main/java/app/mall/biz/ILitemallGoodsProductBiz.java`, `app-mall-service/src/main/java/app/mall/service/entity/LitemallGoodsProductBizModel.java`, `app-mall-dao/src/main/java/app/mall/biz/ILitemallStockReservationBiz.java`, `app-mall-service/src/main/java/app/mall/service/entity/LitemallStockReservationBizModel.java`, `model/app-mall.orm.xml`
Required Skill: `nop-backend-dev`, `nop-orm-modeler`, `nop-testing`

- Item Types: `Add | Decision | Proof`
- Prereqs: Phase 1 完成

- [ ] **Integrate nop-sys `INopSysLockBiz`**（分布式锁）: 在 `reserveStock` 中使用 `INopSysLockBiz` 防止超额预留
  - Docs read: `nop-entropy/docs-for-ai/03-modules/nop-sys.md`（已读，分布式锁 `INopSysLockBiz`）、`nop-entropy/docs-for-ai/03-modules/nop-batch.md`（已读）
  - Selfcheck: 每写完/修改一个方法后，用 `bizmodel-method-selfcheck.md` 19 项校验
- [ ] **Add `LitemallStockReservation` entity to `model/app-mall.orm.xml`**: 订单ID、SKU ID、预留数量、预留时间、过期时间、状态、warehouseCode
  - Decision: 使用 `tagSet="seq"` 主键，`tagSet="code"` 生成业务编码
  - Decision: `LitemallGoodsProduct` 新增 `warehouseCode` 字段
- [ ] **Create `ILitemallStockReservationBiz` + `LitemallStockReservationBizModel`**:
  - `reserveStock(orderId, skuId, quantity, warehouseCode)` — 创建预留记录
  - `confirmStock(reservationId)` — 确认扣减
  - `releaseStock(reservationId)` — 释放预留
  - `findExpiredReservations()` — 查询过期预留（定时任务用）
- [ ] **Integrate nop-sys `INopSysLockBiz`**: 在 `reserveStock` 中使用 `INopSysLockBiz.tryLock("stock_reserve:{skuId}", "stock", holderId, expireSeconds)` 防止超额预留
  - Decision: 分布式锁替代自研锁，确保并发安全
  - Decision: `INopSysLockBiz` 来自 `nop-sys-dao`（已在 pom.xml），实体 `NopSysLock` 对应 `nop_sys_lock` 表
- [ ] **Integrate nop-batch for bulk operations**: 创建 `.batch.xml` 批量库存预扣/释放任务
  - `orm-reader` 读取待预留库存 → `processor` 调用 `ILitemallGoodsProductBiz` 扣减 → `orm-writer` 写入预留记录
- [ ] **Update `LitemallOrderBizModel`**: 订单提交时触发预留（创建订单 → 获取分布式锁 → 预留记录写入）
  - `txn().afterCommit` 发布库存预留事件
- [ ] **Add scheduled task**: 复用 `nop-job-local` 扫描过期预留并自动释放
  - `NopSysVariable` 配置 TTL（`mall.stock-reservation.ttl-seconds`）
- [ ] **Create tests**: 通过 `IGraphQLEngine` 测试 `ILitemallStockReservationBiz` 和 `LitemallOrderBizModel` 的预留方法
  - Proof: 并发预留场景验证锁机制

Exit Criteria:

- [ ] `LitemallStockReservation` 实体已添加到 ORM 模型
- [ ] `INopSysLockBiz` 分布式锁集成到 `reserveStock` 方法
- [ ] `confirmStock`/`releaseStock` 方法完整实现
- [ ] nop-batch 批量库存操作 DSL 已创建
- [ ] 过期预留自动释放定时任务已配置
- [ ] 所有 `@BizMutation`/`@BizQuery` 方法通过 `IGraphQLEngine` 测试
- [ ] `./mvnw compile -DskipTests` 通过
- [ ] `docs/design/stock-reservation.md` 已创建

---

### Phase 4 - Work Item 42: 可配置订单编排 FSM（基于 nop-wf）

Status: planned
Targets: `app-mall-service/src/main/java/app/mall/service/entity/LitemallOrderBizModel.java`, `app-mall-dao/src/main/java/app/mall/biz/ILitemallOrderBiz.java`, `app-mall-web/src/main/resources/_vfs/app/mall/pages/LitemallOrder/`
Required Skill: `nop-backend-dev`, `nop-frontend-dev`, `nop-testing`

- Item Types: `Add | Decision | Proof`
- Prereqs: Phase 1 完成

- [ ] **Skill loading gate:** Load `nop-backend-dev`, `nop-frontend-dev`, `nop-testing`. Read ALL mandatory docs.
  - Docs read: `nop-entropy/docs-for-ai/03-modules/nop-wf.md`（已读）、`nop-entropy/docs-for-ai/05-examples/ibiz-and-bizmodel.java`
  - Selfcheck: 每写完/修改一个方法后，用 `bizmodel-method-selfcheck.md` 19 项校验
- [ ] **Create `OrderFsmBizModel`**: 封装 nop-wf API
  - `@BizMutation` 执行 `transition`（状态迁移）
  - `@BizQuery` 查询工作流实例状态
  - `@BizMutation` 启动新工作流实例
- [ ] **Define order FSM workflow**: 创建 `.wf.xml` 工作流定义文件
  - 步骤：CREATED → PAY → SHIP → CONFIRM → COMPLETE
  - 每个状态迁移边配置 `action`（前置/后置回调）
  - 复用 `NopWfDefinition` + `NopWfInstance` + `NopWfStepInstance`
- [ ] **Add `wfInstanceId` field to `LitemallOrder`**: 在 ORM 模型中新增字段关联 nop-wf 实例
- [ ] **Update `LitemallOrderBizModel`**: 订单提交/支付/发货/确认时调用 `OrderFsmBizModel` 触发状态迁移
  - 旧状态码仍然有效，新增 nop-wf 编排层覆盖
- [ ] **Add AMIS page for FSM configuration**: 复用 nop-wf 已有 Web 层页面，定制订单领域样式
- [ ] **Create tests**: 通过 `IGraphQLEngine` 测试 `OrderFsmBizModel` 的状态迁移方法
  - Proof: 完整订单流程 CREATED → PAY → SHIP → CONFIRM

Exit Criteria:

- [ ] `OrderFsmBizModel` 封装 nop-wf API 完整
- [ ] `.wf.xml` 工作流定义文件已创建（CREATED → PAY → SHIP → CONFIRM → COMPLETE）
- [ ] `LitemallOrder.wfInstanceId` 字段已添加
- [ ] 旧订单状态码仍有效（向后兼容）
- [ ] 所有 `@BizMutation`/`@BizQuery` 方法通过 `IGraphQLEngine` 测试
- [ ] `./mvnw compile -DskipTests` 通过
- [ ] `docs/design/order-fsm-configurable.md` 已创建

---

### Phase 5 - Work Item 41: 多渠道/多店作用域（待 human 确认）

Status: planned
Targets: TBD（需 human 决策确认范围）
Required Skill: `nop-backend-dev`, `nop-orm-modeler`, `nop-frontend-dev`

- Item Types: `Decision | Add | Proof`
- Prereqs: human 决策确认

- [ ] **BLOCKED**: Work Item 41 为重大范围变更（multi-channel），需 human 决策确认后方可实施
  - 需确认：渠道级定价、货币、配送地址等范围是否在本项目范围内
  - 参考：`docs/architecture/project-vision.md` 约束
- [ ] **Skill loading gate**（确认后）: Load `nop-backend-dev`, `nop-orm-modeler`, `nop-frontend-dev`
  - Docs read: `nop-entropy/docs-for-ai/03-modules/nop-sys.md`（EAV）、`nop-entropy/docs-for-ai/03-modules/nop-auth.md`（多租户）
- [ ] **Create `LitemallChannel` entity** + EAV 扩展字段配置
- [ ] **Integrate nop-auth 多租户机制** 实现渠道级数据隔离
- [ ] **Create AMIS 渠道管理页面**
- [ ] **Create tests**

Exit Criteria:

- [ ] Human 决策确认后实施
- [ ] `LitemallChannel` 实体已添加
- [ ] nop-auth 多租户机制集成到渠道隔离
- [ ] 所有方法通过 `IGraphQLEngine` 测试
- [ ] `docs/design/multi-channel.md` 已创建

---

## Plan Audit

- Status: **passed** (re-audit after fixes)
- Auditor / Agent: independent subagent（ses_f36798a7effeEZGHtbN5YnPxF6, ses_f367738d1ffeBQqjK8ewLw2edD）
- Evidence: All 6 blockers verified fixed: `INopSysLockBiz` confirmed at `nop-sys/nop-sys-dao/src/main/java/io/nop/sys/biz/INopSysLockBiz.java`; all artifact IDs verified: `nop-task-service`, `nop-http-client-apache`, `nop-credential-api`, `nop-retry-engine`; entity/BizModel counts corrected; `nop-auth` corrected to "directly"
- Re-audit verdict: PASS
- Note: `nop-plugin` (`nop-plugin-manager`) artifact exists at `nop-core-framework/nop-plugin/` but not needed until Work Item 45 (P1)

## Closure Gates

- [ ] in-scope behavior is complete（Phases 1-4）
- [ ] relevant docs are aligned（4 个 design doc 已创建）
- [ ] verification has run（`./mvnw compile -DskipTests` + `./mvnw test`）
- [ ] all new `@BizMutation`/`@BizQuery` methods tested via `IGraphQLEngine`（JunitAutoTestCase 录制回放）
- [ ] no in-scope item downgraded to deferred/follow-up
- [ ] plan audit passed before implementation
- [ ] each phase has `Required Skill` listed，且 Nop-platform phases 不写 `none`
- [ ] skill loading verification: 每个 phase 已扫描 skills、加载所有 matching skills、读 ALL mandatory docs、自检后每个 method/class
- [ ] text consistency verified: status, phases, gates, and log all agree
- [ ] closure audit was performed by a different agent/session

## Deferred But Adjudicated

### Work Item 41 (多渠道) scope decision

- Classification: `watch-only residual | optimization candidate | out-of-scope improvement | model-gap`
- Why Not Blocking Closure: Phase 5 is blocked pending human decision on whether multi-channel is in scope for this project
- Successor Required: `yes` — if human confirms multi-channel is in scope, Phase 5 proceeds
- Model Gap Detail (if Classification is `model-gap`): N/A — blocked by scope decision, not model gap

### Work Item 44 (编排长事务/补偿) deferred to P1

- Classification: `out-of-scope improvement`
- Why Not Blocking Closure: Work Item 44 is P1, not P0; depends on Work Items 40 + 42
- Successor Required: `yes` — after P0 completes, P1 begins

## Closure

<!-- IMPORTANT: Closure audit MUST be performed by an independent subagent (different session/context).
     Do NOT fill this section yourself — leave it for the dedicated closure auditor. -->

Status Note: Plan covers 4 P0 work items (39-42) with shared infrastructure phase. Phase 5 blocked by human decision. Work Items 43-45 deferred to P1.

Closure Audit Evidence:

- Reviewer / Agent: TBD (independent auditor)
- Evidence: TBD

Follow-up:

- Work Item 43 (Webhooks) — P1, depends on work item 12
- Work Item 44 (编排长事务/补偿) — P1, depends on work items 40 + 42
- Work Item 45 (对外应用/集成扩展模型) — P1, depends on work item 43
- Work Item 41 (多渠道) — P0 but requires human scope decision
- Work Item 47 (多商户 Marketplace) — P2, requires roadmap authorization
- Work Item 48 (搜索与发现增强) — P2
