import { test, expect } from './fixtures.js'

test.use({ dawnOptions: { showSetup: true, providersYaml: 'agents: {}\n' } })
test('未配置启动不闪旧 agent 空态，直接进入四步向导，跳过后可重新打开', async ({ dawn }, info) => {
  const { page } = dawn
  await page.addInitScript(() => {
    const observed: string[] = []
    Object.assign(window, { startupEmptyStates: observed })
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        const text = node.textContent ?? ''
        if (/还没有可用的 agent|配置文件里没有 agent/.test(text)) observed.push(text)
      }
    }).observe(document, { subtree: true, childList: true })
  })
  await page.reload()
  const wizard = page.locator('.setup-wizard')
  await expect(wizard.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
  await expect(wizard.getByRole('list', { name: '设置进度' }).locator('li')).toHaveCount(4)
  expect(await page.evaluate(() => Reflect.get(window, 'startupEmptyStates'))).toEqual([])
  await page.screenshot({ path: info.outputPath('unconfigured-welcome.png'), animations: 'disabled' })
  await wizard.getByRole('button', { name: '先跳过', exact: true }).click()
  await expect(wizard).toHaveCount(0)
  await expect(page.locator('.app-shell:not([hidden])')).not.toContainText('还没有可用的 agent')
  await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '导航栏', exact: true }).click()
  await expect(wizard.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
})

test.describe('已有加密凭证的冷启动', () => {
  test.use({ dawnOptions: { showSetup: true } })
  test('已有完成状态在钥匙串核验前后都不重走介绍，手动重开仍说明坏密钥', async ({ dawn }, info) => {
    const { mkdirSync, writeFileSync, realpathSync } = await import('node:fs')
    const { join } = await import('node:path')
    const profile = join(dawn.dir, 'electron-user-data')
    mkdirSync(profile, { recursive: true })
    // Only seed this test's isolated profile. Playwright's Electron loader uses
    // --use-mock-keychain; the synthetic ciphertext never accesses real secrets.
    expect(realpathSync(await dawn.app.evaluate(({ app }) => app.getPath('userData')))).toBe(realpathSync(profile))
    writeFileSync(join(profile, 'credentials.json'), JSON.stringify({
      encrypted: true, entries: { deepseek: Buffer.from('SYNTHETIC_INVALID_CIPHERTEXT').toString('base64') },
    }), { mode: 0o600 })
    // Only the isolated profile receives the synthetic completion marker.
    await dawn.page.evaluate(() => localStorage.setItem('dawn.global.onboardingDone', '1'))
    const page = await dawn.重开()
    const credentials = () => page.evaluate(async () => {
      const w = window as unknown as { dawn: { invoke: (operation: string, request: unknown) => Promise<{ data?: { configured: string[]; verified?: boolean; broken?: string[] } }> } }
      return (await w.dawn.invoke('listCredentials', {})).data
    })
    expect(await credentials()).toMatchObject({ configured: ['deepseek'], verified: false })
    const wizard = page.locator('.setup-wizard')
    await expect(wizard).toHaveCount(0)
    await expect.poll(credentials, { timeout: 20_000 }).toMatchObject({ configured: [], verified: true, broken: ['deepseek'] })
    await expect(wizard).toHaveCount(0)
    await page.getByRole('button', { name: '导航栏', exact: true }).click()
    await expect(wizard.getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
    await page.screenshot({ path: info.outputPath('manual-broken-key-wizard.png'), animations: 'disabled' })
    await wizard.getByRole('button', { name: '下一页', exact: true }).click()
    await wizard.getByRole('button', { name: '下一页', exact: true }).click()
    await expect(wizard).toContainText('上一版保存的 key 解不开了')
  })
})

test.describe('同用户跨安装保留引导状态', () => {
  test.use({ dawnOptions: { showSetup: true, env: { DAWN_ONBOARDING_INSTALLATION_ID: 'installation-a' } } })
  test('首次进入后保存key不自动关闭，完成后重启和换安装标识均保留，手动重开不撤销接受', async ({ dawn }, info) => {
    let page = dawn.page
    const wizard = () => page.locator('.setup-wizard')
    await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
    await expect(wizard()).toContainText('第 1 步，共 4 步')
    await page.screenshot({ path: info.outputPath('recovered-key-welcome.png') })
    await wizard().getByRole('button', { name: '下一页', exact: true }).click()
    await expect(wizard().getByRole('heading', { name: '让研究工作在这里衔接' })).toBeVisible()
    await wizard().getByRole('button', { name: '下一页', exact: true }).click()
    await wizard().getByLabel('服务商', { exact: true }).selectOption('deepseek')
    await wizard().getByLabel('API key', { exact: true }).fill('sk-synthetic-install-test')
    await wizard().getByRole('button', { name: '保存', exact: true }).click()
    await expect(wizard()).toContainText('已填 deepseek')
    await wizard().getByRole('button', { name: '下一页', exact: true }).click()
    await expect(wizard().getByRole('heading', { name: '连接你的计算环境' })).toBeVisible()
    await wizard().getByRole('button', { name: '跳过，继续使用', exact: true }).click()
    await expect(wizard()).toHaveCount(0)
    page = await dawn.重开()
    await expect(wizard()).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    page = await dawn.重开('installation-b')
    await expect(wizard()).toHaveCount(0)
    const configured = await page.evaluate(async () => (await window.dawn!.invoke('listCredentials', {})).data)
    expect(configured).toMatchObject({ configured: ['deepseek'] })
    await page.getByRole('button', { name: '导航栏', exact: true }).click()
    await expect(wizard().getByRole('heading', { name: '欢迎使用 EcoAI-Science' })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('dawn.global.setupSkipped'))).toBe('1')
    page = await dawn.重开('installation-c')
    await expect(wizard()).toHaveCount(0)
    await page.screenshot({ path: info.outputPath('retained-onboarding.png') })
  })

  test('迁移其他安装的旧完成记录，保留旧键并在重启后生效', async ({ dawn }) => {
    await dawn.page.evaluate(() => {
      localStorage.setItem('dawn.global.onboardingDone.old-install', '1')
    })
    let page = await dawn.重开('migrated-install')
    await expect(page.locator('.setup-wizard')).toHaveCount(0)
    expect(await page.evaluate(() => [localStorage.getItem('dawn.global.onboardingDone'),localStorage.getItem('dawn.global.onboardingDone.old-install')])).toEqual(['1','1'])
    page = await dawn.重开('another-install')
    await expect(page.locator('.setup-wizard')).toHaveCount(0)
  })
})
