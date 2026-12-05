import {writeFileSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'

test('narrow preview header aligns controls while full filename and actions remain keyboard scrollable',async({dawn},info)=>{
 const {page,app,workspace}=dawn
 const name='a-very-long-full-scientific-analysis-script-filename.py',source='# preserved source\nprint(1)\n'
 writeFileSync(join(workspace,name),source)
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setContentSize(1440,900))
 await 在项目里开会话(page);await 进坞(page,'文件')
 const dock=page.locator('.right-dock')
 await dock.getByRole('button',{name:new RegExp(`^${name.replaceAll('.','\\.')}`)}).click()
 await expect(dock.locator('.preview-code')).toHaveAttribute('data-highlighted','true')
 await page.locator('.body').evaluate(el=>el.style.setProperty('--dawn-dock-w','280px'))
 await expect.poll(()=>dock.evaluate(el=>el.getBoundingClientRect().width)).toBe(280)
 const header=dock.locator('.preview-head'),close=header.getByRole('button',{name:'收起预览',exact:true}),filename=header.locator('.name'),actions=header.locator('.script-preview-actions')
 const measure=()=>header.evaluate(el=>{
  const box=(node:Element)=>{const r=node.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,centerY:r.y+r.height/2}}
  const scroll=(node:Element)=>({clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,clientHeight:node.clientHeight,offsetHeight:(node as HTMLElement).offsetHeight,scrollLeft:node.scrollLeft,scrollbarWidth:getComputedStyle(node).scrollbarWidth})
  return{head:box(el),name:box(el.querySelector('.name')!),close:box(el.querySelector('.preview-close-button')!),buttons:Array.from(el.querySelectorAll('.script-preview-actions button'),box),nameScroll:scroll(el.querySelector('.name')!),actionsScroll:scroll(el.querySelector('.script-preview-actions')!)}
 })
 const before=await measure()
 writeFileSync(info.outputPath('header-before-keyboard.json'),JSON.stringify(before,null,2))
 await page.screenshot({path:info.outputPath('narrow-header-before.png'),animations:'disabled'})
 expect(before.actionsScroll.scrollWidth).toBeGreaterThan(before.actionsScroll.clientWidth)
 expect(before.nameScroll.scrollWidth).toBeGreaterThan(before.nameScroll.clientWidth)
 for(const b of before.buttons)expect(Math.abs(b.centerY-before.close.centerY)).toBeLessThanOrEqual(1)
 expect(await filename.textContent()).toBe(name)
 await filename.focus();await filename.press('ArrowRight')
 await expect.poll(()=>filename.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0)
 const buttons=actions.getByRole('button')
 for(let i=0;i<await buttons.count();i++){
  if(i===0)await buttons.nth(i).focus()
  else await page.keyboard.press('Tab')
  await expect(buttons.nth(i)).toBeFocused()
  const box=(await buttons.nth(i).boundingBox())!,head=(await header.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(head.x)
  expect(box.x+box.width).toBeLessThanOrEqual(head.x+head.width+1)
  await expect(close).toBeVisible()
 }
 await expect.poll(()=>actions.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0)
 // A focused action may be partially clipped in a very narrow viewport; verify activation too.
 const expand=actions.getByRole('button',{name:'展开阅读',exact:true})
 await expect(expand).toBeFocused();await expand.press('Enter')
 const restore=actions.getByRole('button',{name:'还原',exact:true})
 await expect(restore).toBeVisible();await restore.press('Enter')
 await expect(expand).toBeFocused()
 await page.keyboard.press('Tab');await expect(close).toBeFocused()
 const after=await measure()
 writeFileSync(info.outputPath('header-after-keyboard.json'),JSON.stringify(after,null,2))
 await page.screenshot({path:info.outputPath('narrow-header-keyboard.png'),animations:'disabled'})
 await page.keyboard.press('Enter')
 await expect(header).toHaveCount(0)
 await expect(dock.getByRole('button',{name:new RegExp(`^${name.replaceAll('.','\\.')}`)})).toBeFocused()
 expect(readFileSync(join(workspace,name),'utf8')).toBe(source)
 expect(dawn.requests).toHaveLength(0)
})
