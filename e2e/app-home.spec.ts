import { test, expect, CANNED_REPLY, 在项目里开会话 } from './fixtures.js'
import { basename, join } from 'node:path'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import Database from 'better-sqlite3'

const quote = (value: string) => "'" + value.replace(/'/g, "'\\''") + "'"
test.describe('EcoAI homepage', () => {
  test.use({ dawnOptions: { showHome: true } })

  test('groups recent work by local date and keeps long titles and timestamps usable', async ({ dawn }, info) => {
    const { page } = dawn
    const titles = [
      '核对草地利用强度分级面积', '调整网络图的节点颜色与图例', '整理外业样点与遥感像元对应表',
      '筛选土壤碳循环的长期观测文献', '比较不同样本的网络拓扑指标',
      '补充结题报告中的数据来源，核对各年度外业记录与遥感影像的时间范围', '导出样地分布图',
    ]
    const ids = await page.evaluate(async ({ dir, titles }) => {
      const { invoke } = window.dawn!
      const original = (await invoke('listProjects', {})).data as { projectId: string; temporary?: boolean; workspace: string }[]
      const first = original.find(row => !row.temporary)!
      const updated = await invoke('updateProject', { projectId: first.projectId, name: '草地利用强度', favorite: true })
      if (!updated.ok) throw new Error(JSON.stringify(updated.error))
      const workspaces = [first.workspace]
      for (const name of ['样地监测', '文献整理', '微生物共现网络']) {
        const project = await invoke('createProject', { parentDirectory: dir, name, scienceLayout: false })
        if (!project.ok) throw new Error(JSON.stringify(project.error))
        workspaces.push((project.data as { workspace: string }).workspace)
      }
      const providers = (await invoke('getProviders', {})).data as { agents: { agentId: string }[] }
      const sessions = []
      for (const [index, title] of titles.entries()) {
        const workspace = workspaces[[0, 3, 0, 2, 3, 0, 0][index]!]!
        const task = await invoke('createTask', { agentId: providers.agents[0]!.agentId, workspace })
        if (!task.ok) throw new Error(JSON.stringify(task.error))
        const { sessionId } = task.data as { sessionId: string }
        const renamed = await invoke('renameSession', { sessionId, title })
        if (!renamed.ok) throw new Error(JSON.stringify(renamed.error))
        sessions.push(sessionId)
      }
      localStorage.setItem('dawn.global.theme', 'light')
      return sessions
    }, { dir: dawn.dir, titles })
    // Only the fixture database contains these empty conversations (no runs).
    const now = new Date(2026, 11, 16, 14, 56)
    const db = new Database(dawn.dbPath, { fileMustExist: true })
    try {
      const stamp = db.prepare('UPDATE sessions SET created_at = ? WHERE id = ?')
      ids.forEach((id, i) => {
        const minutes = [8, 42, 130, 1310, 1590, 3230, 370 * 1440][i]!
        expect(stamp.run(new Date(now.getTime() - minutes * 60_000).toISOString(), id).changes).toBe(1)
      })
    } finally { db.close() }
    await page.clock.setFixedTime(now)
    await page.setViewportSize({ width: 1180, height: 900 })
    await page.reload()
    const history = page.locator('.app-home-history')
    await expect(history.locator('.app-home-resume')).toContainText(titles[0]!)
    await expect(history.locator('h3')).toHaveText(['今天', '昨天', '更早'])
    await expect(history.locator('.app-home-history-row')).toHaveCount(6)
    const topics = await history.locator('.app-home-context').evaluateAll(nodes =>
      nodes.map(el => ({ x: el.getBoundingClientRect().left, color: getComputedStyle(el, '::before').filter })))
    expect(new Set(topics.map(item => item.x)).size).toBe(1)
    expect(new Set(topics.map(item => item.color)).size).toBe(3)
    const projects = page.locator('.app-home-list')
    const card = (name: string) => projects.locator('article').filter({ hasText: name })
    await expect(card('样地监测')).toContainText('暂无会话')
    await expect(card('草地利用强度').locator('time')).toHaveText('8分钟前')
    await expect(card('文献整理').locator('time')).toHaveText('昨天')
    for (const name of ['草地利用强度', '微生物共现网络', '文献整理']) {
      const color = await history.locator('.app-home-context').filter({ hasText: name }).first().evaluate(el => getComputedStyle(el, '::before').filter)
      expect(await card(name).locator('.app-home-folder').evaluate(el => getComputedStyle(el).filter)).toBe(color)
    }
    await expect(history.locator('time').last()).toContainText('2025')
    expect(await history.locator('time').last().evaluate(el => el.getBoundingClientRect().right <= el.parentElement!.getBoundingClientRect().right)).toBe(true)
    const long = history.getByText(titles[5]!, { exact: true })
    await expect(long).toHaveAttribute('title', titles[5]!)
    expect(await long.evaluate(el => el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis')).toBe(true)
    await page.screenshot({ animations: 'disabled', path: info.outputPath('recent-light.png') })
    const open = card('草地利用强度').locator('.app-home-project')
    await open.hover()
    await expect(page.getByRole('tooltip')).toHaveText(/[/\\]workspace$/)
    expect(await open.innerText()).not.toContain(dawn.workspace)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
    const more = card('草地利用强度').getByRole('button', { name: '项目操作：草地利用强度' })
    await more.click()
    await expect(page.getByRole('menuitem', { name: '项目设置：草地利用强度' })).toBeFocused()
    await page.screenshot({ animations: 'disabled', path: info.outputPath('project-more.png') })
    await page.keyboard.press('Escape')
    await expect(more).toBeFocused()
    await page.evaluate(() => localStorage.setItem('dawn.global.theme', 'dark'))
    await page.reload()
    await expect(page.locator('html')).toHaveClass(/dawn-dark/)
    await expect(history.locator('.app-home-resume')).toBeVisible()
    await page.screenshot({ animations: 'disabled', path: info.outputPath('recent-dark.png') })
    for (const width of [900, 390, 320]) {
      await page.setViewportSize({ width, height: 780 })
      expect(await projects.locator('article, .app-home-project').evaluateAll(nodes => nodes.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true)
      if (width <= 390) await projects.screenshot({ animations: 'disabled', path: info.outputPath(`projects-${width}.png`) })
      await history.locator('.app-home-resume').scrollIntoViewIfNeeded()
      expect(await history.locator('.app-home-session, time').evaluateAll(nodes => nodes.every(el => el.scrollWidth <= el.clientWidth + 1))).toBe(true)
      const target = width > 700 ? page : history
      await target.screenshot({ animations: 'disabled', path: info.outputPath(`recent-${width}.png`) })
    }
    await page.addInitScript(() => localStorage.setItem('dawn.global.lang', 'en'))
    await page.reload()
    await expect(history.locator('h3')).toHaveText(['Today', 'Yesterday', 'Earlier'])
    await expect(history.locator('.app-home-resume')).toContainText('8 minutes ago')
    await expect(card('文献整理')).toContainText('1 session')
    await projects.screenshot({ animations: 'disabled', path: info.outputPath('projects-english-320.png') })
    await history.screenshot({ animations: 'disabled', path: info.outputPath('recent-english-320.png') })
  })

  test('新窗口首页可直接进入工作台，项目为空也不创建任务', async ({ dawn }, info) => {
    const { page } = dawn
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    await expect(page.locator('.app-home-project-card').first()).toBeVisible()
    await expect(page.locator('.app-home-shell > header')).toHaveCount(0)
    const actions = await page.locator('.app-home-actions button').evaluateAll(buttons => buttons.map(button => ({ y: button.getBoundingClientRect().y, height: button.getBoundingClientRect().height, icon: button.querySelector('svg')!.getBoundingClientRect().width })))
    expect(actions).toHaveLength(4)
    expect(new Set(actions.map(action => action.y)).size).toBe(1)
    expect(actions.every(action => action.height >= 40 && action.icon >= 20)).toBe(true)
    const star = page.locator('.app-home-project-card').first().getByRole('button', { name: /^收藏项目：/ })
    await star.click()
    const favorites = page.getByRole('group', { name: '已收藏', exact: true })
    await expect(favorites.getByRole('button', { name: /^取消收藏项目：/ })).toHaveAttribute('aria-pressed', 'true')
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
    await page.getByRole('button', { name: '首页', exact: true }).click()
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
    await page.getByRole('button', { name: '首页', exact: true }).click()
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
    await page.getByRole('button', { name: '首页', exact: true }).click()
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

  test('launches at home, preserves chat drafts and returns from the four-step guide', async ({ dawn }, info) => {
    const { page } = dawn
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    await page.locator('.app-home').getByRole('button', { name: '新建对话', exact: true }).click()
    const field = page.locator('.composer textarea')
    await field.fill('只测试首页入口')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.getByText(CANNED_REPLY, { exact: false }).last()).toBeVisible()
    await field.fill('保留这份尚未发送的草稿')
    await page.getByRole('button', { name: '首页', exact: true }).click()
    const recent = page.locator('.app-home').getByRole('button', { name: /继续上次会话/ })
    await expect(recent).toContainText('只测试首页入口')
    await page.screenshot({ animations: 'disabled', path: info.outputPath('homepage-light.png') })
    await recent.click()
    await expect(field).toHaveValue('保留这份尚未发送的草稿')
    await page.locator('.app-statusbar').getByRole('button', { name: '导航栏', exact: true }).click()
    const wizard = page.locator('.setup-wizard')
    await expect(wizard.getByRole('heading', { name: '欢迎使用 EcoAI-Science', exact: true })).toBeVisible()
    await wizard.getByRole('button', { name: '先跳过', exact: true }).click()
    await expect(field).toHaveValue('保留这份尚未发送的草稿')
    await page.getByRole('button', { name: '首页', exact: true }).click()
    await page.locator('.app-home-status').getByRole('button', { name: '导航栏', exact: true }).click()
    await wizard.getByRole('button', { name: '先跳过', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'EcoAI-Science', exact: true })).toBeVisible()
    await page.setViewportSize({ width: 700, height: 700 })
    expect(await page.locator('.app-home').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await page.evaluate(() => document.documentElement.classList.add('dawn-dark'))
    await page.screenshot({ animations: 'disabled', path: info.outputPath('homepage-dark-narrow.png') })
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
