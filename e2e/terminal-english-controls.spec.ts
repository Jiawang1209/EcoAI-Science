import {test,expect,在项目里开会话} from './fixtures.js'
import type {Page} from '@playwright/test'
import {stripVTControlCharacters} from 'node:util'
import {readFileSync,writeFileSync,existsSync,realpathSync} from 'node:fs'
import {join,sep} from 'node:path'
import {createHash} from 'node:crypto'
test.use({dawnOptions:{uiLanguage:'en',reply:Array.from({length:28},(_,i)=>`EN_REPLY_BODY_${i}`).join('\n\n')}})
async function open(page:Page,agent=false){
 const enter=page.locator('.app-home').getByRole('button',{name:'Open workbench',exact:true})
 if(await enter.isVisible())await enter.click()
 await 在项目里开会话(page);await expect(page.locator('.conv-title')).toBeVisible()
 await page.getByRole('button',{name:'Terminal panel',exact:true}).click()
 await expect.poll(async()=>/[$#%]$/.test(stripVTControlCharacters(await page.locator('.dock .xterm-screen').innerText()).trimEnd())).toBe(true)
 if(agent){await page.getByRole('button',{name:'EcoAI mode',exact:true}).click();await expect(page.locator('.dock .xterm-screen')).toContainText('> EcoAI')}
}
async function input(page:Page,text:string,send=false){await page.locator('.dock .xterm-helper-textarea').focus();await page.keyboard.type(text);if(send)await page.keyboard.press('Enter')}
async function chrome(page:Page){return page.locator('.terminal-conversation-actions').evaluate(el=>({group:el.querySelector('[role="group"]')?.getAttribute('aria-label'),buttons:Array.from(el.querySelectorAll('button')).map(b=>b.getAttribute('aria-label')),tips:Array.from(el.querySelectorAll('[role="tooltip"]')).map(t=>t.textContent)}))}
const common={group:'Terminal conversation actions',buttons:['Find in history','Export conversation']}
test('English Normal search renders translated controls and preserves unsent Shell input',async({dawn},info)=>{
 const {page,workspace}=dawn;await open(page)
 const rawBefore=dawn.requests.length,target=join(workspace,'en-unsent.txt'),screen=page.locator('.dock .xterm-screen')
 expect(existsSync(target)).toBe(false)
 await input(page,"printf 'EN_SEARCH_ALPHA\\nEN_SEARCH_BETA\\n'",true);await expect(screen).toContainText('EN_SEARCH_BETA')
 await input(page,'printf UNSENT_EN_DRAFT > en-unsent.txt')
 const actions=await chrome(page);await expect(page.locator('.terminal-conversation-actions .conv-export')).toBeDisabled()
 await page.locator('.terminal-conversation-actions button').first().click()
 const query=page.locator('.terminal-find input');await query.fill('EN_SEARCH_ALPHA')
 await expect(page.locator('.terminal-find [role="status"]')).toContainText(/\d+\/\d+/)
 const find=await page.locator('.terminal-find').evaluate(el=>({region:el.getAttribute('aria-label'),label:el.querySelector('input')?.getAttribute('aria-label'),placeholder:el.querySelector('input')?.getAttribute('placeholder'),buttons:Array.from(el.querySelectorAll('button')).map(b=>b.getAttribute('aria-label'))}))
 await page.screenshot({path:info.outputPath('normal-matches.png')})
 await query.press('Enter');await query.press('Shift+Enter');await page.locator('.terminal-find button').first().click();await page.locator('.terminal-find button').nth(1).click()
 await query.fill('USER_QUERY_不存在');await expect(page.locator('.terminal-find [role="status"]')).toContainText(/没有匹配结果|No matches/)
 const status=await page.locator('.terminal-find [role="status"]').innerText()
 await page.screenshot({path:info.outputPath('normal-no-matches.png')})
 await query.press('Escape');await expect(query).toBeHidden();await expect(screen).toContainText('printf UNSENT_EN_DRAFT > en-unsent.txt')
 expect(existsSync(target)).toBe(false);expect(dawn.requests.length).toBe(rawBefore)
 writeFileSync(info.outputPath('english-terminal.json'),JSON.stringify({mode:'normal',actions,find,noMatches:status,realPtyReady:true,draftPreserved:true,unsentFileAbsent:true,rawBefore,rawAfter:dawn.requests.length},null,2))
 expect.soft(actions).toEqual({...common,tips:['Search current terminal history','Enter EcoAI mode to export the conversation']})
 expect.soft(find).toEqual({region:'Search terminal history',label:'Search terminal history',placeholder:"Search the current terminal's history",buttons:['Previous match','Next match','Close terminal search']})
 expect.soft(status).toBe('No matches')
})
test('English EcoAI actions search and export the bound conversation without submitting its draft',async({dawn},info)=>{
 const {page}=dawn;await open(page,true);const screen=page.locator('.dock .xterm-screen')
 await input(page,'EN_AGENT_HISTORY 中文用户正文',true);await expect(screen).toContainText('EN_REPLY_BODY_27');await expect(screen).not.toContainText('生成中')
 const terminalId=await page.evaluate(()=>Object.keys(JSON.parse(sessionStorage.getItem('dawn.window.terminal-owner')||'{}'))[0]!)
 const state=await page.evaluate(async id=>(await window.dawn!.invoke('getTerminalAgentMode',{terminalId:id})as any).data,terminalId);expect(state.mode).toBe('dawn');expect(state.sessionId).toBeTruthy()
 const turns=()=>page.evaluate(async id=>(await window.dawn!.invoke('subscribeSession',{sessionId:id})as any).data.items.filter((x:any)=>x.type==='turn'&&x.who==='user').length,state.sessionId)
 expect(await turns()).toBe(1);await input(page,'UNSENT_AGENT_DRAFT')
 const actions=await chrome(page);await page.locator('.terminal-conversation-actions button').first().click();await page.keyboard.type('EN_AGENT_HISTORY')
 await expect(screen).toContainText('1/1');await page.keyboard.press('Enter');expect(await turns()).toBe(1);await page.keyboard.press('Escape')
 await expect(screen).toContainText('> EcoAI UNSENT_AGENT_DRAFT')
 await page.locator('.terminal-conversation-actions .conv-export').hover();await page.screenshot({path:info.outputPath('agent-export-control.png')})
 await page.locator('.terminal-conversation-actions .conv-export').click()
 const toast=page.locator('.terminal-conversation-actions [role="status"]');await expect(toast).toContainText('Exported 1 turns to ')
 const file=(await toast.innerText()).replace(/^Exported 1 turns to /,'')
 expect(realpathSync(file).startsWith(realpathSync(process.env.TMPDIR!)+sep)).toBe(true)
 const exported=readFileSync(file,'utf8')
 expect(exported).toContain('EN_AGENT_HISTORY 中文用户正文');expect(exported).toContain('EN_REPLY_BODY_27');expect(exported).not.toContain('UNSENT_AGENT_DRAFT');expect(await turns()).toBe(1)
 writeFileSync(info.outputPath('actual-export.md'),exported)
 writeFileSync(info.outputPath('english-terminal.json'),JSON.stringify({mode:'agent',actions,terminalId,sessionId:state.sessionId,realPtyReady:true,turns:await turns(),draftPreserved:true,exportedBoundConversation:true,exportPathOwned:true,exportSha256:createHash('sha256').update(exported).digest('hex'),rawRequests:dawn.requests.length},null,2))
 await page.screenshot({path:info.outputPath('agent-exported.png')})
 expect.soft(actions).toEqual({...common,tips:['Search current terminal history','Export the current EcoAI conversation']})
})
