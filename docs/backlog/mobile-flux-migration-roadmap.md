# Mobile 页面全量迁移 Roadmap（通用壳 + flux.yaml）

> Last Updated: 2026-10-30
> Source: 用户指令「实现所有 mobile 页面的迁移」；架构决策 `docs/architecture/mobile-shell-flux-json.md`
> 术语：遵循 `docs/backlog/00-roadmap-authoring-guide.md`（roadmap → milestone → work item；里程碑无状态，工作项携带 todo/ready/done）

## Purpose

定义 mall mobile 端从「TSX 自建 app（已退役形态）」到「nop-chaos-next 通用壳 + flux.yaml 页面」的全量页面迁移路线。所有 mobile 页面以 `flux.yaml` 直接生成（view.xml 仅 web CRUD 使用），经 PageProvider 加载、壳内 flux 渲染器渲染，前端零业务打包。

## Work Item Status

- F1. 渲染契约基线与首页点亮: `done`（2026-10-30：渲染回归根因=宿主旧 bundle+echarts optional-peer 缺依赖+菜单指向残留页，非渲染器缺陷；契约速查沉淀于壳仓 docs/references/mobile-flux-page-contracts.md；首页品牌头部/金刚区/秒杀 countdown/专题/瀑布流浏览器验收通过，goods/ads 空态为已记录 H2 SQL 债）
- F2. 商品详情页: `done`（2026-10-30：goods-detail.flux.yaml 画廊/价格促销区/SKU 面板（when+setValue 选中态）/评价摘要/加购收藏动作浏览器验收；goods 明细接口空态为已记录 H2 SQL 债；filter 需 `{$type:eq,name,value}` 对象形态——`eq:[k,v]` 数组简写在本后端版本报 op-is-null）
- F3. 分类 + 搜索: `done`（2026-10-30：category.flux.yaml（一级 rail + 商品流，选中态经 setValue+refreshSource）、search.flux.yaml（input-text + 热门词 + 结果区 when:searched + initFetch:false 按需搜索）浏览器验收；goods 类接口空态为已记录 H2 SQL 债；输入节点类型是 `input-text` 不是 `input`）
- F4. 品牌（列表/详情）+ 专题详情: `done`（2026-10-30：brand-list/brand-detail/topic-detail 三页浏览器验收；frontDetail 需数值 id；数据空态为空库/H2 债）
- F5. 购物车: `done`（2026-10-30：cart.flux.yaml 列表/数量步进/swipe-cell 删除/清空确认/结算占位入口浏览器验收；Cart findPage 参数为 query+offset/limit（非 page/pageSize）；数据空态为空库）
- F6. 认证闭环（登录/注册/找回 + 半游客拦截）: `done`（2026-10-30：壳登录页 footerLinks + noAuth 菜单路由 + 匿名 sitemap/PageProvider 放行（app-auth.beans.xml 覆盖）；注册真实闭环 live 验证；forgot 页两步动作；401 拦截为壳内建。计划 docs/plans/2026-10-30-f6-auth-flux-plan.md 经独立审计 PASS-with-minors）
- F7. 个人中心占位 + checkout 占位: `done`（2026-10-30：profile.flux.yaml（getLoginUserInfo 用户卡+功能入口灰置，noAuth 匿名渲染访客卡）、checkout.flux.yaml（M4 上线提示）；tab/入口无死链）
- F8. TSX app 退役与文档收口: `done`（2026-10-30：flux 仓 apps/mall-mobile 已删除（retire 提交 dc4d8bf97，历史保留）；missions/mall-mobile.json、codebase-map、mobile-frontend-roadmap 三处状态对齐；前端协议集成套件退役前 9/9 最终绿，契约回归由后端 33 端点集成测试继续锁定；closure 审计 NEEDS-FIX(B1 文档收口) 修复后转 APPROVED）

## 框架/平台复用

- 壳：nop-chaos-next `apps/main`（profile=mobile → chromeless + siteId=mobile；authStore/tokenManager/401 刷新内建；登录页 loginUi 可配置）
- 渲染：`@nop-chaos/flux` bundle（已含 registerMobileRenderers：pull-refresh/infinite-scroll/swipe-cell/countdown/floating-panel/image-viewer 等）
- 样式：壳缺省 mall 品牌（classic/light 商城红 + `mall-*` 页面类，见 next 仓 `apps/main/src/styles/index.css`）
- 数据：全部走 REST RPC `/r/<Biz>__<method>`（请求下沉 data-source；信封 `{status,msg,data}`；filter `{eq:[...]}`）
- 页面服务：PageProvider__getPage（schemaPath 须带 `.flux.yaml` 后缀）；页面文件放 `app-mall-web/src/main/resources/_vfs/app/mall/mobile/`
- 菜单：`app.action-auth.xml` `<site id="mobile">`（component=FLUX + `<meta>` schemaPath + noAuth 按需）

## 当前基线（live 验证 2026-10-29）

- 端到端回路已通：`/mobile/`（或 dev `?profile=mobile`）→ 登录（真实 JWT，LoginApi）→ sitemap(mobile) → PageProvider 加载 `home.flux.yaml` → flux 渲染。dev 工作流：next 仓 `MALL_BACKEND_ORIGIN=http://localhost:8081 vite --port 4199` 直连后端热更新迭代。
- 首页（home.flux.yaml）品牌头部/搜索胶囊/区块标题已渲染；**残留**：① 新 flux bundle 对「嵌套 flex+className / loop / button+text+className」节点组合存在渲染回归（部分节点不渲染，二分证据见 next 仓 `docs/logs/2026/10-29.md`）；② 商品接口在 H2 下 SQL 语法错误（生产 MySQL 无此问题）。
- TSX 对照实现（flux 仓 `apps/mall-mobile`）保留：其页面结构/API 调用面/交互细节是迁移的内容基准。
- 后端 API 全部就绪（M1-M3 消费面，33 端点有集成测试锁定契约）。

## Milestones

### Milestone F — 全量页面 flux.yaml 迁移

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| F1 渲染契约基线与首页点亮 | todo | 壳 `docs/references/quick-reference.md` + m5-showcase-app.json | — | mall-* CSS / mobile 渲染器 |
| F2 商品详情页 | todo | 基准分析 §2.3 | F1 | image-viewer/floating-panel |
| F3 分类 + 搜索 | todo | 基准分析 §2.5 | F1 | infinite-scroll/index-bar |
| F4 品牌 + 专题 | todo | 基准分析 §2.5 | F1 | — |
| F5 购物车 | todo | 基准分析 §2.4 | F1, F6 | swipe-cell/countdown |
| F6 认证闭环 | todo | 壳 authStore 合同 + `docs/design/user-and-address.md` | F1 | 壳 loginUi/systemPages |
| F7 占位页（个人中心/checkout） | todo | — | F1 | — |
| F8 TSX 退役与收口 | todo | 本 roadmap | F1-F7 全部 done | — |

> 状态以顶部 Work Item Status 块为准（F1-F8 全 done，2026-10-30 closure 审计 APPROVED）；本表状态列为规划期静态信息。

## Work Item Details

- **F1 渲染契约基线与首页点亮**：在 next dev（4199，直连 8081）用 playground 二分确定 flux.yaml 节点契约速查表（button 文案字段、flex wrap、loop `$slot.item` 作用域、image 字段、data-source 静默错误语义），沉淀为壳仓 `docs/references/mobile-flux-page-contracts.md`；据此修正 `home.flux.yaml` 使品牌头部/金刚区/秒杀楼层（countdown）/瀑布流完整渲染；ads/goods 数据以 H2 可用接口验证，SQL 不兼容项记录后端债。
- **F2 商品详情页**：`goods-detail.flux.yaml`（routePath `/goods-detail?id=`）——沉浸画廊（image-viewer）、价格区+促销标签、SKU 选择（floating-panel + 规格数据源，选中态经 scope）、评价摘要、加购/立即购买动作（LoginApi 拦截由壳承担）；对照 TSX 版行为。
- **F3 分类 + 搜索**：`category.flux.yaml`（一级 rail + 二级 + 商品流）、`search.flux.yaml`（关键词输入 + 热门词 + 结果 infinite-scroll 分页 + 本地历史由壳 storage 承担或降级无历史）。
- **F4 品牌 + 专题**：`brand-list.flux.yaml`、`brand-detail.flux.yaml`（品牌信息 + 品牌商品流）、`topic-detail.flux.yaml`。
- **F5 购物车**：`cart.flux.yaml`——列表（findPage）、勾选/全选、数量步进、左滑删除（swipe-cell）、清空确认、合计与结算入口（checkout 占位提示）；角标联动若壳无全局角标机制则降级为页内展示。
- **F6 认证闭环**：壳登录页对接 mall LoginApi（核实壳 authStore 的登录端点配置指向 `/r/LoginApi__login`，token 持久化 + 401 刷新已内建）；注册/忘记密码优先配置壳 systemPages/loginUi 扩展点，壳能力不足时以 flux.yaml 页面 + ajax 动作实现；半游客拦截（未登录访问受保护动作 → 登录页带 returnTo）。
- **F7 占位页**：`profile.flux.yaml`（用户卡占位 + 功能入口灰置）、`checkout.flux.yaml`（「M4 上线」提示页）——保证 tab/入口无死链。
- **F8 退役与收口**：删除 flux 仓 `apps/mall-mobile`（保留其 git 历史）；`missions/mall-mobile.json` 与 codebase-map/mobile 两份 roadmap 状态对齐；API 集成测试保留（契约回归）；closure audit。

## 每页验收标准（统一）

1. `?profile=mobile` 下经菜单路由可达并完整渲染（对照基准分析 §2 对应小节的模式清单）；
2. 数据四态（loading/empty/error/data）可见；
3. API 调用面与 TSX 对照实现一致（抓包或集成测试断言）；
4. dev 热更新迭代 + 提交前 dist 重打进 `app-mall-mobile-web`。

## 横切关注点

- 渲染回归/契约缺口在 F1 统一解决后各页不再重复踩；新缺口按「先在壳/flux 侧修缺省，再回页面」处理（flux 侧改动走其仓流程）。
- 页面文件 ≤ 壳仓治理行数约束不适用（JSON/YAML 数据文件），但单页 schema 过大时拆分 data-source/组件复用。
- H2 SQL 兼容问题属后端债：遇接口 500 记录到后端债清单，不阻塞页面结构迁移（以 mock/降级态验证渲染）。
- 壳仓（nop-chaos-next）改动仅限：缺省样式/页面类扩充、auth 对接配置；遵循其 AGENTS（logs、check 门禁）。

## Rule

- 状态更新只改 Work Item Status 块；`done` 以逐页浏览器验收 + API 面一致性证据为准。
- 每个工作项实施前按 planning 触发判断是否立执行计划（单页迁移通常页面文件+菜单+验收，可走轻量路径；涉及壳/flux 仓源码改动必须计划+审计）。
- M4-M9 功能扩展在本迁移完成后按 `mobile-frontend-roadmap.md` 继续，实现形态一律 flux.yaml。
