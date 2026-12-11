# 文件名搜索时限与取消

参考e199a75b搜索独立修复。在readdir返回和单目录枚举中检查deadline/abort；保留已有匹配，不把迟到结果算有效。不声称中断未返回的底层readdir/SFTP。

- [ ] 三个超时/取消/枚举内检查回归在原实现红灯。
- [ ] 仅移植src/files/search.ts，保留原truncation/count语义。
- [ ] 真实搜索定向及相关browser测试、typecheck通过。
- [ ] 独立审查后本地main合并。
