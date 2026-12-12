import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话} from './fixtures.js'
test.use({dawnOptions:{gitInit:true}})
test('真实文件审阅 IPC 对超过字节上限的表格明确返回未比较', async ({ dawn }) => {
  const path = join(dawn.workspace, 'large.csv')
  const before = 'id,value\n' + '1,2\n'.repeat(2_100_000)
  writeFileSync(path, before)
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.test', ...args], { cwd: dawn.workspace })
  git('add', 'large.csv'); git('commit', '-q', '-m', 'seed large table')
  writeFileSync(path, before + '2,3\n')
  const result = await dawn.page.evaluate(async workspace => {
    const opened = await window.dawn!.invoke('openProject', { workspace })
    if (!opened.ok) throw new Error(JSON.stringify(opened.error))
    return window.dawn!.invoke('fileDiff', { projectId: (opened.data as { projectId: string }).projectId, path: 'large.csv' })
  }, dawn.workspace)
  expect(result).toMatchObject({ ok: true, data: { table: { kind: 'skipped', reason: expect.stringContaining('表太大') } } })
})

test('table sniff read errors remain visible while the real IPC preserves the textual diff', async ({ dawn }) => {
  const path = join(dawn.workspace, 'read-failure.txt')
  writeFileSync(path, 'a,b\n1,2\n')
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.test', ...args], { cwd: dawn.workspace })
  git('add', 'read-failure.txt'); git('commit', '-q', '-m', 'seed text table')
  writeFileSync(path, 'a,b\n1,3\n')
  const projectId = await dawn.page.evaluate(async workspace => {
    const opened = await window.dawn!.invoke('openProject', { workspace })
    if (!opened.ok) throw new Error(JSON.stringify(opened.error))
    return (opened.data as { projectId: string }).projectId
  }, dawn.workspace)
  await dawn.app.evaluate(async ({ ipcMain }, path) => {
    const fs = process.getBuiltinModule('fs')!
    const { syncBuiltinESMExports } = process.getBuiltinModule('module')!
    const original = fs.readSync, target = fs.statSync(path)
    let failed = false
    fs.readSync = ((...args: Parameters<typeof fs.readSync>) => {
      const stat = fs.fstatSync(args[0])
      if (!failed && stat.dev === target.dev && stat.ino === target.ino) {
        failed = true
        throw Object.assign(new Error('audit table EIO'), { code: 'EIO' })
      }
      return Reflect.apply(original, fs, args)
    }) as typeof fs.readSync
    syncBuiltinESMExports()
    ipcMain.once('dawn:audit:restore-read-sync', () => { fs.readSync = original; syncBuiltinESMExports() })
  }, path)
  try {
    const result = await dawn.page.evaluate(projectId => window.dawn!.invoke('fileDiff', { projectId, path: 'read-failure.txt' }), projectId)
    expect(result).toMatchObject({ ok: true, data: { diff: expect.stringContaining('+1,3'), table: { kind: 'skipped', reason: expect.stringContaining('audit table EIO') } } })
  } finally {
    await dawn.app.evaluate(({ ipcMain }) => { ipcMain.emit('dawn:audit:restore-read-sync') })
  }
  const retry = await dawn.page.evaluate(projectId => window.dawn!.invoke('fileDiff', { projectId, path: 'read-failure.txt' }), projectId)
  expect(retry).toMatchObject({ ok: true, data: { table: { kind: 'diff', cellsTotal: 1 } } })
})
