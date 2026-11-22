# Saleor 深度分析报告

> 日期：2026-09-22 | 类型：research-only
> 本地路径：`~/sources/saleor`

## 元信息

| 字段 | 值 |
|------|------|
| 项目名 | Saleor (v3.24.0-a.0) |
| 源码语言 | Python 3.11+ (Django 4.x) |
| 架构范式 | 单体应用 / GraphQL 微服务架构 |
| 许可 | BSD-3-Clause |
| GitHub | github.com/saleor/saleor |
| 核心模块数 | 38 个 Django 应用 + 45 个 GraphQL 模块 |

## 架构总览

Saleor 是一个基于 Python/Django 的高性能电商平台，采用单体应用架构但通过 GraphQL 实现 API 层的前后端分离。项目基于 Python 3.11+ 和 Django 4.x，使用 `graphene-django` 实现 GraphQL 服务器，`Celery` 进行异步任务处理，`PostgreSQL`（带 `pg_search` 全文搜索扩展）作为主数据库，`Redis` 作为 Celery Broker 和缓存后端。项目使用 `docker-compose` 进行本地开发和部署，使用 `pytest` 进行测试。`pyproject.toml` 定义了 Python 依赖管理和构建配置。`conftest.py` 提供 pytest 全局配置。

整体架构分为五层：核心框架层（`saleor/core/`）、业务应用层（38 个 Django App）、API 层（GraphQL Schema）、异步任务层（Celery Tasks）和插件层（`saleor/plugins/`）。Django 的 App 系统天然形成了 38 个高内聚的业务模块，每个应用包含完整的 models、views、graphql 子目录，实现了领域驱动的模块化设计。`saleor/apps.py` 定义了 Django 应用的配置。`saleor/settings.py` 集中管理所有 Django 配置。

GraphQL API 是 Saleor 的核心接口风格。`schema.graphql` 文件长达 38000+ 行，定义了完整的查询和变更类型。GraphQL schema 通过 `saleor/graphql/` 下的各子模块组织，每个子域（如 `order/`、`product/`、`checkout/`、`payment/`、`warehouse/`）都有自己的查询类型、变更类型、解析器和数据加载器。`graphql_core.py` 包含对 GraphQL 执行引擎的关键补丁，用于在 mutation 中允许写入数据库（`allow_writer_in_context`），这是 Django 默认只读查询上下文的必要修正。`graphql/middleware.py` 处理认证和上下文注入。`graphql/context.py` 定义了 GraphQL 上下文类型 `SaleorContext`。

插件系统是 Saleor 的重要架构特征。`saleor/plugins/manager.py` 中的 `PluginsManager` 负责管理所有插件实例，支持同步和异步插件钩子。插件通过 `base_plugin.py` 的 `BasePlugin` 类继承，可覆盖 checkout、订单、支付、发票、结算等几乎所有业务环节的钩子函数。`saleor/plugins/` 目录包含 `webhook/`（Webhook 插件）、`avatax/`（税收计算插件）、`admin_email/`（邮件插件）、`user_email/`（用户邮件插件）、`openid_connect/`（OIDC 认证插件）等。`plugins/models.py` 存储插件配置。`plugins/apps.py` 定义插件应用的 Django 配置。Celery 任务（`saleor/schedulers/`）处理异步操作如 Webhook 发送、库存同步等。

## 核心领域模型

Saleor 的领域模型基于 Django ORM，在 38 个应用中广泛使用 `ModelWithMetadata` 和 `ModelWithExternalReference` 基类，为所有实体提供元数据和外部引用支持：

- **Product（产品）**：Product、ProductVariant、ProductType、ProductCollection、Category、Attribute、AttributeValue 等实体。使用 `ProductQueryset` 管理器支持 `for_channel`、`search` 等查询。`ProductVariantChannelListing` 管理每个渠道的产品变体可见性和定价。`ProductImage` 处理产品图片。产品搜索通过 `pg_search` 实现。`product/managers.py` 提供自定义查询管理器。`product/signals.py` 定义产品相关的事件信号。`product/interface.py` 提供产品数据的外部接口。
- **Order（订单）**：Order、OrderLine、Fulfillment、FulfillmentLine 等实体。`OrderQueryset` 提供 `ready_to_fulfill`、`ready_to_capture`、`ready_to_confirm` 等业务查询方法。`OrderAuthorizeStatus` 和 `OrderChargeStatus` 提供细粒度的支付状态追踪。`order/lock_objects.py` 使用 `SELECT ... FOR UPDATE` 实现并发控制。
- **Channel（渠道）**：核心多渠道模型，包含 `AllocationStrategy`（库存分配策略）、`MarkAsPaidStrategy`（标记支付策略）、`TransactionFlowStrategy`（交易流程策略）等配置。渠道是 Saleor 多市场支持的基础，所有订单和产品都与渠道关联。
- **Customer（客户）**：用户账户、地址、组成员等。地址模型支持多种格式。`account/` 应用管理用户认证和权限。
- **Warehouse（仓库）**：多仓库管理，支持 `ClickAndCollectOption`（自提选项：DISABLED、LOCAL_STOCK、ALL_WAREHOUSES）。`WarehouseQueryset` 提供 `for_channel`、`for_country_and_channel` 等方法。`warehouse/lock_objects.py` 使用行级锁。
- **Shipping（运费）**：ShippingMethod、ShippingZone、ShippingZoneChannel 等实体，支持按国家/区域配置运费规则。
- **Tax（税务）**：TaxClass、TaxRate 等实体，支持自动税费计算。`tax/` 模块与 Avatax 插件集成。

Django 模型之间的关系通过 `ForeignKey`、`ManyToManyField` 和 `Through` 表维护，例如 `Channel.warehouses` 通过中间表关联仓库，`OrderLine` 通过外键关联 `ProductVariant` 和 `Order`，`ProductVariantChannelListing` 关联产品变体和渠道。`core/models.py` 提供了 `ModelWithMetadata` 和 `ModelWithExternalReference` 基类。

## 扩展机制

Saleor 的扩展机制主要通过三个途径实现：

**第一层：Django 插件系统。** `PluginsManager` 管理所有已配置的插件实例，支持 `checkout_order_created`、`order_fulfilled`、`payment_gateway_process_payment`、`invoice_generated` 等数十个同步/异步钩子点。插件通过 `PLUGINS` 配置项注册，`base_plugin.py` 定义了 `BasePlugin` 基类和所有钩子签名。每个插件是一个 Django 应用，包含自己的 models、views、graphql 类型等。`saleor/plugins/webhook/` 实现了 Webhook 插件，在特定事件发生时发送 HTTP 请求。`saleor/plugins/avatax/` 实现了税收计算插件，集成 Avalara Avatax 服务。`saleor/plugins/admin_email/` 和 `saleor/plugins/user_email/` 实现了邮件通知插件。`saleor/plugins/openid_connect/` 实现了 OIDC 认证插件。这种扩展方式类似于传统中间件模式，但粒度更细，可以影响几乎所有业务逻辑分支。`PluginsManager` 支持 `get_plugin_configuration()` 和 `save_plugin_configuration()` 等配置管理方法。

**第二层：GraphQL Schema 扩展。** Saleor 的 GraphQL schema 可以通过 Django 应用的 `graphql/` 子目录进行扩展。每个应用（如 `order/`、`product/`）都有自己的 `graphql/` 目录，定义了查询类型（`types.py`）、变更类型（`mutations.py`）、解析器（`resolvers.py`）、错误码（`error_codes.py`）和接口定义（`interface.py`）。`saleor/graphql/api.py` 将所有子域的 schema 组合为完整的服务端 GraphQL schema。虽然没有提供通用的 schema 扩展 API，但 Django 的 `INSTALLED_APPS` 机制注册新的 GraphQL schema 片段。`graphql/decorators.py` 提供 GraphQL 装饰器。`graphql/utils/` 提供工具函数。`graphql/core.py` 包含核心的 GraphQL 执行逻辑。

**第三层：Celery 异步任务。** `saleor/tasks.py` 和 `saleor/schedulers/` 定义了 Celery 任务，用于处理异步操作如 Webhook 发送、发票生成、搜索索引更新等。任务通过 `app.send_task()` 或直接装饰器方式定义。`celeryconf.py` 配置 Celery 应用。`schedulers/` 目录包含定时任务调度器。`webhook/` 目录包含 Webhook 事件模型和交付管理。

**第四层：Django Signals。** `saleor/product/signals.py` 和 `saleor/order/events.py` 提供了 Django 信号机制，允许外部代码在特定业务事件发生时执行逻辑。`call_event()` 函数在关键业务操作后被调用，触发事件处理链。

## 促销与定价

Saleor 的促销系统由 `saleor/discount/` 模块实现，包含两大体系：

**Voucher（优惠券）系统**：Voucher 模型支持多种类型（`ENTIRE_ORDER`、`SHIPPING`、`SPECIFIC_PRODUCT`、`CATEGORY`、`COLLECTION`），使用 `VoucherQueryset` 管理活跃券、验证用量限制和日期范围。`NotApplicable` 异常在券不适用时抛出，包含 `min_spent` 和 `min_checkout_items_quantity` 信息，帮助前端显示具体的不适用原因。VoucherCode 管理每个券的使用次数（`used` 字段），支持每人限用次数。渠道级别的 `include_draft_order_in_voucher_usage` 配置影响券的计算范围。`discount/events.py` 定义了折扣相关的事件类型。`discount/interface.py` 提供折扣计算的外部接口。

**Promotion（促销）系统**（新版）：Saleor 引入了更灵活的 Promotion 模型，支持 `PromotionType`（如 `CATALOGUE`、`ORDER_BASKET`）、`RewardType`（如 `FIXED_AMOUNT`、`PERCENTAGE`）、`RewardValueType` 等枚举。促销规则包含条件和奖励，可以作用于产品变体、类别或整个订单。`discount/utils/` 提供促销计算的工具函数。`discount/tasks.py` 处理促销相关的异步任务。

定价系统通过 `saleor/core/prices.py` 和 `prices` 库实现，支持 `Money`、`TaxedMoney`、`MoneyRange` 等类型。所有价格都是渠道感知的，通过 `ProductVariantChannelListing` 存储每个渠道的产品变体价格、成本、可见性等。`saleor/tax/` 模块通过 Avatax 插件实现自动税费计算，`tax/` 包含 `TaxCalculationStrategy` 等策略接口。`core/payments.py` 提供支付相关的基础设施。

## 订单与状态机

Saleor 的订单系统拥有最丰富的状态模型之一。`OrderStatus` 定义了 9 种状态：DRAFT（草稿）、UNCONFIRMED（待确认）、UNFULFILLED（未履行）、PARTIALLY_FULFILLED（部分履行）、FULFILLED（已履行）、PARTIALLY_RETURNED（部分退货）、RETURNED（已退货）、CANCELED（已取消）、EXPIRED（已过期）。`ORDER_EDITABLE_STATUS` 定义了可编辑的状态集合。`OrderOrigin` 定义了订单来源类型（CHECKOUT、DRAFT、REISSUE、BULK_CREATE）。

`FulfillmentStatus` 定义了 7 种履行状态：FULFILLED、REFUNDED、RETURNED、REPLACED、REFUNDED_AND_RETURNED、CANCELED、WAITING_FOR_APPROVAL。`FulfillmentLineData` 数据类用于封装履行行数据。

状态转换通过 `saleor/order/actions.py` 中的函数式操作实现，而非传统的 FSM 框架。主要动作包括 `order_confirmed()`、`order_marked_as_paid()`、`order_cancelled()`、`fulfillment_created()`、`order_refunded()`、`order_replacement_created()` 等。每个动作函数封装了完整的状态转换逻辑、库存操作、支付更新和事件通知。`OrderEvents` 枚举定义了 50+ 种事件类型，用于订单历史追踪和 Webhook 触发。`events.py` 中的 `OrderEvent` 模型存储了所有订单相关的事件记录。`order/notifications.py` 提供订单通知发送功能。

`OrderAuthorizeStatus` 和 `OrderChargeStatus` 分别跟踪支付授权和支付收取状态（NONE、PARTIAL、FULL、OVERCHARGED），提供了比单纯状态枚举更细粒度的支付追踪。`OrderGrantedRefundStatus` 跟踪退款处理状态（NONE、PENDING、SUCCESS、FAILURE）。`StockUpdatePolicy` 定义了处理订单时的库存更新策略（SKIP、UPDATE、FORCE）。`OrderFulfillmentLineInfo` 数据类封装了履行行信息。

## 库存与预留

Saleor 的库存系统是其最复杂的领域之一，由 `saleor/warehouse/` 模块管理：

- **Stock（库存）**：每个产品在每个仓库有一个 Stock 记录，包含 `quantity`（总数量）、`allocated_quantity`（已分配数量），通过 `StockQueryset` 管理。`warehouse/management.py` 提供 `decrease_stock()`、`deallocate_stock()`、`deallocate_stock_for_orders()` 等核心函数。
- **Allocation（分配）**：记录订单行与库存之间的预留关系。`Allocation` 模型跟踪每个订单行预留了多少库存，包含 `quantity` 和 `stock` 关联。`warehouse/channel_stock_availability.py` 提供按渠道和国家过滤库存可用性的方法。
- **Reservation（预留）**：`reserve_stocks_and_preorders()` 函数在结账时为购物车行创建预留记录，`reserved_until` 定义预留过期时间（默认 10 分钟）。预留机制确保在结账确认前库存不会被其他订单占用。`reserve_stocks()` 函数实现具体的预留逻辑，支持按渠道和国家过滤可用库存。`PreorderReservation` 支持预订单产品的特殊预留。
- **ChannelStockAvailability**：`warehouse/channel_stock_availability.py` 提供 `for_channel`、`for_country_and_channel` 等查询方法，实现按渠道和国家过滤库存可用性。`WarehouseQueryset` 使用 `Exists` 子查询和 `Prefetch` 优化库存查询性能。`warehouse/availability.py` 计算产品的可用库存数量。

库存管理通过 `saleor/warehouse/management.py` 提供 `decrease_stock()`、`deallocate_stock()`、`deallocate_stock_for_orders()` 等函数。`lock_objects.py` 使用 `SELECT ... FOR UPDATE`（行级锁）实现乐观并发控制，防止超卖。`validation.py` 验证库存相关操作。`tasks.py` 处理库存相关的异步任务。`webhooks/` 目录包含库存相关的 Webhook 事件。库存操作与订单动作函数（`actions.py`）紧密集成：订单履行时调用 `decrease_stock()` 减少库存，订单取消时调用 `deallocate_stock()` 释放预留。

## 多渠道/多店

Saleor 的多渠道能力是其核心架构特征之一。`Channel` 模型不仅是销售渠道的配置实体，更是整个系统的路由中枢：

- 每个 Channel 拥有独立的 `slug`（唯一标识）、`currency_code`、`default_country`、`allocation_strategy`（库存分配策略）、`mark_as_paid_strategy`（标记支付策略）、`default_transaction_flow_strategy`（交易流程策略）等配置。
- `Channel.automatically_confirm_all_new_orders`、`allow_unpaid_orders`、`expire_orders_after`、`delete_expired_orders_after`（默认 60 天）等字段精细控制订单生命周期。
- `Channel.automatically_fulfill_non_shippable_gift_card`、`automatically_complete_fully_paid_checkouts`、`automatic_completion_delay` 等字段控制结账和自动完成行为。
- `Channel.include_draft_order_in_voucher_usage`、`use_legacy_error_flow_for_checkout`、`draft_order_line_price_freeze_period` 等字段控制促销和定价的渠道级行为。
- `Channel.release_funds_for_expired_checkouts`、`checkout_ttl_before_releasing_funds` 等字段控制结账资金释放策略。
- `ProductVariantChannelListing` 实体将产品变体的定价、可用性和成本与渠道关联。
- `WarehouseChannel` 通过中间表将仓库分配给渠道，`ShippingZone` 通过 `Channel.shipping_zones` 关联配送区域。`AllocationStrategy.PRIORITIZE_SORTING_ORDER` 等策略控制多仓库库存分配。

Saleor 通过 Channel 实现真正的多市场/多店支持：不同渠道可以有不同的货币、价格、库存池、配送方式和订单处理策略。`channel/tasks/` 中的 Celery 任务处理渠道相关的异步操作。`saleor/checkout/` 的结账流程完全基于 Channel 进行上下文感知的价格计算和库存可用性检查。`checkout/base_calculations.py`、`checkout/calculations.py`、`checkout/complete_checkout.py` 分别处理结账的基础计算、详细计算和完成流程。

## API 设计风格

Saleor 采用纯 GraphQL API 设计风格：

- **Schema-first**：`schema.graphql`（38000+ 行）定义了完整的类型系统，使用 `graphene-django` 代码生成。`schema_printer.py` 提供 Schema 打印功能。`json_schemas/` 包含 JSON Schema 定义。
- **查询/变更分离**：`Query` 类型包含所有查询字段，`Mutation` 类型包含所有变更操作。每个子域有自己的 `types.py`（查询类型）、`mutations.py`（变更类型）、`queries.py`、`resolvers.py`、`dataloaders.py`。`graphql/core.py` 包含核心的 GraphQL 执行逻辑。
- **数据加载器模式**：`dataloaders.py` 使用 DataLoader 模式解决 N+1 查询问题，每个子域有自己的 DataLoader 类。`saleor/core/` 中的数据加载器提供全局通用的批处理查询能力。
- **权限控制**：通过 `@permission_required` 装饰器和 Django 的 `Permission` 模型实现细粒度权限控制。`permission/enums.py` 定义了各种权限枚举（如 `AccountPermissions`、`OrderPermissions`、`ProductPermissions`、`PaymentPermissions`、`ShippingPermissions`、`CheckoutPermissions`、`DiscountPermissions`、`GiftcardPermissions`、`InvoicePermissions`、`MenuPermissions`、`PagePermissions`、`SitePermissions`、`ShippingPermissions`、`TaxPermissions`、`UserPermissions`、`WebhookPermissions` 等）。`permission/decorators.py` 提供权限装饰器。
- **中间件**：`saleor/graphql/middleware.py` 处理认证、上下文注入等横切关注点。`saleor/asgi/` 提供 ASGI 支持。`saleor/urls.py` 定义 URL 路由。
- **Webhook**：`saleor/graphql/webhook/` 提供 Webhook 查询和变更，支持异步事件触发。`saleor/webhook/` 目录包含 Webhook 事件模型、交付模型和任务处理。`webhook/event_types.py` 定义了所有 Webhook 事件类型。
- **错误码**：每个子域有自己的 `error_codes.py`，定义了 GraphQL 错误码枚举。`saleor/graphql/error.py` 提供全局错误处理。
- **CSV 导出**：`saleor/csv/` 提供批量数据导出功能。
- **搜索**：`saleor/product/search.py` 使用 `pg_search` 实现产品全文搜索。`saleor/core/search/` 提供通用搜索接口。
- **支付**：`saleor/payment/gateway.py` 和 `saleor/payment/gateways/` 提供支付网关接口和多种支付网关实现。`saleor/payment/dataloaders.py` 提供支付数据加载器。

## 对 nop-app-mall 的可借鉴点

1. **渠道驱动的多店架构参考 `saleor/channel/models.py`**：nop-app-mall 的多店/多渠道能力可参考 Saleor 的 Channel 模型，将渠道作为核心聚合根。每个渠道独立配置货币、库存分配策略、支付流程策略（自动扣款/手动确认）、订单自动确认规则、订单过期时间、自动完成条件等。`ProductVariantChannelListing` 的模式可映射到 nop 的 `ProductSkuChannelConfig` 或类似结构，实现每个渠道独立的产品可见性和定价。`Channel.automatically_complete_fully_paid_checkouts` 等渠道级配置可直接映射到 nop 的渠道配置模型。`checkout_ttl_before_releasing_funds` 的资金释放策略可映射到 nop 的支付超时处理。

2. **订单状态机 + 事件引用模型参考 `saleor/order/__init__.py` 和 `saleor/order/actions.py`**：nop-app-mall 的订单状态管理可参考 Saleor 的事件驱动状态转换模式：定义 `OrderStatus`、`FulfillmentStatus` 等枚举，通过 `OrderEvents` 记录完整的事件历史（类似事件溯源），每个状态转换封装为独立的动作函数（如 `order_confirmed()`、`order_cancelled()`），函数内包含原子性的状态更新、库存操作、支付状态更新和事件发布。`OrderAuthorizeStatus`/`OrderChargeStatus` 的细粒度支付追踪可映射到 nop 的支付状态管理。`OrderEvents` 的 50+ 事件类型可参考 nop 的领域事件设计。`StockUpdatePolicy` 的策略模式可映射到 nop 的库存更新策略配置。`order/events.py` 的 `OrderEvent` 模型可参考 nop 的订单历史记录设计。

3. **库存预留机制参考 `saleor/warehouse/reservations.py`**：nop-app-mall 的库存管理可借鉴 Saleor 的 `Reservation` 模式：在结账时为购物车行创建有超时（`reserved_until`）的库存预留记录，使用 `SELECT ... FOR UPDATE` 行级锁防止超卖，预留过期后自动释放。`Allocation` 模型记录订单与库存之间的预留关系，支持部分发货和预留调整。`reserve_stocks()` 的事务封装（含 `traced_atomic_transaction`）可映射到 nop 的分布式事务管理。`ChannelStockAvailability` 的按渠道/国家过滤可映射到 nop 的多仓库存查询。`warehouse/management.py` 的 `decrease_stock()`、`deallocate_stock()` 函数可参考 nop 的库存增减操作。

4. **插件管理器参考 `saleor/plugins/manager.py`**：nop-app-mall 的扩展机制可参考 `PluginsManager` 的钩子模式：在关键业务节点（如 `order_created`、`payment_processed`、`checkout_completed`、`fulfillment_shipped`、`invoice_generated`）定义可插拔的钩子，插件/扩展通过实现这些钩子注入自定义逻辑。这种模式比硬编码的业务逻辑更灵活，可支持第三方开发者扩展。`PluginsManager` 的同步/异步钩子支持可映射到 nop 的同步 BizModel 方法和异步任务。

5. **GraphQL 架构参考 `saleor/graphql/` 的模块化组织**：nop-app-mall 的 GraphQL API 可参考 Saleor 的按子域组织方式，每个子域（产品、订单、客户、支付等）有自己的 `types.py`（查询类型）、`mutations.py`（变更类型）、`queries.py`、`resolvers.py`、`dataloaders.py`、`error_codes.py`，通过 `schema.graphql` 统一导出。`DataLoader` 模式可映射到 nop 的批处理查询优化。`permission/decorators.py` 的权限控制模式可参考 nop 的角色权限体系。`graphql/middleware.py` 的中间件链模式可映射到 nop 的请求处理管道。

6. **支付状态追踪参考 `saleor/payment/__init__.py`**：Saleor 的 `ChargeStatus`、`TransactionKind`、`TransactionAction`、`TransactionEventType` 等枚举提供了比简单状态更细粒度的支付追踪能力，可参考 nop 的支付状态机设计。`OperationType` 枚举（PROCESS_PAYMENT、AUTH、CAPTURE、VOID、REFUND、CONFIRM）可映射到 nop 的支付操作类型。

7. **促销条件-动作框架参考 `saleor/discount/`**：Saleor 的 Voucher + Promotion 双体系可参考 nop 的促销设计。Voucher 的 `NotApplicable` 异常携带详细的不适用原因信息，这种模式可用于 nop 的促销规则的精确校验和提示。`Promotion` 的新版条件-动作框架可参考 nop 的促销规则引擎设计。

## 参考路径

- Saleor 主仓库：https://github.com/saleor/saleor
- 订单状态与事件：`saleor/order/__init__.py`、`saleor/order/actions.py`、`saleor/order/events.py`
- 渠道模型：`saleor/channel/models.py`、`saleor/channel/utils.py`
- 库存与预留：`saleor/warehouse/reservations.py`、`saleor/warehouse/management.py`、`saleor/warehouse/availability.py`
- 插件管理器：`saleor/plugins/manager.py`、`saleor/plugins/base_plugin.py`、`saleor/plugins/webhook/`
- GraphQL Schema：`saleor/graphql/schema.graphql`
- 折扣与促销：`saleor/discount/models.py`、`saleor/discount/interface.py`
- 支付状态：`saleor/payment/__init__.py`、`saleor/payment/gateway.py`
- 产品模型：`saleor/product/models.py`、`saleor/product/interface.py`
- Webhook 系统：`saleor/webhook/`
- Celery 配置：`saleor/celeryconf.py`、`saleor/schedulers/`
- 核心框架：`saleor/core/`、`saleor/graphql/core.py`
- Django 配置：`saleor/settings.py`、`saleor/apps.py`
