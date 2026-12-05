# 默认测试入口内核隔离 Implementation Plan

> For agentic workers: use superpowers:executing-plans sequentially; fresh read-only review before local merge.

**Goal:** 保留全部测试覆盖，并恢复固定参考的默认普通/显式内核隔离契约。

**Architecture:** base排除kernel spec，kernel配置显式清除排除并限定文件；npm内核命令切到该配置，旧normal入口保留。

**Tech Stack:** Playwright、TypeScript、Electron、真实Python/R内核。

- [x] c6b41a65修复前CI全量Node/UI及类型检查通过，保留22条件跳过/平台边界和所有旧输入摘要。
- [x] 三入口当前collection验证default多6内核的真实红门，保留原1104唯一身份集合。
- [x] 最小改base/package内核命令并新增固定参考kernel配置，不改产品或测试源码。
- [x] collection默认/normal1098、kernel6、互斥完整，类型/凭据/完整构建；实际默认双文件只跑普通1、显式内核6通过、正常退出和私有根全清。
- [x] 独立只读审查、分次提交并合本地main，完整重复定向入口及检查；基线Node/UI输入连续性与跳过分类保留。
- [x] 来源5配置消费者与package部分验收，kernel缺席历史转当前存在、base/currentkernel与固定参考字节相同，901分母保持并按实际文件重分raw；旧验收与边界不改，独立收尾审查后接续。
- [x] 归档功能工作区保留分支，main/审计树同步，整体goal active，不推送发布。
