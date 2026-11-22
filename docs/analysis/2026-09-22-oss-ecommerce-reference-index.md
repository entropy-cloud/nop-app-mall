# 开源电商参考系统总览与扩展启示

> 日期：2026-09-22  
> 类型：research-only（不改变产品行为）  
> 本地源码：`~/sources/`（下载脚本 `~/sources/download-oss-ecommerce.sh`，12/12 成功）  
> 本文件：跨项目综合；单项目细节见同日前缀 `docs/analysis/2026-09-22-oss-ref-*.md`

## 目的

为 nop-app-mall（Nop Platform 应用层）从开源电商系统中提炼**可扩展能力**与**架构模式**，服务两个目标：

1. 近中期：为现有商城补齐缺口（促销引擎、库存预留、多渠道、订单编排等）。
2. 长期：向"下一代通用电商平台"演进时，选择正确的扩展模型与领域能力边界。

本文件不定义需求或实施顺序；需求与排序归 `docs/requirements/`、`docs/backlog/`。

## 参考清单与下载状态

| 项目 | 本地路径 | 技术栈 | 许可 | 约体积 | 深度报告 |
|------|----------|--------|------|--------|----------|
| Medusa | `~/sources/medusa` | TypeScript/Node | MIT（EE 另计） | 373M | [ref-medusa](2026-09-22-oss-ref-medusa.md) |
| Saleor | `~/sources/saleor` | Python/Django | BSD-3 | 96M | [ref-saleor](2026-09-22-oss-ref-saleor.md) |
| Vendure | `~/sources/vendure` | TS/NestJS | GPLv3（插件例外） | 133M | [ref-vendure](2026-09-22-oss-ref-vendure.md) |
| Spree | `~/sources/spree` | Ruby on Rails | BSD-3 | 231M | [ref-spree](2026-09-22-oss-ref-spree.md) |
| Sylius | `~/sources/Sylius` | PHP/Symfony | MIT | 106M | [ref-sylius](2026-09-22-oss-ref-sylius.md) |
| Shopizer | `~/sources/shopizer` | Java/Spring Boot | Apache-2.0 | 97M | [ref-shopizer](2026-09-22-oss-ref-shopizer.md) |
| Broadleaf CE | `~/sources/BroadleafCommerce` | Java/Spring | Fair Use（非真 OSS） | 37M | [ref-broadleafcommerce](2026-09-22-oss-ref-broadleafcommerce.md) |
| nopCommerce | `~/sources/nopCommerce` | C#/.NET | GPL | 130M | [ref-nopcommerce](2026-09-22-oss-ref-nopcommerce.md) |
| Bagisto | `~/sources/bagisto` | PHP/Laravel | MIT | 148M | [ref-bagisto](2026-09-22-oss-ref-bagisto.md) |
| Shopware | `~/sources/shopware` | PHP/Symfony | 开源+商业分层 | 242M | [ref-shopware](2026-09-22-oss-ref-shopware.md) |
| mall (macrozheng) | `~/sources/mall` | Java/Spring Boot | Apache-2.0 | 28M | [ref-mall](2026-09-22-oss-ref-mall.md) |
| Magento 2 | `~/sources/magento2` | PHP | OSL/AFL | 365M | [ref-magento2](2026-09-22-oss-ref-magento2.md) |

选型原则：覆盖 **架构范式**（模块化/插件/无头/单体企业级）、**语言族**（含 Java 同行）、**业务形态**（B2C 商城、多店、多商户 marketplace、企业级目录）、**扩展模型**（workflow/hooks/plugin/rule/action/API-first）。

## 横向对比（扩展相关）

| 能力维度 | 代表 | 模式摘要 |
|----------|------|----------|
| 业务流程可编排 | Medusa Workflows、Shopware Flow Builder、Broadleaf SequenceProcessor | 步骤/活动可插拔、补偿/重试 |
| 促销规则-动作 | Sylius、Spree、Vendure、Shopware Rule Builder、Bagisto CartRule | 条件规则 + 动作 + 可逆/优先级 |
| 订单状态机 | Vendure OrderProcess、Sylius FSM、Spree checkout | 可配置状态/迁移/钩子 |
| 库存预留与分配 | Spree StockReservation、Saleor reservation/allocation、Medusa Reservation、Vendure StockMovement | 软预留 → 下单扣减 → 过期释放；多仓分配策略 |
| 多渠道/多店 | Saleor Channels、Spree Store/Markets、Shopware SalesChannel、nopCommerce multi-store | 渠道作用域定价/可见性/货币 |
| 扩展隔离 | Medusa Module Link、Saleor Apps、Vendure Plugin、Magento plugins、nopCommerce Plugins | 进程内 vs 远程；配置合并 vs 独立部署 |
| API 优先 | Saleor GraphQL、Spree REST、Shopizer REST | headless 与前端解耦 |
| Java 同行实现 | Shopizer、Broadleaf、mall | 分层/工作流/生成器；与 Nop 对照最直接 |

## 对 nop-app-mall 的启示（映射 Nop 机制）

Nop 决策顺序仍为 **Model → Delta → Java**（见 `nop-entropy/docs-for-ai`）。下表仅把参考能力映射到既有机制，**不是 backlog**：

| 扩展能力（从参考归纳） | 可能的 Nop 落点 | 备注 |
|------------------------|-----------------|------|
| 规则-动作促销引擎 | 实体 + `*.xbiz.xml` 规则处理器；AMIS 配置界面 | 优于硬编码各活动类型 |
| 订单/售后可配置 FSM | 状态字典 + xbiz 状态迁移校验/回调 | 对齐现有 order 状态机语义 |
| 库存预留/防超卖 | 库存语义化扩展（roadmap 38）+ 预留实体 | 参考 Spree/Saleor TTL 预留 |
| 多渠道/多店/多租户 | 实体增加 channel/store 作用域；Delta 定制查询 | 单体 monorepo 约束见 vision |
| 事件/订阅（webhooks） | 平台事件 + 外部 API 扩展 | Saleor Apps 模式可作远程扩展参考 |
| 编排长事务/补偿 | 工作流步骤化（BizModel 组合 + 事务边界） | Medusa compensation 思路 |
| 管理端可扩展 UI | AMIS 页面/组件挂载 | 无需引入 React 插件栈 |
| 多商户 marketplace | Seller/Commission/Payout 领域建模 | Bagisto/Spree 模式；重大范围变更需 roadmap 授权 |

## 差距粗判（相对本项目现状）

- 已相对齐备（litemall 血统 + 增强 roadmap）：优惠券/满减/秒杀/拼团等**活动型**促销、基础订单闭环、微信支付、运营工作台。
- 明显弱于头部参考：
  - 通用**规则引擎式**促销（可组合条件/动作/优先级/可逆）；
  - 库存**预留与多仓分配**；
  - **多渠道/多店**作用域；
  - 可配置**订单编排**（非仅硬编码状态）；
  - 对外**应用/集成扩展**模型（Apps/Webhooks/Plugins 一等公民）。
- 不建议盲目复制：Magento EAV+插件复杂度、Broadleaf 许可限制、微服务拆分（与 `project-vision.md` monorepo 非目标冲突，除非未来 human 决策）。

## 方法与边界

- 证据：本地 shallow clone（`--depth 1`）+ 网络公开文档；报告中的"参考路径"均在 `~/sources/` 下可核对。
- 未做：运行时基准、完整依赖图、商业版功能对比。
- 许可注意：Broadleaf CE 为 Fair Use；Vendure 为 GPLv3；nopCommerce 为 GPL——借鉴**设计**而非拷贝代码。
- 与本项目关系：nop-app-mall 是 Nop 应用层，不是框架核心；重大能力扩展应先写 owner doc/plan 再实施。

## 相关文件

- 单项目报告：`docs/analysis/2026-09-22-oss-ref-*.md`
- 本项目基线：`docs/design/feature-inventory.md`、`docs/backlog/enhanced-features-roadmap.md`
- 下载脚本：`/Users/abc/sources/download-oss-ecommerce.sh`
