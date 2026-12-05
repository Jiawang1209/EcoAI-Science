import {readFileSync, realpathSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {test, expect} from './fixtures.js'
import type {ResponseOf} from '../src/protocol/index.js'

const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
test.use({dawnOptions:{showHome:true}})
test('configured cold boot and manual guide reopen load real provider and model catalogs without rewriting credentials',async({dawn},info)=>{
  let page=dawn.page
  const profile=join(dawn.dir,'electron-user-data')
  expect(realpathSync(await dawn.app.evaluate(({app})=>app.getPath('userData')))).toBe(realpathSync(profile))
  // The fixture owns this profile and Electron uses mock keychain. No real key is read.
  const saved=await page.evaluate(async()=>{
    const result=await window.dawn!.invoke('setCredential',{providerId:'deepseek',secret:'sk-synthetic-guide-catalog'})
    localStorage.setItem('dawn.global.onboardingDone','1')
    return result.ok
  })
  expect(saved).toBe(true)
  page=await dawn.重开()
  expect(realpathSync(await dawn.app.evaluate(({app})=>app.getPath('userData')))).toBe(realpathSync(profile))
  const metadata=()=>page.evaluate(async()=>(await window.dawn!.invoke('listCredentials',{})).data)
  await expect.poll(metadata).toMatchObject({configured:['deepseek'],verified:true})
  await expect(page.getByRole('heading',{name:'EcoAI-Science',exact:true})).toBeVisible()
  await expect(page.locator('.setup-wizard')).toHaveCount(0)
  const files=[join(profile,'credentials.json'),join(dawn.dir,'providers.yaml')]
  const before=files.map(hash)
  const markers=()=>page.evaluate(()=>({completed:localStorage.getItem('dawn.global.onboardingDone'),skipped:localStorage.getItem('dawn.global.setupSkipped')}))
  const initialMarkers=await markers()
  const catalogResponse=await page.evaluate(async()=>await window.dawn!.invoke('listKnownProviders',{}))
  expect(catalogResponse.ok).toBe(true)
  const catalog=catalogResponse.data as ResponseOf<'listKnownProviders'>
  expect(catalog.providers).toContain('deepseek')
  const models=[...new Set([...(catalog.connections?.deepseek?.models??[]),...(catalog.models?.deepseek??[])])]
  expect(models.length).toBeGreaterThan(0)
  for(let opening=1;opening<=2;opening++){
    await page.getByRole('button',{name:'导航栏',exact:true}).click()
    const wizard=page.locator('.setup-wizard')
    await expect(wizard.getByRole('heading',{name:'欢迎使用 EcoAI-Science'})).toBeVisible()
    await wizard.getByRole('button',{name:'下一页',exact:true}).click()
    await wizard.getByRole('button',{name:'下一页',exact:true}).click()
    const providers=wizard.getByLabel('服务商',{exact:true})
    await expect.poll(()=>providers.locator('option').evaluateAll(nodes=>nodes.map(n=>(n as HTMLOptionElement).value).sort())).toEqual([...catalog.providers].sort())
    await providers.selectOption('deepseek')
    await expect.poll(()=>wizard.locator('#setup-models option').evaluateAll(nodes=>nodes.map(n=>(n as HTMLOptionElement).value))).toEqual(models)
    await expect(wizard.getByLabel('API key',{exact:true})).toHaveValue('')
    await page.screenshot({path:info.outputPath(`manual-guide-catalog-${opening}.png`),animations:'disabled'})
    await wizard.getByRole('button',{name:'先跳过',exact:true}).click()
    await expect(wizard).toHaveCount(0)
    expect(await markers()).toEqual(initialMarkers)
    expect(files.map(hash)).toEqual(before)
  }
  page=await dawn.重开()
  await expect(page.getByRole('heading',{name:'EcoAI-Science',exact:true})).toBeVisible()
  await expect(page.locator('.setup-wizard')).toHaveCount(0)
  await expect.poll(metadata).toMatchObject({configured:['deepseek'],verified:true})
  expect(await markers()).toEqual(initialMarkers)
  expect(files.map(hash)).toEqual(before)
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('sk-synthetic-guide-catalog')
  expect(dawn.requests).toHaveLength(0)
  await info.attach('catalog-observations',{body:JSON.stringify({profile,providerCount:catalog.providers.length,models,markers:initialMarkers,hashes:before,restarts:2,inferenceRequests:dawn.requests.length}),contentType:'application/json'})
})
