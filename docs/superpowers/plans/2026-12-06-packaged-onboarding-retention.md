# 自建包引导与版本变化保留 Implementation Plan

> For agentic workers: use superpowers:executing-plans sequentially; fresh independent read-only reviewer before local merge.

**Goal:** 补齐固定参考完整打包引导场景及凭据原字节保留证据。

**Architecture:** 扩充现有显式可执行文件/外部证据CLI，所有改变限于自建包私有克隆和临时profile；版本变化后重签名并从Electron实际读取。

**Tech Stack:** Playwright Electron、Node fs/crypto、macOS codesign/PlistBuddy、electron-builder。

- [x] 核当前main a1f6c984干净、55来源待核对，读取固定参考完整场景/现有入口/签名文档，创建独立codex/packaged-onboarding-retention。
- [x] 完整构建、自建owned arm64 ad-hoc包、严格签名及所有dist/源输入连续性，绝不从安装App复制。
- [x] 旧公开脚本真实跑完10检查/8启动；新17场景/原字节门缺席应红，保存实际回执。
- [x] 最小扩充凭据字节、旧版本两类键、纯凭据重启、私有包真实版本变化重签名、版本后重装、未完成重启/无模型跳过重启。
- [x] 合适单测/Node预检/类型/凭据/完整构建；真实17检查/16启动/16正常关闭/11保留快照，源包不变、finally清理，查看关键截图。
- [ ] 独立只读代码/证据审查，提交并合入本地main；原输入/包内dist连续性核验后主线重新真实运行及检查。
- [ ] source helper SHA/新部分接受及参考verify-packaged-onboarding.ts缺席完整映射，其他旧字段保持，55→54；独立收尾复核后备份/原子接续。
- [ ] 精确清除owned包、归档功能工作区且保留分支，审计工作区及main同步，goal active。
