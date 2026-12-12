import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test, expect, 在项目里开会话 } from './fixtures.js'

for (const screen of ['welcome', 'conversation']) {
  test(`含替换符的附件名原样发送并展开引用 · ${screen}`, async ({ dawn }) => {
    const { page } = dawn
    if (screen === 'conversation') await 在项目里开会话(page)
    await page.evaluate(() => {
      const data = new DataTransfer()
      data.items.add(new File(['id,value\n1,2\n'], 'report$&.csv', { type: 'text/csv' }))
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    })
    const input = page.locator('.composer-box textarea').first()
    await expect(input).toHaveValue('@report$&.csv ')
    await input.fill((await input.inputValue()) + '检查这份附件')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
    expect(JSON.stringify(dawn.requests).includes('report$&amp;.csv')).toBe(true)
    await expect(page.locator('.turn').first()).toContainText('report$&.csv')
  })
}

test('特殊标点与大小写碰撞的外部附件均能发送，内容各自保留', async ({ dawn }) => {
  const { page, workspace } = dawn
  await 在项目里开会话(page)
  const inputs = [
    { name: 'DATA.csv', text: 'first' }, { name: 'data.csv', text: 'second' },
    { name: '数据（复核）@v2.csv', text: 'punctuation' },
  ]
  await page.evaluate(inputs => {
    const data = new DataTransfer()
    inputs.forEach(input => data.items.add(new File([input.text], input.name, { type: 'text/csv' })))
    document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  }, inputs)
  await expect(page.locator('.at-rail-row')).toHaveCount(3)
  const input = page.locator('.composer-box textarea').first()
  await input.fill((await input.inputValue()) + '逐一检查附件')
  await page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
  const root = join(workspace, '.dawn', 'attachments')
  const session = join(root, readdirSync(root)[0]!)
  const batch = join(session, readdirSync(session)[0]!)
  const marker = JSON.parse(readFileSync(join(batch, '.dawn-attachments.json'), 'utf8')) as { files: { 名: string; 原名: string }[] }
  expect(marker.files.map(file => readFileSync(join(batch, file.名), 'utf8'))).toEqual(inputs.map(input => input.text))
  expect(marker.files.map(file => file.原名)).toEqual(inputs.map(input => input.name))
  expect(JSON.stringify(dawn.requests)).toContain('数据_复核__v2.csv')
})

for (const screen of ['welcome', 'conversation']) {
  for (const mode of ['reordered', 'removed-prefix', 'repeated']) {
    test(`attachment reference boundaries: ${mode} · ${screen}`, async ({ dawn }) => {
      const { page } = dawn
      if (screen === 'conversation') await 在项目里开会话(page)
      await page.evaluate(() => {
        const data = new DataTransfer()
        data.items.add(new File(['short-file'], 'a.txt', { type: 'text/plain' }))
        data.items.add(new File(['long-file'], 'a.txt.bak', { type: 'text/plain' }))
        document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
      })
      const input = page.locator('.composer-box textarea').first()
      await expect(page.locator('.at-rail-row')).toHaveCount(2)
      const draft = mode === 'removed-prefix' ? '@a.txt.bak compare files' : mode === 'repeated' ? '@a.txt @a.txt.bak @a.txt compare files' : '@a.txt.bak @a.txt compare files'
      await input.fill(draft)
      await page.getByRole('button', { name: '发送', exact: true }).click()
      await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
      const actualWorkspace = await page.evaluate(async () => {
        const result = await window.dawn!.invoke('listTasks', {})
        if (!result.ok) throw new Error(JSON.stringify(result.error))
        const task = (result.data as { workspace?: string; scratchWorkspace?: string }[])[0]!
        return task.workspace ?? task.scratchWorkspace
      })
      expect(actualWorkspace).toBeTruthy()
      const root = join(actualWorkspace!, '.dawn', 'attachments')
      const owner = join(root, readdirSync(root)[0]!)
      const batch = join(owner, readdirSync(owner)[0]!)
      const marker = JSON.parse(readFileSync(join(batch, '.dawn-attachments.json'), 'utf8')) as { files: { 名: string; 原名: string }[] }
      expect(marker.files.map(file => file.原名)).toEqual(mode === 'removed-prefix' ? ['a.txt.bak'] : ['a.txt', 'a.txt.bak'])
      const strings = (value: unknown): string[] => typeof value === 'string' ? [value] : Array.isArray(value) ? value.flatMap(strings) : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []
      const prompts = strings(dawn.requests).join('\n')
      const sentPrompts = strings(dawn.requests).filter(value => value.includes('compare files'))
      expect(sentPrompts.length).toBeGreaterThan(0)
      for (const sent of sentPrompts) expect(sent).not.toMatch(/(^|\s)@a\.txt(?=\s|$)/)
      for (const file of marker.files) {
        const path = relative(actualWorkspace!, join(batch, file.名)).split('\\').join('/')
        expect(prompts).toContain(`workspace-reference path="${path}"`)
        expect(readFileSync(join(batch, file.名), 'utf8')).toBe(file.原名 === 'a.txt' ? 'short-file' : 'long-file')
      }
      // All remaining draft occurrences must become paths, including repeats.
      const userText = await page.locator('.turn').first().innerText()
      expect(userText).not.toMatch(/(^|\s)@a\.txt(?=\s|$)/)
    })
  }
}

for (const screen of ['welcome', 'conversation']) {
  test(`reserved attachment names and same-name FIFO · ${screen}`, async ({ dawn }) => {
    const { page } = dawn
    if (screen === 'conversation') await 在项目里开会话(page)
    const names = ['R', 'Py', 'Python', 'RPython', 'same.txt', 'same.txt']
    await page.evaluate(names => {
      const data = new DataTransfer()
      names.forEach((name, i) => data.items.add(new File(['file-' + i], name, { type: 'text/plain' })))
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
    }, names)
    const input = page.locator('.composer-box textarea').first()
    await expect(input).toHaveValue(names.map(name => '@' + name).join(' ') + ' ')
    await input.fill((await input.inputValue()) + 'inspect reserved attachments')
    await page.getByRole('button', { name: '发送', exact: true }).click()
    await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
    const workspace = await page.evaluate(async () => {
      const result = await window.dawn!.invoke('listTasks', {})
      if (!result.ok) throw new Error(JSON.stringify(result.error))
      const task = (result.data as { workspace?: string; scratchWorkspace?: string }[])[0]!
      return task.workspace ?? task.scratchWorkspace
    })
    const root = join(workspace!, '.dawn', 'attachments'), owner = join(root, readdirSync(root)[0]!)
    const batch = join(owner, readdirSync(owner)[0]!)
    const marker = JSON.parse(readFileSync(join(batch, '.dawn-attachments.json'), 'utf8')) as { files: { 名: string; 原名: string }[] }
    expect(marker.files.map(file => file.原名)).toEqual(names)
    const prompts = JSON.stringify(dawn.requests)
    expect(prompts).not.toContain('<run-code-request')
    marker.files.forEach((file, i) => {
      expect(readFileSync(join(batch, file.名), 'utf8')).toBe('file-' + i)
      expect(prompts).toContain(relative(workspace!, join(batch, file.名)).split('\\').join('/'))
    })
  })
}

test('attachment IPC rollback preserves a replacement batch and restores the draft for retry',async({dawn})=>{
 const {page,app}=dawn;await 在项目里开会话(page)
 await app.evaluate(({ipcMain})=>{
  const fs=process.getBuiltinModule('fs')!,path=process.getBuiltinModule('path')!,{syncBuiltinESMExports}=process.getBuiltinModule('module')!
  const original=fs.writeFileSync
  fs.writeFileSync=((...args:Parameters<typeof fs.writeFileSync>)=>{
   const target=String(args[0])
   if(path.basename(target)!=='rollback-proof.txt')return Reflect.apply(original,fs,args)
   const batch=path.dirname(target),protectedFile=path.join(batch,'replacement-owned.txt')
   fs.renameSync(batch,batch+'-original');fs.mkdirSync(batch)
   original(protectedFile,'preserve this replacement')
   ;(globalThis as unknown as {attachmentRollbackPath:string}).attachmentRollbackPath=protectedFile
   throw new Error('audit attachment rollback failure')
  }) as typeof fs.writeFileSync
  syncBuiltinESMExports()
  ipcMain.once('dawn:audit:restore-attachment-write',()=>{fs.writeFileSync=original;syncBuiltinESMExports()})
 })
 try{
  await page.evaluate(()=>{
   const data=new DataTransfer();data.items.add(new File(['retry bytes'],'rollback-proof.txt',{type:'text/plain'}))
   document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))
  })
  const input=page.locator('main.main .composer textarea')
  await expect(input).toHaveValue('@rollback-proof.txt ')
  await input.fill('@rollback-proof.txt retry attachment')
  await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect(page.getByText(/audit attachment rollback failure/).last()).toBeVisible()
  await expect(input).toHaveValue('@rollback-proof.txt retry attachment')
  const protectedFile=await app.evaluate(()=>(globalThis as unknown as {attachmentRollbackPath:string}).attachmentRollbackPath)
  expect(readFileSync(protectedFile,'utf8')).toBe('preserve this replacement')
  await app.evaluate(({ipcMain})=>{ipcMain.emit('dawn:audit:restore-attachment-write')})
  await page.getByRole('button',{name:'发送',exact:true}).click()
  await expect(page.getByText(/假模型已应答/).last()).toBeVisible()
  expect(readFileSync(protectedFile,'utf8')).toBe('preserve this replacement')
  expect(JSON.stringify(dawn.requests)).toContain('rollback-proof.txt')
 }finally{await app.evaluate(({ipcMain})=>{ipcMain.emit('dawn:audit:restore-attachment-write')})}
})
