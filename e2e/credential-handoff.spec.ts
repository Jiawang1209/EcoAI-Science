import { test, expect } from './fixtures.js'
import { mkdirSync, readFileSync, realpathSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { 交接箱 } from '../src/update/交接.js'
import { 本机机器id } from '../src/update/机器id.js'

test.use({ dawnOptions: { showSetup: true } })
test('真实启动在预热后接续不可读扩展密钥，保留新key及删除状态，并清理交接', async ({ dawn }, info) => {
  const profile = join(dawn.dir, 'electron-user-data')
  mkdirSync(profile, { recursive: true })
  expect(realpathSync(await dawn.app.evaluate(({ app }) => app.getPath('userData')))).toBe(realpathSync(profile))
  // Every secret below is synthetic and belongs only to this disposable profile.
  const handed = { deepseek: 'synthetic-old-ds', openai: 'synthetic-old-oa', 'vision:apiKey': 'synthetic-vision', 'mcp:example:API_KEY': 'synthetic-mcp', 'ssh:example': 'synthetic-ssh', 'feishu:appSecret': 'synthetic-feishu', 'mcp:deleted:API_KEY': 'synthetic-deleted' }
  const entries = Object.fromEntries(Object.keys(handed).filter(id => id !== 'mcp:deleted:API_KEY').map(id => [id, Buffer.from('SYNTHETIC_UNREADABLE_OLD_KEY').toString('base64')]))
  entries.deepseek = await dawn.app.evaluate(({ safeStorage }) => safeStorage.encryptString('synthetic-new-user-ds').toString('base64'))
  const file = join(profile, 'credentials.json'), handoffFile = join(profile, 'handoff.json')
  const box = new 交接箱({ 文件: handoffFile, 盐文件: join(profile, '.handoff-salt'), 机器id: 本机机器id, 出声: () => {} })
  // The fixture's initial app may still have its warm timer. Wait for it before
  // writing the next launch's handoff so only that launch can consume the box.
  await expect.poll(() => existsSync(join(profile,'startup.log')) && readFileSync(join(profile,'startup.log'),'utf8').includes('钥匙串预热 ·'), { timeout: 20_000 }).toBe(true)
  writeFileSync(file, JSON.stringify({ encrypted: true, entries }), { mode: 0o600 })
  expect(box.写({ 条目: handed, 从: 'synthetic-old', 到: 'synthetic-new' })).toBe(true)
  let page = await dawn.重开()
  await expect.poll(() => readFileSync(join(profile, 'startup.log'), 'utf8'), { timeout: 20_000 }).toContain('更新交接：5 条凭证已用这一版的钥匙重新加密')
  expect(existsSync(handoffFile)).toBe(false)
  const stored = JSON.parse(readFileSync(file, 'utf8'))
  expect(stored.encrypted).toBe(true)
  const restored = await dawn.app.evaluate(({ safeStorage }, values: Record<string,string>) => Object.fromEntries(Object.entries(values).map(([id, value]) => [id, safeStorage.decryptString(Buffer.from(value,'base64'))])), stored.entries)
  const { 'mcp:deleted:API_KEY': _deleted, ...remaining } = handed
  expect(restored).toEqual({ ...remaining, deepseek: 'synthetic-new-user-ds' })
  await expect(page.locator('.setup-wizard')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('handoff-complete.png') })
  page = await dawn.重开()
  await expect(page.locator('.setup-wizard')).toHaveCount(0)
  const metadata = await page.evaluate(async () => (await window.dawn!.invoke('listCredentials', {})).data)
  expect(metadata).toMatchObject({ configured: ['deepseek', 'openai'] })
})
