import { test, expect, 在项目里开会话 } from './fixtures.js'
import { mkdirSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const quote = (value: string) => "'" + value.replace(/'/g, "'\\''") + "'"
test.describe('EcoAI homepage', () => {
  test.use({ dawnOptions: { showHome: true } })

  test('新窗口首页可直接进入工作台，项目为空也不创建任务', async ({ dawn }, info) => {
    const { page } = dawn
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    await expect(page.locator('.app-home-project-card').first()).toBeVisible()
    await expect(page.locator('.app-home-actions button')).toHaveCount(4)
    const actions = await page.locator('.app-home-actions button').evaluateAll(nodes => nodes.map(node => ({ y: node.getBoundingClientRect().y, height: node.getBoundingClientRect().height })))
    expect(new Set(actions.map(a => a.y)).size).toBe(1)
    expect(actions.every(a => a.height >= 40)).toBe(true)
    await page.screenshot({ animations: 'disabled', path: info.outputPath('home-light.png') })
    await page.getByRole('button', { name: '进入工作台', exact: true }).click()
    await expect(page.getByPlaceholder(/输入问题/)).toBeVisible()
    const tasks = await page.evaluate(async () => {
      const result = await window.dawn!.invoke('listTasks', {})
      if (!result.ok) throw new Error(JSON.stringify(result.error))
      return result.data
    })
    expect(tasks).toEqual([])
    await page.reload()
    await expect(page.getByPlaceholder(/输入问题/)).toBeVisible()
  })

  test('首页新建对话后可直接键入，不需要再点击输入框', async ({ dawn }) => {
    const { page } = dawn
    await page.getByRole('button', { name: '新建对话', exact: true }).click()
    const input = page.getByPlaceholder(/输入问题/)
    await expect(input).toBeFocused({ timeout: 1500 })
    await page.keyboard.type('直接键入的科研问题')
    await expect(input).toHaveValue('直接键入的科研问题')
  })

  test('项目终端运行真实 Shell，返回会话后保留原工作区', async ({ dawn }, info) => {
    const { page } = dawn
    await page.locator('.app-home-project-card .app-home-project').first().click()
    await page.getByRole('button', { name: 'EcoAI 首页', exact: true }).click()
    await page.getByRole('button', { name: '终端模式', exact: true }).click()
    const dock = page.locator('.dock')
    await expect(dock.locator('.xterm')).toBeVisible()
    const proof = join(dawn.workspace, 'home-terminal-cwd.txt')
    await dock.locator('.xterm-helper-textarea').focus()
    await page.keyboard.type('pwd > ' + quote(proof))
    await page.keyboard.press('Enter')
    await expect.poll(() => existsSync(proof)).toBe(true)
    expect(readFileSync(proof, 'utf8').trim()).toBe(dawn.workspace)
    await page.screenshot({ animations: 'disabled', path: info.outputPath('home-terminal-light.png') })
    await page.getByRole('button', { name: 'EcoAI 首页', exact: true }).click()
    await expect(page.getByRole('button', { name: '终端模式', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: '会话模式', exact: true }).click()
    await expect(dock).toHaveCount(0)
    await expect(page.getByPlaceholder(/输入问题/)).toBeVisible()
    await page.getByPlaceholder(/输入问题/).fill('在原项目里分析')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.locator('.turns')).toContainText('在原项目里分析')
    const task = await page.evaluate(async () => {
      const result = await window.dawn!.invoke('listTasks', {})
      if (!result.ok) throw new Error(JSON.stringify(result.error))
      return (result.data as { workspace?: string }[])[0]
    })
    expect(task?.workspace).toBe(dawn.workspace)
  })

  test('返回首页后从最近会话恢复原草稿', async ({ dawn }) => {
    const { page } = dawn
    await page.getByRole('button', { name: '新建对话', exact: true }).click()
    await 在项目里开会话(page)
    const composer = page.getByPlaceholder(/输入问题/)
    await composer.fill('未发送的科研分析草稿')
    await page.getByRole('button', { name: 'EcoAI 首页', exact: true }).click()
    await page.locator('.app-home-session').first().click()
    await expect(composer).toHaveValue('未发送的科研分析草稿')
  })

  test('超过六段最近会话可达，两列能独立滚动', async ({ dawn }) => {
    const { page } = dawn
    const folders = Array.from({ length: 18 }, (_, i) => join(dawn.workspace, `study-${i}`))
    for (const path of folders) mkdirSync(path)
    await page.evaluate(async paths => {
      const invoke = async (op: string, request: unknown): Promise<any> => {
        const result = await window.dawn!.invoke(op, request)
        if (!result.ok) throw new Error(JSON.stringify(result.error))
        return result.data
      }
      for (const workspace of paths) await invoke('openProject', { workspace })
      const { agents } = await invoke('getProviders', {})
      for (let i = 0; i < 10; i++) {
        const task = await invoke('createTask', { agentId: agents.find((a: { kind: string }) => a.kind === 'native').agentId })
        await invoke('renameSession', { sessionId: task.sessionId, title: `Home chat ${i}` })
      }
    }, folders)
    await page.reload()
    await expect(page.locator('.app-home-session')).toHaveCount(10)
    const projects = page.locator('section[aria-labelledby="app-home-projects"]')
    const sessions = page.locator('section[aria-labelledby="app-home-sessions"]')
    await expect(projects.locator('.app-home-project-card')).toHaveCount(19)
    await projects.hover(); await page.mouse.wheel(0, 900)
    await expect.poll(() => projects.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
    expect(await sessions.evaluate(el => el.scrollTop)).toBe(0)
    await sessions.hover(); await page.mouse.wheel(0, 900)
    await expect.poll(() => sessions.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
    await expect(page.locator('.app-home-session').last()).toBeInViewport()
  })


})

test.describe('Guide and homepage', () => {
  test.use({ dawnOptions: { showHome: true, showSetup: true } })
  test('先引导后首页，重开引导再回原页面', async ({ dawn }) => {
    const { page } = dawn
    await expect(page.getByRole('dialog', { name: '首次设置', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '先跳过', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '导航栏', exact: true }).click()
    await expect(page.getByRole('dialog', { name: '首次设置', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '先跳过', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    await page.getByRole('button', { name: '新建对话', exact: true }).click()
    await page.getByPlaceholder(/输入问题/).fill('引导前的空态草稿')
    await page.locator('.statusbar-setup').click()
    await page.getByRole('dialog', { name: '首次设置', exact: true }).getByRole('radio', { name: 'English', exact: true }).click()
    await page.getByRole('button', { name: 'Skip for now', exact: true }).click()
    await expect(page.locator('.main .composer textarea')).toHaveValue('引导前的空态草稿', { timeout: 1500 })
  })
})

test.describe('Remote conversation from home', () => {
  test.use({ dawnOptions: { showHome: true, fakeSsh: true } })
  test('首页显示远端地址并继续同一远端会话', async ({ dawn }) => {
    const { page } = dawn
    await page.evaluate(async () => {
      const invoke = async (op: string, request: unknown): Promise<any> => {
        const result = await window.dawn!.invoke(op, request)
        if (!result.ok) throw new Error(JSON.stringify(result.error))
        return result.data
      }
      const connection = await invoke('saveConnection', { label: 'Home remote', host: 'fake.example', username: 'dawn', secret: 'dawn' })
      await invoke('connectRemote', { id: connection.id })
      const { agents } = await invoke('getProviders', {})
      const session = await invoke('createRemoteSession', { connectionId: connection.id, agentId: agents.find((a: { kind: string }) => a.kind === 'native').agentId })
      await invoke('renameSession', { sessionId: session.sessionId, title: 'Home remote conversation' })
    })
    await page.reload()
    const remote = page.getByRole('group', { name: '远程工作区', exact: true })
    await expect(remote).toContainText('dawn@fake.example:/home/dawn')
    await remote.getByRole('button').click()
    await expect(page.locator('.conv-remote')).toBeVisible()
    await expect(page.locator('.conv-title')).toHaveText('Home remote conversation')
  })
})

test.describe("English dark homepage", () => {
  test.use({ dawnOptions: { showHome: true, uiLanguage: "en", theme: "dark" } })
  test('窄屏英文暗色首页保持入口可用且无横向溢出', async ({ dawn }, info) => {
    const { page } = dawn
    await page.setViewportSize({ width: 660, height: 800 })
    const home = page.locator('.app-home')
    await expect(home.getByRole('button', { name: 'Terminal mode', exact: true })).toBeVisible()
    await expect(home.getByRole('button', { name: 'Open project', exact: true })).toBeVisible()
    expect(await home.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    expect(await home.innerText()).not.toMatch(/[\u4e00-\u9fff]/)
    await page.screenshot({ animations: 'disabled', path: info.outputPath('home-narrow-dark-en.png') })
  })
})
