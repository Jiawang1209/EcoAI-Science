import {mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {stripVTControlCharacters} from 'node:util'
import {test,expect,开一段临时会话,在项目里开会话,等进了对话,进坞,展开过程} from './fixtures.js'
import type {Page,Locator} from '@playwright/test'
test.afterEach(async({dawn},info)=>{
  if(info.status!==info.expectedStatus)await info.attach('selection-request-evidence',{body:JSON.stringify({requests:dawn.requests,terminalOwner:await dawn.page.evaluate(()=>sessionStorage.getItem('dawn.window.terminal-owner'))},null,2),contentType:'application/json'})
})
async function shot(page:Page,name:string){const shots=process.env['ECOAI_SELECTION_EVIDENCE']||test.info().outputPath('selection-evidence');mkdirSync(shots,{recursive:true});await page.screenshot({path:`${shots}/${name}.png`})}
async function selectText(page:Page,element:Locator){await element.selectText();await element.dispatchEvent('mouseup');await expect(page.getByRole('toolbar',{name:'选中文字操作'})).toBeVisible()}
async function checkSegments(toolbar: Locator) {
  const edges = await toolbar.evaluate(el => {
    const [left, right] = [...el.querySelectorAll('button')]
    const frame = getComputedStyle(el)
    const probe = document.createElement('span')
    document.body.append(probe)
    const tint = (percent: number) => {
      probe.style.color = `color-mix(in srgb, var(--dawn-accent) ${percent}%, var(--dawn-surface-elevated))`
      return getComputedStyle(probe).color
    }
    probe.style.color = 'var(--dawn-accent)'
    const accent = getComputedStyle(probe).color
    const border = tint(52), background = tint(6), hover = tint(17)
    probe.remove()
    const a = left!.getBoundingClientRect(), b = right!.getBoundingClientRect()
    const first = getComputedStyle(left!), second = getComputedStyle(right!)
    return {
      frame: frame.borderWidth,
      gap: b.left - a.right,
      divider: parseFloat(first.borderRightWidth) + parseFloat(second.borderLeftWidth),
      themed: second.borderLeftColor === border && frame.borderTopColor === border && frame.backgroundColor === background &&
        [left!, right!].every(button => getComputedStyle(button.querySelector('.icon')!).color === accent),
      fullHeight: b.height === el.clientHeight,
      hover,
    }
  })
  expect(edges).toMatchObject({ frame: '1px', gap: 0, divider: 1, themed: true, fullHeight: true })
  const buttons = toolbar.getByRole('button')
  await buttons.last().hover()
  await expect(buttons.last()).toHaveCSS('background-color', edges.hover)
  await expect(buttons.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
}
async function selectTerminalRow(page:Page,pane:Locator,text:string,exact=false){
  const row=pane.locator('.xterm-rows>div').filter({hasText:exact?new RegExp('^\\s*'+text+'\\s*$'):text}).first();await expect(row).toBeVisible();const box=(await row.boundingBox())!
  await page.mouse.move(box.x+1,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width-3,box.y+box.height/2,{steps:16});await page.mouse.up()
  await expect(page.getByRole('toolbar',{name:'选中文字操作'})).toBeVisible()
}
async function getTarget(page:Page){return page.evaluate(async()=>{
  const terminalId=Object.keys(JSON.parse(sessionStorage.getItem('dawn.window.terminal-owner')||'{}'))[0]!
  const r=await window.dawn!.invoke('getTerminalAgentMode',{terminalId}) as any
  return {terminalId,sessionId:r.data.sessionId as string}
})}
async function transcript(page:Page,sessionId:string){return page.evaluate(async sessionId=>(await window.dawn!.invoke('subscribeSession',{sessionId}) as any).data.items,sessionId)}
test('conversation selection adds removable context, preserves both drafts, navigates to source and sends only on Enter',async({dawn})=>{
  const {page}=dawn;await 开一段临时会话(page,'会话选中文字示例')
  const main=page.locator('main.main'),input=main.locator('textarea.composer-field')
  await expect(main.locator('.turn.agent').last()).toContainText('假模型已应答')
  await input.fill('保留原有草稿')
  await input.blur()
  const border=await main.locator('.composer-card').evaluate(e=>{const c=getComputedStyle(e);return{width:c.borderTopWidth,color:c.borderTopColor,outline:c.outlineStyle}})
  expect(border.width).toBe('1px');expect(border.color).not.toBe('rgba(0, 0, 0, 0)');expect(border.outline).toBe('none')
  const reply=main.locator('.turn.agent .md').first()
  const before=dawn.requests.length
  await selectText(page,reply);await shot(page,'01-chat-selection')
  const toolbar = page.getByRole('toolbar',{name:'选中文字操作'})
  await checkSegments(toolbar)
  const placement = await toolbar.evaluate(el => {
    const bar = el.getBoundingClientRect()
    const range = window.getSelection()!.getRangeAt(0).getBoundingClientRect()
    const buttons = el.querySelectorAll('button')
    return {
      centered: Math.abs(bar.left + bar.width / 2 - range.left - range.width / 2) < 1,
      above: bar.bottom < range.top,
      compact: bar.width - [...buttons].reduce((sum, b) => sum + b.getBoundingClientRect().width, 0) < 24,
    }
  })
  expect(placement).toEqual({centered:true,above:true,compact:true})
  await page.getByRole('button',{name:'添加到对话',exact:true}).click()
  await expect(main.getByLabel('待发引用')).toContainText('假模型已应答')
  await expect(input).toHaveValue('保留原有草稿');expect(dawn.requests.length).toBe(before)
  await main.getByRole('button',{name:'查看引用来源 1',exact:true}).click();await expect(main.locator('.turn.agent[data-search-hit="true"]')).toBeVisible()
  await main.getByRole('button',{name:'移除引用 1',exact:true}).click();await expect(main.getByLabel('待发引用')).toHaveCount(0);await expect(input).toHaveValue('保留原有草稿')
  await 进坞(page,'对话');const side=page.locator('aside.right-dock')
  await side.getByRole('button',{name:'另开一段',exact:true}).click();const sideInput=side.locator('textarea.composer-field');await expect(sideInput).toBeVisible();await sideInput.fill('保留侧边草稿')
  await selectText(page,reply);await page.getByRole('button',{name:'在侧边聊天中提问',exact:true}).click()
  await expect(side.getByLabel('待发引用')).toContainText('假模型已应答');await expect(sideInput).toHaveValue('保留侧边草稿');await expect(input).toHaveValue('保留原有草稿')
  expect(dawn.requests.length).toBe(before);await shot(page,'02-chat-side-quote')
  await sideInput.press('Enter');await expect(side.locator('.turn.user').last()).toContainText('引用（来源：会话文字片段）')
  await expect(side.locator('.turn.user').last()).toContainText('保留侧边草稿');await expect(side.getByLabel('待发引用')).toHaveCount(0)
  await expect(input).toHaveValue('保留原有草稿')
  await page.getByRole('button',{name:'设置',exact:true}).click()
  await page.getByRole('button',{name:'展开',exact:true}).click()
  await page.getByRole('radio',{name:'蓝',exact:true}).click()
  await page.getByRole('radio',{name:'暗色',exact:true}).click()
  await page.getByRole('button',{name:'返回',exact:true}).click()
  await page.setViewportSize({width:980,height:780});await selectText(page,reply);await shot(page,'03-chat-dark-narrow')
  await checkSegments(toolbar)
  await page.keyboard.press('Escape');await expect(page.getByRole('toolbar',{name:'选中文字操作'})).toHaveCount(0)
})
for(const home of [false,true])test(`${home?'homepage':'dock'} terminal selection keeps the editor, stages quotes and opens a side question`,async({dawn})=>{
  const {page}=dawn
  if(home){await page.getByRole('button',{name:'首页',exact:true}).click();await page.getByRole('button',{name:'终端模式',exact:true}).click()}
  else{await 在项目里开会话(page);await 等进了对话(page);await page.getByRole('button',{name:'终端面板',exact:true}).click()}
  const pane=page.locator('main.main .dock'),screen=pane.locator('.xterm-screen'),input=pane.locator('.xterm-helper-textarea')
  await expect.poll(async()=>stripVTControlCharacters(await screen.innerText()).trimEnd().match(/[$#%]$/)!==null).toBe(true)
  const marker=join(dawn.workspace,'QUOTE_MUST_STAY_ABSENT')
  expect(existsSync(marker)).toBe(false)
  const shellArg=(value:string)=>"'"+value.replace(/'/g,"'\\''")+"'"
  await input.focus();await page.keyboard.type('cd '+shellArg(dawn.workspace));await page.keyboard.press('Enter')
  await page.keyboard.type("printf '%s\\n' 'TERMINAL_SELECTION_SOURCE_OK' 'touch QUOTE_MUST_STAY_ABSENT'");await page.keyboard.press('Enter')
  const shellSource=pane.locator('.xterm-rows>div').filter({hasText:/^TERMINAL_SELECTION_SOURCE_OK/}).first();await expect(shellSource).toBeVisible()
  await selectTerminalRow(page,pane,'TERMINAL_SELECTION_SOURCE_OK')
  await expect(page.getByRole('button',{name:'添加到对话',exact:true})).toBeDisabled()
  const controlBefore=await page.evaluate(async terminalId=>(await window.dawn!.invoke('getTerminalControl',{terminalId}) as any).data,(await getTarget(page)).terminalId)
  await page.keyboard.press('Escape')
  const controlAfter=await page.evaluate(async terminalId=>(await window.dawn!.invoke('getTerminalControl',{terminalId}) as any).data,(await getTarget(page)).terminalId)
  expect(controlAfter.revision).toBe(controlBefore.revision)
  await pane.getByRole('button',{name:'EcoAI 模式',exact:true}).click();await expect(screen).toContainText('> EcoAI');const target=await getTarget(page)
  await input.focus();await page.keyboard.type('展示选区');await page.keyboard.press('Enter');await expect(screen).toContainText('假模型已应答')
  await input.focus();await page.keyboard.type('KEEP_TERMINAL_DRAFT')
  await selectTerminalRow(page,pane,'假模型已应答');await shot(page,home?'06-home-selection':'04-terminal-selection')
  await page.getByRole('button',{name:'添加到对话',exact:true}).click();await expect(pane.getByLabel('待发引用')).toContainText('假模型已应答');await expect(screen).toContainText('KEEP_TERMINAL_DRAFT')
  await pane.getByRole('button',{name:'查看引用来源 1',exact:true}).click();await expect(pane.getByRole('textbox',{name:'搜索终端历史内容'})).toHaveValue(/假模型已应答/)
  await pane.getByRole('textbox',{name:'搜索终端历史内容'}).press('Escape')
  if(!home){
    await pane.getByRole('button',{name:'返回会话',exact:true}).click()
    await expect(page.locator('main.main textarea.composer-field')).toBeVisible()
    await page.getByRole('button',{name:'终端面板',exact:true}).click()
    await expect(screen).toContainText('KEEP_TERMINAL_DRAFT')
    await expect(pane.getByRole('textbox',{name:'搜索终端历史内容'})).toHaveCount(0)
  }
  await input.focus();await page.keyboard.press('Enter')
  await expect.poll(async()=>JSON.stringify(await transcript(page,target.sessionId))).toContain('引用（来源：终端输出片段）')
  const records=await transcript(page,target.sessionId);expect(records.filter((x:any)=>x.type==='turn'&&x.who==='user').at(-1).text).toContain('KEEP_TERMINAL_DRAFT')
  await expect(pane.getByLabel('待发引用')).toHaveCount(0)
  await selectTerminalRow(page,pane,'假模型已应答');await page.getByRole('button',{name:'在侧边聊天中提问',exact:true}).click()
  const side=page.locator('aside.right-dock');await expect(side.getByLabel('待发引用')).toContainText('假模型已应答')
  await expect(side.locator('.turn.user')).toHaveCount(0);await expect(pane.locator('.xterm-helper-textarea')).toHaveCount(1)
  await expect(pane.locator('.terminal-model-anchor .service-mark').first()).toBeVisible()
  await shot(page,home?'07-home-side-quote':'05-terminal-side-quote')
  if(!home){
    await pane.getByRole('button',{name:'Normal 模式',exact:true}).click();await expect(screen).toContainText('TERMINAL_SELECTION_SOURCE_OK')
    await selectTerminalRow(page,pane,'touch QUOTE_MUST_STAY_ABSENT',true)
    await expect(page.getByRole('button',{name:'添加到对话',exact:true})).toBeEnabled()
    await page.getByRole('button',{name:'添加到对话',exact:true}).click()
    await expect(page.locator('main.main').getByLabel('待发引用')).toContainText('touch QUOTE_MUST_STAY_ABSENT')
    expect(existsSync(marker),'adding a Shell-looking selection must never execute it').toBe(false)
    await page.getByRole('button',{name:'在这里再开一段',exact:true}).click();await expect(page.locator('main.main textarea.composer-field')).toBeVisible()
    await expect(side.getByLabel('待发引用')).toBeVisible()
    await side.getByRole('button',{name:'查看引用来源 1',exact:true}).click()
    await expect(page.locator('main.main .dock')).toHaveAttribute('data-terminal-id',target.terminalId)
    await expect(page.locator('main.main .dock .xterm-screen')).toContainText('TERMINAL_SELECTION_SOURCE_OK')
    await expect(page.getByText('原终端已经关闭，引用原文仍保留',{exact:true})).toHaveCount(0)
  }
  expect(existsSync(marker)).toBe(false)
})

test.describe('thought and actual tool result selection',()=>{
  test.use({dawnOptions:{thinking:'THINKING_QUOTE_SOURCE',thinkingBeforeTools:true,thinkingHoldMs:700,toolCall:{toolName:'bash',args:{command:'printf TOOL_QUOTE_SOURCE_OK'}}}})
  test('quotes thought fragments and real tool output without sending and reopens their sources',async({dawn})=>{
    const {page}=dawn;await 开一段临时会话(page,'检查思考和执行结果')
    const main=page.locator('main.main'),process=main.locator('.response-process').last(),head=process.locator('.response-process-head')
    await expect(main.locator('.turn.agent').last()).toContainText('假模型已应答')
    await expect(process).toHaveAttribute('data-complete','true')
    await 展开过程(main,await main.locator('.response-process').count()-1)
    const thought=process.locator('.response-thought').first()
    if(!await thought.evaluate((element:HTMLDetailsElement)=>element.open))await thought.locator('summary').click()
    const input=main.locator('textarea.composer-field');await input.fill('保留引用期间的草稿')
    const usersBefore=await main.locator('.turn.user').count()
    await selectText(page,thought.locator('.response-thought-text'))
    await page.getByRole('button',{name:'添加到对话',exact:true}).click()
    await expect(main.getByLabel('待发引用')).toContainText('THINKING_QUOTE_SOURCE')
    await expect(main.getByLabel('待发引用')).toContainText('思考片段')
    await main.getByRole('button',{name:'查看引用来源 1',exact:true}).click()
    await expect(process.locator('.response-thought[data-search-hit="true"]')).toBeVisible()
    const tool=process.locator('.tool').first()
    if(await tool.locator('.tool-head').getAttribute('aria-expanded')==='false')await tool.locator('.tool-head').click()
    await selectText(page,tool.locator('.tool-result'))
    await page.getByRole('button',{name:'添加到对话',exact:true}).click()
    await expect(main.getByLabel('待发引用')).toContainText('TOOL_QUOTE_SOURCE_OK')
    await expect(main.getByLabel('待发引用')).toContainText('执行步骤片段')
    await expect(input).toHaveValue('保留引用期间的草稿')
    await expect(main.locator('.turn.user')).toHaveCount(usersBefore)
    await head.click();await expect(process.locator('.tool')).toHaveCount(0)
    await main.getByRole('button',{name:'查看引用来源 2',exact:true}).click()
    await expect(process.locator('.tool-result')).toBeVisible()
    await expect(process.locator('.tool-result')).toContainText('TOOL_QUOTE_SOURCE_OK')
    await expect(thought.locator('.response-thought-text')).toBeVisible()
    await shot(page,'08-thought-and-tool-quotes')
  })
})


test.describe('multi-block reply quotation source',()=>{
  test.use({dawnOptions:{reply:'QUOTE_FIRST_PARAGRAPH\n\nQUOTE_SECOND_PARAGRAPH\n\n- QUOTE_FIRST_LIST_ITEM\n- QUOTE_SECOND_LIST_ITEM\n\nQUOTE_FIRST_LINE  \nQUOTE_SECOND_LINE'}})
  test('locates the original reply after a real Chromium selection crosses paragraphs, list items and a line break',async({dawn})=>{
    const {page}=dawn;await 开一段临时会话(page,'检查跨段正文引用')
    const main=page.locator('main.main'),reply=main.locator('.turn.agent').last(),markdown=reply.locator('.md')
    await expect(markdown).toContainText('QUOTE_SECOND_LINE')
    await expect(markdown.locator('li')).toHaveCount(2)
    await expect(markdown.locator('br')).toHaveCount(1)
    const input=main.locator('textarea.composer-field')
    // A real draft also prevents the unrelated idle next-prompt suggestion request.
    await input.fill('KEEP_MULTIBLOCK_QUOTE_DRAFT')
    const before=dawn.requests.length
    const selected=await markdown.evaluate(element=>{
      const paragraphs=element.querySelectorAll('p'),first=paragraphs[0]!,last=paragraphs[paragraphs.length-1]!
      const range=document.createRange();range.setStart(first,0);range.setEnd(last,last.childNodes.length)
      const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range)
      return {text:selection.toString(),textContent:element.textContent??''}
    })
    expect(selected.text).toContain('QUOTE_FIRST_PARAGRAPH')
    expect(selected.text).toContain('QUOTE_SECOND_LINE')
    expect(selected.text).toMatch(/\n/)
    expect(selected.textContent.includes(selected.text)).toBe(false)
    await markdown.dispatchEvent('mouseup')
    await expect(page.getByRole('toolbar',{name:'选中文字操作'})).toBeVisible()
    await page.getByRole('button',{name:'添加到对话',exact:true}).click()
    await expect(main.getByLabel('待发引用')).toContainText('QUOTE_FIRST_PARAGRAPH')
    await main.getByRole('button',{name:'查看引用来源 1',exact:true}).click()
    await expect(reply).toHaveAttribute('data-search-hit','true')
    await expect(reply).toBeInViewport()
    await expect(main.getByText(/无法定位这段引用/)).toHaveCount(0)
    expect(dawn.requests.length).toBe(before)
    await expect(input).toHaveValue('KEEP_MULTIBLOCK_QUOTE_DRAFT')
    await shot(page,'09-multiblock-quote-source')
  })
})


test.describe('running thinking quotation survives turn absorption',()=>{
  test.use({dawnOptions:{thinking:'RUNNING_THOUGHT_SOURCE before the first tool',thinkingBeforeTools:true,thinkingHoldMs:6000,toolCall:{toolName:'bash',args:{command:'printf RUNNING_QUOTE_TOOL_OK'}}}})
  test('captures the original running fragment and locates it after the next model turn absorbs it',async({dawn})=>{
    const {page}=dawn;await 开一段临时会话(page)
    const main=page.locator('main.main'),input=main.locator('textarea.composer-field')
    await input.fill('核查运行中的思考引用');await input.press('Enter')
    const process=main.locator('.response-process').last(),head=process.locator('.response-phase-head')
    await expect(head).toBeVisible();await head.click()
    const thought=process.locator('.response-thought').first()
    await expect(thought.locator('.response-thought-text')).toContainText('RUNNING_THOUGHT_SOURCE')
    if(!await thought.evaluate((element:HTMLDetailsElement)=>element.open))await thought.locator('summary').click()
    const originalSource=await thought.getAttribute('data-source-turn-id')
    await expect(process.locator('.brain-circuit-icon')).toHaveAttribute('data-active','true')
    await input.fill('DRAFT_WITH_RUNNING_QUOTE')
    await selectText(page,thought.locator('.response-thought-text'))
    await page.getByRole('button',{name:'添加到对话',exact:true}).click()
    await expect(main.getByLabel('待发引用')).toContainText('RUNNING_THOUGHT_SOURCE')
    await expect(main.locator('.turn.agent').last()).toContainText('假模型已应答',{timeout:30000})
    const whole=process.locator('.response-process-head')
    if(await whole.getAttribute('aria-expanded')==='true')await whole.click()
    await expect(process.locator('.response-thought')).toHaveCount(0)
    const before=dawn.requests.length
    await main.getByRole('button',{name:'查看引用来源 1',exact:true}).click()
    const located=process.locator(`[data-source-turn-id="${originalSource}"]`)
    await expect(located).toHaveAttribute('data-search-hit','true')
    await expect(located.locator('.response-thought-text')).toBeVisible()
    await expect(located).toBeInViewport()
    await expect(input).toHaveValue('DRAFT_WITH_RUNNING_QUOTE')
    await expect(main.getByText(/无法定位这段引用/)).toHaveCount(0)
    expect(dawn.requests.length).toBe(before)
    await shot(page,'10-running-thought-absorbed-source')
  })
})
