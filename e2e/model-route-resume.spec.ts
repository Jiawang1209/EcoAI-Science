import {test,expect,开一段临时会话} from './fixtures.js'

for (const history of [false,true]) {
 test(`跨 provider 选择在真实重启后继续使用（已有回复=${history}）`,async({dawn},info)=>{
  let page=dawn.page
  const configured=await page.evaluate(async()=>window.dawn!.invoke('setCredential',{providerId:'groq',secret:'fixture-groq-key'}))
  expect(configured.ok).toBe(true)
  await 开一段临时会话(page)
  await page.locator('.composer .model-pill').getByRole('button').click()
  await page.getByRole('menuitem',{name:/groq-mock/}).click()
  await expect(page.locator('.composer .model-pill')).toContainText('groq-mock')
  if(history){
   await page.locator("main.main textarea.composer-field").fill('重启前模型路由验证')
   await page.getByRole('button',{name:'发送',exact:true}).click()
   await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
  }
  const removed=await page.evaluate(async()=>window.dawn!.invoke('deleteCredential',{providerId:'deepseek'}))
  expect(removed.ok).toBe(true)
  page=await dawn.重开()
  await page.locator('.session-list .sess-item .row').first().click()
  await expect(page.locator('.composer .model-pill')).toContainText('groq-mock',{timeout:30000})
  await page.locator("main.main textarea.composer-field").fill('重启后继续使用所选模型')
  await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect(page.locator('.turns')).toContainText('重启后继续使用所选模型')
  await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
  // Background prompt suggestions have their own model requests.
  await expect.poll(() => dawn.chatRequests.length).toBe(history ? 2 : 1)
  expect(dawn.chatRequests.map(r=>(r as {body:{model:string}}).body.model)).toEqual(history?['groq-mock','groq-mock']:['groq-mock'])
  await page.screenshot({path:info.outputPath('model-route-restored.png')})
 })
}
