# NULL//CORE V1.8.1.1 邮件链路热修复

- 修复键盘事件 `event.key` 缺失时调用 `toLowerCase()` 导致的异常；keydown/keyup 均增加类型保护。
- 邮件 Edge Function 请求增加网络层错误提示，将代理/TLS 证书拦截与服务端业务错误区分。
- 邮件请求使用 `cache: no-store`，避免中间缓存干扰调试。
- 不修改 CR/CC 发放规则、邮件附件结构或数据库迁移。

注意：`ERR_PROXY_CERTIFICATE_INVALID` 发生在浏览器 TLS 连接阶段，前端无法绕过或修复代理证书。需检查代理/安全软件 HTTPS 扫描证书，或使用可信网络重试。不要关闭浏览器证书校验。
