# NULL//CORE 管理员邮件系统部署

## 1. 前置条件

- 先在游戏中注册并完成邮箱验证：`Finale2013@qq.com`。
- 确认该账号能够正常登录游戏，并且现有 `player_saves` 云存档正常。
- 本次前端只使用现有 Publishable Key；**绝对不要把 `service_role` key 写进网页、GitHub 仓库或任何前端配置。**

## 2. 执行数据库 SQL

在 Supabase Dashboard → SQL Editor 中，先确认现有 `player_saves` 表已建立，再完整执行 `supabase/admin-mail.sql`。

脚本末尾会按 `auth.users.email` 找到 `Finale2013@qq.com` 并写入管理员 UUID。如果结果查询没有返回该邮箱，说明账号尚未注册/验证或邮箱不匹配：先完成注册，再重新执行脚本末尾的 `insert ... select` 和验证查询。

## 3. 部署 Edge Function

在项目根目录执行（需要 Supabase CLI 已登录并已 link 到正确项目）：

```bash
supabase functions deploy admin-mail
```

Edge Function 使用 Supabase 托管环境变量 `SUPABASE_URL`、`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`。不要将 Service Role Key 复制到 `js/supabase-config.js`。

如果项目关闭了默认 JWT 校验，需在部署设置中重新启用；函数内部也会通过 Supabase Auth 再次验证 Bearer Token。

## 4. 发布前端

将本版本 `null_core_prototype` 目录部署到 GitHub Pages。浏览器登录 `Finale2013@qq.com` 后，管理员身份会由 Edge Function 查询 `nullcore_admins` 确认。管理员邮件发送区只会在服务端确认后显示。

Debug：管理员登录后使用 `?debug=1` 才会启用战斗作弊面板；`dev=1` 仅控制活动调试区显示。普通账号即使修改 URL 也不会获得权限。

## 5. 邮件附件

支持招募信标、回收币、新岁徽记、活动残片、SR/SSR/限定凭证、角色 ID、角色核心以及通用道具 ID。通用道具会进入云存档键 `nullcore.admin.items.v1`；当前版本尚未将这些通用道具接入具体道具使用/装备界面。

邮件附件在玩家点击「领取附件」时由 Edge Function 调用数据库事务领取：同一封邮件只能成功领取一次，资源写入收件人的 `player_saves` 云存档。重复请求不会重复发放。

## 6. 验收建议

1. 用 `Finale2013@qq.com` 登录，确认邮件页面出现管理员发送面板。
2. 用另一个已注册账号登录，确认看不到发送面板。
3. 管理员给测试账号发送一封带少量信标的邮件。
4. 测试账号在邮件页面领取，检查物资仓库数值及另一设备登录后的云端存档。
5. 再次点击/重试领取，应提示已领取，不再增加资源。
6. 普通账号访问 `?debug=1`，确认没有作弊菜单且战斗无 Debug 效果。
