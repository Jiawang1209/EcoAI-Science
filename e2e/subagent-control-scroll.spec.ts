/** Actual Electron/Pi child and host receipts; geometry includes the dock's clipping boundary. */
import {writeFileSync} from 'node:fs'
import type {Locator} from '@playwright/test'
import {test,expect,在项目里开会话,CANNED_REPLY} from './fixtures.js'

test.use({dawnOptions:{gitInit:true}})

async function geometry(pane:Locator,tail:string){
 return pane.evaluate((node,marker)=>{
  const control=node.querySelector<HTMLElement>('.subagent-live-control')!
  const turns=node.querySelector<HTMLElement>('.subagent-turns')!
  const ask=node.querySelector<HTMLElement>('form.subagent-ask, .subagent-ask-why')!
  const receipt=control.querySelector<HTMLElement>('[data-steering-status]')!
  const rect=(el:Element)=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height,left:r.left,right:r.right}}
  const visible=(r:{top:number;bottom:number;left:number;right:number},el:Element)=>{
   let top=Math.max(0,r.top),bottom=Math.min(innerHeight,r.bottom),left=Math.max(0,r.left),right=Math.min(innerWidth,r.right)
   for(let p:Element|null=el;p;p=p.parentElement){const s=getComputedStyle(p),b=p.getBoundingClientRect();if(/auto|scroll|hidden|clip/.test(s.overflowY)){top=Math.max(top,b.top);bottom=Math.min(bottom,b.bottom)}if(/auto|scroll|hidden|clip/.test(s.overflowX)){left=Math.max(left,b.left);right=Math.min(right,b.right)}}
   return {height:Math.max(0,bottom-top),width:Math.max(0,right-left)}
  }
  const text=receipt.firstChild!,offset=text.textContent!.indexOf(marker)
  if(offset<0)throw new Error('Receipt tail marker missing')
  const range=document.createRange();range.setStart(text,offset);range.setEnd(text,offset+marker.length)
  return {viewport:{width:innerWidth,height:innerHeight},pane:rect(node),control:rect(control),turns:rect(turns),ask:rect(ask),controlVisible:visible(rect(control),control),turnsVisible:visible(rect(turns),turns),askVisible:visible(rect(ask),ask),tailVisible:visible(range.getBoundingClientRect(),receipt),clientHeight:control.clientHeight,scrollHeight:control.scrollHeight,scrollTop:control.scrollTop}
 },tail)
}

for(const size of [{width:1400,height:900},{width:1000,height:620}]){
 test(`long live correction keeps transcript and follow-up usable at ${size.width}x${size.height}`,async({dawn},info)=>{
  const {page,app}=dawn
  await app.evaluate(({BrowserWindow},bounds)=>BrowserWindow.getAllWindows()[0]!.setSize(bounds.width,bounds.height),size)
  await 在项目里开会话(page)
  await page.locator('main.main .composer textarea').fill('派子agent慢慢看')
  await page.getByRole('button',{name:'发送',exact:true}).click()
  const chip=page.locator('main.main .chip-group .chip').last()
  await expect(chip.locator('.chip-activity')).toContainText('sleep 15');await chip.click()
  const pane=page.locator('.subagent-pane'),control=pane.locator('.subagent-live-control')
  const tail='回执末尾标记',text='这是供布局验收阅读的长纠偏说明，请保留上下文并在工具结束后确认。'.repeat(45)+tail
  await pane.getByRole('textbox',{name:'实时纠偏',exact:true}).fill(text)
  await pane.getByRole('button',{name:'纠偏提交',exact:true}).click()
  await expect(pane.locator('[data-steering-status="accepted"]')).toContainText(tail)
  try{
   const before=await geometry(pane,tail)
   expect.soft(before.turnsVisible.height,'a full transcript row remains readable').toBeGreaterThanOrEqual(32)
   expect.soft(before.controlVisible.height,'live control stays within the clipped dock').toBeGreaterThanOrEqual(before.control.height-1)
   expect.soft(before.scrollHeight,'long receipts overflow their own scroll viewport').toBeGreaterThan(before.clientHeight)
   await control.evaluate(node=>{node.scrollTop=node.scrollHeight})
   const after=await geometry(pane,tail)
   expect.soft(after.scrollTop,'receipt area scrolls independently').toBeGreaterThan(0)
   expect.soft(after.tailVisible.height,'receipt tail is actually visible after scrolling').toBeGreaterThan(10)
   expect.soft(after.tailVisible.width).toBeGreaterThan(0)
   writeFileSync(info.outputPath('running-geometry.json'),JSON.stringify({before,after},null,2))
   await page.screenshot({path:info.outputPath('running-receipt-tail.png')})
  }finally{
   // Drain this actual child even when the layout assertions fail.
   await control.evaluate(node=>{node.scrollTop=0})
   await pane.getByRole('button',{name:'中止子任务',exact:true}).click()
   await expect(control.getByRole('status')).toContainText('子任务已结束并排空')
  }
  await control.evaluate(node=>{node.scrollTop=node.scrollHeight})
  const stopped=await geometry(pane,tail)
  expect.soft(stopped.turnsVisible.height).toBeGreaterThanOrEqual(32)
  expect.soft(stopped.askVisible.height,'follow-up stays inside the dock after draining').toBeGreaterThanOrEqual(stopped.ask.height-1)
  writeFileSync(info.outputPath('drained-geometry.json'),JSON.stringify(stopped,null,2))
  await pane.getByRole('textbox',{name:'接着问它',exact:true}).fill('请确认收到续问。')
  await pane.getByRole('button',{name:'接着问',exact:true}).click()
  await expect(pane.locator('.subagent-message.user').last()).toContainText('请确认收到续问。')
  await expect(pane.locator('.subagent-message.agent').last()).toContainText(CANNED_REPLY)
  await expect(pane.getByRole('textbox',{name:'接着问它',exact:true})).toBeEnabled()
  await expect(pane).not.toHaveAttribute('data-asking','1')
  await expect(control.getByRole('status')).toContainText('子任务已结束并排空')
  await page.screenshot({path:info.outputPath('drained-follow-up.png')})
 })
}
