import {resolve} from 'node:path'
import {test,expect,进设置,开一段临时会话,用某个agent开一段,等进了对话} from './fixtures.js'
import type {Page} from '@playwright/test'
const models=(requests:unknown[])=>requests.map(r=>(r as {body:{model:string}}).body.model)
async function newTask(page:Page,text:string){
 await page.getByRole('button',{name:'新建任务',exact:true}).click()
 const dialog=page.getByRole('dialog',{name:'新建任务',exact:true})
 await dialog.getByRole('button',{name:'开始对话',exact:true}).click()
 await expect(dialog).toBeHidden()
 await send(page,text)
}
async function send(page:Page,text:string){
 await page.getByPlaceholder(/输入问题/).fill(text);await page.getByRole('button',{name:'发送',exact:true}).click()
 await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
 await expect(page.getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
}
test('新服务和明确切换决定后续任务，原会话不变且真实重启保留偏好',async({dawn},info)=>{
 let page=dawn.page
 await 开一段临时会话(page);await send(page,'原有对话保留原模型')
 await 进设置(page,'模型服务')
 await page.getByRole('button',{name:/添加模型服务/}).click()
 await page.getByLabel('筛选 provider').fill('groq');await page.getByLabel('pi 认识的 provider').selectOption('groq')
 await page.getByLabel('新服务的 API key').fill('fixture-groq-key');await page.getByRole('button',{name:'加进来'}).click()
 await expect(page.locator('.svc').filter({hasText:'groq'})).toHaveCount(1)
 await page.getByRole('button',{name:'返回',exact:true}).click()
 await expect(page.locator('.composer .model-pill')).toContainText('deepseek-flash')
 await newTask(page,'新任务采用新服务')
 await expect(page.locator('.composer .model-pill')).toContainText('llama-3.1-8b-instant')
 expect(models(dawn.chatRequests)).toEqual(['deepseek-flash','llama-3.1-8b-instant'])
 page=await dawn.重开();await newTask(page,'重启后保留默认服务')
 await expect(page.locator('.composer .model-pill')).toContainText('llama-3.1-8b-instant')
 expect(models(dawn.chatRequests)).toEqual(['deepseek-flash','llama-3.1-8b-instant','llama-3.1-8b-instant'])
 await page.locator('.composer .model-pill').getByRole('button').click()
 await page.getByRole('menuitem',{name:/deepseek-flash/}).click()
 await expect(page.locator('.composer .model-pill')).toContainText('deepseek-flash')
 await expect.poll(async()=>page.evaluate(async()=>{const r=await window.dawn!.invoke('getProviders',{});return r.ok?(r.data as {agents:{provider?:string}[]}).agents[0]?.provider:undefined})).toBe('deepseek')
 await newTask(page,'后续任务采用明确切换的服务')
 await expect(page.locator('.composer .model-pill')).toContainText('deepseek-flash')
 expect(models(dawn.chatRequests)).toEqual(['deepseek-flash','llama-3.1-8b-instant','llama-3.1-8b-instant','deepseek-flash'])
 await page.screenshot({path:info.outputPath('new-task-preference.png')})
})

test.describe('ACP转内置模型的新任务偏好',()=>{
 const fake=resolve(import.meta.dirname,'../scripts/fake-acp-agent.mjs')
 test.use({dawnOptions:{providersYaml:`agents:
  ds-chat:
    kind: native
    provider: deepseek
    model: deepseek-flash
    capabilities: [chat, exec]
  claude-acp:
    kind: acp
    command: node
    args: [${JSON.stringify(fake)}]
    capabilities: [chat, exec]
`}})
 test('ACP选择API后新任务立即采用最新provider',async({dawn})=>{
  const {page}=dawn
  const saved=await page.evaluate(async()=>window.dawn!.invoke('setCredential',{providerId:'groq',secret:'fixture-groq-key'}));expect(saved.ok).toBe(true)
  await page.reload();await 用某个agent开一段(page,/claude-acp/);await 等进了对话(page)
  await page.locator('.config-pill[data-config="model"] .sess-config-trigger').click()
  await page.locator('.config-pill[data-config="model"] .sess-config-menu').getByRole('menuitem',{name:'deepseek-flash',exact:true}).click()
  await expect(page.locator('.model-name')).toContainText('deepseek-flash')
  await newTask(page,'ACP切回后的新任务')
  expect(models(dawn.chatRequests).at(-1)).toBe('deepseek-flash')
 })
})
