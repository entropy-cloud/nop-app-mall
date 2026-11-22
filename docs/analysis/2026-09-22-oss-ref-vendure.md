# Vendure 深度分析报告

> 日期：2026-09-22 | 类型：research-only
> 本地路径：`~/sources/vendure`

## 元信息

| 字段 | 值 |
|------|------|
| 项目名 | Vendure (v3.x Community Edition) |
| 源码语言 | TypeScript (Node.js ^20.19 / >=22.12) |
| 架构范式 | NestJS 模块化单体 / 双 GraphQL API |
| 许可 | GPLv3 (Community Edition) / 商业授权 |
| GitHub | github.com/vendurehq/vendure |
| 核心模块数 | 16 个包 + 56 个实体 + 38 个服务 |

## 架构总览

Vendure 是一个基于 NestJS 的 TypeScript 电商平台，采用模块化单体架构，通过 `lerna` 管理 16 个包的单体仓库。项目使用 `TypeORM` 作为 ORM、`Apollo Server` 作为 GraphQL 服务器、`RxJS` 作为事件流处理框架、`TypeScript` 5.x 作为开发语言。项目使用 `bun` 作为包管理器（`bun.lock`），`vitest` 进行单元测试，`lerna` 进行发布管理。`bunfig.toml` 定义了 Bun 的配置。`tsconfig.json` 定义了 TypeScript 编译配置。`sonar-project.properties` 配置了 SonarQube 分析。

架构分为核心框架层（`@vendure/core`）、公共库层（`@vendure/common`）、管理界面（`@vendure/admin-ui`）、插件生态（`packages/*`）和 CLI 工具（`@vendure/cli`）。`lerna.json` 定义了 Lerna 的版本管理和发布策略。`e2e-common/` 包含端到端测试的共享代码。`scripts/` 目录包含代码生成和文档生成的脚本。

NestJS 的依赖注入系统和模块化机制是 Vendure 的架构基石。`AppModule` 作为根模块导入 `ProcessContextModule`、`ConfigModule`、`I18nModule`、`ApiModule`、`PluginModule.forRoot()`、`HealthCheckModule`、`ServiceModule`、`ConnectionModule`、`TelemetryModule` 等。`PluginModule.forRoot()` 动态加载所有配置的插件模块（`getConfig().plugins`）。`ServiceModule` 集中管理所有业务服务（38 个 `.service.ts` 文件），每个服务对应一个核心领域。`ConfigModule` 管理应用的运行时配置，`ConfigService` 提供类型安全的配置访问。`ConfigService` 支持从环境变量、配置文件等多种来源加载配置。

双 API 架构是 Vendure 的显著特征。系统提供两个独立的 GraphQL API 端点：`Admin API`（`VENDURE_ADMIN_API_TYPE_PATHS`）和 `Shop API`（`VENDURE_SHOP_API_TYPE_PATHS`）。`ApiModule` 通过 `configureGraphQLModule()` 为每个 API 路径配置独立的 resolver 模块（`AdminApiModule`、`ShopApiModule`）、中间件、验证规则和 playground。`ShopApiModule` 和 `AdminApiModule` 分别定义了面向顾客和管理员的不同类型和变更操作。`ApiInternalModules` 包含共享的内部模块配置。`api/middleware/` 目录包含认证守卫、错误过滤器、ID 拦截器等中间件。`api/decorators/` 提供自定义装饰器。`api/resolvers/` 包含所有解析器类。

`Worker` 进程模式（`packages/core/src/worker/`）是 Vendure 的异步处理架构。核心服务通过 `JobQueuePlugin` 将耗时任务（如支付处理、发货通知）委托给独立 Worker 进程。`JobQueueModule` 和 `JobQueueService` 提供任务队列的抽象，支持插件自定义任务类型。`VendureWorker` 类管理 Worker 生命周期，包括健康检查（`worker-health.service.ts`）。`worker/index.ts` 提供 Worker 的入口点。`worker.module.ts` 定义 Worker 的 NestJS 模块配置。这种 Worker 模式确保了主进程不会被耗时任务阻塞，保持 API 响应性能。

插件系统是 Vendure 最强大的扩展机制（见下文）。事件总线（`EventBus`）基于 RxJS `Subject` 实现，提供类型安全的事件订阅和发布。`TransactionSubscriber` 通过 TypeORM 事件订阅在数据库事务提交后发布实体事件，确保事件与数据一致性。`vendure-entity-event.ts` 定义了实体事件基类。`event-bus.module.ts` 提供了事件总线的 NestJS 模块封装。`EventBus` 支持阻塞和非阻塞事件处理器，阻塞处理器返回 `Promise` 时事件发布方会等待其完成。

I18n 国际化通过 `I18nModule` 和 `I18nService` 实现，支持多语言。`i18n/` 目录包含国际化配置和翻译服务。`config/i18n/` 提供语言配置管理。`DataImportModule` 支持数据导入功能。`HealthCheckModule` 提供健康检查端点。`cache/` 目录包含缓存服务。`scheduler/` 目录提供定时任务调度。`job-queue-plugin/` 提供任务队列插件实现。`email-plugin/` 提供邮件发送功能。`graphiql-plugin/` 提供 GraphQL IDE 界面。`harden-plugin/` 提供安全加固功能。`asset-server-plugin/` 提供静态资源服务。`dashboard/` 提供管理仪表盘。

## 核心领域模型

Vendure 的领域模型继承自 `VendureEntity` 基类（TypeORM 实体），包含 `id`（`@PrimaryGeneratedId()`）、`createdAt`、`updatedAt` 三个基础字段。所有 56 个实体继承此基类，并通过 `@Entity()` 装饰器定义数据库映射：

- **Order（订单）**：`order.entity.ts` 定义了 `state: OrderState`（状态机驱动）、`type: OrderType`（订单类型：Regular、Draft 等）、`code`（唯一订单编号）、`sellerOrders`/`aggregateOrder`（卖家聚合订单，支持 B2B 场景）、`channel`（渠道关联）。订单与 `OrderLine`、`Payment`、`Fulfillment`、`ShippingLine`、`Refund` 等一对多关联。`OrderLine` 包含产品变体、数量、价格等信息。`OrderAddress` 包含收货地址和账单地址。订单的 `state` 字段由状态机管理，状态转换通过 `OrderStateMachine` 执行。
- **Product（产品）**：包含 Product、ProductVariant、ProductOption、ProductOptionGroup、ProductAsset、ProductTranslation、ProductType、ProductCollection、Category 等实体。`ProductVariant` 是核心库存和定价单元，包含 `ProductVariantPrice`、`ProductVariantAsset`。`ProductVariantPrice` 支持按地区定价。
- **Customer（客户）**：包含 Customer、CustomerGroup、Address 等实体，支持客户分组和地址管理。
- **Channel（渠道）**：`channel.entity.ts` 定义了多渠道核心实体，与 Product、Customer、Order、Region 等实体通过 `@ManyToOne`/`@OneToMany` 关联。
- **Promotion（促销）**：包含 Promotion、PromotionTranslation、PromotionAction、PromotionCondition 等实体。促销条件与动作分离设计。
- **StockLocation/StockLevel/StockMovement**：库存管理的三实体模型。`StockLocation` 表示仓库，`StockLevel` 表示产品在仓库的库存数量，`StockMovement` 记录库存变动历史。
- **Fulfillment（履行）**：包含 Fulfillment、FulfillmentLine、OrderLineReference 等实体。
- **Payment（支付）**：包含 Payment、PaymentMethod、Transaction 等实体。
- **Shipping（配送）**：包含 ShippingMethod、ShippingLine、ShippingMethodTranslation 等实体。
- **Refund（退款）**：包含 Refund、RefundLine 等实体。

实体之间通过 TypeORM 的关系装饰器建立关联，`HasCustomFields` 接口支持所有实体扩展自定义字段（通过 `CustomFields` 配置）。`CalculatedPropertySubscriber` 通过 TypeORM `@EventSubscriber()` 在实体加载后将计算属性 getter 挂载到实例上，确保计算属性在序列化时正确枚举。`set-entity-id-strategy.ts` 和 `set-money-strategy.ts` 提供了实体 ID 和金额策略的可配置性。`run-entity-metadata-modifiers.ts` 在实体元数据修改时执行自定义逻辑。

## 扩展机制

Vendure 的扩展能力是其最核心的架构优势，通过 `@VendurePlugin` 装饰器实现：

**插件元数据模型。** `VendurePluginMetadata` 接口继承自 NestJS 的 `ModuleMetadata`，扩展了以下关键属性：
- `configuration`：在应用启动前修改 `RuntimeVendureConfig` 的配置函数，可以添加自定义配置、覆盖默认行为。
- `shopApiExtensions` / `adminApiExtensions`：扩展 GraphQL Schema 的 `APIExtensionDefinition`，包含 `schema: DocumentNode | ((schema) => DocumentNode)` 和 `resolvers: Type[]`，可基于现有 Schema 进行 `extend type` 扩展。
- `entities`：自定义 TypeORM 数据库实体数组，可被 TypeORM 自动加载。
- `dashboard`：管理界面扩展配置。
- `compatibility`：语义化版本兼容性检查字符串（如 `^3.0.0`），不兼容时启动报错。

`@VendurePlugin` 装饰器函数将元数据通过 `Reflect.defineMetadata()` 写入目标类，然后将 NestJS Module 元数据与插件元数据合并，自动将插件的 `providers` 添加到 `exports` 中（排除全局提供者如 `APP_INTERCEPTOR`）。这使得插件的 GraphQL resolver 所依赖的服务可以被正确注入。`PluginModule` 负责将所有插件模块导入应用。`dynamic-plugin-api.module.ts` 负责动态插件的 API 注册。

**GraphQL Schema 动态扩展。** Vendure 的 `ApiModule` 通过 `configureGraphQLModule()` 动态构建 GraphQL 模块。每个插件可以贡献 `schema: DocumentNode | ((schema) => DocumentNode)` 和 `resolvers: Type[]`，这些扩展在编译时或启动时通过 `createDynamicGraphQlModulesForPlugins()` 注入到 API 模块中。`schema-admin.json` 和 `schema-shop.json` 是预生成的 Schema 文件，可通过 `docs:generate-graphql-docs` 命令重新生成。`gql.tada` 提供类型安全的 GraphQL 客户端。`graphql.config.yml` 配置了 GraphQL 代码生成。

**实体注册。** 插件可以通过 `entities` 属性添加自定义 TypeORM 实体。`ConnectionModule` 负责加载所有实体，包括插件提供的实体。`registerCustomEntityFields()` 函数允许在运行时向现有实体添加自定义字段。`custom-entity-fields.ts` 提供自定义字段的配置管理。`entity-metadata/` 目录包含实体元数据的配置。`custom-fields-validation-subscriber.ts` 处理自定义字段的验证。

**事件订阅。** `EventBus.ofType(eventType)` 返回 RxJS `Observable` 流，插件可以订阅 `OrderStateTransitionEvent`、`ProductEvent`、`AccountRegistrationEvent` 等事件。`BlockingEventHandlerOptions` 支持定义 `before`/`after` 执行顺序。事件处理器返回 `Promise` 时，事件发布方会等待其完成。事件总线使用 `Subject` 作为底层实现，`filter` 和 `mergeMap` 操作符用于过滤和展平事件流。`events/` 目录包含所有事件类型的定义。

**插件模块加载。** `plugin.module.ts` 中的 `PluginModule.forRoot()` 读取配置中的插件数组并导入。`plugin-utils.ts` 提供插件相关的工具函数。`vendure-plugin.ts` 定义了 `@VendurePlugin` 装饰器和 `VendurePluginMetadata` 接口。`plugin-common.module.ts` 提供插件通用模块。`plugin-metadata.ts` 定义了插件元数据的常量。

## 促销与定价

Vendure 的促销系统是其最灵活的架构特性之一，采用**条件-动作（Condition-Action）模式**：

**促销条件（`PromotionCondition`）：** 在 `packages/core/src/config/promotion/conditions/` 目录下，定义了多种内置条件：
- `MinOrderAmountCondition`：最低订单金额，`min_order_amount` 配置项
- `ContainsProductsCondition`：包含特定产品
- `CustomerGroupCondition`：客户属于特定分组
- `HasFacetValuesCondition`：产品具有特定 facet 值
- `BuyXGetYFreeCondition`：买 X 赠 Y

每个条件实现 `check()` 方法，返回 `boolean`。条件在 `promotion-action.ts` 中被类型化组合为元组。`ConfigurableOperationDef` 定义了条件参数的结构。`promotion-condition.ts` 定义了条件接口。

**促销动作（`PromotionAction`）：** 在 `packages/core/src/config/promotion/actions/` 目录下，定义了 7 种动作：
- `OrderFixedDiscountAction`：订单固定金额折扣
- `OrderLineFixedDiscountAction`：订单行固定金额折扣
- `OrderPercentageDiscountAction`：订单百分比折扣
- `ProductPercentageDiscountAction`：产品百分比折扣
- `FacetValuesPercentageDiscountAction`：按 facet 值的百分比折扣
- `FreeShippingAction`：免运费
- `BuyXGetYFreeAction`：买 X 赠 Y

每种动作实现 `execute()` 方法，对订单行应用折扣。促销引擎在订单结算时遍历所有适用的促销活动，计算折扣金额。`promotion-action.ts` 中的 `PromotionAction` 类型定义了动作的通用接口，包括 `check()` 和 `execute()` 方法以及 `configurableOperationDef` 配置。

**定价配置。** `packages/core/src/config/` 下有专门的定价、支付、运费、税务配置。`order-item-price-calculation-strategy.ts` 定义了订单行价格计算策略接口，支持自定义实现。`changed-price-handling-strategy.ts` 处理价格变更时的订单行为。`default-order-process.ts` 包含默认的价格计算流程。`config/payment/` 包含支付配置，包括 `payment-method-handler.ts`、`payment-process.ts` 等。`config/shipping-method/` 包含运费计算配置。

**状态机的价格转换。** 订单状态机在 `onTransitionStart`/`onTransitionEnd` 钩子中可以触发价格重新计算，支持价格变动时的订单行为调整（`ActiveOrderStrategy`）。`default-active-order-strategy.ts` 实现了默认的活跃订单策略。

## 订单与状态机

Vendure 拥有最精致的订单状态机设计，基于 `Finite State Machine (FSM)` 框架：

**状态定义。** `OrderState` 类型为联合类型字符串：`'Created' | 'Draft' | 'AddingItems' | 'Cancelled' | ... | keyof CustomOrderStates | keyof OrderStates`。默认状态包括 `Created` → `AddingItems` → `ArrangingPayment` → `PaymentAuthorized` → `PaymentSettled` → `PartiallyShipped` → `Shipped` → `PartiallyDelivered` → `Delivered`，以及 `Modifying` 和 `ArrangingAdditionalPayment` 等中间状态。`OrderType` 区分常规订单和草稿订单。`OrderState` 类型的联合设计使得 TypeScript 编译器可以在状态转换时提供类型安全检查。

**FSM 配置。** `OrderStateMachine` 类封装了 `FSM` 实例，通过 `StateMachineConfig` 配置状态转换规则。`OrderProcess` 接口（`packages/core/src/config/order/order-process.ts`）定义了 `transitions`、`onTransitionStart`、`onTransitionEnd`、`onTransitionError` 四个核心方法。`defaultOrderProcess.ts` 提供默认的状态转换图，包含 10+ 种状态和 20+ 种转换边。`order-by-code-access-strategy.ts` 定义了通过订单代码访问的策略。`order-code-strategy.ts` 定义了订单编号生成策略。`order-interceptor.ts` 定义了订单拦截器接口。

**状态转换执行。** `OrderStateMachine.transition(ctx, order, state)` 方法执行转换：创建 `FSM` 实例 → 调用 `fsm.transitionTo(state, { ctx, order })` → 更新 `order.state` → 触发 `onTransitionStart`/`onTransitionEnd` 钩子。如果转换被拒绝，抛出 `IllegalOperationError`，被 `OrderStateTransitionError` GraphQL 错误类型捕获。`canTransitionTo()` 和 `getNextStates()` 提供状态机的查询能力。`mergeTransitionDefinitions()` 合并多个流程的转换规则。`validateTransitionDefinition()` 验证转换定义的合法性。

**可定制性。** `OrderStates` 接口允许开发者扩展自定义状态，`CustomOrderStates` 接口作为类型占位符。`OrderOptions.process` 配置项接受自定义的 `OrderProcess` 数组，覆盖默认状态机。这种设计使得不同业务场景可以定义完全不同的订单流程。`default-guest-checkout-strategy.ts`、`use-guest-strategy.ts` 等策略实现了不同的结账流程。

**错误处理。** 状态转换错误被封装为 `OrderStateTransitionError`、`FulfillmentStateTransitionError`、`RefundStateTransitionError` 等 GraphQL 错误类型，通过 `ErrorResultUnion` 模式返回给客户端。`OrderInterceptorError` 提供拦截器错误处理。`OrderLimitError` 提供订单限制错误。`PaymentOrderMismatchError` 处理支付与订单不匹配的错误。

## 库存与预留

Vendure 的库存系统由 `StockLocation`、`StockLevel`、`StockMovement` 三个核心实体构成：

- **StockLocation**：仓库实体，包含名称、地址、国家等，通过 `stock-location.entity.ts` 定义。`StockLocationService` 提供仓库的增删改查业务逻辑。
- **StockLevel**：库存级别实体，与 `ProductVariant` 和 `StockLocation` 多对一关联，记录可用数量（`onHand`）。`StockLevelService` 提供查询和更新库存级别的业务逻辑。`stock-level.service.ts` 包含库存级别的核心操作。
- **StockMovement**：库存移动记录实体，跟踪所有入库/出库操作，用于审计和历史追踪。`StockMovementService` 提供库存移动的业务逻辑。

库存服务（`StockLevelService`、`StockMovementService`、`StockLocationService`）提供库存管理的所有业务逻辑。`default-stock-allocation-strategy.ts` 定义了在订单履行时如何选择仓库的算法，支持自定义策略实现。`stock-allocation-strategy.ts` 接口定义了库存分配的策略方法。`use-existing-strategy.ts`、`use-guest-strategy.ts` 等策略提供了不同的库存分配算法。

Vendure 的库存模型相对简洁（不如 Saleor 那样有 `Allocation` 和 `Reservation` 的精细分离），但通过 `InsufficientStockError` 和 `InsufficientStockOnHandError` 在订单处理时进行库存检查。订单服务（`OrderService`）在 `addFulfillmentToOrder()` 等方法中检查库存充足性。`InsufficientStockOnHandError` 包含 `productVariantId` 和 `requiredQuantity` 等详细信息。`ItemsAlreadyFulfilledError` 处理重复履行的错误。

`default-active-order-strategy.ts` 和 `active-order-strategy.ts` 定义了活跃订单的策略，包括购物车合并和库存分配规则。`merge-orders-strategy.ts` 提供了订单合并功能。`order-merge-strategy.ts` 定义了订单合并的策略接口。`order-by-code-access-strategy.ts` 提供了通过订单代码访问的策略。

## 多渠道/多店

Vendure 的多渠道能力通过 `Channel` 实体和 `RequestContext` 机制实现：

- **Channel 实体**：每个渠道关联到 `CurrencyCode`、`defaultLanguageCode`、`defaultShippingZone`、`defaultTaxZone`、`shippingMethods`、`paymentMethods`、`countries` 等。渠道是 Vendure 多市场的核心枢纽。`channel.entity.ts` 定义了渠道的所有字段。
- **RequestContext**：每个请求携带 `channelId`、`languageCode`、`currencyCode`、`customer` 等上下文信息，所有服务通过 `@Ctx() ctx: RequestContext` 获取渠道上下文。这是 Vendure 实现多渠道的核心机制——所有数据操作都在 RequestContext 的渠道范围内执行。`RequestContextCacheService` 在请求级别缓存查询结果。`RequestContext` 是类型安全的上下文对象。
- **Seller（卖家）**：支持 B2B 多卖家场景，`Seller` 实体与 `Order` 的 `sellerOrders`/`aggregateOrder` 关系实现订单聚合。卖家可以拥有自己的订单视图和权限范围。`seller.entity.ts` 定义了卖家实体。
- **CustomerGroup**：客户分组可用于不同渠道的差异化定价和促销。`customer-group.entity.ts` 定义了客户分组实体。

`GlobalSettings` 实体包含全局配置（默认渠道、默认语言、默认货币等），`SettingsStoreEntry` 提供可配置的设置存储。`Country`、`Province`、`Region` 实体提供地理信息支持。`Zone` 实体用于地理区域分组（用于税务和运费计算）。`address.entity.ts` 提供了地址模型。`country.entity.ts`、`province.entity.ts`、`region.entity.ts` 提供了完整的地理信息模型。

## API 设计风格

Vendure 采用纯双 GraphQL API 设计风格：

- **Shop API**：面向顾客和前端，定义在 `schema-shop.json`，包含 `Query`、`Mutation`、`Subscription` 类型。Shop API 是顾客与系统交互的入口，包含了所有顾客端的查询和变更操作。
- **Admin API**：面向管理后台，定义在 `schema-admin.json`，包含管理专用的类型和变更操作。Admin API 提供完整的运营管理功能，包括产品管理、订单管理、客户管理、促销管理等。
- **Schema 生成**：通过 `docs:generate-graphql-docs` 命令自动生成文档，`gql.tada` 提供类型安全的 GraphQL 客户端。`graphql.config.yml` 配置了 GraphQL 代码生成。`docs/scripts/` 包含文档生成的脚本。
- **Resolver 组织**：`packages/core/src/api/resolvers/` 下的 `shop/` 和 `admin/` 目录分别包含两个 API 的解析器，每个解析器类使用 `@Resolver()` 装饰器。`base/` 目录包含基础解析器逻辑。`entity/` 目录包含实体相关的解析器。`resolvers/shop/` 和 `resolvers/admin/` 分别对应两个 API 的解析器。
- **中间件链**：`configureMiddleware()` 配置了 i18n、认证、cookie session、异常处理等中间件。`IdInterceptor` 处理请求 ID。`TranslateErrorResultInterceptor` 将错误结果转换为客户端友好的格式。`CustomFieldProcessingInterceptor` 处理自定义字段的序列化。`ExceptionLoggerFilter` 记录异常。`AuthGuard` 处理认证。
- **请求上下文缓存**：`RequestContextCacheService` 在请求级别缓存查询结果，提升性能。`CacheKey` 和 `TRANSACTION_MANAGER_KEY` 提供缓存和事务管理的关键常量。`request-context-cache.service.ts` 实现了缓存服务。
- **REST 辅助**：插件可以通过 NestJS `@Controller()` 定义 REST 端点（如示例插件）。`@vendure/admin-ui-plugin` 提供了管理界面插件支持。`dashboard/` 提供了仪表盘扩展。
- **安全**：`get-api-security-warnings.ts` 提供 API 安全警告。`api-internal-modules.ts` 包含内部 API 模块配置。`process-context/` 提供进程上下文管理。

## 对 nop-app-mall 的可借鉴点

1. **订单有限状态机参考 `OrderStateMachine` + `FSM` 框架**：nop-app-mall 的订单状态管理可借鉴 Vendure 的 FSM 模式。定义 `OrderState` 类型为联合类型（如 `'Created' | 'Confirmed' | 'Paid' | 'Shipped' | 'Delivered' | 'Cancelled'`），通过 `StateMachineConfig` 配置合法的转换边和 `onTransitionStart`/`onTransitionEnd` 钩子。`OrderStateMachine` 的 `transition()` 方法将状态转换封装为原子操作，转换失败时抛出明确的错误类型。这种模式比在 BizModel 方法中硬编码状态判断更安全和可配置，与 nop 的 `@BizMutation` 结合可实现类型安全的状态转换。`OrderProcess` 的可配置性允许不同业务线使用不同的订单流程。`FSM` 框架的 `canTransitionTo()` 和 `getNextStates()` 方法可映射到 nop 的订单状态查询。

2. **插件扩展机制参考 `@VendurePlugin` 装饰器模式**：nop-app-mall 可借鉴 Vendure 的插件元数据模型：定义一个 `@NopPlugin` 装饰器，允许插件声明 `configuration`（配置回调）、`apiExtensions`（GraphQL schema 扩展 + resolvers）、`entities`（自定义 ORM 实体）、`services`（自定义 BizModel）。插件的 `providers` 自动注册到 IoC 容器。`@VendurePlugin` 使用 `Reflect.defineMetadata()` 的元数据模式可以映射到 nop 的装饰器系统。`VendurePluginMetadata` 的 `compatibility` 字段可参考 nop 的版本兼容性检查。这种模式使得 nop-app-mall 可以支持第三方开发者通过插件扩展功能，而不需要修改核心代码。

3. **双 API 架构参考 `ApiModule` + `RequestContext`**：nop-app-mall 可借鉴 Vendure 的双通道设计：管理端 API 和商户/顾客端 API 通过独立的 GraphQL schema 和 resolver 模块隔离，通过 `RequestContext` 携带渠道/角色/语言上下文。`RequestContextCacheService` 的请求级缓存模式可直接映射到 nop 的 `@Cacheable` 场景。`ApiModule` 的 `configureGraphQLModule()` 模式可参考 nop 的 API 模块配置。`ShopApiModule` 和 `AdminApiModule` 的分离可映射到 nop 的商户端和管理端 API。

4. **促销条件-动作框架参考 `PromotionCondition` + `PromotionAction`**：nop-app-mall 的促销系统可借鉴 Vendure 的条件-动作模式：定义 `PromotionCondition` 接口（`check(order) => boolean`）和 `PromotionAction` 接口（`execute(order) => DiscountResult`），促销引擎在结算时遍历所有条件满足的促销并执行动作。内置条件（最低金额、特定产品、客户分组、facet 值）和动作（固定折扣、百分比折扣、免运费、买 X 赠 Y）可通过配置而非代码扩展，与 nop 的 `Config` 模型配合实现可配置的促销规则。`PromotionAction` 的类型安全元组组合模式可参考 nop 的促销规则引擎设计。

5. **事件总线参考 `EventBus` + RxJS 模式**：nop-app-mall 的事件处理可借鉴 Vendure 的 `EventBus.ofType()` + RxJS `Observable` 模式。`TransactionSubscriber` 在数据库事务提交后发布实体事件的机制（确保最终一致性）可直接用于 nop 的领域事件发布。`BlockingEventHandlerOptions` 的 `before`/`after` 执行顺序控制在 nop 的多订阅者场景中非常实用。事件总线支持 `Promise` 返回的阻塞处理器，可映射到 nop 的同步和异步事件处理需求。`VendureEvent` 基类可参考 nop 的事件基类设计。

6. **Worker 进程模式参考 `VendureWorker`**：nop-app-mall 可借鉴 Vendure 的 Worker 进程模式，将耗时任务（支付处理、通知发送、报表生成）委托给独立的 Worker 进程。`JobQueueService` 的抽象可映射到 nop 的异步任务调度。`workerHealth` 的健康检查机制可参考 nop 的服务监控。`job-queue-plugin/` 的插件化任务队列设计可参考 nop 的任务队列实现。

7. **实体基类和订阅者模式参考 `VendureEntity` + `CalculatedPropertySubscriber`**：Vendure 的实体基类设计（`id`、`createdAt`、`updatedAt`）和 `CalculatedPropertySubscriber` 的 TypeORM 事件订阅模式可直接映射到 nop 的实体设计。`CustomFields` 的可扩展字段模式可参考 nop 的自定义字段机制。`entity-metadata-modifiers` 的元数据修改机制可参考 nop 的模型扩展。

## 参考路径

- Vendure 主仓库：https://github.com/vendurehq/vendure
- 订单状态机：`packages/core/src/service/helpers/order-state-machine/order-state-machine.ts`、`order-state.ts`
- 订单流程配置：`packages/core/src/config/order/order-process.ts`、`default-order-process.ts`
- 插件系统：`packages/core/src/plugin/vendure-plugin.ts`、`plugin.module.ts`
- 促销引擎：`packages/core/src/config/promotion/actions/`、`conditions/`、`promotion-action.ts`
- 事件总线：`packages/core/src/event-bus/event-bus.ts`、`event-bus.module.ts`
- 双 API 架构：`packages/core/src/api/api.module.ts`、`schema-shop.json`、`schema-admin.json`
- 实体基类：`packages/core/src/entity/base/base.entity.ts`、`entities.ts`
- 工作进程：`packages/core/src/worker/vendure-worker.ts`、`worker.module.ts`
- 配置体系：`packages/core/src/config/`、`packages/core/src/config/config.service.ts`
- 请求上下文：`packages/core/src/api/common/request-context.ts`
- 库存服务：`packages/core/src/service/services/stock-level.service.ts`
- 实体订阅者：`packages/core/src/entity/subscribers.ts`、`connection/transaction-subscriber.ts`
- 包结构：`packages/core/`、`packages/common/`、`packages/admin-ui/`
- CLI 工具：`packages/cli/`
- 插件生态：`packages/default-cache-plugin/`、`packages/default-job-queue-plugin/`、`packages/email-plugin/`
