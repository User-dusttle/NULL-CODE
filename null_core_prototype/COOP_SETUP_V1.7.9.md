# V1.7.9 协同战斗部署说明

1. 保留并按顺序执行此前 V1.7.0–V1.7.8 的协同迁移。
2. 在 Supabase SQL Editor 执行 `supabase/coop-v1.7.9-battle-leaderboard-migration.sql`。
3. 确认项目启用了 `supabase_realtime` publication；迁移会尝试将 `coop_battle_scores` 加入该 publication。
4. 部署网站后，用至少两个账号完成：创建房间 → 全员准备 → BOSS 投票 → BAN → PICK → 各自挑战 → 查看结算和排行榜。
5. 奖励只在所有房间成员提交结果后统一结算；CR/CC 写入 `coop_player_stats`。

注意：本版本的伤害由客户端战斗引擎计算并上报，服务端设置了身份/房间校验、180 秒时限和总伤害上限，但还不是服务端权威战斗模拟。
