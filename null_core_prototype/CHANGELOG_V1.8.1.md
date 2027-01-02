# V1.8.1 · 管理员邮件 CR / CC 发放

- 管理员邮件撰写页新增「协同段位分 CR」和「协同凭证 CC」附件输入。
- 邮件附件预览会显示 CR、CC 数量。
- Edge Function 服务端校验并规范化 CR / CC 数量。
- 领取邮件时，在数据库事务中更新 `coop_player_stats.cr` / `cc`；不写入本地存档，避免排行榜余额与客户端数据脱节。
- 邮件领取仍然是一次性操作，重复领取会被拒绝。

部署：先确保已执行协同战绩迁移及 `admin-mail.sql`，再执行 `supabase/coop-v1.8.1-admin-mail-cr-cc-migration.sql`，并重新部署 `supabase/functions/admin-mail` Edge Function。
