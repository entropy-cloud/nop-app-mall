# Medusa 深度分析报告

> 日期：2026-09-22 | 类型：research-only
> 本地路径：`~/sources/medusa`

## 元信息

| 字段 | 值 |
|------|------|
| 项目名 | Medusa (v2.21.1) |
| 源码语言 | TypeScript (Node.js >= 20.19) |
| 架构范式 | 微服务化单体 / 模块化单体架构 |
| 许可 | MIT (Enterprise 版需商业授权) |
| GitHub | github.com/medusajs/medusa |
| 核心模块数 | 36+ 个独立模块 + 10 个核心包 |

## 架构总览

Medusa 是一个基于 TypeScript 的 Node.js 电商平台框架，采用高度模块化的单体架构（modular monolith），通过 Yarn Workspaces 管理 36 个以上独立模块和 10 个核心包。项目使用 `turbo` 作为构建编排工具，`yarn` 作为包管理器，`awilix` 作为依赖注入容器，`MikroORM` 作为 ORM 层（支持 Postgres 和 SQLite），`Express` 作为 HTTP 服务框架。`esbuild`/`tsup` 负责构建，`vitest`/`jest` 负责测试。`turbo.json` 定义了工作空间的构建管道，支持并行构建和缓存优化。

整体架构分为三层：核心框架层（`@medusajs/framework`）、模块层（`@medusajs/modules/*`、`@medusajs/core/*`）和应用层（`@medusajs/medusa`）。核心框架提供容器管理、模块加载、数据库连接、事件总线、搜索索引、工作流引擎等基础设施能力。模块层是可独立发布和替换的业务能力单元，包括产品、订单、库存、支付、促销、购物车等 36 个模块，每个模块都有自己的 package.json、tsconfig.json 和独立的依赖树。应用层将模块组合为可运行的 Express 服务器。

模块系统是 Medusa 的核心设计思想。每个模块通过 `ModuleDefinition` 声明自己的元信息（键名、标签、依赖列表、是否可查询、默认包名），`ModulesDefinition` 对象集中定义了所有 30+ 个模块的依赖图和默认声明配置。模块之间通过 `ModuleJoinerConfig` 进行数据关联配置，`joiner` 模式允许模块之间以一种松耦合的方式进行数据查询和关系解析，形成一张逻辑上的"数据图"。模块可以是 `INTERNAL`（本地实现）或 `EXTERNAL`（远程服务），通过 `MODULE_SCOPE` 区分。这种设计使得模块既可以内嵌在主应用中运行，也可以作为独立服务部署。

工作流引擎（Workflow Engine）和编排器（Orchestrator）构成 Medusa 的业务编排层。`LocalWorkflow` 类继承自 `OrchestratorBuilder`，将一系列离散的业务步骤组织为可补偿的分布式事务流程，每个步骤支持 `invoke` 执行和 `compensate` 回滚两种模式。`WorkflowManager` 负责全局工作流注册和调度，`WorkflowScheduler` 支持定时执行。`TransactionOrchestrator` 实现了 Saga 模式，支持事务补偿。`TransactionStepsDefinition` 定义了步骤的执行流程和依赖关系。`WorkflowManager.unregister()` 支持注销工作流并清除定时任务。`TransactionModelOptions` 定义了工作流的执行选项（如并发控制、重试策略）。`WorkflowStepHandler` 是每个步骤的执行函数，接收包含容器、负载、元数据的参数。

事件总线（Event Bus）是模块间通信的核心机制，提供 `event-bus-local`（基于内存的同步发布）和 `event-bus-redis`（基于 Redis 的异步发布）两种实现。模块通过订阅和发布事件实现解耦的异步通信。事件总线的实现基于发布-订阅模式，模块可以注册事件处理器来处理特定类型的事件。搜索模块（`@medusajs/search`）提供可替换的搜索后端，默认使用 Postgres 全文搜索，同时支持 `@medusajs/search-postgres` 和插件化的 Elasticsearch 后端。`search/index.ts` 提供了搜索索引加载能力。

缓存系统（`@medusajs/cache-*`、`@medusajs/caching-*`）提供多层缓存能力，支持内存和 Redis 后端。缓存策略支持 TTL 配置和缓存失效机制。锁定系统（`@medusajs/locking-*`）提供分布式锁，支持 Postgres 和 Redis 两种实现，用于库存预留等并发控制场景。`locking-postgres` 使用数据库行锁实现分布式锁，`locking-redis` 使用 Redis 的原子操作实现高性能锁。

## 核心领域模型

Medusa 的领域模型围绕核心商业实体组织，通过模块化的方式分布在不同的模块包中。每个模块包包含自己的实体定义、服务实现和数据库迁移：

- **Product（产品）**：包含 Product、ProductVariant、ProductCollection、ProductType、ProductTag、ProductOption、ProductOptionGroup 等实体。模块定义了 `isQueryable: true`，意味着产品数据可以通过 joiner 配置被远程查询和关联。`@medusajs/product` 模块负责产品的 CRUD、分类、属性管理、选项和变体管理。产品支持多语言翻译，通过 `translation` 模块实现国际化。
- **Order（订单）**：包含 Order、OrderLine、Fulfillment、FulfillmentLine 等实体。订单模块通过事件总线与支付、库存、促销模块联动。`OrderQueryset` 提供 `ready_to_fulfill`、`ready_to_capture`、`ready_to_confirm` 等业务查询方法。订单的生命周期通过工作流引擎管理，状态转换由工作流步骤驱动。
- **Customer（客户）**：客户实体与地址、组、标签等关联。`@medusajs/customer` 模块管理客户注册、认证、地址管理、组管理和标签管理。客户支持多地址，每个地址关联到特定的客户。
- **Cart（购物车）**：独立模块管理购物车生命周期，与产品、定价、库存、促销模块交互。购物车可以包含多个购物车项，每个项关联到产品变体和数量。购物车支持自动合并（匿名购物车在登录后与已保存购物车合并）。购物车可以自动转换为订单。
- **Region（区域）**：定义地理区域、货币、税则等，是多市场支持的基础。`@medusajs/region` 模块管理区域和国家，支持按国家/区域配置税则和物流方式。区域与渠道关联，每个渠道可以关联到多个区域。
- **SalesChannel（销售渠道）**：允许定义不同的销售渠道（如 Web、MobileApp），每个渠道可配置不同的产品可见性和定价策略。`@medusajs/sales-channel` 模块提供渠道级别的数据隔离。渠道可以关联到特定的区域、货币和支付方法。
- **Store（店铺）**：`@medusajs/store` 模块提供店铺级别的配置和管理能力，支持多店铺架构。
- **Notification（通知）**：`@medusajs/notification` 模块提供通知管理，支持多种通知渠道（邮件、短信、推送）。
- **Fulfillment（履行）**：`@medusajs/fulfillment` 模块处理订单履行流程，支持多种履行方式（手动、自动、第三方物流）。

模块间关系通过 `ModuleDefinition.dependencies` 声明，例如 `ORDER` 模块依赖 `EVENT_BUS` 和 `LOGGER`，`PROMOTION` 模块仅依赖 `LOGGER`，`INVENTORY` 模块依赖 `EVENT_BUS`。`ModulesDefinition` 集中定义了所有模块的依赖图和默认声明配置。每个模块的 `isQueryable` 标志决定了该模块的服务是否参与 joiner 查询。`Modules` 枚举统一管理所有模块键名。

## 扩展机制

Medusa 的扩展能力通过三层机制实现：

**第一层：模块系统。** 每个业务能力被封装为独立模块，模块间通过 `ModuleJoinerConfig` 配置数据关系。`MedusaModule.bootstrapAll()` 负责加载和初始化所有模块，`MedusaModule.bootstrap()` 负责加载单个模块，`MedusaModule.bootstrapLink()` 专门加载链接模块。模块可以是 `INTERNAL`（本地实现）或 `EXTERNAL`（远程服务），`MODULE_SCOPE` 决定了模块如何被解析。模块提供 `__joinerConfig` 用于数据关联查询，通过 `registerMedusaModule` 和 `moduleLoader` 完成 IoC 容器注册。`MedusaAppLoader.mergeDefaultModules()` 将配置中的模块与 `ModulesDefinition` 的默认声明合并。`MedusaAppLoader.prepareSharedResourcesAndDeps()` 准备共享的数据库连接和日志器。`MedusaModule.resolveLoadedModule()` 解析加载的模块实例，完成服务的注册和依赖注入。

**第二层：工作流引擎。** 业务流程通过 `LocalWorkflow` 定义，继承自 `OrchestratorBuilder`，支持步骤的 `invoke` 和 `compensate`。工作流通过 `MedusaWorkflow.registerWorkflow()` 全局注册，`WorkflowManager` 负责管理和调度。`WorkflowManager.unregister()` 支持注销工作流并清除定时任务。工作流可以配置 `schedule` 进行定时执行。`TransactionOrchestrator` 实现了 Saga 模式的分布式事务，支持事务补偿。`TransactionModelOptions` 定义了工作流的执行选项（如并发控制、重试策略）。`WorkflowStepHandler` 是每个步骤的执行函数，接收包含容器、负载、元数据的参数。`WorkflowManager.getWorkflow()` 和 `WorkflowManager.registerWorkflow()` 提供了工作流的全局访问接口。

**第三层：插件和链接模块。** `LinkModule` 用于连接外部服务，通过 `bootstrapLink()` 加载。链接模块允许跨模块的数据关联，例如将外部 CRM 系统与客户模块关联。模块可以定义 `__hooks`（`onApplicationStart`、`onApplicationShutdown`、`onApplicationPrepareShutdown`）实现生命周期回调。`MedusaAppLoader.reloadSingleModule()` 支持运行时重新加载单个模块，这对于热更新和开发环境非常有用。`MedusaAppLoader.runModulesLoader()` 允许单独运行所有模块的加载器。`MedusaModule.clearInstances()` 提供实例清除能力，用于测试环境重置状态。`MedusaAppLoader.migrateGenerate()`、`migrateUp()`、`migrateDown()` 提供模块级别的数据库迁移管理。

## 促销与定价

促销系统由 `@medusajs/promotion` 模块实现，包含 PromoRule、PromoAction、PromoCondition 等子实体。促销规则可以定义生效条件（如订单金额达到门槛、特定产品类别）、动作（如固定金额折扣、百分比折扣）和优先级排序。定价系统由 `@medusajs/pricing` 模块管理，支持区域特定的价格列表（PriceList）和上下文感知的定价策略。价格列表可以设置生效时间范围，支持不同的货币和区域。

Medusa 的促销设计较为灵活但不如 Saleor/Vendure 那样有丰富的条件-动作框架。定价模块支持按区域、按渠道的多级定价，通过 `PriceList` 和 `PricingContext` 实现上下文感知的自动定价。定价上下文可以包含区域 ID、渠道 ID、客户组 ID 等信息，使得定价逻辑可以根据上下文动态调整。促销和定价通过事件总线与订单、购物车流程联动，在结账时计算最终价格。`@medusajs/currency` 模块提供多货币支持，包括货币转换和格式化。`@medusajs/tax` 模块提供税费计算，支持区域特定的税率。

## 订单与状态机

Medusa 的订单状态管理相对简单，没有内置的有限状态机（FSM）框架。订单通过 `OrderStatus` 枚举管理基本状态（`PLACED`、`CANCELLED`、`FULFILLED`、`REFUNDED`、`PARTIALLY_FULFILLED`、`PARTIALLY_RETURNED`、`RETURNED`、`EXPIRED` 等），状态转换由业务逻辑直接控制。订单的创建、确认、履行、退款等操作由服务方法封装，每个方法负责更新订单状态并触发相应的事件。

订单工作流是扩展的关键点。通过 `WorkflowManager` 和 `LocalWorkflow`，开发者可以定义自定义的订单处理流程，包括支付验证、库存检查、履行触发等步骤，每个步骤都可以配置补偿逻辑。例如，订单确认工作流可以包括：验证支付 → 检查库存 → 创建履行单 → 发送确认通知。如果库存检查失败，工作流会自动执行补偿逻辑（如取消支付预留）。订单事件通过 `EventBus` 发布，订阅者可以监听 `order_placed`、`order_fulfilled`、`order_cancelled` 等事件执行后续操作。`OrderQueryset` 提供了基于状态的查询方法，如 `ready_to_fulfill`、`ready_to_capture`。

## 库存与预留

库存系统由 `@medusajs/inventory` 模块管理，包含 StockLocation、StockLevel、InventoryItem 等实体。库存预留通过 `@medusajs/locking` 模块实现分布式锁，支持 Postgres 和 Redis 两种锁后端。

库存模块支持：
- 多仓库（StockLocation）管理，每个仓库可以有多个库存位置，用于区分不同物理位置的库存
- 库存级别跟踪（StockLevel），记录每个产品在每个仓库的可用数量，支持实时查询
- 预留/取消预留（Reservation），确保结账时库存不被其他订单占用，预留记录包含过期时间
- 库存分配策略（AllocationStrategy），控制多仓库场景下的库存分配逻辑，如按距离最近分配或按库存充足度分配
- 预订单（PreOrder）支持，允许预售未到货商品，预订单有独立的库存管理逻辑

库存操作通过事件总线与订单履行流程联动。`@medusajs/fulfillment` 模块处理出库逻辑，与库存模块通过事件进行增减操作。当订单履行时，履行模块发布事件，库存模块监听事件并减少相应库存。`@medusajs/stock-location` 模块提供库存位置的增删改查。`@medusajs/locking` 模块在库存操作时提供分布式锁，防止并发场景下的超卖问题。`@medusajs/cache-*` 模块可以缓存库存查询结果，提升读取性能。

## 多渠道/多店

Medusa 的多渠道能力通过 `@medusajs/sales-channel` 模块实现。销售渠道（SalesChannel）允许将产品、库存和客户分配到不同的渠道。每个渠道可以配置独立的产品可见性、定价和库存分配。`@medusajs/region` 模块提供区域管理，支持按区域配置货币、税则和物流方式。`@medusajs/currency` 模块提供多货币支持。`@medusajs/translation` 模块提供多语言翻译支持。

多店（Multi-store）能力通过 Medusa 的多租户思路实现：不同销售渠道共享同一套基础设施但可见不同数据。`@medusajs/store` 模块提供店铺级别的配置。`@medusajs/rbac` 模块提供基于角色的访问控制，支持按渠道分配权限。`@medusajs/user` 模块提供用户管理和认证。`@medusajs/auth` 系列模块提供多种认证方式（邮箱密码、GitHub、Google、OIDC）。`@medusajs/api-key` 模块提供 API 密钥认证。

`@medusajs/link-modules` 模块提供链接机制，允许在不同模块之间建立一对多的关联关系，实现数据的灵活扩展。例如，可以将外部 ERP 系统通过链接模块与产品模块关联。`@medusajs/index` 模块提供数据索引能力，支持全站搜索。`@medusajs/analytics` 系列模块提供分析能力，支持多种分析后端。

## API 设计风格

Medusa 采用 REST + Admin API 的设计风格。核心服务器基于 Express 构建，提供：
- **Admin API**：基于 Express 的 RESTful 端点，使用 JWT 认证，路由组织在 `src/api/` 目录，包括产品管理、订单管理、客户管理等所有后台操作。API 支持分页、过滤、排序、字段选择等通用特性。
- **Store API**：面向顾客的 REST API，包括商品浏览、购物车、结账等操作。Store API 使用不同的认证方式（匿名会话或客户令牌）。
- **Admin UI**：独立的 React 管理界面（`packages/admin/*`），使用 Tailwind CSS 和 React Router 构建。管理界面通过 Admin API 与后端通信。

查询层通过 `@medusajs/query` 和 `Joiner` 模式实现，支持模块间关联查询。远程查询（`RemoteQuery`）允许跨服务数据获取，这对于微服务架构非常重要。`@medusajs/http-types` 自动生成 TypeScript 类型定义。`@medusajs/oas`（OpenAPI Specification）生成 API 文档。`@medusajs/cli` 提供命令行工具用于项目初始化、代码生成和数据库迁移。`@medusajs/migration-scripts/` 提供数据迁移脚本。

## 对 nop-app-mall 的可借鉴点

1. **模块化单体架构参考 `MedusaModule` 静态类**：nop-app-mall 可借鉴 Medusa 的 `MedusaModule.bootstrapAll()`、`MedusaModule.bootstrap()` 模式，实现模块的可插拔加载和生命周期管理。每个 BizModel 模块可视为一个 Medusa 模块，通过统一的容器注册和依赖声明进行管理。`MedusaModule` 的静态实例管理（`instances_`、`modules_`、`joinerConfig_`）模式可映射到 nop 的 IoC 容器注册方案。`MedusaAppLoader.reloadSingleModule()` 的热重载思想可应用于 nop 的模块热更新场景，这对于开发效率和运维灵活性非常有价值。`MedusaModule.bootstrapLink()` 的链接模块机制可映射到 nop 的外部服务集成场景。

2. **工作流引擎参考 `LocalWorkflow` + `WorkflowManager`**：nop-app-mall 的订单处理流程（如订单确认 → 支付 → 发货 → 完成）可借鉴 Medusa 的 `WorkflowManager` + `LocalWorkflow` 模式，将每个步骤定义为可补偿的事务步骤。Saga 模式的 `invoke/compensate` 双模式可直接用于 nop 的订单取消退款、发货回滚、支付失败回退等场景。`WorkflowScheduler` 的定时执行能力可映射到 nop 的 `@Scheduled` 延迟任务（如订单自动过期、支付超时取消）。`TransactionOrchestrator` 的分布式事务管理思路可参考 nop 的多步骤业务操作。每个工作流步骤可以独立测试和调试，提升系统可维护性。

3. **事件总线 + Joiner 模式参考 `@medusajs/event-bus-*` 和 `Joiner`**：nop-app-mall 的 `I*Biz` 接口调用模式可借鉴 Medusa 的 `Joiner` 思想，通过统一的 `ModuleJoinerConfig` 配置实体间关系，实现跨 BizModel 的关联查询。事件总线可参考 Medusa 的 `EventBus` 订阅/发布模式，替代当前基于领域事件的直接调用，降低模块间耦合。`EventBus` 的本地和 Redis 两种实现可映射到 nop 的同步调用和异步消息两种模式。`EventBus` 的生命周期钩子机制可映射到 nop 的应用启动和关闭流程。

4. **模块注册与依赖注入参考 `awilix` 容器**：nop-app-mall 当前的 IoC 容器可借鉴 Medusa 使用 `awilix` 的 `asValue` 注册模式，通过 `ContainerRegistrationKeys` 统一管理所有服务注册。每个模块启动时注册自己的服务和 `__joinerConfig`，由容器统一管理生命周期。`MedusaAppLoader.prepareSharedResourcesAndDeps()` 中共享资源的注入模式可映射到 nop 的共享服务（如数据源、配置服务、缓存服务）的统一注册。`MedusaAppLoader.mergeDefaultModules()` 的默认模块合并策略可参考 nop 的默认配置加载机制。

5. **模块热重载和生命周期管理**：Medusa 的 `reloadSingleModule()`、`onApplicationStart`/`onApplicationShutdown` hooks、`clearInstances()` 等机制提供了完整的模块生命周期管理。nop-app-mall 可借鉴这一模式，实现模块的动态加载和卸载，支持运行时添加新功能模块而不需要重启服务。`MedusaAppLoader` 的迁移管理机制（`migrateGenerate`、`migrateUp`、`migrateDown`）可映射到 nop 的数据库迁移管理。

6. **构建与测试架构参考**：Medusa 使用 `turbo` 进行构建编排、`yarn workspaces` 进行包管理、`vitest`/`jest` 进行测试的组合模式可参考 nop 的 CI/CD 流程。`packages/modules/providers/*` 的 Provider 模式（如支付 Provider、通知 Provider）可映射到 nop 的策略模式实现。

## 参考路径

- Medusa 主仓库：https://github.com/medusajs/medusa
- 模块定义配置：`packages/core/modules-sdk/src/definitions.ts`
- 工作流引擎：`packages/core/orchestration/src/workflow/`
- 框架入口：`packages/core/framework/src/medusa-app-loader.ts`
- 容器管理：`packages/core/framework/src/container.ts`
- 模块注册核心：`packages/core/modules-sdk/src/medusa-module.ts`
- 事件总线模块：`packages/modules/event-bus-local/`、`packages/modules/event-bus-redis/`
- 工作流引擎 Redis：`packages/modules/workflow-engine-redis/`
- 工作流 SDK：`packages/core/workflows-sdk/src/medusa-workflow.ts`
- 核心流程定义：`packages/core/core-flows/`
- 查询层：`packages/core/query/src/`
- 编排层：`packages/core/orchestration/src/`
- 核心框架：`packages/core/framework/src/`
- 模块 SDK：`packages/core/modules-sdk/src/`
- 包结构：`packages/medusa/`、`packages/modules/`、`packages/core/`
