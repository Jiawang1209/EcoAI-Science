import type { Locator, Page } from '@playwright/test'
import { test, expect, 在项目里开会话 } from './fixtures.js'

async function open(page:Page) {
  await 在项目里开会话(page)
  await page.getByRole('button', {name:'切换 IDE',exact:true}).click()
  await expect(page.getByRole('region', {name:'代码编辑区'})).toBeVisible()
}

test('editor dividers drag, persist across relaunch and reset independently', async ({dawn}, info) => {
  let page = dawn.page
  const viewport = (width:number) => page.setViewportSize({width,height:900})
  const sidebar = () => page.getByRole('separator',{name:'调整侧栏宽度',exact:true})
  const editor = () => page.getByRole('separator',{name:'调整面板宽度',exact:true})
  const check = async (side:number, code:number) => {
    await expect(sidebar()).toHaveAttribute('aria-valuenow',String(side))
    await expect(editor()).toHaveAttribute('aria-valuenow',String(code))
    await expect.poll(async()=>Math.round((await page.locator('.right-dock').boundingBox())!.width)).toBe(code)
  }
  const drag = async (bar:Locator, dx:number) => {
    await bar.hover()
    const b = (await bar.boundingBox())!
    const x = b.x+b.width/2, y = b.y+180
    await page.mouse.move(x,y)
    await page.mouse.down()
    await expect(bar).toHaveClass(/dragging/)
    await page.mouse.move(x+dx,y,{steps:8})
    await page.mouse.up()
  }
  await viewport(1440)
  await open(page)
  // The two insets and two gutters use 32px. The editor and chat split what remains.
  await check(300,554)
  await expect.poll(async()=>Math.round((await page.locator('main.main').boundingBox())!.width)).toBe(554)
  await drag(sidebar(),-40)
  await check(260,574)
  await drag(editor(),100)
  await check(260,474)
  await page.screenshot({path:info.outputPath('chat-wide.png')})
  await page.getByRole('button',{name:'收起侧边栏',exact:true}).click()
  await expect(editor()).toHaveAttribute('aria-valuenow', String(Math.round(1416*474/1148)))
  await page.getByRole('button',{name:'展开侧边栏',exact:true}).click()
  await check(260,474)
  await viewport(900)
  await check(240,280)
  await viewport(1440)
  await check(260,474)
  page = await dawn.重开()
  await viewport(1440)
  await open(page)
  await check(260,474)
  await editor().dblclick()
  await check(260,574)
  await drag(editor(),-90)
  await check(260,664)
  await page.screenshot({path:info.outputPath('editor-wide.png')})
  await editor().press('Enter')
  await check(260,574)
  await sidebar().dblclick()
  await check(300,554)
})
