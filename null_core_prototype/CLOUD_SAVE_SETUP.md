# NULL//CORE — Cloud Archive Setup

This build adds anonymous-first cloud saves using Supabase. The game remains playable locally if cloud configuration is absent, but cloud sync will not activate until setup is complete.

## 1. Create the Supabase project

1. Create a project at https://supabase.com/.
2. In **Authentication → Providers**, enable **Anonymous Sign-Ins**.
3. Enable the Email provider if email/password account linking is desired. Configure email confirmation according to your preference.
4. Open **SQL Editor**, run `supabase/schema.sql`.
5. In **Project Settings → API**, copy the Project URL and the Publishable key (or legacy anon key). Never use a `service_role` or Secret key in the browser.

## 2. Add public client configuration

Edit `js/supabase-config.js`:

```js
window.NULLCORE_SUPABASE_CONFIG = {
  url: 'https://YOUR-PROJECT.supabase.co',
  publishableKey: 'YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY'
};
```

The Publishable/anon key is designed for browser clients; row-level security is what protects player data. Do not commit any Secret/service-role key.

## 3. Deploy

Commit the project to GitHub and deploy the repository root (or the folder containing `index.html`) with GitHub Pages. Open the deployed HTTPS site. The browser will create an anonymous Supabase identity and upload the existing local save if the cloud row is empty.

## 4. Account behavior

- **Guest:** On first load, the game creates an anonymous Supabase identity and associates a cloud save with it.
- **Bind / Register:** In Settings → Cloud Archive, enter an email and password (minimum 8 characters) and select **Bind / Register**. For a guest, Supabase upgrades the current identity in place so its save remains attached to the same user ID. Email confirmation may be required by your Supabase Auth settings.
- **Login:** On a different device, use the same email/password. The cloud save is restored automatically.
- **Manual sync:** Use **Sync Now** to upload the current local snapshot.

## 5. What is synchronized

The snapshot includes all `localStorage` entries whose names begin with `nullcore.` except internal `nullcore.cloud.*` metadata. This currently covers lobby state, character selection, recruitment/resources, event progress, enemy archive, recycle-shop history, and the roguelite run. Browser display preferences are also included if stored under the same prefix.

## Important limitations in this iteration

- Sync is a whole-save snapshot with a short debounce. It is appropriate for this single-player prototype, but it is not a transactional multiplayer database.
- Simultaneous edits on multiple devices are not merged field-by-field. A realtime notification warns when another device changes the cloud save while this device has unsent local changes; use **Sync Now** only after deciding which device's progress should win.
- A currently running battle's transient projectiles/timers are not resumable; the roguelite module already restores to the last safe map node.
- Anonymous identities are tied to the browser's Supabase session. Clearing browser site data before binding an email can make that guest identity unrecoverable.


## 匿名游客绑定邮箱（重要）

Supabase Dashboard 中还需要在 Authentication 设置里启用 **Manual Linking**（手动身份关联）。游戏采用两步绑定：先提交邮箱并完成邮件验证，回到游戏后再次输入密码并点击「绑定 / 注册」完成设置。不要在邮件验证前退出游客账号或清理浏览器数据。


## 邮箱绑定故障排查（本版本）

- 必须在 Supabase Auth 设置中启用 **Anonymous Sign-Ins**、**Email provider** 和 **Manual Linking**。
- 邮箱验证链接必须在最初创建游客会话的同一浏览器中打开；不要先退出、清理站点数据或切换浏览器。
- 验证完成后回到游戏，再次点击「绑定 / 注册」设置密码。客户端会重新读取 Auth 用户并刷新 Session，再确认 `is_anonymous=false` 后才报告成功。
- 如果回跳时原游客 Session 丢失，本版本会停止初始化，不会创建新游客并覆盖旧云存档。
- 不要在浏览器端使用 service-role/secret key，也不要手工修改 `auth.users` 表来补邮箱。
