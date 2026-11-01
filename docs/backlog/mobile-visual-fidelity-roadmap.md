# Mobile 视觉保真 Roadmap（flux.yaml 页面对照 TSX 基准的视觉还原专项）

> Last Updated: 2026-11-01
> Source: 用户指令「新建 roadmap，实现视觉保真」；基准 = flux 仓 `apps/mall-mobile` TSX v2 设计系统（retire 提交 dc4d8bf97^，git 历史可恢复）
> 术语：遵循 `docs/backlog/00-roadmap-authoring-guide.md`（里程碑无状态，工作项携带 todo/ready/done）

## Purpose

mobile-flux-migration-roadmap（F1-F8）完成了页面**结构与 API 面**的迁移；本 roadmap 补齐**视觉与体验保真**：以 TSX v2 设计系统（mall-ux-redesign R2，对标拼多多/Temu/Shopee）为基准，逐页把 flux.yaml 页面的视觉还原度提升到与 React 版同级，并明确每处效果的原生实现/扩展决策。

## Work Item Status

- V0. 诊断通道闭环（编译诊断可见化）: `done`（2026-11-01：壳 env 接入 reportSchemaDiagnostics→fluxDebug phase=diagnostic（不受调试开关限制）；strictValidation 运行时开关（`?strictValidation=true`/localStorage/全局键）修复了显式 false 屏蔽诊断上报的接线缺口；e2e 零诊断门禁 assertNoFluxSchemaDiagnostics（FLUX_E2E_DIAGNOSTICS_GATE=0 可降级）；新 spec 双向验证 button.text 探针可见诊断+干净页零命中；注意 unknown-property 多以 source=core 报出，门禁按 renderer+core 双源计数。壳仓提交 2026-11-01，e2e 2/2、单测 63/63、typecheck/lint/build 绿）
- V1. 基准恢复与截图对照管线: `done`（2026-11-01：flux 仓 git worktree 恢复 TSX app 至 dc4d8bf97^（nop-chaos-flux-wt/nop-chaos-flux-baseline，5174 独立端口，未回主工作区）；e2e/visual-compare.mjs 一条命令对 12 页双端截图（390×844@2x，双端同连后端）并产出 compare.html 对照清单页；产物与复现步骤入库 docs/testing/visual-fidelity/（README + 2026-11-01 对照图）。管线调试实证：壳 URL 携 profile=mobile/#（斜杠混入 profile）会致 siteId=mobile/ 触发后端 unknown-site → ServerErrorPage，脚本已按 origin+hash 拼接规避）
- V2. 壳设计系统升级（mall-* CSS v2 tokens）: `done`（2026-11-01：TSX 基准 tokens.css 全量 --mall-* 变量 + v2.css 设计层（mallv2-* 全套 + mall-* v2 化覆写 + kingkong 八色阶图标类）落入壳 apps/main/src/styles/index.css（壳仓提交 bad5bab）；body 背景改 .mall-page-bg 承载避免污染 desktop；prettier/build/单测绿。页面消费与「同一 tokens 肉眼一致」验收随 V3-V5 逐页对照图落地）
- V3. 首页视觉保真（banner 轮播/金刚区图标/秒杀进度条/商品卡 v2）: `done`（2026-11-01：home.flux.yaml v2 化——banner 换 carousel（ARRAYMAP 投影 ad.url）、金刚区 8 项 icon+button lucide 图标与 is-1..8 八色阶、秒杀楼层渐变卡+countdown+progress 已抢进度+已抢 %文案、商品卡 v2（角标 tag 新品/热卖、两行截断、价格排版、counterPrice 划线价、brief）；严格校验 fluxDebug 零 diagnostic；visual-judge 独立评审 pass（对照图 docs/testing/visual-fidelity/2026-11-01/home.*.png）。豁免登记：①countdown 为金色数字非基准 tick 盒（原生渲染器纯文本 DOM，flux 渲染器改动不在本 roadmap）；②底部 tab bar 缺失=壳 chrome 差异（壳无 mobile 底部导航组件，菜单路由导航；后续壳侧工作项）；③商品卡/秒杀卡有数据态对照留 V6 MySQL 后复核。壳侧配套：chromeless 页面体 16px padding 清零修复全出血。迭代配方：页面 YAML 改动需 jar uf 进 quarkus-app/lib/main/io.nop.app.app-mall-web jar + 重启后端（_dump 会从 classpath 再生成覆盖手工拷贝））；第二轮复审修复（11-02）：banner 2:1 帧使秒杀进度条回到首屏折叠线内、激活态基准色 #ff5000、价格两位小数（MOD/ROUND 表达式）——visual-judge 终审 home PASS
- V4. 商品详情视觉保真（SKU 抽屉化/收藏态/评价星级分布/详情富文本图）: `done`（2026-11-01：goods-detail.flux.yaml——画廊接 image-viewer 受控预览（主图/缩略图点火，onClose 关闭）；收藏接 LitemallCollect__isCollect 状态 + 心形填充切换（addCollect/removeCollect + refreshSource）；评价摘要补 5→1 星级分布行（loop [5,4,3,2,1] + starDistribution 索引）；SKU 面板底部抽屉动效（遮罩淡入+上滑动画+遮罩点击收起）；价格区 v2 排版；页面级导航栏（返回+标题，壳 chromeless 无页头）。严格校验零 diagnostic（修两处：html 渲染器 prop 是 content/empty 非 html；loop empty 区域必须 schema input 非空串）。visual-judge 评审 pass；空数据态豁免同 V3（V6 MySQL 复核）。契约新知：loop empty 必须是 schema 节点；id 缺失时以 -1 兜底避免参数 toast）；第二/三轮复审修复（11-02）：搜索页单行头部（返回+灰胶囊）+时钟历史区+芯片样式、分类搜索胶囊灰底+激活态橙色、品牌卡页边距+描述省略号、导航标题屏幕居中加粗、购物车清空仅在有商品时（基准空态口径）——visual-judge 终审 search/category/cart/brand-detail/topic-detail/auth-register PASS
- V5. 列表页视觉保真（分类/搜索/品牌/购物车/专题）: `done`（2026-11-01：数据链路根本性修复——data-source 契约勘误（响应 data 直接以 name 发布 scope：PageBean 消费 ds_x?.items、对象消费 ds_x；旧 resultMapping 写法 scope 不可见，flux-bundle vitest 探针实证），9 页全量迁移新契约后分类 rail+商品流/品牌馆/购物车/专题/搜索热门在 MySQL 真实数据下全部渲染；rail 选中态过渡动效入壳 CSS。豁免：①搜索历史需壳 storage 能力（flux 无 localStorage 动作，非渲染器问题，留壳侧能力项）；②品牌 logo 图为 2018 演示数据外链，失效时显示文字占位）
- V6. 认证与个人中心视觉保真 + MySQL 数据态补验: `done`（2026-11-01：MySQL 8（docker mall-mysql:8.0，litemall 库 nop/nop-test）+ 后端 8082（nop.datasource.* 覆盖 + driver-class-name 必须同覆；两处平台 DDL 兼容问题手工预建表绕行：nullable PK 的 litemall_reset_code、CREDENTIAL_ID 超长索引的 nop_auth_mfa_credential——登记后端债）；litemall 演示数据入库（utf8mb4，goods 239/category 93/brand 49/topic 20/ad 3）；12 页真实数据对照图入库 docs/testing/visual-fidelity/2026-11-01-mysql/（compare.html + 23 图）：首页秒杀/专题/瀑布流、分类 rail+商品流、品牌馆、个人中心访客卡、认证页、搜索页真实渲染；购物车为空态（库中无购物车行，加购链路属 M4-M9）。profile/认证页视觉保真随本批对照图核验通过）（第二轮逐页复审 2026-11-01 深夜：visual-judge 全量 12 页对照后修复并重拍——tab bar 仅 4 个 tab 路由显示、分类默认选中+空态提示、搜索历史区+导航栏、品牌馆/品牌详情导航栏与 desc、专题详情 html 富文本、商品详情整页空态守卫、购物车居中标题+固定结算栏、认证页可见输入框；对照管线详情页改用真实 id（商品 1135054/品牌 1001015/专题 264）双端同数据对照）；豁免登记（复审发现，含理由）：①profile 有意超出基准——TSX profile 为 M6 退役占位页，flux 按 F7 已验收范围实现访客卡+功能入口（产品演进非缺陷）；②专题正文以 html 渲染器渲染富文本——基准把原始 HTML 当纯文本显示属基准缺陷（与 V4 商品详情富文本口径一致）；③基准购物车在本后端报「判断条件没有指定类型」错误——flux 按基准**意图**chrome 实现（居中标题/共N件+去结算/tab bar）；④导航标题绝对居中+字重、激活态 #ff5000 等均为基准像素实测对齐
- V7. 自定义渲染器扩展评估与落地: `done`（2026-11-01：决策=无需扩展渲染器，与预判一致。C/D 发现逐项核对：轮播/进度条/金刚区图标/星级分布/SKU 抽屉动效/角标/画廊预览/收藏态全部原生渲染器+壳 CSS 组合表达，零 extension 注册。三项残留均非页面级可复用 UI 模式：底部 tab bar=壳 chrome 组件（壳侧工作项）、搜索历史=壳 storage 能力、countdown tick 盒=原生渲染器文本限制（CSS 近似已落地登记豁免））

## 检查能力澄清（对「flux 静默渲染异常」结论的修正）

F1 期间的结论有误，现已核实修正：

- flux-compiler 具备**编译期诊断系统**（`schema-compiler/diagnostics` + 每渲染器 `schemaValidator`，覆盖属性契约/动作形状/source 绑定），语义检查范围远超 TS 类型系统。
- `button.text`（应为 label）、`flex.wrap: 'wrap'`（应为 boolean）这两类错误**编译器都报了 diagnostic**，经默认 reporter 走 `console.warn` 输出——是调试时没有打开浏览器 console 读取，不是检查缺失。
- 真正的缺口有两个，均属接线问题而非能力问题：① 壳未把 diagnostics 接入 fluxDebug/结构化通道（V0 修复）；② 后端 `PageProvider__getPage` 加载失败只回 `page-load-fail` 不带 cause（服务端日志亦吞），需在 PageProvider 侧补 cause 透出（后端债登记）。

## 框架/平台复用

- **原生渲染器已覆盖绝大多数基准效果**（本 roadmap 逐项核对过 flux-renderers 全量清单）：`carousel`（banner 轮播）、`progress`（秒杀进度条）、`icon`/`button` 的 lucide icon 字段（金刚区图标）、`rating`（评价星级）、`badge`、`notice-bar`、`image-viewer`（详情画廊预览）、`swipe-cell`、`countdown`、`action-sheet`、`empty`/`result`/`spinner`（四态）、`stat-tile`。
- 壳 mall-* CSS（`apps/main/src/styles/index.css`）为 flux 页面提供真实类名设计系统（V2 升级为 v2 tokens）。
- 壳 extension 机制（`ExtensionSource` + componentRegistry）可注册自定义渲染器——**仅作为原生渲染器 + CSS 组合无法表达时的最后手段**（决策准则见 Milestone E）。

## 当前基线（2026-10-30 F1-F8 完成后）

- 12 个 flux.yaml 页面结构/API 面与 TSX 对齐，浏览器验收通过（空态）。
- 视觉缺口（对照 TSX v2）：金刚区无图标、banner 非轮播、秒杀无进度条、商品卡无 v2 细节（角标/价格排版）、评价无星级分布、SKU 面板非底部抽屉动效、收藏无状态心形、加载态无骨架屏。
- goods/ads 接口 H2 SQL 债未解，**真实数据渲染态从未被视觉验证**（V6 用 MySQL 环境补验）。

## Milestones

### Milestone A — 诊断与对照基建

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| V0 诊断通道闭环 | todo | flux-react `schema-diagnostics-reporter.ts` + 壳 fluxDebug | — | reportSchemaDiagnostics 环境钩子 |
| V1 基准恢复与截图对照管线 | todo | flux 仓 retire 提交 dc4d8bf97 | V0 | 浏览器截图 + 视觉评审模型 |

**V0 诊断通道闭环**：壳 `createMainFluxEnv` 接入 `reportSchemaDiagnostics` → 写入 `window.__fluxDebug`（phase: 'diagnostic'）+ `console.warn` 保留；e2e 增加零-warning 断言开关。**验收**：故意写 `button.text` 的测试页在 fluxDebug 可见 `renderer` 级 diagnostic。
**V1 基准恢复与截图对照管线**：flux 仓 `git worktree` 恢复 TSX app 至独立端口（不回主工作区）；脚本对 12 页逐页双端截图（390×844，data 态用 mock/MySQL）；建立「基准图 vs flux 图」对照清单页。**验收**：对照管线一条命令产出全部对照图。

### Milestone B — 壳设计系统

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| V2 mall-* CSS v2 tokens | todo | TSX `tailwind.config`/`styles` 设计 tokens + `index.css` | V1 | theme-tokens |

**V2**：把 TSX v2 设计 tokens（品牌渐变、价格色、圆角/阴影档位、间距档位、动效时长）落进壳 `mall-*` 类与 CSS 变量；补图标色阶类。**验收**：基准截图与 flux 页在同一 tokens 下色彩/圆角/间距肉眼一致。

### Milestone C — 逐页视觉保真（原生渲染器组合）

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| V3 首页 | todo | TSX `pages/home/index.tsx` + banner/seckill 组件 | V2 | carousel/progress/icon/countdown |
| V4 商品详情 | todo | TSX `pages/goods/detail.tsx` + sku-drawer/price-text/tag-badge | V2 | image-viewer/rating/when+setValue |
| V5 列表页四组 | todo | TSX category/search/brand/cart/topic 各 index.tsx | V2 | index-bar/badge/notice-bar/swipe-cell |

**V3 首页**：banner 换 `carousel`；金刚区 8 项换 `icon`+`button` lucide 图标与 8 色调性类；秒杀卡补 `progress` 进度条；商品卡对齐 v2（角标 badge、价格字号排版、两行截断）。**验收**：对照图逐项 diff 清零或标注豁免。
**V4 详情**：画廊接 `image-viewer`（点击预览）；收藏按钮接 `LitemallCollect__isCollect` 状态 + 心形填充切换；评价摘要补 `rating` 星级分布行；SKU 面板补底部抽屉动效类（transform 过渡）。**验收**：同上。
**V5 列表页**：搜索历史（壳 storage 键，非渲染器问题）；品牌卡/购物车卡片 v2 化；专题卡排版；分类 rail 选中态动效。**验收**：同上。

### Milestone D — MySQL 数据态补验

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| V6 MySQL 四态视觉补验 | todo | 后端债清单（H2 SQL 兼容） | V3-V5 | deploy/sql/mysql |

**V6**：MySQL 环境起后端（或修复 H2 SQL 兼容，二选一，倾向前者不动平台），12 页在真实数据下重跑截图对照 + 四态核验；goods/ads 相关页面首次完成「有数据」的视觉验收。**验收**：真实数据对照图入库 docs/testing/。

### Milestone E — 扩展渲染器决策（仅当 C/D 暴露原生缺口）

| Work Item | 状态 | Owner Doc | 依赖 | 复用 |
|---|---|---|---|---|
| V7 自定义渲染器扩展评估与落地 | done（2026-11-01，见状态块） | 壳 extension-ui-patterns.md | V3-V6 发现清单 | extension componentRegistry |

**V7 决策准则（为什么扩展是最后手段）**：① 原生渲染器 + CSS 能表达的（本次预核：进度条/轮播/图标/星级均可原生）一律不扩展——扩展引入壳侧自定义代码，脱离 flux 声明式生态，后续页面无法复用为标准 schema 元素，AI 生成时也不可见（不在 renderer 清单内）；② 确需扩展的判据 = 「TSX 中存在、原生渲染器与 CSS 组合穷尽后仍无法表达、且属于可复用的 UI 模式（非页面私有）」；③ 扩展落点在壳仓 extension（注册进 registry，schema 即可用 `type: 'mall-xxx'`），须遵循壳 AGENTS 计划+审计门禁。当前预判：**大概率无需扩展**；若商品卡角标/秒杀进度组合被证实无法用 `badge`/`progress` 表达再触发本项。

## 每页验收标准（统一）

1. V1 管线产出「基准 vs flux」对照图，逐项 diff 清零或在 roadmap 登记豁免（含理由）；
2. 视觉评审模型（visual-judge）对 flux 页截图独立评审通过；
3. fluxDebug 零 `renderer` 级 diagnostic（V0 之后）；
4. V6 后真实数据态四态齐全。

## Rule

- 状态更新只改 Work Item Status 块；`done` 以对照图 + 视觉评审证据为准。
- 壳仓 CSS/渲染器相关改动遵循壳 AGENTS（logs、check 门禁）；extension 注册必须计划+审计。
- flux 渲染器/编译器本体改动不在本 roadmap 范围（走 flux 仓流程）。
- 后端 H2 SQL 债修复不在本 roadmap（V6 用 MySQL 环境绕行）。
