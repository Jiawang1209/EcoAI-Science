# CLI Unix socket长路径保护

参考e199a75b：POSIX Unix socket按UTF8字节长度检查，超过103字节移到自有/tmp短目录，权限0700，连接文件0600；每host独立并dispose清理。Windows不变，保留EcoAI同时生成ecoai/dawn wrapper。

- [x] ASCII/中文长TMPDIR真实socket测试在旧实现有效失败。
- [x] 仅插入desktop-host.ts初始化路径逻辑，保留全部本地行为。
- [x] 真CLI host/socket隔离/权限/退出及既有quote/image/environment测试、typecheck通过。
- [x] 独立审查后合并本地main，不改变用户网络/环境配置。
