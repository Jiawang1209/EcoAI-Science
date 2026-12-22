import { replaceEditorSource } from './code-editor-helpers.js'
import { test, expect, 在项目里开会话, 等进了对话 } from './fixtures.js'
import { startLoopbackSsh } from '../tests/helpers/loopback-ssh.js'
import { readFile, writeFile, chmod, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Page } from '@playwright/test'

async function invoke(page: Page, operation: string, request: unknown = {}): Promise<any> {
 return page.evaluate(async ({operation,request}) => {
  const response = await window.dawn!.invoke(operation,request)
  if(!response.ok) throw new Error(`${operation}: ${response.error?.message}`)
  return response.data
 }, {operation,request})
}

for (const language of ['python','R'] as const) {
 test.describe(`real ${language} editor`, () => {
  test.use({dawnOptions:{realKernels:true,reply:`\`\`\`${language === 'R' ? 'r' : 'python'}\n${language === 'R' ? 'print(42)' : 'print(42)'}\n\`\`\``}})
  test('local completion, shared kernel values, visible errors and interruption survive real execution', async ({dawn}, info) => {
   test.setTimeout(90000)
   const executable = language === 'R' ? '/usr/local/bin/R' : process.env.DAWN_TEST_PYTHON ?? '/usr/bin/python3'
   test.skip(!existsSync(executable), 'Explicit test interpreter unavailable')
   const {page}=dawn
   await invoke(page,'setInterpreter',{language,path:executable})
   await 在项目里开会话(page)
   await page.locator('.conversation .composer textarea').fill(`验证 ${language} 脚本编辑`)
   await page.getByRole('button',{name:'发送',exact:true}).click()
   await page.getByRole('button',{name:'在旁边编辑',exact:true}).click()
   const pane=page.getByRole('region',{name:'代码编辑区',exact:true}),editor=pane.getByRole('textbox',{name:'脚本代码编辑器',exact:true})
   await replaceEditorSource(editor, language==='R'?'mea':'pri');await editor.press('End');await editor.press('Control+Space')
   await expect(pane.locator('.cm-tooltip-autocomplete')).toContainText(language==='R'?'mean':'print')
   await editor.press('Tab');await expect(editor).toHaveText(language==='R'?'mean':'print')
   const run=async(code:string)=>{await replaceEditorSource(editor, code);await pane.getByRole('button',{name:'运行脚本',exact:true}).click()}
   await run(language==='R'?'shared_editor_value <- 41\ncat(shared_editor_value + 1)':'shared_editor_value = 41\nprint(shared_editor_value + 1)')
   await expect(pane.locator('.kout-text')).toContainText('42',{timeout:45000})
   await pane.getByRole('button',{name:'定位对话结果',exact:true}).click()
   const highlighted=page.locator('.turns [data-search-hit="true"]')
   await expect(highlighted).toContainText('42')
   await expect(highlighted).toBeInViewport()
   await run(language==='R'?'stop("editor failure proof")':'raise RuntimeError("editor failure proof")')
   const output=pane.getByRole('region',{name:'运行结果',exact:true})
   await expect(output).toContainText('editor failure proof')
   await expect(output.getByRole('button',{name:'转到报错行 L1',exact:true})).toBeVisible()
   await run(language==='R'?'cat("EDITOR_RUN_STARTED\\n"); flush.console(); Sys.sleep(30)':'import time\nprint("EDITOR_RUN_STARTED", flush=True)\ntime.sleep(30)')
   await expect(page.locator('.turns .kout-text').filter({hasText:'EDITOR_RUN_STARTED'}).first()).toBeVisible()
   await pane.getByRole('button',{name:'中断',exact:true}).click()
   await expect(pane).toContainText('已中断')
   await run(language==='R'?'cat(shared_editor_value + 3)':'print(shared_editor_value + 3)')
   await expect(pane.locator('.kout-text')).toContainText('44')
   await page.screenshot({path:info.outputPath(`editor-${language}-kernel-proof.png`)})
  })
 })
}

test.describe('real remote editor',()=>{
 test.use({dawnOptions:{reply:'```python\nprint("remote draft")\n```'}})
 test('creates and atomically replaces a remote script through the same SSH owner, preserves mode and exposes conflicts',async({dawn},info)=>{
  const ssh=await startLoopbackSsh({atomicRename:true})
  try {
   const {page}=dawn
   const connection=await invoke(page,'saveConnection',{label:'脚本远端隔离验收',host:ssh.host,port:ssh.port,username:ssh.username,secret:ssh.password})
   const providers=await invoke(page,'getProviders')
   await invoke(page,'createTask',{agentId:providers.agents.find((agent:any)=>agent.kind==='native').agentId,connectionId:connection.id})
   await page.reload()
   await page.getByRole('region',{name:'服务器',exact:true}).getByRole('button',{name:/新会话 刚刚/}).click()
   await 等进了对话(page)
   await page.locator('.conversation .composer textarea').fill('编辑远端脚本')
   await page.getByRole('button',{name:'发送',exact:true}).click()
   await page.getByRole('button',{name:'在旁边编辑',exact:true}).click()
   const pane=page.getByRole('region',{name:'代码编辑区',exact:true}),editor=pane.getByRole('textbox',{name:'脚本代码编辑器',exact:true})
   await pane.getByRole('textbox',{name:'脚本保存路径',exact:true}).fill('remote-analysis.py')
   await replaceEditorSource(editor, 'print("remote first")')
   await pane.getByRole('button',{name:'保存脚本',exact:true}).click()
   const path=join(ssh.workspace,'remote-analysis.py')
   const text=()=>readFile(path,'utf8').catch(()=>'')
   await expect.poll(text).toBe('print("remote first")')
   await chmod(path,0o751)
   await replaceEditorSource(editor, 'print("remote changed")')
   await pane.getByRole('button',{name:'保存脚本',exact:true}).click()
   await expect.poll(text).toBe('print("remote changed")')
   expect((await stat(path)).mode&0o777).toBe(0o751)
   await writeFile(path,'print("external remote writer")')
   await replaceEditorSource(editor, 'print("keep my draft")')
   await pane.getByRole('button',{name:'保存脚本',exact:true}).click()
   await expect(pane.getByRole('alert')).toContainText('保存冲突')
   expect(await text()).toBe('print("external remote writer")')
   await expect(editor).toContainText('keep my draft')
   await pane.getByRole('button',{name:'放弃草稿并重读',exact:true}).click()
   await expect(editor).toContainText('external remote writer')
   expect(ssh.connections).toBe(1)
   await page.screenshot({path:info.outputPath('remote-script-save-proof.png')})
  } finally {await ssh.close()}
 })
})
