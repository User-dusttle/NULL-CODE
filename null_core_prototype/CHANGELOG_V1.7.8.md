# NULL//CORE V1.7.8 — 协同 BAN 展示与角色 PICK

基于 V1.7.7。

## 更新内容
- BOSS 投票完成后进入独立全屏目标展示页，展示最终 BOSS 8 秒，再进入角色 BAN。
- 全员完成 BAN（或 BAN 倒计时结束）后进入独立全屏 BAN 结果页，逐一展示成员与其禁用角色，停留 8 秒后进入 PICK。
- 开放角色 PICK：每位玩家只能从个人已拥有、且未被本局任何玩家 BAN 的角色中选择一名。
- 不同玩家允许选择相同角色；PICK 结果通过 Supabase RPC 写入房间 `phase_data` 并实时同步。
- PICK 超时后保留已提交选择，未提交玩家显示“未选择”；全员提前完成则立即锁定结果。
- BOSS 展示、BAN 展示、BAN、PICK 与 PICK 结果均使用独立全屏阶段，不嵌入准备大厅。

## Supabase 迁移
在 V1.7.7 迁移之后执行：
`supabase/coop-v1.7.8-character-pick-migration.sql`

该迁移替换 BOSS 投票与 BAN 完成时的阶段转换，并新增：
- `coop_advance_intermission`
- `coop_submit_character_pick`
- `coop_finalize_character_picks`

## 边界说明
PICK 服务端校验角色 ID 合法、角色未被本局 BAN、每名玩家只能提交一次。个人库存筛选由客户端按账号已拥有角色列表展示；当前房间数据库结构未保存每个账号的完整角色库存，因此服务端无法独立核验客户端声称拥有的角色。正式对抗环境若需防篡改，应进一步将拥有角色库存同步到受 RLS 保护的服务端资料表并在 RPC 内核验。

本版本只完成 BOSS 选择、BAN/PICK 阶段与阵容同步，尚未接入实际协同 BOSS 战斗与战斗结算。
