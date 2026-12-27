import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
const key='dawn.global.workbench-proportions'
const sha=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
for(const ratio of [.2,.5])test(`opening a script restores proportions across constrained resize and restart: ${ratio}`,async({dawn},info)=>{
 let page=dawn.page
 const input=join(dawn.workspace,'proportion-input.py'),text='print("F14aw preserved input")\n'
 writeFileSync(input,text);const inputHash=sha(input)
 // A legitimate saved drag preference, read by the real startup path.
 await page.evaluate(({key,ratio})=>localStorage.setItem(key,JSON.stringify({dock:ratio})),{key,ratio})
 await 在项目里开会话(page)
 await page.setViewportSize({width:1080,height:900})
 await 进坞(page,'文件')
 await page.getByRole('button',{name:/^proportion-input\.py/}).click()
 await page.getByRole('button',{name:'编辑脚本',exact:true}).click()
 const pane=()=>page.getByRole('region',{name:'代码编辑区',exact:true})
 const editor=()=>pane().getByRole('textbox',{name:'脚本代码编辑器',exact:true})
 await expect(editor()).toHaveText(text.trim())
 const read=()=>page.evaluate(key=>({viewport:innerWidth,ratio:JSON.parse(localStorage.getItem(key)!).dock,width:document.querySelector<HTMLElement>('.body')!.style.getPropertyValue('--dawn-dock-w'),overflow:document.documentElement.scrollWidth>innerWidth}),key)
 await expect.poll(async()=>(await read()).width).toBe('374px')
 const narrow=await read()
 await page.screenshot({path:info.outputPath('constrained-open.png'),animations:'disabled'})
 await page.setViewportSize({width:1920,height:1000})
 // The IDE splits the remaining space independently of the saved file pane.
 const intended=ratio,expected=744
 await expect.poll(async()=>(await read()).viewport).toBe(1920)
 const beforeLayoutReady=await read()
 // The browser viewport changes before the resize-driven React layout commits.
 await expect.poll(async()=>(await read()).width).toBe(`${expected}px`)
 const wide=await read()
 await page.screenshot({path:info.outputPath('wide-open.png'),animations:'disabled'})
 writeFileSync(info.outputPath('resize-observations.json'),JSON.stringify({ratio,narrow,beforeLayoutReady,wide,intended,expected,inputHash,sourcePreserved:sha(input)===inputHash,modelRequests:dawn.requests.length},null,2))
 expect(narrow.viewport).toBe(1080);expect(narrow.width).toBe('374px');expect(narrow.overflow).toBe(false)
 expect(wide.ratio).toBe(intended);expect(wide.width).toBe(`${expected}px`);expect(wide.overflow).toBe(false)
 expect(sha(input)).toBe(inputHash);expect(dawn.requests).toHaveLength(0)
 page=await dawn.重开()
 await page.setViewportSize({width:1920,height:1000})
 const project=page.locator('.proj-list .proj-item').first()
 if(await project.locator('.proj-session-list').count()===0)await project.locator('.row').first().click()
 await project.locator('.proj-session-list .sess-item .row').first().click()
 await 进坞(page,'文件')
 await page.getByRole('button',{name:/^proportion-input\.py/}).click()
 await page.getByRole('button',{name:'编辑脚本',exact:true}).click()
 await expect(editor()).toHaveText(text.trim())
 await expect.poll(async()=>(await read()).width).toBe(`${expected}px`)
 expect((await read()).ratio).toBe(intended);expect(sha(input)).toBe(inputHash);expect(dawn.requests).toHaveLength(0)
 await page.screenshot({path:info.outputPath('restart-open.png'),animations:'disabled'})
 writeFileSync(info.outputPath('restart-observations.json'),JSON.stringify({afterRestart:await read(),restarts:1,inputPreserved:sha(input)===inputHash,modelRequests:dawn.requests.length},null,2))
})
