# Bagisto 深度分析报告

> 日期：2026-09-22 | 类型：research-only
> 本地路径：`~/sources/bagisto`

## 元信息

| 字段 | 值 |
|------|------|
| 项目类型 | PHP/Laravel 全栈电商平台 |
| 源码规模 | 约 40+ Webkul 包，基于 Laravel 框架 |
| 核心框架 | Laravel 11.x, PHP 8.2+, MySQL/PostgreSQL |
| 架构风格 | 模块化单体 + Laravel Package + 仓库模式 + 事件系统 |
| 授权模式 | Open Source (MIT License) |
| 构建工具 | Composer + Artisan CLI |
| 主要模块 | packages/Webkul/{Core, Catalog, Cart, Checkout, Sales, Inventory, Payment, Shipping, Customer, Tax, Marketing, ...} |

## 架构总览

Bagisto 采用 Laravel 包化的模块化架构，每个功能域封装为独立的 Composer 包（`packages/Webkul/ModuleName`），通过 Laravel 的 `ServiceProvider` 和 `EventServiceProvider` 注册到应用容器中。所有包通过 `composer.json` 管理依赖，`artisan` 命令提供 CLI 能力。

核心模块 `Webkul\Core` 提供跨域基础设施：`Core` 类作为门面式工具类管理当前渠道（Channel）、货币（Currency）、区域设置（Locale）、客户组（CustomerGroup）等上下文信息。`CoreServiceProvider` 注册命令、覆盖核心类、加载迁移和视图。`EventServiceProvider` 监听仓库事件实现缓存清理。

Bagisto 使用 Prettus Repository 模式进行数据访问，`Contracts/` 目录定义接口，`Models/` 目录定义 Eloquent 模型（含 `*Proxy` 代理类），`Repositories/` 目录实现数据访问逻辑。模型通过 `TranslatableModel` 实现多语言翻译支持。`Channel` 模型是系统的多租户核心，通过 `belongsToMany` 关联本地化、货币、库存源和分类。

## 核心领域模型

Bagisto 的领域模型以 `Channel` 为多租户聚合根。`Channel` 包含 `hostname`、`root_category_id`、`base_currency_id`、`default_locale_id` 等属性，通过 `locales()`、`currencies()`、`inventory_sources()`、`root_category()` 等关系关联渠道资源。`TranslatableModel` 提供 `$translatedAttributes` 机制，自动处理多语言字段。

订单域以 `Sales/Order` 为核心聚合，`Order` 模型包含状态枚举（`STATUS_PENDING`、`STATUS_PENDING_PAYMENT`、`STATUS_PROCESSING`、`STATUS_COMPLETED`、`STATUS_CANCELED`、`STATUS_CLOSED`、`STATUS_FRAUD`），通过 `items()`、`invoices()`、`shipments()`、`refunds()`、`transactions()` 等关系关联子实体。`OrderItem` 作为聚合内的子实体，支持多种商品类型（通过 `getTypeInstance()` 多态）。

购物车域以 `Checkout/Cart` 为核心，`Cart` 包含 `CartItem` 和 `CartAddress`，结账时通过 `Cart` 创建 `Sales/Order`。`CartRule` 提供促销码和优惠券功能，包含 `CartRuleCoupon`、`CartRuleCustomer`、`CartRuleCouponUsage` 等模型。

库存域以 `Inventory/InventorySource` 为核心，`InventorySource` 模型管理仓库地址和库存来源。`Channel` 通过 `inventory_sources()` 多对多关联库存源，实现多渠道库存分配。

## 扩展机制

Bagisto 的扩展机制基于 Laravel 的 `ServiceProvider` 和 `Event` 系统。每个包有自己的 `ServiceProvider`（如 `CoreServiceProvider`、`ModuleServiceProvider`），在 `register()` 中注册绑定和命令，在 `boot()` 中加载迁移、翻译和视图。`EventServiceProvider` 定义事件-监听器映射，如 `RepositoryEntityCreated`/`Updated`/`Deleted` 触发缓存清理。

`Core` 类作为服务门面，通过构造函数注入所有仓库和服务。`core()` 全局辅助函数提供 `Core` 实例的访问。`system_config()` 函数读取系统配置，`Core::getConfigData()` 提供渠道级别的配置值获取。`CoreServiceProvider::registerOverrides()` 使用 `$this->app->extend()` 和 `$this->app->bind()` 覆盖 Laravel 核心类。

Laravel 的包机制天然支持扩展：每个 Webkul 包是一个独立的 Composer 包，通过 `service providers` 注册，通过 `facades` 访问，通过 `config` 文件配置。新模块只需创建新的包目录，定义 `ServiceProvider` 和 `composer.json`，即可注册到应用中。`ViewRenderEventManager` 事件管理器允许视图层的扩展注入。

## 促销与定价

Bagisto 的促销系统以 `CartRule` 模块为核心。`CartRule` 模型定义促销规则（包含名称、描述、优先级、条件等），`CartRuleCoupon` 管理优惠券码，`CartRuleCustomer` 记录客户使用关系，`CartRuleCouponUsage` 跟踪使用次数。促销条件通过 `CartRule` 的条件配置器定义，支持基于客户组、类别、商品等的复杂条件。

定价通过 `Core` 类的 `convertPrice`、`convertToBasePrice`、`currency`、`formatPrice` 等方法实现多货币转换和格式化。`Channel` 的 `base_currency_id` 和 `base_locale_id` 定义渠道的基准货币和语言。`ExchangeRate` 模型管理汇率，支持自动更新（通过 `ExchangeRateUpdate` 命令）。

促销计算在结账流程中执行：`Checkout` 模块在 `Cart` 的 `getPayments()` 和 `getGrandTotal()` 等方法中调用促销规则，计算折扣金额。`CartRuleCouponUsage` 跟踪每个优惠券的使用次数，确保不超过限制。

## 订单与状态机

Bagisto 的订单状态机通过 `Sales/Order` 的 `statusLabel` 数组和状态常量管理。7 种状态（Pending、Pending Payment、Processing、Completed、Canceled、Closed、Fraud）构成简单的状态流转。`canShip()`、`canInvoice()`、`canCancel()`、`canRefund()`、`canReorder()` 方法在执行操作前检查订单状态和商品状态。

订单生命周期通过 `Invoice`（发票）、`Shipment`（发货）、`Refund`（退款）、`OrderTransaction`（交易）四个子实体管理。`Invoice` 状态（`STATUS_PENDING`、`STATUS_PAID` 等）独立于订单状态。`OrderItem` 的 `canShip()`、`canInvoice()`、`canCancel()` 方法检查商品级别的可用性。

`Order` 模型的 `getBaseTotalDueAttribute` 和 `getTotalDueAttribute` 计算未支付金额（`grand_total - grand_total_invoiced`）。`hasOpenInvoice()` 检查是否有未支付的发票。订单通过 `cart()` 关系关联原始购物车，通过 `customer()` 多态关联客户。

## 库存与预留

Bagisto 的库存系统以 `InventorySource` 为核心模型，管理仓库地址、联系人、状态等信息。`Channel` 通过 `inventory_sources()` 多对多关联多个库存源，实现多渠道共享库存源。库存分配在订单处理流程中执行：创建发货单（`Shipment`）时扣减对应库存源的库存量。

库存检查在 `OrderItem` 的 `canShip()` 方法中执行，检查商品是否可发货（即是否有足够库存）。`InventorySource` 模型提供 `getQuantityAvailable` 等方法查询库存量。库存预留在 `Shipment` 创建时执行，`ShipmentItem` 记录发货的商品和数量。

`Bagisto` 使用 `Product` 类型系统区分不同商品类型（简单商品、配置商品、预订商品、捆绑商品等），每种类型通过 `getTypeInstance()` 获取对应的行为实现。库存管理方式因商品类型而异，例如预订商品可能有不同的库存检查逻辑。

## 多渠道/多店

Bagisto 的多渠道支持是其核心架构特色。`Channel` 模型是系统的多租户基础，每个渠道代表一个独立的店铺站点。渠道通过 `hostname` 匹配请求，自动确定当前渠道。`Core::getCurrentChannel()` 根据请求的 `Host` 头查找匹配的渠道，`Core::getDefaultChannel()` 获取默认渠道。

渠道配置包括：`default_locale_id`（默认语言）、`base_currency_id`（基准货币）、`root_category_id`（根分类）、`theme`（主题）、`hostname`（域名）、`is_maintenance_on`（维护模式）、`allowed_ips`（允许的 IP）。渠道通过 `locales()` 和 `currencies()` 关联支持的语言和货币列表。

`Core::getCurrentLocale()` 根据渠道的默认语言和请求参数确定当前区域设置。`Core::resolveLocaleCode()` 在渠道支持的语言中查找，否则回退到默认语言。`Core::convertPrice()` 和 `convertToBasePrice()` 根据渠道货币进行价格转换。

## API 设计风格

Bagisto 主要通过 Laravel 的 RESTful 路由和控制器提供 API。`app/Http/Controllers/` 包含 API 控制器，`packages/Webkul/*/Http/Controllers/` 包含各模块的控制器。API 设计遵循 Laravel 惯例：`Route` 定义路由，`Controller` 处理请求，`Repository` 处理数据访问。

数据访问通过 Prettus Repository 模式：`Contracts/` 定义接口，`Repositories/` 实现接口。`Eloquent/` 目录包含 `TranslatableModel` 基础模型。模型通过 `Proxy` 类支持动态代理和覆盖。`Transformers/` 目录定义 API 响应转换。

`Bagisto` 使用 Laravel 的 `Event` 和 `Listener` 机制实现领域事件，通过 `EventServiceProvider` 注册事件映射。`Listeners/` 目录实现事件处理逻辑，如清理缓存、发送通知等。`Console/` 目录定义 Artisan 命令，如 `invoice:cron`、`exchange-rate:update`。

## 对 nop-app-mall 的可借鉴点

1. **Channel 作为多租户聚合根**：Bagisto 将 `Channel` 设计为系统的核心聚合根，所有其他实体（Locale、Currency、InventorySource、Category）通过渠道关联。可以借鉴用于 nop-app-mall 的多店架构，将 `IStoreContext` 的上下文信息通过类似 `Channel` 的聚合根管理，实现渠道级别的配置、货币、语言和库存策略的统一管理。

2. **TranslatableModel 多语言机制**：Bagisto 的 `TranslatableModel` 通过 `$translatedAttributes` 数组和 `translate()` 方法实现多语言字段的自动管理，模型代理模式（`*Proxy` 类）支持运行时覆盖。可以借鉴用于 nop-app-mall 的国际化方案，实现实体属性的动态多语言存储和查询。

3. **ServiceProvider 注册 + Event 事件映射模式**：Bagisto 的每个包通过 `ServiceProvider` 的 `register()`/`boot()` 注册服务、加载迁移、覆盖核心类，通过 `EventServiceProvider` 的 `$listen` 数组定义事件映射。可以借鉴用于 nop-app-mall 的 Delta 模块注册机制，通过 `INopStartup` 配置服务和中间件，通过事件机制实现模块间的松耦合通信。

4. **Core 门面类集中管理上下文**：Bagisto 的 `Core` 类作为统一的门面，集中管理当前渠道、货币、区域设置、客户组等上下文信息，提供 `getCurrentChannel()`、`convertPrice()`、`getConfigData()` 等便捷方法。可以借鉴用于 nop-app-mall 的 `IWorkContext`/`IStoreContext` 增强，通过一个上下文聚合类统一管理所有运行时上下文信息。

5. **Prettus Repository + Contracts/Models/Repositories 三层模式**：Bagisto 的三层架构（接口定义在 `Contracts/`、模型在 `Models/`、数据访问在 `Repositories/`）配合 `Proxy` 代理类，实现了清晰的关注点分离。可以借鉴用于 nop-app-mall 的 `Nop.Data` 层，将 `IRepository<T>` 的实现进一步细化为 `Contracts`/`Models`/`Repositories` 三层结构，增强代码的可维护性和可测试性。

## 参考路径

- `packages/Webkul/Core/src/` — 核心模块：Channel、Core 类、ServiceProvider
- `packages/Webkul/Core/src/Models/Channel.php` — 多租户聚合根
- `packages/Webkul/Sales/src/Models/Order.php` — 订单聚合根与状态机
- `packages/Webkul/Checkout/src/` — 购物车与结账流程
- `packages/Webkul/Inventory/src/` — 库存源管理
- `packages/Webkul/CartRule/src/` — 促销与优惠券系统
- `packages/Webkul/Core/src/Providers/` — ServiceProvider 与 EventServiceProvider
- `app/Http/` — 应用控制器与中间件
