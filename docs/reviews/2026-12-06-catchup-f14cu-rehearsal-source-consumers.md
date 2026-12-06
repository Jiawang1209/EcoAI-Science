# F14cu：四个公开演练入口当前消费者

本项从main cec2c8a6开始，途中发现真实ZIP下载ready等待预算回退，已另开F14cv独立分支修复、验收、合main并归档。现在在main/audit 7e2c8dc7接续完整来源核对；本次接续没有产品、测试或依赖改动，也没有新执行公开演练。固定参考仍为f8f0caabc0ba138c389b3b1edf1cc618c55acb42。

## 完整来源与当前执行链

| 来源 | 完整差异及当前消费者 |
|---|---|
| rehearse-fresh-install.mjs | 参考63行内联流程改为24行入口，完整向导、10秒key保留、加密保存、Python选路/真实内核42、终端精确文件与设置回显移到共享helper。Polish检查当前菜单三档可用，未实际执行付费优化；旧empty-conv DeepSeek pill按当前首页/实际native provider授权路线映射，不声称旧selector仍存在。旧临时HOME/REHEARSE_REAL_HOME双模式由私有App数据且HOME不变替代，遵守用户测试边界，不称冷OS或系统钥匙串验收。默认真实key模式仍保留但本项未执行。 |
| rehearse-update.mjs | 参考58行内联流程改为15行入口，坏旧密文、首次IPC先于预热/解密失败、重填加密及警告清除、授权答复由当前helper实际验证；新增拒绝凭据前不落幽灵任务、无交接、SSH密文/哨兵保留和同task重启。3000ms shell预算从CDP发现页面起算，不称冷进程3秒启动。默认真实key模式未执行。 |
| rehearse-handoff.mjs | 默认live分支保留生产交接写入、假安装标记、坏密文、恢复后UI无解密警告、重新加密日志和不重填答复等原判据，换成当前向导/完成答复并强化拥有进程和清理。隔离分支实际验证加密存储、交接删除/密文改变、授权恢复和缺交接拒绝；它没有单独断言上述UI无警告及重新加密日志，不能把默认分支静态保留当作这两项隔离实测。假安装不称物理换包。 |
| rehearse-real-update.mjs | 参考146行内联流程改为12行入口，版本从解出的签名包读取而非文件名，严格新版本；实际两ZIP经生产下载、版本核对、备份rename、自动relaunch和交接。新PID/版本/备份inode/配置/引导及旧task ID、授权答复实证；移除广域pkill/人工再启动的弱证明。F14cv恢复真实ZIP180秒预算，假包默认60秒；错包在备份前拒绝，不称rename后回滚。默认live入口保留未跑。 |

原四份.reference/.diff已完整核对并获独立只读初审；当前四入口字节与那次全文核对相同。所有旧evidence、嵌套partial接受及其历史受测头均保留，未把旧记录改写为新main结果。当前映射见外部full-source-consumer-mapping-after-cv.json。

## 真实运行与当前连续性分别记录

- 首次使用与坏密文重填的实际公开入口在cec2c8a6执行，分别182.22、76.07秒exit0。首次使用真实Python/PTY/设置；重填后同task重启、预热/失败日志顺序、SSH密文与工作区保持均有原始回执。这些是日期明确的原运行，不算本次新执行。
- F14cv main实际7878994e：191Node/24文件、11UI及类型/凭据扫描35.00秒通过；三个公开入口全新执行，真实换包258.96、错包拒绝267.52、handoff38.53秒均exit0，6正常关闭/1自动重启。它们仍准确绑定7878994e，不改称7e2c8dc7的新运行。
- 当前2091受测源/测试输入在main/audit与F14cv清单相同。另逐项提取fresh/update的26/25份相对源码依赖，与cec2c8a6 Git对象比较，仅未被两入口调用的共享download导出改变；所用configure/send函数前缀字节相同，内存编译并tree-shake后的完整可达代码也逐字相同，无警告、write:false。此为静态调用依赖连续性，不算新App构建或执行，也不替代上面的真实运行。

原公开60秒失败仍为exit1/passed:false；162297ms ready的导出诊断与修复后原公开通过分开保留，不把诊断当原入口绿灯、不称生产下载性能根因已修。首轮验证控制器Python3.9安全解包参数不支持，以及本次调用闭包控制器少一个括号的解析错误，均单列保留；后者在编译/运行前终止，修正后源码校验通过，没有计成产品失败。

main631/audit629构建和受保护evaluate-current-api.js SHA/inode保持。两自有包各776运行输入/627包内dist/ZIP/签名曾在删除前复算，包及所有执行根已按拥有记录清理；F14cv托管树已归档、路径/Git条目不存在而分支保留。没有使用正式App配置/凭据/数据、付费API、真实系统ACL或其他平台作验收。

外部证据根：`/Users/liuyue/.codex/audit-reports/EcoAI-Science/2026-12-03-catchup/f14cu/`，F14cv修复证据在兄弟目录。当前continuity、call-closure及候选均使用after-cv命名；原未执行的候选控制器不可针对新helper盲目重跑。

- [x] 四来源完整差异、当前helper映射、真实运行头与当前静态连续性分层。
- [x] 独立只读最终复核四行候选、897其他行、901摘要、旧14outside/四resolved/两原边界。
- [x] 原canonical字节备份、限定原子登记与最终清洁/输入/构建/资源核对后，本地main文档接续。

拟登记仅四行当前消费者，pending4→0；这不表示901个功能完成，也不关闭整体F14、平台/包/生产公开入口或真实科研质量验收。整体goal继续active，不推送或发布。


最终只读复核无阻断后，原canonical字节已备份至f14z/current-consumer-queue-before-f14cu.json，原子登记四行，发布SHA70fa683f4c1f78835452b57e2c4aafd98432daf8b6f4b2d28a1ec352ab893dd2。897其他行、全部901来源摘要、旧证据/嵌套/14outside/四resolved/两边界不变，当前队列为585相同、311消费者、5参考未使用，pending为0。此为来源记录完成，F14及总goal未据此勾选。

资源实证先于末项勾选：仅既有audit活动、上一feature已托管归档/路径不存在，两包/运行根全清；main/audit的2091受测输入及631/629构建和受保护bundle保持，两树清洁，见resource-closure-after-cv.json。最后只接续文档，实际运行头仍为cec2c8a6与7878994e，未重跑或虚报新运行。下一步按原差距报告和F14关闭判据核对功能、受保护语义、资源和当前完整验证门，整体goal继续active。
