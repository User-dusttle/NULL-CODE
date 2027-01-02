# NULL//CORE V1.7.9.2 热修复

- 修复协同 BOSS 战结算时 `coop_rooms_status_check` 拒绝 `completed` 状态的问题。
- 新增 `supabase/coop-v1.7.9.2-status-hotfix.sql`，仅扩展房间状态约束，保留已有数据和状态。
- 不需要重置房间、战绩或玩家 CR/CC。
