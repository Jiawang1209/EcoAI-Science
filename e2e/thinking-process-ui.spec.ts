import { test, expect, 开一段临时会话, 在项目里开会话, 等进了对话 } from './fixtures.js'
import type { Locator, Page, TestInfo } from '@playwright/test'
import { stripVTControlCharacters } from 'node:util'

async function screenshot(page:Page,info:TestInfo,name:string){await page.screenshot({path:info.outputPath(name+'.png')})}
async function darkTheme(page:Page){
  await page.getByRole('button',{name:'设置',exact:true}).click()
  await page.getByRole('button',{name:'展开',exact:true}).click()
  await page.getByRole('radio',{name:'暗色',exact:true}).click()
  await expect(page.locator('html.dawn-dark')).toHaveCount(1)
  await page.getByRole('button',{name:'返回',exact:true}).click()
}
async function animated(icon:Locator){
  await expect(icon).toHaveAttribute('data-active','true')
  expect(await icon.locator('.brain-circuit-brain').evaluate(e=>e.getAnimations({subtree:true}).length)).toBe(0)
  expect(await icon.locator('.brain-circuit-wires').evaluate(e=>e.getAnimations({subtree:true}).length)).toBeGreaterThan(0)
}
async function alignedProcess(page:Page){
  const identity=page.locator('.response-identity').last(),head=page.locator('.response-process-head').last()
  const logo=await identity.locator('.service-mark').boundingBox(),brain=await head.locator('.brain-circuit-icon').boundingBox()
  const name=await identity.locator('.response-provider').boundingBox(),title=await head.locator('.response-process-title').boundingBox()
  expect(logo&&brain&&name&&title).toBeTruthy()
  expect(Math.abs(logo!.x-brain!.x),'process icons align with the model').toBeLessThan(1)
  expect(Math.abs(name!.x-title!.x),'process labels align with the model').toBeLessThan(1)
}
async function terminalClick(page:Page,label:string){
  const row=page.locator('.dock .xterm-rows>div').filter({hasText:label}).first()
  await expect(row).toBeVisible()
  const box=await row.boundingBox();if(!box)throw Error('missing terminal row')
  await page.mouse.click(box.x+70,box.y+box.height/2)
}

test.describe('shared thought icon and execution details',()=>{
  test.use({dawnOptions:{thinking:'检查已结束，正在整理目录和验证结果。',thinkingHoldMs:3500,toolCall:{toolName:'bash',args:{command:'printf PROCESS_DETAIL_OK'},repeat:2}}})

  test('conversation: only circuits flow; completion is static and both step levels toggle',async({dawn},info)=>{
    const {page}=dawn;await 开一段临时会话(page)
    await page.getByPlaceholder(/输入问题/).fill('检查项目并验证')
    await page.getByRole('button',{name:'发送',exact:true}).click()
    const group=page.locator('.response-process').last(),head=group.locator('.response-process-head'),icon=head.locator('.brain-circuit-icon')
    await animated(icon);await expect(page.locator('.waiting')).toHaveCount(0)
    if(await head.getAttribute('aria-expanded')==='false')await head.click()
    await expect(group.locator('.response-thought-text').last()).toContainText('整理目录')
    await alignedProcess(page);await screenshot(page,info,'01-conversation-thinking')
    await expect(icon).toHaveAttribute('data-active','false')
    expect(await icon.evaluate(e=>e.getAnimations({subtree:true}).length)).toBe(0)
    await expect(group).toHaveAttribute('data-complete','true')
    await expect(head).toHaveAttribute('aria-expanded','true')
    await expect(group.locator('.response-thought-text').last()).toContainText('整理目录')
    await expect(head).toContainText('已执行 2 步')
    await expect(group.locator('.tool')).toHaveCount(2)
    await group.locator('.tool-head').first().click()
    await expect(group.locator('.tool-body').first()).toContainText('PROCESS_DETAIL_OK')
    await screenshot(page,info,'02-conversation-expanded')
    await head.click();await expect(group.locator('.tool')).toHaveCount(0)
    await alignedProcess(page);await darkTheme(page)
    await screenshot(page,info,'03-conversation-dark')
    await page.setViewportSize({width:700,height:800});await alignedProcess(page)
    await screenshot(page,info,'10-conversation-aligned-narrow')
  })

  test('terminal: local SVG follows true thinking and mouse toggles group and tool without touching draft',async({dawn},info)=>{
    const {page}=dawn;await 在项目里开会话(page);await 等进了对话(page)
    await page.getByRole('button',{name:'终端面板',exact:true}).click()
    await expect.poll(async()=>stripVTControlCharacters(await page.locator('.dock .xterm-screen').innerText()).trimEnd().match(/[$#%]$/)!==null).toBe(true)
    await page.getByRole('button',{name:'EcoAI 模式',exact:true}).click()
    const area=page.locator('.dock .xterm-helper-textarea'),screen=page.locator('.dock .xterm-screen')
    await expect(screen).toContainText('> EcoAI')
    await area.focus();await page.keyboard.type('检查项目并验证');await page.keyboard.press('Enter')
    const icon=page.locator('.dock .terminal-thinking-anchor .brain-circuit-icon').last()
    await animated(icon);await screenshot(page,info,'04-terminal-thinking')
    await expect(icon).toHaveAttribute('data-active','false')
    expect(await icon.evaluate(e=>e.getAnimations({subtree:true}).length)).toBe(0)
    await area.focus();await page.keyboard.type('KEEP_DRAFT')
    await expect(screen).toContainText('已执行 2 步 · Shell')
    await expect(screen).not.toContainText('运行命令')
    await expect(screen).not.toContainText('PROCESS_DETAIL_OK')
    await screenshot(page,info,'09-terminal-collapsed')
    await terminalClick(page,'已执行 2 步 · Shell')
    await terminalClick(page,'运行命令')
    await expect(screen).toContainText('PROCESS_DETAIL_OK')
    await screenshot(page,info,'05-terminal-expanded')
    await terminalClick(page,'已执行 2 步 · Shell')
    await expect(screen).not.toContainText('运行命令')
    await expect(screen).toContainText('KEEP_DRAFT')
    await darkTheme(page)
    await expect(screen).toContainText('KEEP_DRAFT')
    await page.setViewportSize({width:900,height:750})
    await expect.poll(async()=>{
      const rows=await screen.locator('.xterm-rows>div').allTextContents()
      return rows.filter(row=>/输入.*输出.*缓存.*命中/.test(row)).length
    }).toBe(1)
    await expect(screen).not.toContainText('（跟随默认）')
    await screenshot(page,info,'06-terminal-dark-narrow')
    await page.getByRole('button',{name:'Normal 模式',exact:true}).click()
    await expect(page.locator('.dock .terminal-thinking-anchor')).toHaveCount(0)
  })

  test('homepage terminal mode uses the same static brain, flowing circuit and expandable steps',async({dawn},info)=>{
    const {page}=dawn
    await page.getByRole('button',{name:'首页',exact:true}).click()
    await page.getByRole('button',{name:'终端模式',exact:true}).click()
    const pane=page.locator('.main .terminal-workspace'),screen=pane.locator('.xterm-screen')
    await expect.poll(async()=>stripVTControlCharacters(await screen.innerText()).trimEnd().match(/[$#%]$/)!==null).toBe(true)
    await pane.getByRole('button',{name:'EcoAI 模式',exact:true}).click()
    await expect(screen).toContainText('> EcoAI')
    await pane.locator('.xterm-helper-textarea').focus()
    await page.keyboard.type('首页终端检查');await page.keyboard.press('Enter')
    const icon=pane.locator('.brain-circuit-icon').last()
    await animated(icon);await screenshot(page,info,'07-home-terminal-thinking')
    await expect(icon).toHaveAttribute('data-active','false')
    await terminalClick(page,'已执行 2 步 · Shell')
    await terminalClick(page,'运行命令')
    await expect(screen).toContainText('PROCESS_DETAIL_OK')
    await screenshot(page,info,'08-home-terminal-expanded')
  })
})

test.describe('English thinking with reduced motion',()=>{
  test.use({dawnOptions:{uiLanguage:'en',thinking:'Checking context and evidence.',thinkingHoldMs:6000,toolCall:{toolName:'bash',args:{command:'printf MOTION_DETAIL_OK'},repeat:2}}})
  test('reduced motion keeps complete static circuits while thinking remains active',async({dawn},info)=>{
    const {page}=dawn
    const enter=page.locator('.app-home').getByRole('button',{name:'Open workbench',exact:true})
    if(await enter.isVisible())await enter.click()
    await 在项目里开会话(page)
    await page.locator('main.main .composer textarea').fill('Check context and evidence')
    await page.getByRole('button',{name:'Send',exact:true}).click()
    const icon=page.locator('.response-process .brain-circuit-icon').last()
    await animated(icon)
    await expect(page.locator('.response-process-title').last()).toHaveText('Thinking')
    await page.emulateMedia({reducedMotion:'reduce'})
    await expect.poll(()=>icon.evaluate(e=>e.getAnimations({subtree:true}).length)).toBe(0)
    expect(await icon.locator('.brain-circuit-wires path').evaluateAll(paths=>paths.map(p=>getComputedStyle(p).strokeDasharray))).toEqual(['none'])
    await expect.poll(()=>icon.evaluate(e=>getComputedStyle(e.closest('.response-process')!).opacity)).toBe('1')
    await expect(icon).toHaveAttribute('data-active','true')
    await screenshot(page,info,'11-english-reduced-motion')
    await page.emulateMedia({reducedMotion:'no-preference'})
    await animated(icon)
    await expect(page.locator('.response-process').last()).toHaveAttribute('data-complete','true')
    await expect(page.locator('.response-process-head').last()).toContainText('Executed 2 steps')
    await expect(icon).toHaveAttribute('data-active','false')
    expect(await icon.evaluate(e=>e.getAnimations({subtree:true}).length)).toBe(0)
  })
})
