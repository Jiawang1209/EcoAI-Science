import {writeFileSync} from 'node:fs'
import type {Page} from '@playwright/test'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'

test.use({dawnOptions:{reply:'```python\nprint(42)\n```'}})
async function settleLayout(page:Page){await page.locator('.body').evaluate(async el=>{
 await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
 await Promise.all(el.getAnimations().map(animation=>animation.finished.catch(()=>{})))
})}
const selectors=['.attach-trigger','.dock-toggle','.perm-pill-trigger','.ctx-meter-trigger','.model-trigger','.send-btn']
test('editor leaves composer tools and model controls on one row at normal desktop widths',async({dawn},info)=>{
 const {page,app}=dawn
 await 在项目里开会话(page)
 const main=page.locator('main.main')
 await main.getByPlaceholder(/输入问题/).fill('侧边编辑输入栏检查');await main.getByRole('button',{name:'发送',exact:true}).click()
 await page.getByRole('button',{name:'在旁边编辑',exact:true}).click()
 const footer=main.locator('.composer-footer'),measurements=[]
 for(const width of [1600,1280,1080]){
  await app.evaluate(({BrowserWindow},size)=>BrowserWindow.getAllWindows()[0]!.setContentSize(size,900),width)
  await expect.poll(()=>page.evaluate(()=>window.innerWidth)).toBe(width)
  await settleLayout(page)
  for(const selector of selectors)await expect(footer.locator(selector)).toBeVisible()
  const sample=await footer.evaluate((el,selectors)=>{const bounds=el.getBoundingClientRect();return{width:innerWidth,cardWidth:el.clientWidth,left:bounds.left,right:bounds.right,overflows:el.scrollWidth>el.clientWidth,controls:selectors.map(selector=>{const r=el.querySelector(selector)!.getBoundingClientRect();return{selector,x:r.x,y:r.y,width:r.width,height:r.height}})}},selectors)
  measurements.push(sample)
  await page.screenshot({path:info.outputPath(`editor-${width}.png`)})
 }
 writeFileSync(info.outputPath('editor-geometry.json'),JSON.stringify(measurements,null,2))
 for(const sample of measurements){
  const centers=sample.controls.map(r=>r.y+r.height/2)
  expect(Math.max(...centers)-Math.min(...centers),`footer wraps at ${sample.width}px; card ${sample.cardWidth}px`).toBeLessThanOrEqual(2)
  expect(sample.overflows).toBe(false)
  for(const box of sample.controls){expect(box.width).toBeGreaterThanOrEqual(15);expect(box.x).toBeGreaterThanOrEqual(sample.left-1);expect(box.x+box.width).toBeLessThanOrEqual(sample.right+1)}
 }
 await footer.locator('.perm-pill-trigger').click();await expect(page.getByRole('menu',{name:'工具权限',exact:true})).toBeVisible();await page.keyboard.press('Escape')
 await footer.locator('.model-trigger').click();await expect(page.getByRole('menu',{name:'切换模型',exact:true})).toBeVisible();await page.keyboard.press('Escape')
})

test('narrow permission and context controls retain accessible names and menus without losing the draft',async({dawn},info)=>{
 const {page,app}=dawn
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.setContentSize(1920,900))
 await 在项目里开会话(page);await 进坞(page,'对话')
 const side=page.locator('aside.right-dock');await side.getByRole('button',{name:'另开一段',exact:true}).click()
 await expect(side.locator('.side-chat-head')).toBeVisible()
 await side.evaluate(el=>{el.style.width='280px';el.style.maxWidth='280px'})
 await expect.poll(()=>side.evaluate(el=>el.getBoundingClientRect().width)).toBe(280)
 await settleLayout(page)
 const draft=side.getByPlaceholder(/输入问题/);await draft.fill('窄侧栏保留草稿')
 const footer=side.locator('.composer-footer'),permission=footer.locator('.perm-pill-trigger'),context=footer.locator('.ctx-meter-trigger')
 await expect(permission).toHaveAccessibleName(/请求批准|自动拦截|完全访问/);await expect(context).toHaveAccessibleName(/^上下文/)
 const appearance=await footer.evaluate(el=>({width:el.clientWidth,overflow:el.scrollWidth>el.clientWidth,permissionText:(el.querySelector('.perm-pill-trigger')as HTMLElement).innerText.trim(),contextText:(el.querySelector('.ctx-meter-trigger')as HTMLElement).innerText.trim()}))
 writeFileSync(info.outputPath('narrow-controls.json'),JSON.stringify(appearance,null,2));await side.screenshot({path:info.outputPath('narrow-light.png')})
 expect(appearance.overflow).toBe(false);expect(appearance.permissionText).toBe('');expect(appearance.contextText).toBe('')
 await permission.click();await expect(side.getByRole('menu',{name:'工具权限',exact:true})).toBeVisible();await page.keyboard.press('Escape')
 await context.click();await expect(side.getByRole('dialog',{name:'上下文',exact:true})).toBeVisible();await page.keyboard.press('Escape')
 await page.evaluate(()=>{document.documentElement.classList.remove('dawn-light');document.documentElement.classList.add('dawn-dark')})
 await side.screenshot({path:info.outputPath('narrow-dark.png')});await expect(draft).toHaveValue('窄侧栏保留草稿')
 expect(dawn.requests).toHaveLength(0)
})
