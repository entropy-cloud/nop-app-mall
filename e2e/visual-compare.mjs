/**
 * V1 视觉对照管线（mobile-visual-fidelity roadmap）：
 * 对 12 个 mobile 页面逐页双端截图（390×844）——TSX 基准（flux 仓 baseline worktree，5174）
 * vs flux 壳（nop-chaos-next dev，4199 ?profile=mobile），并产出 side-by-side 对照清单页。
 *
 * 用法（先起后端 8081 + 两个 vite + baseline worktree，见 docs/logs）：
 *   node visual-compare.mjs                       # 截图全部页面并生成对照页
 *   BASELINE_URL=... FLUX_URL=... node visual-compare.mjs
 *   PAGES=home,search node visual-compare.mjs     # 只截部分页
 *
 * 产物：docs/testing/visual-fidelity/<runId>/{<page>.baseline.png,<page>.flux.png,compare.html}
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const BASELINE_URL = process.env.BASELINE_URL ?? 'http://localhost:5174';
const FLUX_URL = process.env.FLUX_URL ?? 'http://localhost:4199';
const VIEWPORT = { width: 390, height: 844 };
const USER = process.env.E2E_USER ?? 'nop';
const PASSWORD = process.env.E2E_PASSWORD ?? '123';
const RUN_ID = process.env.RUN_ID ?? new Date().toISOString().slice(0, 10);
const OUT_DIR =
  process.env.OUT_DIR ?? join(REPO_ROOT, 'docs/testing/visual-fidelity', RUN_ID);

// 12 个 flux.yaml 页面 ↔ TSX 基准路由（checkout 在 TSX 无对应页，baseline=N/A）
const PAGES = [
  { id: 'home', baseline: '#/tab/home', flux: '#/home' },
  { id: 'goods-detail', baseline: '#/page/goods-detail?id=1135054', flux: '#/goods-detail?id=1135054' },
  { id: 'category', baseline: '#/tab/category', flux: '#/category' },
  { id: 'search', baseline: '#/page/search', flux: '#/search' },
  { id: 'brand-list', baseline: '#/page/brand-list', flux: '#/brand-list' },
  { id: 'brand-detail', baseline: '#/page/brand-detail?id=1001015', flux: '#/brand-detail?id=1001015' },
  { id: 'topic-detail', baseline: '#/page/topic-detail?id=264', flux: '#/topic-detail?id=264' },
  { id: 'auth-register', baseline: '#/auth/register', flux: '#/auth/register' },
  { id: 'auth-forgot', baseline: '#/auth/forgot', flux: '#/auth/forgot' },
  { id: 'cart', baseline: '#/tab/cart', flux: '#/cart' },
  { id: 'checkout', baseline: null, flux: '#/checkout' },
  { id: 'profile', baseline: '#/tab/profile', flux: '#/profile' },
];

const WAIT_MS = Number(process.env.WAIT_MS ?? 3500);

async function loginFlux(page) {
  // 直接走登录路由（系统页路由不依赖菜单加载时序；匿名直达业务路由存在注册竞态）
  await page.goto(`${FLUX_URL}/?profile=mobile#/auth/login`);
  await page.waitForSelector('input[type="password"]', { timeout: 20_000 });
  await page.getByLabel('用户名').fill(USER);
  await page.getByLabel('密码').fill(PASSWORD);
  await page.getByRole('button', { name: /登录|Login/ }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
}

async function loginBaseline(page) {
  await page.goto(`${BASELINE_URL}/#/auth/login`);
  await page.waitForLoadState('networkidle');
  if ((await page.locator('input[type="password"]').count()) === 0) return;
  await page.getByLabel('用户名').fill(USER);
  await page.getByLabel('密码').fill(PASSWORD);
  await page.getByRole('button', { name: /登录|登 录/ }).click();
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
}

async function shoot(browser, { origin, route, login, file, label }) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
  const page = await context.newPage();
  try {
    await login(page);
    await page.goto(route.startsWith('http') || route.startsWith('#') ? `${origin}${route}` : `${origin}/${route}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(WAIT_MS);
    // vite dev 冷启动首访可能 500（依赖预构建瞬态），命中错误页则重载一次
    if ((await page.getByText('模块渲染失败').count()) > 0 || page.url().includes('login')) {
      await page.reload();
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(WAIT_MS);
    }
    if (process.env.PIPELINE_DEBUG === '1') {
      const dbg = await page.evaluate(() => ({
        frontDetail: (window.__fluxDebug ?? []).filter((e) => e.phase === 'request' && (e.url ?? '').includes('frontDetail')).map((e) => JSON.stringify(e.data)),
        head: document.body.innerText.slice(0, 80),
      }));
      console.log(`[debug] ${label} frontDetail=${dbg.frontDetail.join('|')} head=${JSON.stringify(dbg.head)}`);
    }
    await page.screenshot({ path: file, fullPage: false });
    console.log(`[ok] ${label} -> ${file}`);
  } catch (error) {
    console.error(`[fail] ${label}: ${error.message}`);
    try {
      await page.screenshot({ path: file.replace(/\.png$/, '.error.png') });
    } catch {
      /* 截图失败则跳过 */
    }
  } finally {
    await context.close();
  }
}

const selected = process.env.PAGES
  ? PAGES.filter((p) => process.env.PAGES.split(',').includes(p.id))
  : PAGES;

mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch();

for (const page of selected) {
  if (page.baseline) {
    await shoot(browser, {
      origin: BASELINE_URL,
      route: page.baseline,
      login: loginBaseline,
      file: join(OUT_DIR, `${page.id}.baseline.png`),
      label: `baseline:${page.id}`,
    });
  }
  await shoot(browser, {
    origin: `${FLUX_URL}/?profile=mobile`,
    route: page.flux,
    login: loginFlux,
    file: join(OUT_DIR, `${page.id}.flux.png`),
    label: `flux:${page.id}`,
  });
}

await browser.close();

const rows = selected
  .map((page) => {
    const baseImg = page.baseline ? `${page.id}.baseline.png` : null;
    return `<tr>
  <td>${page.id}</td>
  <td>${baseImg ? `<img src="${baseImg}" loading="lazy">` : '<em>N/A（TSX 无对应页）</em>'}</td>
  <td><img src="${page.id}.flux.png" loading="lazy"></td>
  <td class="note" data-page="${page.id}"></td>
</tr>`;
  })
  .join('\n');

writeFileSync(
  join(OUT_DIR, 'compare.html'),
  `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>基准 vs flux 视觉对照 ${RUN_ID}</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 16px; background: #f5f5f5; }
  table { border-collapse: collapse; width: 100%; background: #fff; }
  th, td { border: 1px solid #ddd; padding: 8px; vertical-align: top; }
  img { width: 195px; border: 1px solid #ccc; }
  .note { min-width: 220px; font-size: 13px; }
</style>
</head>
<body>
<h1>基准（TSX 5174）vs flux 壳（4199 mobile）视觉对照 — ${RUN_ID}</h1>
<p>逐项 diff 清零或在 roadmap 登记豁免（含理由）；评审结论写入每行「备注」并回写 roadmap。</p>
<table>
<tr><th>页面</th><th>基准（390×844@2x）</th><th>flux（390×844@2x）</th><th>备注 / diff / 豁免</th></tr>
${rows}
</table>
</body>
</html>
`,
);
console.log(`[done] 对照清单页: ${join(OUT_DIR, 'compare.html')}`);
