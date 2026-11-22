# Shopware 深度分析报告

> 日期：2026-09-22 | 类型：research-only
> 本地路径：`~/sources/shopware`

## 元信息

| 字段 | 值 |
|------|-----|
| 项目名 | Shopware 6 (Core Platform) |
| 技术栈 | PHP 8.2+ / Symfony 7.4 / Doctrine DBAL / MySQL / Twig / Vite / Elasticsearch |
| 架构范式 | 微内核 + 多入口应用 + 数据抽象层 + 插件系统 + 流程编排 |
| 源码规模 | ~46个Framework子包 + 4个入口应用(Core/Administration/Storefront/Elasticsearch) |
| 扩展机制 | Plugin/KernelPluginLoader + Script/Api + Flow Builder + Administration扩展 |
| 许可证 | MIT (开源核心 + 商业订阅分层) |
| 版本 | 6.7.x (最新稳定) |
| 依赖管理 | Composer + npm (Admin/Storefront前端构建) |
| 缓存 | Symfony Cache + Redis + Doctrine Query Cache |
| 消息队列 | Symfony Messenger (支持 RabbitMQ/Redis) |
| 搜索 | Elasticsearch 2.6 / OpenSearch |

## 架构总览

Shopware 6 采用"微内核 + 多入口应用"的架构设计，这是它区别于大多数单体电商系统的核心特征。系统最核心的是 `src/Core` 目录，它通过 Symfony 的 `MicroKernelTrait` 启动，承载了整个平台的基础能力：数据抽象层（DataAbstractionLayer，DAL）、插件系统、上下文（Context）机制、事件调度器和路由系统。`src/Administration` 是基于 Symfony 的管理后台前端（Vue.js/Nuxt 组件库），`src/Storefront` 是面向消费者的前端（Twig 模板 + Vite），`src/Elasticsearch` 提供独立的搜索服务。四个入口应用共享同一个 `Core` 内核，但各自拥有独立的控制器、路由和资源文件，通过 `Kernel.php` 统一协调。

`Kernel.php` 是整个系统的中枢。它继承自 Symfony 的 `HttpKernel`，使用 `MicroKernelTrait` 实现紧凑的启动流程。在 `registerBundles()` 方法中，系统不仅加载核心 Bundle，还通过 `KernelPluginLoader` 动态加载插件 Bundle，这是 Shopware 扩展能力的基石。`boot()` 方法在父类启动之前先调用 `pluginLoader->initializePlugins()`，确保插件在系统完全初始化之前就被加载并注册到依赖注入容器中。`configureContainer()` 通过 glob 模式加载 `config/packages/` 下的 YAML 或 PHP 配置文件，支持按环境（prod/test/dev）加载不同的配置。`configureRoutes()` 通过 `addBundleRoutes()` 让每个 Bundle 自行注册路由，通过 `addApiRoutes()` 注册 API 路由，最后添加一个回退路由（FallbackController）处理根路径请求，确保所有请求都有对应的处理逻辑。

DAL（Data Abstraction Layer）是 Shopware 的数据基石，也是整个系统最复杂的部分。`EntityDefinition` 声明实体结构，`EntityRepository` 提供统一的读写接口，`VersionManager` 管理版本化编辑，`DefinitionInstanceRegistry` 维护所有实体定义的注册表。系统通过 `EntityCompiler` 在编译时将 `EntityDefinition` 转换为高效的 `CompiledFieldCollection`，实现字段级缓存和快速查询。所有数据操作都经过 `Context` 对象，它携带用户身份、权限、渠道、货币、语言等信息，确保同一套代码在不同场景下行为一致。`Context` 是 Shopware 架构中最重要的概念之一，它贯穿整个系统，使得多租户、多渠道、多语言等复杂场景能够在底层自动处理，而不需要在每个业务方法中手动传递参数。

## 核心领域模型

Shopware 的领域模型以 DAL 实体为核心载体，形成了一套完整的声明式建模体系。核心实体包括：Product（产品）、Category（分类）、Customer（客户）、Order（订单）、Cart（购物车）、Promotion（促销）、PaymentMethod（支付方式）、ShippingMethod（配送方式）、Media（媒体文件）、Rule（规则）、Flow（流程）、Language（语言）、Currency（货币）、Salutation（称谓）、Country（国家）、Tax（税率）、StateMachine（状态机）、CustomFieldSet（自定义字段集）等。每个实体都有三个配套类：`*Definition` 声明字段结构和关联关系，`*Entity` 表示数据实例，`*Repository` 负责持久化操作。这种三件套模式确保了实体定义、数据实例和持久化逻辑的清晰分离。

`EntityDefinition` 是整个建模体系的核心抽象。它继承自 `EntityDefinition` 抽象类，通过 `defineFields()` 方法声明所有字段。字段类型体系非常丰富：`Field` 基础字段、`FkField` 外键字段、`TranslatedField` 翻译字段、`ManyToOneAssociationField`、`OneToManyAssociationField`、`ManyToManyAssociationField` 等关联字段、`JsonField` JSON 字段、`AutoIncrementField` 自增字段、`ReferenceVersionField` 版本引用字段、`CreatedAtField`/`UpdatedAtField` 时间戳字段等。每个字段可以附带多个标志（Flag），如 `ApiAware`（API可见）、`Computed`（计算字段）、`Runtime`（运行时字段）、`PrimaryKey`（主键）、`Required`（必填）、`WriteProtected`（写入保护）、`Extension`（扩展字段）等，通过组合标志实现字段级别的行为控制。这种声明式字段定义方式使得实体结构可以在代码中清晰地表达，同时也便于自动生成 API 文档和前端类型定义。

`EntityRepository` 是所有实体操作的统一入口。它提供 `search(Criteria, Context)` 搜索、`aggregate(Criteria, Context)` 聚合、`read(Ids, Context)` 读取、`write(Writes, Context)` 写入等核心方法。`Criteria` 对象封装了分页、排序、过滤、关联加载等查询条件，支持嵌套过滤器和多层排序。`EntityRepository` 内部通过 `EntityReaderInterface` 执行实际读取，通过 `VersionManager` 处理版本化写入，通过 `EventDispatcher` 派发实体加载/写入事件。所有事件都带有精确的实体类型和操作类型，允许精确的事件订阅和响应。`EntityRepository` 使用 `LazyGhostTrait` 实现懒加载，提高性能。

`Context` 对象是贯穿全链路的上下文载体。它包含 `Source`（来源类型：AdminApiSource/FrontendApiSource/SystemSource）、`LanguageIdPair`（语言ID）、`CurrencyId`（货币ID）、`VersionId`（版本ID）、`RuleIds`（规则ID列表）、`Permissions`（权限集合）、`Scope`（作用域）等信息。`Context` 通过 `Context::createDefaultContext()` 创建默认上下文，通过 `Context::createAdminContext()` 创建管理员上下文。上下文信息在 DAL 查询阶段自动应用，确保数据可见性和权限隔离在底层完成，而不是在每个业务方法中手动处理。`Context` 还支持 `Scope` 概念，可以控制数据的可见范围，这是多渠道和多租户支持的基础。

## 扩展机制

Shopware 的扩展体系是一个多层次、事件驱动的架构，包含插件系统、脚本机制、流程编排和前端扩展四个维度，每个维度针对不同的扩展场景和需求。

**插件系统（Plugin）** 是最核心的扩展方式。`PluginLifecycleService` 管理插件的完整生命周期：安装（install）→ 激活（activate）→ 更新（update）→ 停用（deactivate）→ 卸载（uninstall）。每个生命周期阶段都有前置事件（Pre）和后置事件（Post），插件通过订阅这些事件执行自定义逻辑，如在安装时创建数据库表、在激活时注册服务、在卸载时清理数据。`KernelPluginLoader` 在系统启动时扫描 `custom/plugins/` 目录，加载插件的 `composer.json` 和 `Bundle` 类，将插件的迁移脚本（Migrations）、服务定义（services.xml）和资源文件注入到系统中。`BundleConfigGenerator` 为每个插件生成配置文件，`PluginCollection` 管理所有插件实例。插件可以注册自己的迁移脚本，这些迁移脚本在系统安装或更新时按依赖顺序执行，确保数据库结构的正确性。`PluginManagementService` 提供插件的安装、更新、卸载的编排能力，`RequirementsValidator` 验证插件的依赖条件（如 PHP 版本、其他插件依赖），`PluginException` 处理插件相关的异常。

**脚本机制（Script）** 提供了比插件更轻量的运行时扩展方式。`ScriptDefinition` 定义脚本的触发点和执行上下文，`ServiceStubs` 暴露核心服务的 Facade（如 `SalesChannelContext`、`ProductRepository`、`CartService`），脚本可以在特定事件点（如 `cart-calculated`、`order-confirmed`、`product-loaded`）被触发执行。`ScriptCollection` 管理所有注册的脚本，`AppContextCreator` 创建脚本执行上下文。脚本的执行环境是隔离的，通过 `Facade` 访问系统能力，避免直接操作内部状态。`Script` 机制特别适合实现简单的业务逻辑扩展，如在下单后发送通知、在商品加载后修改价格等，而不需要完整的插件开发流程。

**流程编排（Flow Builder）** 是最高级别的扩展方式。`Flow` 实体代表一个流程定义，包含多个 `Step`（步骤），每个步骤可以有多个 `Activity`（活动）。流程支持条件分支、循环、并行和补偿逻辑。`FlowRunner` 执行流程，`FlowBuilder` 提供可视化编辑能力。流程的事件源包括订单状态变更、支付成功、库存变更等。`Flow` 与事件系统深度集成，任何实体写入事件都可以触发流程步骤的执行。`Flow` 机制使得业务人员可以通过可视化界面编排复杂的业务流程，而不需要开发人员编写代码。

**前端扩展** 通过 Administration 的扩展机制实现。`admin:setup-extension-tooling` 命令为已安装的 Admin 扩展生成 TypeScript/ESLint 配置，支持 Admin 页面的模块化扩展。Storefront 通过 `Pagelet` 机制实现页面组件的可插拔，`Theme` 系统支持自定义主题覆盖。Admin 前端使用 Vue.js/Nuxt 组件库，前端构建通过 Vite 完成。Administration 和 Storefront 都支持通过扩展机制添加自定义页面、菜单项、导航项和组件。

## 促销与定价

Shopware 的促销系统基于 Rule + Action 的声明式架构，具有高度的可组合性和可扩展性。促销的核心实体是 `Promotion`，它关联一个或多个 `Rule`（条件规则）和 `Action`（执行动作）。`Rule` 定义促销的触发条件，如"购物车商品总价 > 500"、"客户组为批发商"、"商品属于特定分类"、"购买数量 > 3"等。`Action` 定义促销的效果，如"减免100元"、"打8折"、"买A送B"、"免运费"等。促销的计算流程在购物车计算阶段完成，`CartCalculator` 负责计算购物车总价，`PromotionProcessor` 在计算过程中遍历所有适用的促销活动。

促销的计算流程非常精细：`CartProcessor` 链式处理购物车的各个计算步骤，`PromotionProcessor` 遍历所有适用的促销活动，根据 `Rule` 条件判断是否触发，然后执行 `Action` 计算折扣金额。促销的优先级通过 `Promotion` 的 `priority` 字段控制，高优先级的促销先计算，避免冲突。促销与 `Flow Builder` 集成后，可以在订单确认后触发更复杂的业务流程，如"下单后自动发放优惠券到客户账户"、"订单金额达到阈值时触发积分奖励"等。`Rule` 系统是可扩展的：自定义规则条件通过实现 `RuleCondition` 接口并注册到 `RuleBuilder` 中实现。`RuleBuilder` 提供声明式 API 构建复杂规则树，支持 `and`/`or` 组合条件，允许构建非常复杂的促销条件逻辑。

定价系统通过 `Price` 字段和 `PriceDefinition` 声明。商品支持多种价格类型：列表价格（ListPrice）、促销价格（PromotionPrice）、阶梯价格（TierPrice）、客户组价格（GroupPrice）。`Price` 实体与 `Currency` 实体关联，支持多货币定价。定价的计算在 `ProductLoader` 加载商品时完成，通过 `PriceCalculator` 应用各种价格策略。`SalesChannel` 作用域的定价确保不同渠道可以展示不同的价格。`ConfigurableProduct` 的定价支持组合产品的价格计算，`BundleProduct` 的定价支持捆绑产品的价格计算。促销价格和阶梯价格可以叠加使用，系统自动计算最优价格。定价系统还支持 `PriceDiscovery` 机制，允许在搜索结果中显示"从 XX 元起"的价格范围。

## 订单与状态机

Shopware 的订单系统通过 `Checkout\Order` 模块管理，订单创建和状态管理是两个核心子领域。订单创建由 `OrderCreator` 统一处理。创建流程为：从 `Cart` 深拷贝生成 `Order` 实体 → 创建 `OrderLineItem`（订单项，包含商品信息、促销折扣、运费等） → 创建 `Deliveries`（配送信息，包含配送方式和地址） → 创建 `Transactions`（支付交易，包含支付方式和金额） → 生成订单编号。整个过程在 `WriteContext` 中执行，所有数据变更通过 DAL 的 `write()` 方法原子化完成，确保数据一致性。`OrderTransformer` 负责 Cart 到 Order 的数据转换，包括商品信息、促销折扣、运费、支付信息等。`OrderService` 提供订单的创建、更新、取消、重新计算等操作接口。

状态机是订单管理的核心机制。Shopware 使用 `StateMachineRegistry` 管理所有状态机，定义了订单状态机（OrderState）、支付状态机（PaymentState）、发货状态机（DeliveryState）等。每个状态机包含多个状态（State）和合法迁移路径（StateTransition），每个迁移有 `fromStates` 和 `toState` 定义，以及 `isOpen`、`isClosed` 等属性标识状态的特性。状态迁移通过 `StateMachineRegistry::getStateMachineState()` 查询当前状态，通过 `transition()` 方法执行迁移，迁移过程中触发 `StateMachineEvent` 事件。状态迁移是原子操作，确保不会出现中间状态。

状态机与 `Flow Builder` 深度集成——每个状态变更都可以触发流程步骤的执行。`OrderService` 在订单创建、支付、发货、取消等关键节点调用 `StateMachineRegistry` 进行状态迁移，迁移事件触发 `Flow` 执行。`DocumentService` 在订单状态变更时生成相应的业务文档（发票、发货单等），发票的生成支持 ZUGFeRD 标准（德国电子发票格式）。退款通过 `OrderRefundService` 处理，支持部分退款和全额退款，退款操作会触发支付状态的反向迁移。`Order` 实体包含 `state`（当前状态）、`orderState`（订单状态）、`paymentState`（支付状态）、`deliveryState`（发货状态）等多个状态维度，状态之间通过 `StateMachineRegistry` 协调。

## 库存与预留

Shopware 的库存管理通过 `Inventory` 模块实现，核心是 `Stock` 实体和 `StockAvailability` 服务。产品库存存储在 `product` 实体的 `stock` 字段，通过 `StockAvailabilityService` 判断产品是否可售。`StockAvailabilityService` 检查产品的 `availableStock` 和 `closeStock` 状态，结合 `Shipping` 和 `DeliveryMethod` 的可用性规则返回最终的可售判断。库存查询通过 DAL 的 `search()` 方法执行，`Criteria` 支持按库存状态过滤。库存预警通过 `ProductAvailability` 机制实现，当库存低于 `lowStockThreshold` 时触发预警事件，预警事件可以触发 `Flow` 执行补货流程。

Shopware 的库存预留机制通过 `ReservedStock` 概念实现。完整流程为：下单时调用 `reserveStock()` 预留库存 → 支付成功后调用 `commitStock()` 确认扣减 → 取消订单时调用 `releaseStock()` 释放预留。预留记录包含 `reservedAt`（预留时间）、`orderId`（订单ID）和 `ttl`（过期时间），系统通过定时任务清理过期的预留记录。这种"先预留后确认"的模式防止了超卖问题，同时避免了长时间未支付订单永久占用库存。预留库存的数量存储在 `Product` 实体的 `reservedStock` 字段中，`StockUpdater` 提供库存变更的统一入口。

`Stock` 操作通过 `StockUpdater` 统一入口。`StockUpdater` 提供 `increase()`（增加库存）、`decrease()`（减少库存）、`reserve()`（预留）、`release()`（释放）等方法，所有操作都触发 `StockLevelChangedEvent` 事件广播。`Warehouse` 实体支持多仓管理，每个仓库有独立的库存记录。`DeliveryMethod` 的配送规则间接实现多仓库存分配——系统根据配送方式和地址选择最优仓库发货。`Inventory` 模块还支持 `StockNotification`（库存通知），当库存低于阈值时自动通知管理员。库存的 `isInStock` 字段根据 `qty` 和 `minStock` 自动计算，`isCloseStock` 字段标记是否接近缺货。

## 多渠道/多店

Shopware 的多渠道能力通过 `SalesChannel` 机制实现，这是其架构中最优雅的设计之一。每个 `SalesChannel` 是一个独立的数据上下文作用域，包含独立的域名、货币、语言、支付方式、配送方式和客户组。`SalesChannelContext` 携带当前渠道的所有信息，在 DAL 查询阶段自动应用渠道可见性规则过滤，确保每个渠道只能访问自己的数据。`SalesChannelRepository` 在 DAL 层面自动应用渠道作用域，`Criteria` 的 `scope` 参数控制数据的可见性范围。

`SalesChannel` 的核心实体包括：`SalesChannel`（渠道定义，包含类型、名称、URL等）、`Domain`（域名和SSL配置）、`Navigation`（导航结构）、`Currency`（货币）、`Language`（语言）、`PaymentMethod`（支付方式）、`ShippingMethod`（配送方式）、`CustomerGroup`（客户组）。每个渠道通过 `type` 字段区分类型：`Storefront`（前台）、`Admin`（后台）、`API`（自定义API）、`Storefront API`（Headless）。`SalesChannelContext` 携带 `languageId`、`currencyId`、`customerGroupId`、`paymentMethodId`、`shippingMethodId` 等信息，所有查询和操作都基于这些上下文信息执行。多渠道支持是 Shopware 的核心卖点之一，允许商家为不同地区、不同平台（如网站、移动App、小程序）创建独立的渠道。

多店能力通过多 `SalesChannel` + 多域名实现。所有渠道共享同一个数据库实例和插件池，但拥有独立的配置、数据和外观。`Theme` 系统支持每个渠道有独立的主题配置，`Navigation` 支持每个渠道有独立的菜单结构。`SystemConfig` 支持按渠道粒度配置系统参数，不同渠道可以有不同的支付配置、运费配置和促销策略。`SalesChannel` 的 `domain` 关联域名和 SSL 配置，`url` 字段存储渠道的基础 URL。系统通过请求头中的 `Host` 字段自动匹配对应的 `SalesChannel`，匹配成功后创建 `SalesChannelContext`。跨渠道的数据共享通过 `ProductRepository` 的 `search()` 方法实现，`Criteria` 的 `Scope` 参数控制数据的可见性范围。多渠道架构使得商家可以低成本地拓展不同销售渠道，而不需要为每个渠道单独搭建系统。

## API 设计风格

Shopware 提供多协议、多版本的 API 体系，是其平台化能力的重要组成部分。核心 API 包括 **Storefront API** 和 **Administration API**。Storefront API 基于 REST + JSON:API 协议，所有实体通过 `Entity API` 自动暴露 CRUD 操作，API 路径格式为 `/storefront-api/*`。Administration API 基于 REST 协议，路径格式为 `/api/*`，提供完整的实体管理接口。系统支持 API 版本 2、3、4，通过 `ApiRouteScope` 区分作用域，`supported_api_versions` 参数在 `Kernel` 中配置。API 的版本控制确保了向后兼容性，不同版本的 API 可以同时存在。

Admin API 使用 `AdminApiController` 基类，自动应用权限校验（`AdminApiSource`），所有请求通过 `AdminApiSource` 携带管理员身份信息，包括用户 ID、角色、权限列表等。Storefront API 使用 `SalesChannelRequest` 上下文，自动注入渠道信息，确保 API 调用在正确的渠道作用域下执行。API 的认证通过 `JsonWebToken` (JWT) + OAuth2 实现，`OAuth2` 服务器基于 `league/oauth2-server` 库实现，支持 `client_credentials`、`authorization_code` 等授权模式。`SystemConfig` 管理 API 密钥和权限，支持按渠道和权限粒度控制 API 访问。API 的速率限制通过 Symfony RateLimiter 实现，防止 API 被滥用。

`Sync API` 支持批量操作，通过 `SyncController` 接收批量请求，`SyncOperation` 定义单个操作（增删改查），系统批量执行并返回统一响应。批量操作支持事务性，失败时可以回滚。`Event API` 支持 Webhook 订阅，通过 `Webhook` 实体定义事件类型和目标 URL，系统在事件触发时向目标 URL 发送 POST 请求。Webhook 支持重试机制和签名验证，确保消息传递的可靠性。`SystemConfig` 管理 API 密钥和权限，支持按渠道和权限粒度控制 API 访问。

所有 API 路由通过 OpenAPI/Swagger 自动生成文档（`zircote/swagger-php`），`Swagger` 模块提供交互式 API 文档页面。API 的错误响应统一使用 `ShopwareHttpException` 或 `HttpException`，包含错误码（`Code`）、错误信息（`Message`）和上下文信息（`Detail`），前端可以根据错误码进行精确的错误处理。API 的请求验证通过 Symfony Validator 完成，`Validation` 组件确保输入数据的合法性。API 的响应格式支持 JSON 和 XML，通过 `Accept` 头协商。

## 对 nop-app-mall 的可借鉴点

1. **DAL + EntityDefinition 声明式建模**：Shopware 通过声明式 `EntityDefinition` 统一管理字段、关联、翻译和扩展字段，所有实体结构在代码中声明而非手动编写 SQL。Nop 的 `model/*.orm.xml` 可以借鉴这种声明式方式，将实体定义进一步结构化为可执行的元数据层，使 `*.xbiz.xml` 业务逻辑与实体结构完全解耦，让实体元数据成为系统的核心资产而非附属品。`EntityDefinition` 的字段标志（如 `ApiAware`、`Computed`、`Runtime`）可以映射到 Nop 实体字段的属性中，实现字段级别的行为控制。

2. **Context 上下文贯穿全链路**：Shopware 的 `Context` 对象携带用户/权限/渠道/货币/语言等信息，在 DAL 查询阶段自动应用过滤。Nop 可在现有 `IBizContext` 基础上扩展渠道（channel）和货币（currency）维度，使多渠道查询在 BizModel 层自动完成作用域过滤，避免每个 `IBiz` 方法手动传递渠道参数，从根本上解决多渠道场景下的代码冗余问题。`Context` 的 `Scope` 概念可以直接映射到 Nop 的租户/渠道隔离需求。

3. **版本化编辑（VersionManager）模式**：Shopware 的草稿-发布版本机制（`VersionManager`）对 nop-app-mall 的商品内容编辑场景极具价值。可借鉴其在实体中增加 `version` 语义字段，通过 BizModel 方法 `createDraft()` 创建草稿版本、`publish()` 发布版本，实现内容编辑与线上展示的完全隔离。这对商品详情页、营销活动页等内容密集型场景特别有意义。`VersionManager` 的 `clone()` 方法可以映射到 Nop 的内容复制功能。

4. **插件生命周期服务化**：Shopware 的 `PluginLifecycleService` 将插件安装/激活/更新/卸载封装为标准生命周期 + 事件回调。Nop 可在 Delta 机制基础上增加类似的扩展生命周期管理，将 `custom/` 目录下的 Delta 定制封装为带生命周期的扩展单元，每个扩展单元有 `install()`/`activate()`/`deactivate()`/`uninstall()` 方法和对应的事件钩子，使扩展管理更加规范和可追踪。`PluginLifecycleService` 的 `requirementsValidator` 机制也可以用于 Nop 扩展的依赖检查。

5. **Flow Builder 编排思想映射到 xbiz**：Shopware 的流程编排（步骤+活动+条件分支+补偿逻辑）可映射到 Nop 的 `*.xbiz.xml` 工作流节点。通过在 xbiz 节点中增加 `condition`/`compensation`/`retry`/`timeout` 等属性，使复杂的订单创建、促销结算、支付处理等流程可配置化，而不是硬编码在每个 BizModel 方法中。这将大幅提升业务流程的调整效率。`Flow` 的可视化编辑思路也可以用于 Nop 的流程设计器。

## 参考路径

- 核心内核：`~/sources/shopware/src/Core/Kernel.php`
- 数据抽象层定义：`~/sources/shopware/src/Core/Framework/DataAbstractionLayer/EntityDefinition.php`
- 数据抽象层仓库：`~/sources/shopware/src/Core/Framework/DataAbstractionLayer/EntityRepository.php`
- 版本管理器：`~/sources/shopware/src/Core/Framework/DataAbstractionLayer/VersionManager.php`
- 插件生命周期：`~/sources/shopware/src/Core/Framework/Plugin/PluginLifecycleService.php`
- 脚本机制：`~/sources/shopware/src/Core/Framework/Script/ServiceStubs.php`
- 购物车/订单：`~/sources/shopware/src/Core/Checkout/Order/OrderCreator.php`
- 促销系统：`~/sources/shopware/src/Core/Checkout/Promotion/`
- 库存管理：`~/sources/shopware/src/Core/Framework/DataAbstractionLayer/VersionManager.php`
- API 路由：`~/sources/shopware/src/Core/Framework/Routing/ApiRouteScope.php`
- 上下文机制：`~/sources/shopware/src/Core/Framework/Context.php`
