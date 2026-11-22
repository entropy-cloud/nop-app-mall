# Shopizer 深度分析报告

> 日期：2026-09-22 | 类型：research-only
> 本地路径：`~/sources/shopizer`

## 元信息

| 字段 | 值 |
|------|------|
| 项目名 | Shopizer |
| 语言/Runtime | Java 11 + Spring Boot 2.5.12 |
| 构建系统 | Maven 多模块（父子POM） |
| 架构风格 | Monorepo（Model → Core → Shop三层分层） |
| 核心版本 | 3.2.5 |
| 前端技术 | 无前端框架（纯后端REST API + 参考Angular前端） |
| 数据库 | MySQL 8.0 / PostgreSQL 42 / Oracle 18c + H2（测试） |
| 状态机 | 无内置状态机，订单状态用`OrderStatus`枚举 |
| 多租户 | `MerchantStore`层级模型 + `LINEAGE`字段路径编码 |
| 扩展机制 | Drools规则引擎 + Spring XML配置 + Facade模式 |
| API框架 | Spring MVC REST + Swagger 2（springfox 2.9.2） |
| 开源协议 | Apache 2.0 |
| 规则引擎 | Drools 7.32（决策表+DRL文件） |
| 缓存 | Infinispan 9.4（分布式缓存） |
| 搜索 | Elasticsearch 7.5.2 |
| 映射 | MapStruct 1.3（DTO映射） |
| 认证 | JWT（jjwt 0.8） |
| Maven模块 | 5个（sm-core-model, sm-core-modules, sm-core, sm-shop-model, sm-shop） |
| 服务包数量 | 14个 |
| 仓库包数量 | 12个 |
| 门面包数量 | 14个 |
| API版本 | 3个（v0, v1, v2） |
| 组件层模型 | 15个业务域 |

## 架构总览

Shopizer采用严格的Maven多模块分层架构，顶层`pom.xml`统一管理所有模块的依赖版本。五个模块按依赖顺序排列：`sm-core-model`（领域模型层，无依赖）→ `sm-core-modules`（模块扩展层）→ `sm-core`（核心业务逻辑层，依赖model）→ `sm-shop-model`（门店专用模型层）→ `sm-shop`（Web应用层，依赖所有上层）。这种依赖顺序确保底层模型不被上层修改，符合分层架构原则。父POM管理Java 11、Spring Boot 2.5.12、Drools 7.32、Elasticsearch 7.5.2、Infinispan 9.4、MapStruct 1.3、JWT 0.8、Swagger 2.9.2等所有依赖版本，确保模块间依赖一致性。

模型层（`sm-core-model`）定义了约15个业务域的对象模型：catalog（商品目录）、category（分类）、common（通用/审计/地址）、content（内容）、customer（客户）、order（订单）、payments（支付）、shipping（物流）、shoppingcart（购物车）、system（系统配置）、tax（税务）、user（用户）、merchant（商户）、reference（参考数据/国家/货币/语言）、security（安全/权限）。每个域包含自己的实体类和值对象，通过`SalesManagerEntity`基类提供ID和审计能力。`SalesManagerEntity<Integer, T>`是泛型基类，提供`id`、`auditSection`等通用属性。模型层是纯Java POJO层，不依赖任何框架，确保领域模型可以独立测试和复用。

核心层（`sm-core`）提供业务服务（`services/`，14个服务包）、数据仓库（`repositories/`，12个仓库包）、配置（`configuration/`）和模块扩展（`modules/`，cms/email/integration/order/utils）。服务层按域组织，每个服务包包含Service接口和ServiceImpl实现。配置层包含`CoreApplicationConfiguration`（Spring Boot主配置）、`DroolsBeanFactory`（Drools规则引擎工厂）、`ModulesConfiguration`（模块注册）、`ProcessorsConfiguration`（处理器链）、`ApplicationSearchConfiguration`（搜索配置）、`DataConfiguration`（数据配置）。`CoreApplicationConfiguration`通过`@ImportResource("classpath:/spring/shopizer-core-context.xml")`加载Spring XML配置，实现Bean的外部化配置。核心层是业务逻辑的核心，所有业务操作都通过服务层完成。

应用层（`sm-shop`）是Spring Boot主应用，包含REST控制器（`controller/`）、门面实现（`facade/`，14个门面包）、API版本目录（`api/v0/v1/v2`，每个版本含`store/`和`system/`子目录）、安全配置（`security/`）、初始化逻辑（`init/`）和启动类（`ShopApplication.java`）。门面层（Facade）是Shopizer的核心架构模式——每个业务域都有对应的Facade接口和实现，将服务层调用封装为DTO返回。应用层还包含`store/api/`和`store/controller/`、`store/facade/`、`store/model/`、`store/security/`等子目录，形成完整的Web应用结构。`ShopApplication.java`是Spring Boot的启动类，`@ComponentScan`扫描应用层组件。

Shopizer的模块系统通过`sm-core-modules`独立模块组织，支持按需加载功能模块（cms、email、integration、order、utils）。模块之间通过Maven依赖管理，可以按需引入。`sm-core-modules`的pom.xml管理模块依赖，`ModulesConfiguration`管理模块注册。`ProcessorsConfiguration`管理处理器链。

Shopizer的搜索基础设施通过Elasticsearch实现，`ApplicationSearchConfiguration`管理搜索配置。`DataConfiguration`管理数据库和数据源配置。`CoreApplicationConfiguration`通过`@EnableJpaRepositories`启用JPA仓库，`@EntityScan`配置实体扫描路径，`@EnableTransactionManagement`启用事务管理。

## 核心领域模型

Shopizer的领域模型以`SalesManagerEntity<Integer, T>`为基类（泛型实体基类），提供`id`、`auditSection`等通用能力。核心实体包括：

**MerchantStore**是多租户核心，`@Entity`映射`MERCHANT_STORE`表，通过`LINEAGE`字段实现层级结构，支持parent/child父子关系。每个MerchantStore绑定`Currency`、`Language`（默认语言+多语言列表）、`Country`、`Zone`、`TaxZone`。Store属性包括：`storename`（店名）、`code`（唯一代码，正则校验`^[a-zA-Z0-9_]*$`）、`domainName`（域名路由）、`storeEmailAddress`（邮箱）、`weightunitcode`/`seizeunitcode`（度量单位）、`storeTemplate`/`invoiceTemplate`（模板选择）、`useCache`（缓存开关）、`retailer`（零售商标志）、`inBusinessSince`（营业起始日期）。`lineage`字段实现树形结构的路径编码，通过`@Index(columnList = "LINEAGE")`建立索引。`parent`字段指向父Store的ID，`stores`字段包含所有子Store的集合。`MerchantStoreCriteria`提供基于lineage的查询能力。

**Order**模型是订单聚合根，映射`ORDERS`表。字段包括：`status`（`OrderStatus`枚举）、`customerId`（客户ID）、`datePurchased`（购买日期）、`orderDateFinished`（完成日期）、`currency`、`billing`（`Billing`嵌入对象）、`delivery`（`Delivery`嵌入对象）、`total`（BigDecimal订单总额）、`orderProducts`（`OrderProduct`集合）、`orderStatusHistory`（`OrderStatusHistory`集合）、`orderTotal`（`OrderTotal`集合，包含金额明细）。Order通过`@TableGenerator`使用`SM_SEQUENCER`表生成ID。订单状态枚举`OrderStatus`定义了订单生命周期状态。

**OrderTotal**模型记录订单金额明细，`OrderTotalType`枚举定义金额类型（subtotal、tax、shipping、discount、rebate等），`OrderTotalItem`记录每项明细。`OrderSummary`和`OrderSummaryType`提供订单汇总视图。`RebatesOrderTotalVariation`支持返利计算。`OrderTotalVariation`支持金额变化计算。`OrderTotalSummary`提供汇总视图。`OrderCriteria`和`OrderList`提供分页查询能力。

**产品目录模型**包含：`Product`（商品）、`Category`（分类，树形结构）、`ProductType`（商品类型）、`ProductVariant`（变体）、`ProductOption`/`ProductOptionSet`（选项集）、`ProductPrice`（价格）、`ProductInventory`（库存）。商品支持多渠道定价和库存管理。`ProductPrice`关联渠道和货币，支持渠道级定价。

**MerchantStore**的层级结构是其多租户模型的核心创新。通过`lineage`字段（如"1/2/3/"的路径编码），可以高效查询所有子Store。`parent`字段指向父Store，`stores`字段包含所有子Store的集合。`LINEAGE`索引支持高效的树形查询。

## 扩展机制

Shopizer的扩展机制主要通过三种方式实现：

**Drools规则引擎**：Shopizer将定价规则和配送规则外置到Drools决策表中，实现业务规则与代码的完全分离。`DroolsBeanFactory`负责创建`KieContainer`和`KieSession`，从类路径加载`.drl`规则文件和Excel决策表。规则文件路径通过`config.shipping.rule.priceByDistance`和`config.shipping.rule.shippingModuleDecision`配置。`getKieSession(Resource dt)`方法支持动态加载决策表，实现运行时规则更新。`getDroolsFromExcel(String excelFile)`方法从Excel决策表加载DRL规则。规则引擎应用于：按距离定价（`priceByDistance`）、配送模块决策（`shippingModuleDecision`）。Drools的`KieServices`、`KieFileSystem`、`KieBuilder`、`KieContainer`、`KieSession`构成完整的规则执行链。规则可以按国家、区域、城市等维度定义不同的运费策略。

**Spring XML配置**：`CoreApplicationConfiguration`通过`@ImportResource("classpath:/spring/shopizer-core-context.xml")`加载Spring XML配置，实现Bean的外部化配置。`ModulesConfiguration`管理模块注册，`ProcessorsConfiguration`管理处理器链。模块系统通过`sm-core-modules`独立模块组织，支持按需加载功能模块（cms、email、integration、order、utils）。`DataConfiguration`管理数据库和数据源配置。`ApplicationSearchConfiguration`管理Elasticsearch搜索配置。`CoreApplicationConfiguration`通过`@ComponentScan({"com.salesmanager.core.business"})`扫描核心层组件，`@EnableJpaRepositories`启用JPA仓库，`@EntityScan`配置实体扫描路径，`@EnableTransactionManagement`启用事务管理。

**门面模式（Facade Pattern）**：Facade是Shopizer的核心服务编排层。每个Facade接口定义业务操作契约，`FacadeImpl`实现类注入多个服务完成业务编排。例如`ProductCommonFacadeImpl`、`ProductFacadeImpl`、`ProductFacadeV2Impl`组合ProductService、CategoryService、ProductPriceService等；`OrderFacadeImpl`组合OrderService、PaymentService、ShippingService等；`ProductInventoryFacadeImpl`管理库存操作。Facade层将复杂的业务操作封装为简单的方法调用，实现了服务层的解耦和API层的简化。门面包包括catalog、category、configuration、content、customer、items、manufacturer、order、payment、product、shipping、shoppingCart、tax、user等14个域。

**模块系统**：`sm-core-modules`提供模块扩展能力，`ModulesConfiguration`管理模块注册，`ProcessorsConfiguration`管理处理器链。模块可以按需加载，支持动态扩展。模块系统包括cms（内容管理）、email（邮件发送）、integration（集成）、order（订单扩展）、utils（工具）等功能模块。

## 促销与定价

Shopizer的促销和定价通过Drools规则引擎实现，将规则从代码中完全分离。定价规则通过`priceByDistance`规则文件实现基于地理距离的定价策略，Drools决策表（Excel格式）定义了距离区间与价格/运费的映射关系。配送规则通过`shippingModuleDecision`规则文件实现配送方式选择决策，根据订单属性决定最优配送方式。规则可以动态修改而无需重启应用。订单总计计算通过`OrderTotal`/`OrderTotalItem`/`OrderTotalSummary`模型完成，支持subtotal、tax、shipping、discount、rebate等金额明细。Shopizer的促销系统相对简单，主要通过价格规则和返利机制实现，缺乏Spree/Sylius那样的完整优惠券/促销引擎。

## 订单与状态机

Shopizer的订单系统基于状态枚举而非状态机框架。`OrderStatus`枚举定义订单生命周期状态，包括`ORDERSTATUS`（如NEW、PAYMENT_RECEIVED、SHIPPED、COMPLETED、CANCELLED等）、`ORDERSTATUS_HISTORY`历史记录、`OrderStatusHistory`记录状态变更时间戳和操作者。订单通过`OrderService`完成创建、支付、发货、完成等操作。`OrderFacadeImpl`是订单业务的核心编排者，协调`OrderService`、`PaymentService`、`ShippingService`、`TaxService`等。订单创建时生成`OrderProduct`列表、计算`OrderTotal`、记录`OrderStatusHistory`。支付通过`PaymentType`枚举区分支付方式（信用卡、PayPal、Braintree等），`CreditCard`模型存储支付信息。`OrderCriteria`和`OrderList`提供分页查询能力。

Shopizer缺少Sylius那样的多维度状态机（checkout/payment/shipping三状态），订单状态相对简单，通过状态历史记录追踪变更过程。订单的支付和运输状态没有独立管理，而是通过状态枚举和状态历史来追踪。`OrderStatusHistory`记录每次状态变更的时间戳和操作者。

## 库存与预留

Shopizer的库存系统通过`ProductInventory`模型和`ProductInventoryFacade`管理。`ProductInventory`关联Product，记录库存数量、仓库位置等属性。库存服务（`InventoryService`）提供库存检查、扣减、补充等操作。库存检查在订单创建时触发，确保库存充足。`ProductInventoryFacadeImpl`提供库存的门面操作。库存预留是粗粒度的"创建扣减-取消释放"模式，不支持细粒度的预扣和分配分离。Shopizer缺乏库存移动的审计历史，库存变更记录不如Spree的`StockMovement`丰富。库存预警机制也相对简单。

## 多渠道/多店

Shopizer的多门店架构以`MerchantStore`为核心。`MerchantStore`支持parent/child父子关系，通过`lineage`字段实现层级查询。每个MerchantStore绑定独立的多语言列表、单一默认语言、单一货币、单一国家和区域。Store配置包括`domainName`（用于多域名路由）、`storeTemplate`、`useCache`、`retailer`等。`lineage`字段是Shopizer多租户的核心创新，采用路径编码表示Store在树中的位置，通过`@Index(columnList = "LINEAGE")`建立索引。`MerchantStore`实现`Auditable`接口，通过`AuditSection`记录审计信息。Shopizer的多渠道能力主要体现在"多门店"而非"多渠道"，更接近SaaS多租户模式。

## API 设计风格

Shopizer的API基于Spring MVC REST，采用多版本策略。`api/v0`、`api/v1`、`api/v2`三个版本目录，每个版本包含`store/`和`system/`子目录。版本间通过独立的Controller类实现，支持向后兼容的API演进。所有API操作通过Facade层编排，Controller注入Facade接口完成业务调用。Facade实现将服务层调用封装为DTO返回，实现API层与业务层的解耦。通过MapStruct实现实体到DTO的自动映射，`@Mapper`注解定义映射器接口，MapStruct在编译时生成映射实现代码。`api/exception/`目录提供统一的异常处理机制。`springfox-swagger2`和`springfox-swagger-ui`提供API文档。API风格偏向传统的RPC式设计（每个Facade方法对应一个API端点）。

## 对 nop-app-mall 的可借鉴点

1. **LINEAGE层级路径模式**：Shopizer的`MerchantStore`通过`lineage`字段实现树形结构的层级查询，支持高效的子节点检索和权限继承。nop可以借鉴此模式，在多商户场景中为Store/Shop引入层级路径字段，通过路径前缀查询实现快速子节点检索和权限范围控制，避免递归查询的性能问题。`@Index(columnList = "LINEAGE")`的索引策略特别适合大规模租户场景。

2. **门面模式服务编排**：Shopizer的Facade模式将多个Service调用编排为单个业务操作，Controller只与Facade交互，实现了API层与业务层的完全解耦。nop可以借鉴此模式，为每个业务域（如订单、商品、支付）创建Facade接口，将`CrudBizModel`的多个方法编排为业务语义的操作（如"创建订单并扣减库存并发起支付"），使Controller逻辑更简洁且业务编排可复用。

3. **Drools规则引擎外置定价/配送**：Shopizer将定价规则和配送规则外置到Drools决策表（Excel格式），支持运行时修改规则而无需重启应用。nop可以借鉴此模式，将价格计算规则、运费计算规则、促销规则从代码中分离到规则引擎配置中。但需要注意nop平台本身已有Promotion和Pricing机制，规则引擎可作为补充而非替代。`DroolsBeanFactory.getKieSession(Resource dt)`的动态规则加载机制特别值得参考。

4. **订单总计明细模型**：Shopizer的`OrderTotal`/`OrderTotalItem`/`OrderTotalSummary`模型将订单金额分解为细明明细。nop可以借鉴此模式，在订单模型中引入"金额明细"概念，将折扣、税费、运费、佣金等作为独立明细行记录，使财务对账和审计更清晰。

5. **审计能力基类**：Shopizer的`Auditable`接口和`AuditSection`嵌入对象为每个实体提供统一的审计能力。nop可以借鉴此模式，在实体基类中内置审计字段，通过`@Embedded`或`@MappedSuperclass`实现统一的审计能力。

6. **模块系统**：Shopizer的`sm-core-modules`模块系统支持按需加载功能模块。nop可以借鉴此模式，将功能模块化，通过Maven依赖管理按需引入，实现模块间的解耦和可扩展性。

## 参考路径

- `~/sources/shopizer/sm-core-model/src/main/java/com/salesmanager/core/model/merchant/MerchantStore.java` — 多租户核心模型+LINEAGE层级（427行完整源码）
- `~/sources/shopizer/sm-core-model/src/main/java/com/salesmanager/core/model/order/Order.java` — Order聚合根（409行完整源码）
- `~/sources/shopizer/sm-core-model/src/main/java/com/salesmanager/core/model/order/OrderTotal.java` — 订单总计明细模型
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/configuration/DroolsBeanFactory.java` — Drools规则引擎集成（112行完整源码）
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/configuration/CoreApplicationConfiguration.java` — Spring核心配置
- `~/sources/shopizer/sm-shop/src/main/java/com/salesmanager/shop/store/facade/` — 门面模式服务编排层（14个门面域）
- `~/sources/shopizer/sm-shop/src/main/java/com/salesmanager/shop/store/api/v0/` — REST API版本目录
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/services/` — 业务服务层（14个服务包）
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/repositories/` — 数据仓库层（12个仓库包）
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/modules/` — 模块扩展层
- `~/sources/shopizer/sm-shop/src/main/java/com/salesmanager/shop/store/facade/order/OrderFacadeImpl.java` — 订单门面实现
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/services/order/OrderServiceImpl.java` — 订单服务实现
- `~/sources/shopizer/pom.xml` — 父POM依赖管理（598行完整）
- `~/sources/shopizer/sm-core/src/main/java/com/salesmanager/core/business/constants/Constants.java` — 常量定义
