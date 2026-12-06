import { readFileSync, writeFileSync } from "node:fs"
import { test, expect, 在项目里开会话, 进坞, 进设置 } from "./fixtures.js"

async function checkComposer(area: import('@playwright/test').Locator, requireSingleRow = false) {
  // Resizing now changes several grid tracks. Measure settled boxes rather than
  // comparing controls from a later transition frame with an earlier card box.
  await area.page().locator('.app-shell .body').evaluate(async el => {
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    await Promise.all(el.getAnimations().map(animation => animation.finished.catch(() => {})))
  })
  const card = area.locator('.composer-card')
  await expect(card.locator('.composer-footer .composer-controls .send-btn')).toBeVisible()
  await expect(card.locator('.composer-footer .composer-tools .perm-pill')).toBeVisible()
  await expect(card.locator('.composer-environment .ws-chip')).toBeVisible()
  await expect(card.locator('.composer-environment .composer-location')).toBeVisible()
  const bounds = (await card.boundingBox())!
  const environment = (await card.locator('.composer-environment').boundingBox())!
  const input = (await card.locator('.composer-box').boundingBox())!
  const footer = (await card.locator('.composer-footer').boundingBox())!
  const send = (await card.locator('.send-btn').boundingBox())!
  const add = (await card.locator('.attach-trigger').boundingBox())!
  expect(environment.y + environment.height).toBeLessThanOrEqual(input.y + 1)
  expect(input.y + input.height).toBeLessThanOrEqual(footer.y + 1)
  const containerWidth = await card.evaluate(el => {
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      if (getComputedStyle(parent).containerType === 'inline-size') return parent.clientWidth
    }
    return window.innerWidth
  })
  const follow = await card.locator(".composer-footer").getAttribute("data-follow-main")
  const tools = (await card.locator('.composer-tools').boundingBox())!
  const controls = (await card.locator('.composer-controls').boundingBox())!
  const permission = (await card.locator('.composer-tools .perm-pill-trigger').boundingBox())!
  const modelButton = card.locator('.composer-controls button.model-trigger, .composer-controls .agent-pill > button')
  await expect(modelButton).toHaveCount(1)
  await expect(modelButton).toBeVisible()
  const model = (await modelButton.boundingBox())!
  const center = (box: {y: number; height: number}) => box.y + box.height / 2
  expect(Math.abs(center(permission) - center(add))).toBeLessThanOrEqual(2)
  expect(Math.abs(center(send) - center(model))).toBeLessThanOrEqual(2)
  const sameRow = Math.abs(center(controls) - center(tools)) <= 2
  // 首页与明确宽态不能无故换行；中窄态再按实际两组几何验收。
  if (requireSingleRow) expect(sameRow).toBe(true)
  if (sameRow) {
    expect(Math.abs(center(send) - center(add))).toBeLessThanOrEqual(2)
    expect(controls.x).toBeGreaterThanOrEqual(tools.x + tools.width)
  } else {
    // 分行也必须是完整下一行，不能靠局部重叠腾出空间。
    expect(controls.y).toBeGreaterThanOrEqual(tools.y + tools.height)
  }
  expect(send.y).toBeGreaterThanOrEqual(footer.y)
  expect(send.y + send.height).toBeLessThanOrEqual(footer.y + footer.height)
  expect(footer.y + footer.height).toBeLessThanOrEqual(bounds.y + bounds.height)
  const geometry = await card.locator('.composer-footer').evaluate(el => ({
    scroll: el.scrollWidth, width: el.clientWidth,
    overflow: Array.from(el.querySelectorAll('*')).filter(c => c.getBoundingClientRect().right > el.getBoundingClientRect().right).map(c => ({ cls: c.className, right: c.getBoundingClientRect().right, width: c.getBoundingClientRect().width, visible: getComputedStyle(c).visibility })),
  }))
  expect(geometry.scroll <= geometry.width, JSON.stringify(geometry)).toBe(true)
  for (const item of await card.locator('.attach-trigger, .ws-chip, .perm-pill-trigger, .composer-controls').all()) {
    const b = (await item.boundingBox())!
    expect(b.x).toBeGreaterThanOrEqual(bounds.x)
    expect(b.x + b.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1)
    expect(b.y).toBeGreaterThanOrEqual(bounds.y)
    expect(b.y + b.height).toBeLessThanOrEqual(bounds.y + bounds.height + 1)
  }
  return { containerWidth, follow, requireSingleRow, sameRow, bounds, environment, input, footer, tools, controls, permission, model, send, add, geometry }
}

test('确认稿：顶部环境与底部操作行在首页、主会话和窄侧边会话内完整可用', async ({ dawn }, info) => {
  const { page } = dawn
  const measurements = [{ area: 'home', width: await page.evaluate(() => innerWidth), ...await checkComposer(page.locator('.welcome'), true) }]
  await 在项目里开会话(page)
  await 进坞(page, '对话')
  const side = page.locator('.right-dock')
  await side.getByRole('button', { name: '另开一段', exact: true }).click()
  for (const width of [1920, 1280, 1080]) {
    await page.setViewportSize({ width, height: 900 })
    measurements.push({ area: 'main', width, ...await checkComposer(page.locator('main.main'), width === 1920) })
    measurements.push({ area: 'side', width, ...await checkComposer(side, width === 1920) })
    await page.screenshot({ path: info.outputPath(`composer-${width}.png`) })
  }
  writeFileSync(info.outputPath('composer-geometry.json'), JSON.stringify(measurements, null, 2) + '\n')
})

test('确认稿：品牌与折叠、快捷键按钮紧凑排列，收起后仍可展开，版本常驻全局右下角', async ({ dawn }) => {
  const { page } = dawn
  const toggle = page.locator('.side-toggle')
  const sash = page.getByRole('separator', { name: '调整侧栏宽度', exact: true })
  for (let i = 0; i < 4; i++) {
    await expect.poll(async () => {
      const brand = (await page.locator('.topbar .brand-stack').boundingBox())!
      const buttons = await Promise.all(['.side-toggle', '.shortcut-toggle'].map(selector => page.locator(selector).boundingBox()))
      const gaps = [buttons[0]!.x - brand.x - brand.width, ...buttons.slice(1).map((b, j) => b!.x - buttons[j]!.x - buttons[j]!.width)]
      // The new Home/brand group and navigation controls share the same 4px grid gap.
      return Math.max(...gaps.map((gap, index) => Math.abs(gap - 4)))
    }, { timeout: 2_000 }).toBeLessThanOrEqual(1)
    await sash.focus()
    await sash.press('ArrowLeft')
  }
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-label', '展开侧边栏')
  await expect(toggle).toBeVisible()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-label', '收起侧边栏')
  const version = page.locator('.statusbar .app-status-version')
  await expect(version).toContainText(JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version)
  await expect(page.locator('.topbar .app-status-version')).toHaveCount(0)
  const b = (await version.boundingBox())!
  expect(b.x + b.width).toBeGreaterThan(await page.evaluate(() => window.innerWidth - 24))
  await page.setViewportSize({ width: 900, height: 800 })
  await expect(version).toBeVisible()
})

test('确认稿：侧栏外壳、正文和右坞使用各自亮暗工作面', async ({ dawn }) => {
  const { page } = dawn
  await 在项目里开会话(page)
  await 进坞(page, '文件')
  const check = async () => {
    const colors = await page.evaluate(() => {
      const bg = (selector: string) => getComputedStyle(document.querySelector(selector)!).backgroundColor
      const token = (name: string) => {
        const probe = document.createElement('span')
        probe.style.backgroundColor = `var(--dawn-surface-${name})`
        document.body.append(probe)
        const color = getComputedStyle(probe).backgroundColor
        probe.remove()
        return color
      }
      return { sidebar: bg('.sidebar'), dock: bg('.right-dock'), main: bg('main.main'), shell: token('shell'), panel: token('panel'), chat: token('chat-content') }
    })
    for (const color of [colors.shell, colors.panel, colors.chat]) expect(color).not.toBe('rgba(0, 0, 0, 0)')
    expect(colors.sidebar).toBe(colors.shell)
    expect(colors.dock).toBe(colors.panel)
    expect(colors.main).toBe(colors.chat)
    expect(colors.dock).not.toBe(colors.sidebar)
  }
  await check()
  await 进设置(page, '外观')
  await page.getByRole('radio', { name: '暗色', exact: true }).click()
  await page.getByRole('button', { name: '返回', exact: true }).click()
  await expect(page.locator('html.dawn-dark')).toHaveCount(1)
  await check()
})
