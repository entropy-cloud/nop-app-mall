# Next-Generation Improvement Roadmap

> Date: 2026-09-22  
> Type: research-derived planning input  
> Basis: `docs/analysis/2026-09-22-oss-ecommerce-reference-index.md` + 12 份单系统深度分析报告（`docs/analysis/2026-09-22-oss-ref-*.md`）  
> 前置条件：work item 1-38 全部 `done`（`docs/backlog/enhanced-features-roadmap.md` + `docs/backlog/implementation-roadmap.md`）

## 目的

基于对 12 个开源电子商务系统的深度调研，识别 nop-app-mall 当前功能与头部参考之间的差距，提出一套**可落地的改进路线图**，指导项目从"litemall 血缘完整电商"向"下一代通用电商平台"演进。

**核心原则：**
- 优先使用 nop-entropy 平台底层通用能力，**避免重复造轮子**
- 不改变 Nop Platform 基线（XML model-first + Delta + BizModel）
- 遵守 `project-vision.md` 约束（单体 Quarkus、非微服务、非框架核心）
- 重大能力扩展先写 owner doc/plan 再实施

---

## nop-entropy 平台能力映射（核心设计决策）

本路线图的所有改进项**优先复用**以下 nop-entropy 平台已有模块，而非自建：

| 平台模块 | 已有能力 | 本路线图复用目标 | 参考文档 |
|----------|----------|-----------------|----------|
| **nop-rule** | 决策树/决策矩阵、DSL 规则引擎、Excel 编辑、`beforeExecute`/`afterExecute` 钩子 | Work Item 39（规则-动作促销引擎） | `03-modules/nop-rule.md` |
| **nop-wf** | 完整 BPM 工作流引擎、步骤/转换/参与者/委托/会签/子流程、信号机制、超时升级 | Work Item 42（可配置订单编排 FSM） | `03-modules/nop-wf.md` |
| **nop-task** | 多步骤任务编排（sequential/selector/if/loop/fork/parallel/graph）、断点重启、挂起恢复、`call-task`/`call-step` | Work Item 44（编排长事务/补偿） | `03-modules/nop-task.md` |
| **nop-tcc** | TCC 分布式事务协调器（Try-Confirm-Cancel）、分支事务管理、超时控制 | Work Item 44（补偿事务） | `03-modules/nop-tcc.md` |
| **nop-plugin** | 插件框架（单层六态生命周期、coeffect 门控、强类型服务访问、HMR、SHA256 校验） | Work Item 45（对外应用/集成扩展模型） | `03-modules/nop-plugin.md` |
| **nop-retry** | 分布式重试（固定/指数退避、幂等键、死信重放、回调触发） | Work Item 43（Webhook 重试） | `03-modules/nop-retry.md` |
| **nop-sys** | 事件队列（database outbox）、字典、变量、分布式锁、集群选举、EAV 扩展字段 | Work Item 40（分布式锁）、41（EAV 扩展）、43（事件总线） | `03-modules/nop-sys.md` |
| **nop-network** | `IHttpClient` 文件上传/下载、MQTT 消息 | Work Item 43（Webhook HTTP 调用） | `03-modules/nop-network.md` |
| **nop-credential** | 加密凭证库、行级敏感数据加密、`ICredentialProvider` | Work Item 43（Webhook 签名密钥管理） | `03-modules/nop-credential.md` |
| **nop-batch** | 企业级批处理（Chunk 读取→处理→写入、断点续传、记录级幂等、并发处理） | Work Item 40（批量库存操作） | `03-modules/nop-batch.md` |
| **nop-auth** | 认证/权限/RBAC/**多租户**机制 | Work Item 41（渠道级权限隔离） | `03-modules/nop-auth.md` |
| **nop-codegen** | ORM 模型 → 代码生成（Entity/BizModel/API/beans） | 所有新增实体自动生成脚手架 | `03-runbooks/create-new-entity.md` |

**设计决策：** 平台已有模块经过充分验证，直接复用可避免重复建设、降低风险、保持一致性。自建部分仅限于业务领域逻辑（促销规则内容、渠道业务规则等）。

---

## 现状差距分析（基于 12 个参考系统）

### 已对齐能力（相对头部参考）
- 活动型促销（优惠券/满减/秒杀/拼团/限时折扣/团购/积分/签到/钱包）✅ work item 15-38 done
- 基础订单闭环（submit → pay → ship → confirm → refund/aftersale）✅
- 微信支付集成 ✅
- 运营工作台（用户/订单/营销活动/Dashboard/报表）✅
- 库存语义化展示（充足/紧张/缺货）✅ work item 38 done
- 站内信/消息中心 ✅ work item 35 done
- 后台管理页面 + AMIS 配置化 UI ✅

### 明显差距（12 个参考系统的共性能力）

| # | 差距 | 领先参考 | 严重度 | 平台模块复用 |
|---|------|----------|--------|-------------|
| G1 | **规则-动作促销引擎**（可组合条件/动作/优先级/可逆） | Sylius, Spree, Vendure, Shopware, Bagisto | 高 | **nop-rule** |
| G2 | **库存预留与多仓分配**（TTL 预留/防超卖/多仓策略） | Spree StockReservation, Saleor allocation, Medusa Reservation | 高 | **nop-sys**（锁）+ **nop-batch** |
| G3 | **多渠道/多店作用域**（渠道级定价/可见性/货币） | Saleor Channels, Shopware SalesChannel, nopCommerce multi-store | 高 | **nop-sys**（EAV）+ **nop-auth**（多租户） |
| G4 | **可配置订单编排 FSM**（非硬编码状态/可定制迁移/钩子） | Vendure OrderProcess, Sylius FSM, Spree checkout | 中高 | **nop-wf** |
| G5 | **事件/订阅（Webhooks）**（外部集成一等公民） | Saleor Apps, Medusa EventBus, nopCommerce IEventPublisher | 中 | **nop-sys**（事件）+ **nop-retry** + **nop-network** + **nop-credential** |
| G6 | **编排长事务/补偿**（Saga 模式/步骤化工作流） | Medusa Workflows, Broadleaf SequenceProcessor | 中 | **nop-task** + **nop-tcc** |
| G7 | **对外应用/集成扩展模型**（Plugins/Apps 机制） | Medusa Modules, Vendure Plugins, Magento Plugins | 中 | **nop-plugin** |
| G8 | **管理端可扩展 UI**（组件/页面挂载） | Medusa Admin, Shopware Administration plugins | 低中 | AMIS + Delta（已具备） |
| G9 | **多商户 marketplace**（Seller/Commission/Payout） | Bagisto, Spree Seller Dashboard, Magento Marketplace | 低（重大范围变更） | 实体扩展 + Delta |

### 不建议复制的方向
- Magento 2 EAV + 插件复杂度（与 Nop model-first 范式冲突）
- Broadleaf Fair Use 许可限制（不可商用）
- 微服务拆分（与 `project-vision.md` monorepo 约束冲突）

---

## 改进路线图

### Milestone — P0 核心扩展（work items 39-42）

#### Work Item 39: 规则-动作促销引擎（基于 nop-rule）

> Priority: P0  
> Owner Doc: TBD（新建 `docs/design/rule-action-promotion.md`）  
> 依赖: work item 15（满减送）+ work item 8（优惠券）  
> **平台复用：`nop-rule`（决策树/矩阵引擎）**

**目标：** 将当前"活动类型硬编码"模式升级为通用规则-动作促销引擎。**核心引擎直接复用 nop-rule**，仅配置促销领域的规则内容。

**差距描述：** 当前促销体系为每种活动类型编写独立的 BizModel 和 ORM 实体，运营无法自定义组合条件与动作。Sylius 和 Spree 的 Rule Builder 允许 `condition → action` 的可组合链。

**交付范围：**
- **复用 nop-rule** `NopRuleDefinition` + `NopRuleNode` 实体作为规则定义基础（无需新建 PromotionRule/PromotionRuleCondition/PromotionRuleAction）
- 促销规则通过 nop-rule 的 **决策树/矩阵** DSL 定义（支持 Excel 编辑，运营自助配置）
- 促销动作作为 nop-rule 的 `afterExecute` XPL 钩子实现（减金额/打折/发券/送积分/送赠品）
- 促销规则通过 `ruleName` + `ruleVersion` 管理版本
- AMIS 管理页面（规则列表/编辑/预览/调试，复用 nop-rule 已有 Web 层）
- 与现有促销实体的兼容层（满减送等仍可运行，新规则引擎可叠加）
- 优先级与互斥机制（nop-rule 内置优先级排序 + 业务层互斥校验）

**为什么用 nop-rule 而非自建：**
- nop-rule 已提供决策树/矩阵引擎、DSL 解析、Excel 编辑、版本管理、执行日志
- 自建规则引擎需 2000+ 行代码且无法保证确定性
- nop-rule 的 `beforeExecute`/`afterExecute` 钩子天然支持"条件评估 → 动作执行"模式

**参考路径（设计借鉴）：**
- Sylius `Promotion` 组件：`Rule`/`Action`/`Coupon` 三元组
- Spree `Promotion` 引擎：`Rules::Base` + `Actions::Base` + `PromotionCode`
- Medusa `Rule` 模块：基于条件/动作的可配置规则定义

**Nop 落点：**
- ORM 模型：复用 `nop-rule` 已有实体（`NopRuleDefinition`/`NopRuleNode`），仅新增促销领域关联配置
- BizModel：新建 `PromotionRuleBizModel` 继承 `CrudBizModel<NopRuleDefinition>`，`@BizQuery` 查询促销规则、`@BizMutation` 启用/禁用
- xbiz：促销专属动作逻辑在 `*.xbiz.xml` 中通过 nop-rule 的 XPL 钩子实现
- AMIS：复用 nop-rule 已有页面，定制促销风格皮肤

---

#### Work Item 40: 库存预留与防超卖

> Priority: P0  
> Owner Doc: TBD（新建 `docs/design/stock-reservation.md`）  
> 依赖: work item 38（库存语义化）  
> **平台复用：`nop-sys`（分布式锁）+ `nop-batch`（批量操作）+ `nop-job-local`**

**目标：** 将当前"直接扣减库存"模式升级为"创建订单 → 预留库存 → 支付扣减 → 取消释放"的完整预留链路，防止超卖。

**差距描述：** 当前库存管理仅有 `LitemallGoodsProduct.stock` 一个数字字段。Spree 的 `StockReservation`、Saleor 的 `allocation/reservation`、Medusa 的 `Reservation` 均实现了 TTL 预留机制。

**交付范围：**
- 新建 `StockReservation` 实体（订单ID、SKU ID、预留数量、预留时间、过期时间、状态、warehouseCode）
- 库存服务扩展（库存 BizModel 新增 `reserveStock`/`confirmStock`/`releaseStock` 方法）
- **使用 nop-sys 分布式锁**（`NopSysLock`）防止同一 SKU 超额预留，替代自研锁
- **使用 nop-batch** 处理批量库存预扣/释放操作（如大促期间批量预扣）
- 订单提交时触发预留（创建订单 → 获取分布式锁 → 预留记录写入）
- 支付成功时确认扣减（`confirmStock` → 实际扣减 `stock` 字段）
- 订单取消/超时未支付时释放（`releaseStock` → 归还预留数量）
- 定时任务扫描过期预留并自动释放（复用 `nop-job-local`，`NopSysVariable` 配置 TTL）
- 并发安全（nop-sys 分布式锁 + `version` 字段乐观锁）

**为什么用平台原语而非自建：**
- nop-sys 分布式锁已实现数据库行锁 + 过期时间，无需自研
- nop-batch 的 Chunk 处理 + 断点续传 + 记录级幂等，天然适合批量库存操作
- 自研分布式锁容易出 bug（死锁/漏释放/并发问题）

**参考路径：**
- Spree `StockReservation`：`reserve`/`release`/`increase`/`decrease` 方法
- Saleor `reservation` 模块：`Allocation` 实体 + TTL 过期释放
- Medusa `Reservation`：`locking-postgres` 行锁 + TTL 定时任务

**Nop 落点：**
- ORM 模型：新增 `LitemallStockReservation` 实体（`model/app-mall.orm.xml`）
- BizModel：扩展现有库存 BizModel，新增预留方法
- xbiz：预留/确认/释放在订单工作流中编排
- 锁机制：注入 `INopSysLockBiz` 使用 `nop-sys` 分布式锁
- 定时任务：复用 `nop-job-local`，新增过期扫描任务

---

#### Work Item 41: 多渠道/多店作用域

> Priority: P0  
> Owner Doc: TBD（新建 `docs/design/multi-channel.md`）  
> 依赖: work item 2（商品目录）  
> **平台复用：`nop-sys`（EAV 扩展字段）+ `nop-auth`（多租户）**

**目标：** 支持同一套商品/订单/库存体系下的多渠道/多店隔离，每个渠道可配置独立的产品可见性、定价策略和货币。

**差距描述：** 当前系统为单渠道设计。Saleor 的 `Channel` 模型、Shopware 的 `SalesChannel`、nopCommerce 的 `Store` 均实现了渠道级隔离。

**交付范围：**
- **使用 nop-sys EAV**（`NopSysDict` + 扩展字段机制）为商品增加渠道可见范围配置，而非新建大量关联表
- 新建 `Channel` 实体（渠道编码、名称、类型、默认货币、状态）
- **使用 nop-auth 多租户**机制实现渠道级数据隔离（而非自建租户过滤层）
- 渠道级定价（通过 EAV 扩展字段配置每个 SKU 的渠道价格）
- 请求上下文携带渠道信息（Header/域名/路径 路由到对应渠道）
- 结算页渠道切换（选择配送地址时自动匹配可用渠道和运费）
- 后台渠道管理页面

**为什么用平台原语而非自建：**
- nop-sys EAV 已提供实体-属性-值动态扩展机制，避免为渠道创建大量中间表
- nop-auth 多租户机制已包含自动过滤、自动填充，可直接复用为渠道隔离
- 自建多租户过滤层容易遗漏查询（遗漏 WHERE 条件导致数据泄露）

**参考路径：**
- Saleor `Channel`：每个查询/变更携带 `channel` 参数
- Shopware `SalesChannel`：`SalesChannelContext` 贯穿全链路
- Spree `Store`/`Market`：三层模型控制产品可见性

**Nop 落点：**
- ORM 模型：新增 `LitemallChannel` 实体 + EAV 扩展字段配置
- Delta：渠道查询通过 Delta 定制 `I*Dao` 查询逻辑（自动注入 channel 过滤条件）
- BizModel：现有 BizModel 增加渠道参数过滤（`@Inject INopAuthBiz` 获取当前渠道）
- AMIS：渠道管理页面 + 商品关联渠道配置

---

#### Work Item 42: 可配置订单编排 FSM（基于 nop-wf）

> Priority: P0  
> Owner Doc: TBD（新建 `docs/design/order-fsm-configurable.md`）  
> 依赖: work item 5（订单核心流程）  
> **平台复用：`nop-wf`（完整 BPM 工作流引擎）**

**目标：** 将当前硬编码的订单状态机升级为可配置的编排引擎。**核心引擎直接复用 nop-wf**，订单状态迁移通过 nop-wf 工作流定义配置。

**差距描述：** 当前订单状态通过硬编码状态码 + BizModel 方法推进。Vendure 的 `OrderProcess`、Sylius 的 `StateResolver`、Spree 的 `Workflow` 均支持可配置的状态迁移图。

**交付范围：**
- **复用 nop-wf** `NopWfDefinition` + `NopWfInstance` + `NopWfStepInstance` 作为订单状态机引擎
- 订单状态迁移通过 nop-wf 的 **XML 工作流定义**配置（`step`/`transition`/`action`/`assignment`）
- 每个状态迁移边配置 `action`（前置/后置回调，如 `PAY → SHIP` 触发发货通知）
- nop-wf 内置步骤状态生命周期（`created → activated → completed/expired/failed`）
- 管理端 FSM 配置页面（**复用 nop-wf 已有 Web 层**，仅定制订单领域样式）
- 与现有订单状态字典兼容（旧状态码仍然有效，新增 nop-wf 编排层覆盖）

**为什么用 nop-wf 而非自建：**
- nop-wf 是完整 BPM 引擎（步骤/转换/参与者/委托/会签/子流程/信号/超时升级），自建 FSM 无法覆盖这些场景
- nop-wf 大量复用 XDSL/Delta/模板继承机制，与 Nop 平台范式一致
- 自建状态机需处理并发迁移、事务边界、状态持久化等复杂问题

**参考路径（设计借鉴）：**
- Vendure `OrderProcess`：`OrderStateMachine` 配置状态机
- Sylius `StateResolver`：`StateMachine` 配置 + `StateCallback` 钩子
- Spree `Workflow`：基于 `AASM` 的状态机

**Nop 落点：**
- ORM 模型：复用 `nop-wf` 已有实体，无需新建 `LitemallOrderStateMachine`
- BizModel：新建 `OrderFsmBizModel` 封装 nop-wf API，`@BizMutation` 执行 `transition`
- xbiz：状态校验 + 钩子回调通过 nop-wf 的 `action` 配置实现
- AMIS：复用 nop-wf 已有页面，定制订单领域工作流配置

---

### Milestone — P1 扩展能力（work items 43-46）

#### Work Item 43: 事件/订阅（Webhooks）（基于 nop-sys + nop-retry + nop-network + nop-credential）

> Priority: P1  
> Owner Doc: TBD  
> 依赖: work item 12（通知系统）  
> **平台复用：`nop-sys`（事件队列）+ `nop-retry`（分布式重试）+ `nop-network`（HTTP 客户端）+ `nop-credential`（加密凭证）**

**目标：** 建立系统级事件总线和 Webhook 机制，支持外部系统订阅业务事件。

**交付范围：**
- **复用 nop-sys 事件队列**（database outbox 模式）作为事件总线，事件存储与触发原语已就绪
- **复用 nop-retry** 管理 Webhook 重试（指数退避 + 幂等键 + 死信重放），无需自研重试逻辑
- **复用 nop-network** `IHttpClient` 发送 Webhook HTTP 请求
- **复用 nop-credential** 安全存储 Webhook 签名密钥
- Webhook 配置（新建 `LitemallWebhook` 实体：URL、事件类型、启用状态、关联重试策略）
- 事件触发（订单创建/支付/发货/退款/售后等关键事件通过 nop-sys 事件队列自动发布）
- 管理端 Webhook 管理页面

**为什么用平台原语而非自建：**
- nop-sys 事件队列已实现 database outbox 模式，保证事件不丢失
- nop-retry 已实现分布式重试 + 幂等 + 死信，自研容易遗漏边界条件
- 自建 Webhook 系统需处理重试风暴、幂等、死信、签名验证等复杂问题

**参考路径：** Saleor `Apps` + `Webhook`、Medusa `EventBus`、nopCommerce `IEventPublisher`

**Nop 落点：**
- ORM 模型：新增 `LitemallWebhook` 实体
- BizModel：新建 `WebhookBizModel`，调用 `INopSysEventBiz` 发布事件 + `INopRetryBiz` 管理重试
- xbiz：事件触发在订单工作流中通过 `txn().afterCommit` 发布
- AMIS：Webhook 管理页面

---

#### Work Item 44: 编排长事务/补偿（基于 nop-task + nop-tcc）

> Priority: P1  
> Owner Doc: TBD  
> 依赖: work item 40（库存预留）+ work item 42（订单 FSM）  
> **平台复用：`nop-task`（任务/逻辑流）+ `nop-tcc`（TCC 分布式事务）**

**目标：** 将跨服务的业务流程编排为可补偿的步骤化工作流。

**交付范围：**
- **复用 nop-task** 编排复杂业务流程（`sequential`/`selector`/`if`/`loop`/`fork`/`parallel`/`graph`）
- **复用 nop-tcc** 实现 Try-Confirm-Cancel 补偿模式（分支事务管理 + 超时控制 + 错误追踪）
- 预置工作流模板（订单创建工作流：校验库存 → 预留 → 创建订单 → 扣减库存 → 通知）
- nop-task 支持断点重启（`saveState` + 持久化变量）+ 挂起等人工（`suspend` + `resume-when`）
- 每步增强：`when` 条件跳过、`validator`、`retry`、`catch/finally`、`timeout`、`throttle`
- 管理端工作流配置页面（**复用 nop-task 已有 Web 层**）

**为什么用平台原语而非自建：**
- nop-task 提供声明式步骤编排 + 断点重启 + 挂起恢复，自建需数百行状态机代码
- nop-tcc 提供 Try-Confirm-Cancel 标准化补偿模型，自建 Saga 模式容易遗漏补偿路径
- nop-task 与 nop-wf 分工明确：task 适合业务逻辑流，wf 适合审批流程

**参考路径：** Medusa `Workflow Engine` + `TransactionOrchestrator`（Saga 模式）

**Nop 落点：**
- ORM 模型：复用 `nop-task` + `nop-tcc` 已有实体，无需新建
- BizModel：新建 `WorkflowBizModel` 调用 `ITaskFlowManager` 启动/挂起/恢复任务流
- xbiz：任务流定义在 `.stream.xml` 或 `.task.xml` 中声明
- AMIS：复用 nop-task 已有页面

---

#### Work Item 45: 对外应用/集成扩展模型（基于 nop-plugin）

> Priority: P1  
> Owner Doc: TBD  
> 依赖: work item 43（Webhooks）  
> **平台复用：`nop-plugin`（插件框架）**

**目标：** 建立应用/插件一等公民机制，支持第三方扩展系统功能。**核心框架直接复用 nop-plugin**。

**交付范围：**
- **复用 nop-plugin** 六态生命周期（UNLOADED → LOADED → ACTIVATING → ACTIVATED → DEACTIVATING → FAILED）
- **复用 nop-plugin** coeffect 条件激活机制（插件按条件自动激活/禁用）
- **复用 nop-plugin** 强类型服务访问（激活态绑定代理，HMR 热重载）
- 新建 `LitemallApp` 实体（应用元数据：名称、版本、描述、配置 JSON、启用状态）
- 插件生命周期管理（安装/启用/禁用/卸载，由 nop-plugin 框架提供）
- 插件配置合并（插件的 `*.xbiz.xml`、AMIS 页面通过 Delta 机制加载）
- 应用市场概念（插件列表 + 安装入口）

**为什么用 nop-plugin 而非自建：**
- nop-plugin 已有完整的六态状态机 + coeffect 门控 + HMR + SHA256 校验
- 自建插件系统需实现类加载隔离、生命周期管理、依赖解析等复杂功能
- nop-plugin 的 `plugin.xdef` 格式与 Nop XDSL 范式一致

**参考路径：** Medusa `Module Definition` + `ModuleJoiner`、Vendure `Plugin`

**Nop 落点：**
- ORM 模型：新增 `LitemallApp` 实体（存储应用元数据），复用 `nop-plugin` 已有实体（`NopPluginDefinition`/`NopPluginActivator`）
- BizModel：新建 `AppBizModel`，`@BizMutation` 管理插件生命周期
- Delta：插件页面/组件通过 Delta 覆盖加载

---

#### Work Item 46: 管理端可扩展 UI

> Priority: P1  
> Owner Doc: TBD  
> 依赖: 无  
> **平台复用：AMIS + Delta（已有能力，无需新增模块）**

**目标：** 支持通过 AMIS JSON 配置挂载自定义页面和组件。**AMIS + Delta 机制已完全满足此需求，无需额外开发**。

**交付范围：**
- AMIS 页面槽位机制（通过 `x:extends` 在 Delta 中注入自定义页面）
- 组件注册中心（通过 AMIS 组件库扩展注册自定义组件）
- Delta 页面定制（通过 Delta 覆盖 AMIS 配置实现页面扩展）

**说明：** 此项在当前平台中已具备完整能力，仅需文档化最佳实践。

---

### Milestone — P2 生态扩展（work items 47-48）

#### Work Item 47: 多商户 Marketplace

> Priority: P2（重大范围变更，需 roadmap 授权）  
> Owner Doc: TBD  
> 依赖: work item 41（多渠道）+ work item 40（库存预留）  
> Platform Reuse: 实体扩展 + Delta + **nop-sys**（EAV）

**目标：** 支持多卖家入驻模式，包含 Seller 管理、Commission 佣金、Payout 结算。

**交付范围：**
- Seller 实体（入驻申请、资质审核、店铺信息）
- Commission 规则（按品类/金额的佣金比例配置）
- Payout 结算周期（T+1/T+7，自动打款）
- 订单分流（买家下单到对应 Seller 订单）
- 独立 Seller 后台

**参考路径：** Bagisto `Marketplace` 模块、Spree `Seller Dashboard`

---

#### Work Item 48: 搜索与发现增强

> Priority: P2  
> Owner Doc: TBD  
> 依赖: work item 6（搜索与发现）  
> Platform Reuse: `nop-integration` 搜索接口

**目标：** 将基础搜索升级为支持 Faceted Navigation、Elasticsearch/OpenSearch 集成、多维度筛选。

**交付范围：**
- Elasticsearch/OpenSearch 集成（商品索引 + 搜索建议 + 同义词）
- Faceted Navigation（按品类/品牌/价格区间/属性多维度筛选）
- 搜索建议与自动补全
- 搜索 Analytics（搜索词统计、零结果分析）

**参考路径：** Shopware `Elasticsearch` 包、Magento 2 Elasticsearch 集成、Saleor `saleor/search`

---

## 实体覆盖（新增/复用实体）

### 复用 nop-entropy 平台实体（无需新建）

| 平台实体 | 所属模块 | 复用方式 |
|----------|----------|----------|
| `NopRuleDefinition` / `NopRuleNode` | nop-rule | 作为促销规则定义基础 |
| `NopWfDefinition` / `NopWfInstance` | nop-wf | 作为订单 FSM 引擎 |
| `NopTaskDefinition` / `NopTaskInstance` | nop-task | 作为任务编排引擎 |
| `NopTccRecord` / `NopTccBranchRecord` | nop-tcc | 作为补偿事务记录 |
| `NopPluginDefinition` / `NopPluginActivator` | nop-plugin | 作为插件/应用框架 |
| `NopRetryPolicy` / `NopRetryRecord` | nop-retry | 作为 Webhook 重试策略 |
| `NopSysLock` | nop-sys | 作为分布式锁 |
| `NopSysDict` / `NopSysDictOption` | nop-sys | 作为 EAV 扩展字段 |
| `NopSysChangeLog` | nop-sys | 作为字段级审计 |

### 项目新增实体

| 新增实体 | Work Item | 说明 |
|----------|-------|------|
| `LitemallChannel` | 41 | 渠道定义 |
| `LitemallStockReservation` | 40 | 库存预留记录 |
| `LitemallWebhook` | 43 | Webhook 配置 |
| `LitemallApp` | 45 | 应用元数据 |
| `LitemallSeller` | 47 | 商家/Seller |
| `LitemallCommissionRule` | 47 | 佣金规则 |
| `LitemallPayout` | 47 | 结算记录 |

**注意：** Work Item 39/42/44/45 **不新增**对应实体，直接复用平台已有实体。

### 扩展字段（现有实体新增字段）

| 现有实体 | Work Item | 新增字段 |
|----------|-------|----------|
| `LitemallGoods` | 41 | `channelScope`（渠道可见范围，通过 nop-sys EAV 配置） |
| `LitemallGoodsProduct` | 40 | `warehouseCode`（仓库编码） |
| `LitemallOrder` | 42 | `wfInstanceId`（nop-wf 工作流实例 ID） |
| `LitemallOrder` | 40 | `reservationId`（预留记录关联） |

---

## 依赖图

```mermaid
graph TD
    subgraph "P0 核心扩展"
        G1["39. 规则-动作促销引擎 ← nop-rule"]
        G2["40. 库存预留与防超卖 ← nop-sys/nop-batch"]
        G3["41. 多渠道/多店作用域 ← nop-sys EAV/nop-auth"]
        G4["42. 可配置订单编排 FSM ← nop-wf"]
    end

    subgraph "P1 扩展能力"
        G5["43. 事件/订阅 Webhooks ← nop-sys/nop-retry/nop-network/nop-credential"]
        G6["44. 编排长事务/补偿 ← nop-task/nop-tcc"]
        G7["45. 对外应用/集成扩展模型 ← nop-plugin"]
        G8["46. 管理端可扩展 UI ← AMIS+Delta（已有）"]
    end

    subgraph "P2 生态扩展"
        G9["47. 多商户 Marketplace"]
        G10["48. 搜索与发现增强"]
    end

    G4 --> G6
    G2 --> G6
    G3 --> G9
    G5 --> G7
    G5 --> G10
    G42 --> G44
    G40 --> G44

    G1 -->|parallel| G2
    G1 -->|parallel| G3
    G1 -->|parallel| G4
    G5 -->|parallel| G6
    G6 -->|parallel| G7
    G7 -->|parallel| G8
    G3 -->|parallel| G9

    style G3 fill:#fdd,stroke:#c33
    style G9 fill:#fdd,stroke:#c33
```

**红色标注：** Work Item 41（多渠道）和 Work Item 47（marketplace）为重大范围变更，实施前需 human 决策确认。

---

## 与现有工作项的关系

| 现有 Work Item | 本 Roadmap 的影响 |
|-----------------|-------------------|
| work item 15（满减送） | 被 Work Item 39 规则引擎增强/替代（复用 nop-rule） |
| work item 38（库存语义化） | 被 Work Item 40 库存预留扩展 |
| work item 5（订单核心流程） | 被 Work Item 42 FSM 配置化增强（复用 nop-wf） |
| work item 12（通知系统） | 被 Work Item 43 Webhooks 扩展（复用 nop-sys events） |
| work item 14（微信支付） | 被 Work Item 47 marketplace 多支付场景引用 |
| work item 2（商品目录） | 被 Work Item 41 多渠道作用域扩展 |
| work item 6（搜索与发现） | 被 Work Item 48 搜索增强扩展 |

---

## 平台模块引入清单（需在 pom.xml 添加依赖）

| 模块 | Maven ArtifactId | 引入时机 |
|------|-----------------|----------|
| nop-rule | `nop-rule-core` | Work Item 39 |
| nop-wf | `nop-wf-core` | Work Item 42 |
| nop-task | `nop-task-service` | Work Item 44 |
| nop-tcc | `nop-tcc-core` | Work Item 44 |
| nop-plugin | `nop-plugin-manager` | Work Item 45 |
| nop-retry | `nop-retry-engine` | Work Item 43 |
| nop-sys | `nop-sys-dao`（已引入） | Work Items 40/41/43 |
| nop-network | `nop-http-client-apache` | Work Item 43 |
| nop-credential | `nop-credential-api` | Work Item 43 |
| nop-batch | `nop-batch-core` | Work Item 40 |

---

## Cross-Cutting

| 关注点 | 说明 |
|--------|------|
| 错误处理 | NopException + ErrorCode；复用平台 ErrorCode，新增业务 ErrorCode |
| 权限控制 | 复用 nop-auth RBAC；规则引擎管理、渠道管理、FSM 配置、插件管理需配置 RBAC |
| 测试 | 每里程碑核心路径单元测试 + 集成测试；nop-rule/nop-wf/nop-task 有现成测试用例可参考 |
| Owner Doc 同步 | 里程碑完成时更新相关 design 文档 |
| Dev Log | 每次实现后更新 docs/logs/ |
| 并发安全 | 库存预留（nop-sys 分布式锁）、规则评估、FSM 迁移等场景 |
| Protected Area | 多渠道可能涉及多币种/多支付通道，实施前需 ask-first |
| 合规 | marketplace 涉及商家入驻资质审核，需合规确认 |

---

## 优先级说明

| 优先级 | 含义 | 实施条件 |
|--------|------|----------|
| P0 | 核心扩展能力 | 直接影响系统竞争力，建议立即规划；**优先复用平台模块** |
| P1 | 体验与生态扩展 | 在 P0 完成后按需实施；**优先复用平台模块** |
| P2 | 生态与规模扩展 | 需 human 决策确认范围 |

---

## 参考来源

- 总览索引：`docs/analysis/2026-09-22-oss-ecommerce-reference-index.md`
- 单系统深度分析：`docs/analysis/2026-09-22-oss-ref-*.md`（12 份）
- 下载脚本：`/Users/abc/sources/download-oss-ecommerce.sh`
- 本地源码：`~/sources/`（12 个参考仓库）
- 项目愿景：`docs/architecture/project-vision.md`
- 现有 Roadmap：`docs/backlog/enhanced-features-roadmap.md`、`docs/backlog/implementation-roadmap.md`
- 设计文档：`docs/design/*.md`
- **Nop 平台规范**：`nop-entropy/docs-for-ai/`
  - `03-modules/nop-rule.md` — 规则引擎
  - `03-modules/nop-wf.md` — 工作流引擎
  - `03-modules/nop-task.md` — 任务/逻辑流引擎
  - `03-modules/nop-tcc.md` — TCC 分布式事务
  - `03-modules/nop-plugin.md` — 插件框架
  - `03-modules/nop-retry.md` — 分布式重试
  - `03-modules/nop-sys.md` — 系统管理模块
  - `03-modules/nop-network.md` — HTTP 客户端/MQTT
  - `03-modules/nop-credential.md` — 加密凭证
  - `03-modules/nop-batch.md` — 批处理引擎
  - `03-modules/nop-auth.md` — 认证/权限/多租户
  - `00-start-here/ai-defaults.md` — 平台默认规则
  - `02-core-guides/service-layer.md` — 服务层规范
  - `02-core-guides/delta-customization.md` — Delta 定制
  - `03-runbooks/create-new-entity.md` — 新建实体
- 下载脚本：`/Users/abc/sources/download-oss-ecommerce.sh`

## Rule

- 本文档是 `docs/backlog/implementation-roadmap.md` 的**补充**，不替代原有工作项。
- 持久化模型以 `model/*.orm.xml` 为准。
- 工作项状态变更只更新本文档顶部的 Work Item Status 区域。
- 重大范围变更（multi-channel、marketplace）需 human 确认后方可进入实施阶段。
- 所有实现必须遵循 Nop Platform 规范：Model → Delta → Java。
- **能复用 nop-entropy 平台模块的，不自建。** 每次实现前先确认 `nop-entropy/docs-for-ai/` 是否有现成模块可用。
