# F6 认证闭环实施计划（壳 loginUi footerLinks + mall 注册/找回 flux 页）

> Status: completed（实施+浏览器验收完成 2026-10-30）（独立审计 PASS-with-minors，5 条 minor 已并入：runtime.ts ShellLoginUiRuntimeConfig 类型+两处拷贝+测试；登出态可达性必测；四态+dist 重打包验收；文案决策日志留痕；returnTo 动线核验）
> Roadmap: docs/backlog/mobile-flux-migration-roadmap.md F6
> Skill: none（壳仓既有 AGENTS/契约文档 + 壳仓 contracts 参考）

## 1. 背景与目标

mall mobile 认证闭环：壳登录页已对接 mall LoginApi（真实 JWT，live 验证过）。缺：注册/忘记密码入口与页面、半游客拦截确认。壳登录页无注册/找回链接槽位 → 需壳源码小改（roadmap 规定壳源码改动必须计划+独立审计）。

## 2. 改动面

### 壳仓（nop-chaos-next）
- `packages/shared/src/types/extension.ts`：`ExtensionLoginUiConfig` 增加可选 `footerLinks?: Array<{ label: string; to: string }>`（label 直接文案，不走 i18n key——mall 缺省即中文）。
- `apps/main/src/pages/auth/login/index.tsx`：表单下方渲染 footerLinks（useNavigate 跳转 `to`）。可选字段、零破坏。
- `packages/extension-host/src/runtime.ts`：`ShellLoginUiRuntimeConfig` 增 footerLinks 字段 + setShellRuntimeConfig/resolveShellRuntimeConfig 两处拷贝 + mall 缺省 `defaultShellRuntimeConfig.loginUi.footerLinks` + runtime.test.ts 用例 = [{label:'新用户注册', to:'/auth/register'}, {label:'忘记密码', to:'/auth/forgot'}]（该缺省已按用户指令 mall 品牌化，属同一决策面）。

### mall 仓
- `auth-register.flux.yaml`：input-text username/password/mobile + 注册按钮 ajax `LoginApi__signUp`（public）→ 成功 toast + navigate /auth/login。
- `auth-forgot.flux.yaml`：sendResetCode（mobile）+ resetPassword（mobile/code/newPassword）两步。
- `app.action-auth.xml` 注册 `/auth/register`、`/auth/forgot`（FLUX，noAuth）。
- LoadGoodsDetailPageTest 扩两页加载冒烟。

## 3. 半游客拦截
壳 401 刷新/跳登录内建（tokenManager/authStore），flux 页 silent data-source 不触发硬跳转；受保护动作（cart/collect）失败由壳 401 处理。验收：登出状态访问 /cart 页面动作返回 401 时壳行为符合既有契约（不做新开发，仅记录验证）。

## 4. 不做
- 登录页 UI 大改、i18n key 化 footerLinks（label 直用文案）。
- 手机验证码登录。

## 5. 验收
1. 壳仓 vitest 相关测试绿 + tsc build 绿；
2. 登录页出现两个链接并能跳转渲染两页；
3. 注册页真实注册新用户成功（live 后端）并跳登录；忘记密码页两步动作发出（验证码发送依赖短信配置，允许后端报未配置错误但请求面正确）；
4. mall LoadGoodsDetailPageTest 八页全过。

## 6. 提交
- 壳仓一次提交（shared type + login 页 + runtime 缺省）。
- mall 仓一次提交（两 flux 页 + action-auth + 测试 + roadmap F6 done + 日志）。
