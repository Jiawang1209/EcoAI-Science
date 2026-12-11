# 大表审阅有界读取

参考1e966a34，复用readFileForPreview前缀读取，显式保留20000行比较上限，超大文件明确未比较。

- [ ] 真实CSV/TXT I/O回归红灯，第499行变动仍检测。
- [ ] 只移植src/files/access.ts可选tableRowsLimit和src/project/table-review.ts读取调用。
- [ ] 文件/表格审阅定向测试、typecheck、隔离build和真实IPC通过。
- [ ] 独立审查后本地main快进，不触碰正式数据。
