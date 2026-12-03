import {test,expect} from './fixtures.js'
import {mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import type {Page} from '@playwright/test'
async function call(page:Page,op:string,request:unknown={}){
 return page.evaluate(async({op,request})=>{const r=await window.dawn!.invoke(op as never,request as never);if(!r.ok)throw new Error(JSON.stringify(r));return r.data},{op,request}) as Promise<any>
}
test('连续搬目录保留同一会话的历史、所选模型和最终任务归属',async({dawn},info)=>{
 const {page}=dawn,dirs=['first','second','third'].map(name=>join(dawn.dir,name));dirs.forEach(path=>mkdirSync(path))
 const providers=await call(page,'getProviders'),created=await call(page,'createTask',{agentId:providers.agents[0].agentId})
 await page.reload();await page.locator('.session-list .sess-item .row').first().click()
 await page.getByPlaceholder(/输入问题/).fill('先记住：暗号是蓝鲸');await page.getByRole('button',{name:'发送',exact:true}).click()
 await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
 await call(page,'setSessionModel',{sessionId:created.sessionId,provider:'deepseek',model:'deepseek-v4-deep'})
 const moved=await Promise.all(dirs.map(workspace=>call(page,'setTaskWorkspace',{taskId:created.taskId,workspace})))
 expect(moved.map(task=>task.workspace)).toEqual(dirs)
 expect(existsSync(join(dirs[2]!,'.dawn/sessions',created.sessionId,'pi/settings.json'))).toBe(true)
 expect(existsSync(join(dirs[0]!,'.dawn/sessions',created.sessionId))).toBe(false)
 expect(existsSync(join(dirs[1]!,'.dawn/sessions',created.sessionId))).toBe(false)
 const task=(await call(page,'listTasks')).find((t:any)=>t.taskId===created.taskId);expect(task.workspace).toBe(dirs[2]);expect(task.sessionId).toBe(created.sessionId)
 await page.reload();await page.getByRole('button',{name:'third',exact:true}).click();await page.getByRole('button',{name:/^先记住：暗号是蓝鲸/}).click()
 await page.getByPlaceholder(/输入问题/).fill('还记得暗号吗');await page.getByRole('button',{name:'发送',exact:true}).click()
 await expect(page.locator('.turns')).toContainText('记得，暗号是蓝鲸')
 expect((dawn.requests.at(-1) as {body:{model:string}}).body.model).toBe('deepseek-v4-deep')
 await page.screenshot({path:info.outputPath('serialized-rehome.png')})
})
