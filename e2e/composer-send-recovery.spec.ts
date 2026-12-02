import {existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import { test, expect, 在项目里开会话, type DawnFixture } from './fixtures.js'

async function holdFirstAttachmentSave(dawn:DawnFixture){
  await dawn.app.evaluate(({ipcMain})=>{
    // Wrap only this isolated app's existing handler, then delegate actual retries to it.
    const handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:unknown[])=>Promise<unknown>>})._invokeHandlers
    const original=handlers.get('dawn:shell:attach-save')
    if(!original)throw new Error('Actual attachment handler is missing')
    let first=true
    ipcMain.removeHandler('dawn:shell:attach-save')
    ipcMain.handle('dawn:shell:attach-save',(event,...args)=>{
      if(!first)return original(event,...args)
      first=false
      return new Promise((_resolve,reject)=>ipcMain.once('dawn:audit:reject-attachment',()=>reject(new Error('audit attachment failure'))))
    })
  })
}

test('a late attachment save failure preserves the next draft through real IPC', async ({ dawn },info) => {
  const { app, page } = dawn
  await 在项目里开会话(page)
  await holdFirstAttachmentSave(dawn)
  const input = page.locator('.conversation .composer textarea')
  await input.fill('first request')
  await input.evaluate(element => {
    const clipboard = new DataTransfer()
    clipboard.items.add(new File(['x,y\n1,2'], 'input.csv', { type: 'text/csv' }))
    element.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, clipboardData: clipboard }))
  })
  await expect(input).toHaveValue('first request @input.csv ')
  await input.press('Enter')
  await expect(input).toHaveValue('')
  await expect.poll(() => app.evaluate(({ ipcMain }) => ipcMain.listenerCount('dawn:audit:reject-attachment'))).toBe(1)
  await input.fill('new unsent request')
  await app.evaluate(({ ipcMain }) => { ipcMain.emit('dawn:audit:reject-attachment') })
  await expect(page.getByText(/audit attachment failure/)).toBeVisible()
  await expect(input).toHaveValue('first request @input.csv\n\nnew unsent request')
  await expect(page.locator('.conversation .composer')).toContainText('input.csv')
  await expect(page.getByText('正在等模型回话',{exact:true})).toHaveCount(0)
  await input.press('Escape')
  await page.screenshot({path:info.outputPath('recovered-new-draft.png')})
})

test('an unmounted owner claims its old attachment once, keeps another draft intact and resends through the actual handler',async({dawn},info)=>{
 const{page,app,workspace,requests}=dawn
 await 在项目里开会话(page);await holdFirstAttachmentSave(dawn)
 const owner=await page.getByRole('tab',{selected:true}).getAttribute('data-session')
 expect(owner).toBeTruthy()
 const input=page.locator('main.main .composer textarea')
 const paste=async(name:string,content:string)=>input.evaluate((element,{name,content})=>{
  const clipboard=new DataTransfer();clipboard.items.add(new File([content],name,{type:'text/csv'}))
  element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData:clipboard}))
 },{name,content})
 await input.fill('owner A failed');await paste('old.csv','x\n1\n');await input.press('Enter')
 await expect.poll(()=>app.evaluate(({ipcMain})=>ipcMain.listenerCount('dawn:audit:reject-attachment'))).toBe(1)
 await page.getByRole('button',{name:'在这里再开一段',exact:true}).click()
 const tabs=page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab')
 await expect(tabs).toHaveCount(2)
 const otherOwner=await page.getByRole('tab',{selected:true}).getAttribute('data-session')
 expect(otherOwner).not.toBe(owner)
 const originalTab=page.locator(`[role="tab"][data-session="${owner}"]`),otherTab=page.locator(`[role="tab"][data-session="${otherOwner}"]`)
 await input.fill('owner B draft');await paste('new.csv','x\n2\n')
 await app.evaluate(({ipcMain})=>{ipcMain.emit('dawn:audit:reject-attachment')})
 await expect.poll(()=>app.evaluate(({ipcMain})=>ipcMain.listenerCount('dawn:audit:reject-attachment'))).toBe(0)
 await expect(input).toHaveValue('owner B draft @new.csv ')
 await originalTab.click();await expect(input).toHaveValue('owner A failed @old.csv')
 await expect(input).not.toHaveValue(/new\.csv/)
 await otherTab.click();await expect(input).toHaveValue('owner B draft @new.csv ')
 await originalTab.click();await expect(input).toHaveValue('owner A failed @old.csv')
 await input.press('Enter')
 await expect.poll(()=>requests.length).toBeGreaterThan(0)
 await expect(page.locator('main.main').getByRole('button',{name:'停止',exact:true})).toHaveCount(0)
 await expect(input).toHaveValue('')
 // Check bytes saved by the actual original IPC handler inside the owned project.
 const attachmentRoot=join(workspace,'.dawn/attachments'),saved=existsSync(attachmentRoot)?readdirSync(attachmentRoot,{recursive:true}).filter(path=>typeof path==='string'&&path.endsWith('.csv')) as string[]:[]
 writeFileSync(info.outputPath('retry-probe.json'),JSON.stringify({owner,otherOwner,saved,requests},null,2))
 expect(saved).toHaveLength(1)
 expect(saved[0]).toMatch(/old\.csv$/)
 expect(readFileSync(join(attachmentRoot,saved[0]!),'utf8')).toBe('x\n1\n')
 const marker=JSON.parse(readFileSync(join(attachmentRoot,dirname(saved[0]!),'.dawn-attachments.json'),'utf8'))
 expect(marker.sessionId).toBe(owner)
 mkdirSync(info.outputPath('evidence'),{recursive:true})
 writeFileSync(info.outputPath('evidence','result.json'),JSON.stringify({actualElectron:true,realAttachmentRetry:true,otherOwnerPreserved:true,claimedOnce:true,owner,otherOwner,saved,marker},null,2))
 await page.screenshot({path:info.outputPath('owner-recovered-and-resent.png')})
})
