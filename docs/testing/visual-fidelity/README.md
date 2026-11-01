# Mobile 视觉对照管线（mobile-visual-fidelity V1）

> Established: 2026-11-01
> Owner: `docs/backlog/mobile-visual-fidelity-roadmap.md`（V1 基准恢复与截图对照管线）
> 一条命令：`cd e2e && node visual-compare.mjs`

## 组成

- **基准（TSX v2 设计系统）**：flux 仓 `apps/mall-mobile` 于 retire 提交 `dc4d8bf97^`（= `db132342e`）以 `git worktree` 恢复：
  `cd /Users/abc/app/nop-chaos-flux-wt/.bare && git worktree add ../nop-chaos-flux-baseline dc4d8bf97^ --detach && cd ../nop-chaos-flux-baseline && pnpm install`
  启动（直连后端）：`MALL_BACKEND_ORIGIN=http://localhost:8081 pnpm --filter @nop-chaos/mall-mobile exec vite --port 5174 --strictPort`
- **flux 壳（nop-chaos-next dev）**：`cd /Users/abc/app/nop-chaos-next && MALL_BACKEND_ORIGIN=http://localhost:8081 VITE_FLUX_DEBUG=true pnpm --filter @nop-chaos/main exec vite --port 4199 --strictPort`
- **后端（H2，8081，从 mall 仓库根启动）**：`java -Dfile.encoding=UTF8 -Dquarkus.profile=dev -Dquarkus.http.port=8081 -Dnop.datasource.jdbc-url=jdbc:h2:mem:dev8081 -Dnop.orm.init-database-schema=true -Dnop.orm.init-database-data=true -jar app-mall-app/target/quarkus-app/quarkus-run.jar`

## 运行

```bash
cd e2e && node visual-compare.mjs          # 全部 12 页
PAGES=home,search node visual-compare.mjs  # 指定页
WAIT_MS=4500 OUT_DIR=... RUN_ID=...        # 可选覆盖
```

登录用 `nop/123`（`E2E_USER`/`E2E_PASSWORD` 可覆盖），flux 侧先走 `#/auth/login`（系统页路由，避开匿名直达业务路由的注册竞态）。

## 产物

`docs/testing/visual-fidelity/<RUN_ID>/`：每页 `<page>.baseline.png` + `<page>.flux.png`（390×844@2x）+ `compare.html` side-by-side 对照清单页。

## 已知口径

- 基准与 flux 侧同连 8081 后端 → 同一数据态（H2 下 goods/ads 类接口空态 = 已记录 H2 SQL 债）；V6 用 MySQL 环境重跑取得真实数据态。
- checkout 页 TSX 无对应页（F7 占位），baseline 列 N/A。
- 页面验收（roadmap 统一标准）以本管线对照图 + visual-judge 独立评审 + 零 diagnostic 门禁（V0）为准。
