import Database from 'better-sqlite3'
import type { ResponseOf } from '../src/protocol/index.js'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ScheduleStore } from '../src/store/schedules.js'
import { 造手动运行 } from '../src/schedule/domain.js'
import { test, expect, 在项目里开会话 } from './fixtures.js'

test('入队后改变配置，旧运行保持原目录权限说明，新运行使用新配置', async ({ dawn }) => {
  const { page } = dawn
  await 在项目里开会话(page)
  const id = await page.evaluate(async workspace => {
    const agents = await window.dawn!.invoke('getProviders', {})
    if (!agents.ok) throw new Error(JSON.stringify(agents.error))
    const agent = (agents.data as ResponseOf<'getProviders'>).agents.find(a => a.kind === 'native')!
    const result = await window.dawn!.invoke('createSchedule', { name: '原始配置', prompt: '读取原始任务说明', agentId: agent.agentId,
      workspace, permission: 'deny-risky', schedule: { kind: 'daily', time: '09:00', timeZone: 'UTC' } })
    if (!result.ok) throw new Error(JSON.stringify(result.error))
    const definition = result.data as ResponseOf<'createSchedule'>
    await window.dawn!.invoke('updateSchedule', { id: definition.id, status: 'paused' })
    return definition.id
  }, dawn.workspace)
  const changedWorkspace = join(dawn.workspace, 'changed-workspace')
  mkdirSync(changedWorkspace)
  const db = new Database(dawn.dbPath)
  let queuedId: string
  try {
    const store = new ScheduleStore(db)
    const original = store.get(id)!
    const queued = 造手动运行(original, new Date(Date.now() - 1000).toISOString())
    queuedId = queued.id
    store.putRun(queued)
    store.put({ ...original, revision: original.revision + 1, name: '修改后配置', prompt: '读取修改后任务说明', workspace: changedWorkspace, permission: 'allow-all' })
  } finally { db.close() }
  const manual = await page.evaluate(async id => {
    const result = await window.dawn!.invoke('runScheduleNow', { id })
    if (!result.ok) throw new Error(JSON.stringify(result.error))
    return result.data as ResponseOf<'runScheduleNow'>
  }, id)
  const runs = async () => page.evaluate(async id => {
    const result = await window.dawn!.invoke('listScheduleRuns', { id, limit: 10 })
    if (!result.ok) throw new Error(JSON.stringify(result.error))
    return (result.data as ResponseOf<'listScheduleRuns'>).runs
  }, id)
  await expect.poll(async () => (await runs()).map(r => r.status)).toEqual(['succeeded', 'succeeded'])
  for (const [runId, workspace, name, permission, prompt] of [
    [queuedId!, dawn.workspace, '原始配置', 'deny-risky', '读取原始任务说明'],
    [manual.id, changedWorkspace, '修改后配置', 'allow-all', '读取修改后任务说明'],
  ] as const) {
    const run = (await runs()).find(r => r.id === runId)!
    const read = new Database(dawn.dbPath, { readonly: true })
    try {
      expect(read.prepare('SELECT workspace, title FROM sessions WHERE id=?').get(run.sessionId)).toMatchObject({ workspace, title: expect.stringContaining(name) })
    } finally { read.close() }
    const observed = await page.evaluate(async sessionId => {
      const permission = await window.dawn!.invoke('getSessionPermission', { sessionId })
      const snapshot = await window.dawn!.invoke('subscribeSession', { sessionId })
      if (!permission.ok || !snapshot.ok) throw new Error('无法核对执行会话')
      await window.dawn!.invoke('unsubscribeSession', { sessionId })
      return { permission: (permission.data as ResponseOf<'getSessionPermission'>).effective, snapshot: JSON.stringify(snapshot.data) }
    }, run.sessionId!)
    expect(observed.permission).toBe(permission)
    expect(observed.snapshot).toContain(prompt)
  }
})
