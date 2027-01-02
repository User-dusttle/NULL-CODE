# 零域协同部署说明（V1.7.1）

## Supabase 初始化
1. 在 Supabase SQL Editor 执行 `supabase/coop-v1.7.0.sql`，建立协同资料、房间、成员表及创建/加入 RPC。
2. 再执行 `supabase/coop-v1.7.0-avatar-upload-migration.sql`，允许压缩头像 data URL 并同步更新当前房间内的成员资料。
3. 确认 Supabase Auth 已启用，前端使用 anon/publishable key；不要将 service-role key 放进网页。

## 当前可用流程
- 登录账号或游客云端身份可创建房间。
- 创建时可选择 2、3 或 4 人上限。
- 服务端生成 6 位房间码；其他玩家可加入等待中的房间。
- 房间页显示房间状态、人数、房间码与成员昵称/头像。
- 成员列表通过 Supabase Realtime 更新，也可手动刷新。
- 账号管理中可编辑公开昵称、上传 PNG/JPEG/WebP 头像、拖动裁剪位置并缩放。

## 段位规则
- CR 为协同评级经验，当前段位按累计 CR 门槛判定。
- CC 为后续协同奖励/兑换凭证，本版本暂不发放。
- 主页仅显示当前段位；点击右上角 `?` 查看门槛和完整规则。

## 当前未开放
快速匹配、准备状态、房主开始、投票、BAN/PICK、独立 BOSS 战、观战、计时结算、排行榜及 CR/CC 奖励尚未实现。本版本完成的是房间创建、房间码加入与等待房间成员同步，不应宣传为完整联机竞技模式。

## V1.7.5 协同准备大厅迁移
在此前协同 SQL 和 `coop-v1.7.2-room-access-fix.sql` 均已执行的前提下，再执行：

`supabase/coop-v1.7.5-lobby-migration.sql`

该迁移增加成员在线心跳字段及准备、开始、离开、心跳 RPC，并将 `coop_rooms` 加入 Supabase Realtime publication。房间开始后会进入 `voting` 状态；本版本暂时只显示投票阶段占位页，尚未实现实际投票。

## V1.7.6：BOSS 三选一投票

在 V1.7.5 准备大厅迁移执行完成后，再执行 `supabase/coop-v1.7.6-boss-vote-migration.sql`。

房主开始协同后，服务端为该房间确定三名候选 BOSS（同房间所有成员看到完全相同的候选项），投票时限 30 秒。每位成员一票，可在截止前修改；全员投票后立即结算，超时按已收到的票数结算。平票按该房间生成的候选顺序决定。投票结果写入 `coop_rooms.phase_data`，阶段切换为 `boss_selected`。本版本只完成目标选择，角色 BAN/PICK 和实际 BOSS 战将在后续版本接入。

V1.7.6 SQL 迁移依赖 V1.7.5 的 `coop_start_room` 和房间表结构；不要删除此前协同迁移。

## V1.7.7 character BAN phase
After applying the V1.7.6 boss vote migration, run `supabase/coop-v1.7.7-character-ban-migration.sql`. This advances the resolved BOSS vote directly into the character BAN phase, then moves the room to `picking` when all players submit or the 60-second BAN window expires.

### V1.7.9.2 状态约束热修复

部署 V1.7.9.1 后，请在 Supabase SQL Editor 额外执行 `supabase/coop-v1.7.9.2-status-hotfix.sql`。该迁移可重复执行，不会清空房间或战绩。
