# 会话与Notebook导出防覆盖

参考f1d1bd05。MD/ipynb使用wx原子占位，仅EEXIST递增后缀重试；其他I/O异常原样报告。保留用户已编辑的同秒导出和并发6次导出各独立文件。仅替换后端两导出调用，不改变其他writeFile用途。

- [ ] 真实backend MD/Notebook MD/ipynb防覆盖并发回归有效红。
- [ ] 新增src/session/export-file.ts，局部接入backend两入口。
- [ ] 导出/会话相关测试、typecheck、隔离build及真实Electron IPC通过。
- [ ] 独立审查后本地main快进，保留证据，不使用正式导出数据。
