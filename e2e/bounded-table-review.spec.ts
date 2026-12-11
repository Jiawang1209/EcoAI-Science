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
