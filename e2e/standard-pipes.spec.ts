import { once } from 'node:events'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, 在项目里开会话, 等进了对话 } from './fixtures.js'

test('closed launcher stdout and stderr keep file diagnostics, conversation and normal shutdown working', async ({ dawn }, testInfo) => {
  const { app, page } = dawn
  await 在项目里开会话(page); await 等进了对话(page)
  const logPath = join(await app.evaluate(({ app }) => app.getPath('userData')), 'startup.log')
  await app.evaluate(({ dialog }) => {
    const state = globalThis as typeof globalThis & { pipeErrorBoxes: string[] }
    state.pipeErrorBoxes = []
    // Capture the old global exception path without blocking the test on an OS dialog.
    dialog.showErrorBox = (title, content) => { state.pipeErrorBoxes.push(title + ': ' + content) }
  })
  const child = app.process()
  expect(child.stdout).not.toBeNull(); expect(child.stderr).not.toBeNull()
  const closed = [once(child.stdout!, 'close'), once(child.stderr!, 'close')]
  child.stdout!.destroy(); child.stderr!.destroy()
  await Promise.all(closed)
  const result = await app.evaluate(async () => {
    console.log('owned closed stdout probe')
    console.error('owned closed stderr probe')
    const writes = await Promise.all(([['stdout', process.stdout], ['stderr', process.stderr]] as const).map(([name, stream]) =>
      new Promise<{ stream: string; code: string | undefined }>(resolve => stream.write('owned closed standard pipe write\n', error => resolve({ stream: name, code: (error as NodeJS.ErrnoException | undefined)?.code }))),
    ))
    await new Promise(resolve => setTimeout(resolve, 100))
    return { boxes: (globalThis as typeof globalThis & { pipeErrorBoxes: string[] }).pipeErrorBoxes, writes }
  })
  writeFileSync(testInfo.outputPath('closed-pipe-result.json'), JSON.stringify({
    pid: child.pid, closedReadEnds: true, ...result, startupLog: readFileSync(logPath, 'utf8'),
  }, null, 2))
  expect(result.writes.map(write => write.code)).toEqual(['EPIPE', 'EPIPE'])
  expect(result.boxes).toEqual([])
  const log = readFileSync(logPath, 'utf8')
  for (const stream of ['stdout', 'stderr']) {
    expect(log.match(new RegExp(`启动器的 ${stream} 管道已关闭`, 'g')) ?? []).toHaveLength(1)
  }
  const requestsBefore = dawn.requests.length
  await page.getByPlaceholder(/输入问题/).fill('CLOSED_PIPE_CONTINUE：继续说明。')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(page.locator('.turn').last()).toContainText(/假模型已应答/)
  expect(dawn.requests.length).toBeGreaterThan(requestsBefore)
  const reopened = await dawn.重开()
  await reopened.getByRole('button', { name: /^CLOSED_PIPE_CONTINUE/ }).click()
  await expect(reopened.locator('.turn').last()).toContainText(/假模型已应答/)
})
