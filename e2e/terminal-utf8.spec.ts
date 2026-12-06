import { test, expect } from './fixtures.js'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Reproduce Finder's missing locale, independently of the test runner's shell.
test.use({ dawnOptions: async ({}, use, info) => {
  const zdotdir = info.outputPath('zsh-profile')
  mkdirSync(zdotdir, { recursive: true })
  // Physical End was observed as ESC [ F; bare zsh only bound ESC O F.
  // Keep this explicit Shell contract private, without loading a personal rc.
  writeFileSync(join(zdotdir, '.zshrc'), "HISTFILE=/dev/null\nSAVEHIST=0\nbindkey -e\nbindkey '^[[F' end-of-line\n")
  await use({ env: { LANG: '', LC_ALL: '', LC_CTYPE: '', SHELL: '/bin/zsh', ZDOTDIR: zdotdir }, reply: '中文回复：生态数据检查完成。' })
} })
test.skip(process.platform !== 'darwin', 'The reported regression uses macOS zsh')

type EndProbe = { records: { sessionId: string; data: string; utf8Hex: string }[]; restore: () => boolean }

test('Chinese paths and editing remain readable, and a Unicode right prompt allows EcoAI mode', async ({ dawn }, info) => {
  const { page, workspace, app } = dawn
  await page.getByRole('button', { name: '终端面板', exact: true }).click()
  const screen = page.locator('.dock .xterm-screen')
  const input = page.locator('.dock .xterm-helper-textarea')
  await expect(screen).toContainText(/[$#%]/)
  const submit = async (text: string) => {
    await input.focus(); await page.keyboard.type(text); await page.keyboard.press('Enter')
  }
  await submit("PROMPT='%1~$ '; RPROMPT='130 ↵'; mkdir -p '中文目录'; cd '中文目录'")
  await expect(screen).toContainText('中文目录$')
  // Read the bindings from this exact private interactive Shell, without changing them.
  await submit('bindkey -L > end-bindings.txt; echo ECOAI_END_BINDINGS_COMPLETE >> end-bindings.txt')
  const bindingFile = join(workspace, '中文目录', 'end-bindings.txt')
  await expect.poll(() => {
    try { return readFileSync(bindingFile, 'utf8').endsWith('ECOAI_END_BINDINGS_COMPLETE\n') } catch { return false }
  }).toBe(true)
  copyFileSync(bindingFile, info.outputPath('observed-shell-bindings.txt'))
  expect(readFileSync(bindingFile, 'utf8')).toContain('bindkey "^[[F" end-of-line')
  await input.focus(); await page.keyboard.type("printf '%s' '中文输入错'")
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Backspace')
  await expect(screen).toContainText("printf '%s' '中文输入'")
  const terminals = await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem('dawn.window.terminal-owner') || '{}')))
  expect(terminals).toHaveLength(1)
  const terminalId = terminals[0]!
  await app.evaluate(({ ipcMain }, terminalId) => {
    const handlers = (ipcMain as unknown as { _invokeHandlers: Map<string, (...args: unknown[]) => Promise<unknown>> })._invokeHandlers
    const channel = 'dawn:workbench:invoke', original = handlers.get(channel)
    if (!original) throw new Error('Actual IPC handler is missing')
    const records: EndProbe['records'] = []
    const restore = () => {
      ipcMain.removeHandler(channel); ipcMain.handle(channel, original)
      return handlers.get(channel) === original
    }
    ;(globalThis as unknown as { ecoaiEndKeyProbe: EndProbe }).ecoaiEndKeyProbe = { records, restore }
    ipcMain.removeHandler(channel)
    ipcMain.handle(channel, (...args: unknown[]) => {
      const request = args[2] as { sessionId?: string; data?: unknown } | undefined
      if (args[1] === 'writeToSession' && request?.sessionId === terminalId && typeof request.data === 'string') {
        records.push({ sessionId: terminalId, data: request.data, utf8Hex: Buffer.from(request.data, 'utf8').toString('hex') })
      }
      return original(...args)
    })
  }, terminalId)
  try {
    await page.keyboard.press('End')
    await expect.poll(() => app.evaluate(() => (globalThis as unknown as { ecoaiEndKeyProbe: EndProbe }).ecoaiEndKeyProbe.records.length)).toBeGreaterThan(0)
  } finally {
    const observed = await app.evaluate(() => {
      const global = globalThis as unknown as { ecoaiEndKeyProbe?: EndProbe }
      const probe = global.ecoaiEndKeyProbe!
      const result = { records: probe.records, restored: probe.restore(), privateZdotdir: process.env.ZDOTDIR }
      delete global.ecoaiEndKeyProbe
      return result
    })
    writeFileSync(info.outputPath('physical-end-observation.json'), JSON.stringify({ terminalId, key: 'End', ...observed,
      bindingFile: 'observed-shell-bindings.txt', bindingObservedFromSameShell: true, noInputModifiedOrDelayed: true }, null, 2) + '\n')
    expect(observed.restored).toBe(true)
    expect(observed.privateZdotdir).toBe(info.outputPath('zsh-profile'))
    expect(observed.records).toEqual([{ sessionId: terminalId, data: '\u001b[F', utf8Hex: '1b5b46' }])
  }
  await page.keyboard.type(' > proof.txt')
  await page.keyboard.press('Enter')
  await expect.poll(() => {
    try { return readFileSync(join(workspace, '中文目录', 'proof.txt'), 'utf8') } catch { return '' }
  }).toBe('中文输入')
  await submit('cat proof.txt; echo')
  await expect(screen).toContainText('中文输入')
  await expect(screen).not.toContainText(/�|\\M-|<00[0-9a-f]{2}>/i)
  await page.screenshot({ animations: 'disabled', caret: 'hide', path: info.outputPath('utf8-shell.png') })
  await input.focus(); await page.keyboard.press('Control+c')
  await expect(screen).toContainText('130 ↵')
  await page.getByRole('button', { name: 'EcoAI 模式', exact: true }).click()
  await expect(page.getByRole('button', { name: 'EcoAI 模式', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(screen).toContainText('Enter 发送')
  await submit('检查中文样方数据')
  await expect(screen).toContainText('中文回复：生态数据检查完成。')
  await expect(screen).not.toContainText(/�|\\M-|<00[0-9a-f]{2}>/i)
  const mode = await page.evaluate(async () => {
    const id = Object.keys(JSON.parse(sessionStorage.getItem('dawn.window.terminal-owner') || '{}'))[0]!
    return (await window.dawn!.invoke('getTerminalAgentMode', { terminalId: id }) as any).data
  })
  const transcript = await page.evaluate(async id => (await window.dawn!.invoke('subscribeSession', { sessionId: id }) as any).data, mode.sessionId)
  expect(transcript.items.some((x: any) => x.type === 'turn' && x.who === 'user' && x.text === '检查中文样方数据')).toBe(true)
  await expect.poll(async () => {
    const r = await page.evaluate(async id => (await window.dawn!.invoke('subscribeSession', { sessionId: id }) as any).data, mode.sessionId)
    return r.items.some((x: any) => x.type === 'turn' && x.who === 'agent' && x.final && x.text.includes('中文回复：生态数据检查完成。'))
  }).toBe(true)
  await page.screenshot({ animations: 'disabled', caret: 'hide', path: info.outputPath('utf8-agent.png') })
  await dawn.app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(900, 740))
  await expect(screen).toContainText('中文回复：生态数据检查完成。')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ animations: 'disabled', caret: 'hide', path: info.outputPath('utf8-agent-narrow.png') })
  await page.getByRole('button', { name: 'Normal 模式', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Normal 模式', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(screen).toContainText('已退出 Agent，返回 Shell')
})

test('an idle Shell with a Unicode right prompt can launch EcoAI without a false busy warning', async ({ dawn }) => {
  const { page } = dawn
  await page.getByRole('button', { name: '终端面板', exact: true }).click()
  const screen = page.locator('.dock .xterm-screen')
  const input = page.locator('.dock .xterm-helper-textarea')
  await expect(screen).toContainText(/[$#%]/)
  await input.focus()
  await page.keyboard.type("PROMPT='user@host ~/work$ '; RPROMPT='130 ↵'")
  await page.keyboard.press('Enter')
  await page.keyboard.press('Control+c')
  await expect(screen).toContainText('130 ↵')
  const result = await page.evaluate(async () => {
    const terminalId = Object.keys(JSON.parse(sessionStorage.getItem('dawn.window.terminal-owner') || '{}'))[0]!
    return window.dawn!.invoke('setTerminalAgentMode', { terminalId, mode: 'dawn' })
  })
  expect(result.ok, JSON.stringify(result)).toBe(true)
  await expect(screen).toContainText('Enter 发送')
  await page.getByRole('button', { name: 'Normal 模式', exact: true }).click()
  await expect(screen).toContainText('已退出 Agent，返回 Shell')
})
