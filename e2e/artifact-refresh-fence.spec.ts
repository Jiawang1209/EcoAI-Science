import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {test,expect,在项目里开会话,进坞} from './fixtures.js'
test.use({dawnOptions:{gitInit:true,toolCall:[
 {toolName:'write',args:{path:'outputs/first.csv',content:'x\n1\n'},when:'FIRST_ARTIFACT'},
 {toolName:'write',args:{path:'outputs/second.csv',content:'x\n2\n'},when:'SECOND_ARTIFACT'},
]}})
type Audit={captured:boolean;oldPaths:string[];newPaths:string[];release:()=>void}
for(const failure of [false,true])test(`late artifact refresh cannot replace a newer list (transport failure=${failure})`,async({dawn},info)=>{
 const {page,app,workspace}=dawn
 await 在项目里开会话(page)
 const owner=await page.getByRole('tablist',{name:'同一处的会话'}).getByRole('tab',{selected:true}).getAttribute('data-session');expect(owner).toBeTruthy()
 const input=join(workspace,'input.txt');writeFileSync(input,'preserve input\n');const before=readFileSync(input,'utf8')
 const main=page.locator('main.main'),dock=page.locator('aside.right-dock')
 async function send(text:string){await main.getByRole('textbox').fill(text);await main.getByRole('button',{name:'发送',exact:true}).click();await expect(main.getByRole('button',{name:'发送',exact:true})).toBeEnabled()}
 await send('FIRST_ARTIFACT: generate the first CSV.')
 await 进坞(page,'分析结果');await expect(dock.getByRole('button',{name:'outputs/first.csv',exact:true})).toBeVisible()
 await app.evaluate(({ipcMain},{owner,failure})=>{
  const channel='dawn:workbench:invoke',handlers=(ipcMain as unknown as {_invokeHandlers:Map<string,(...args:unknown[])=>Promise<unknown>>})._invokeHandlers,original=handlers.get(channel)
  if(!original)throw Error('Missing actual IPC handler')
  const state={captured:false,oldPaths:[] as string[],newPaths:[] as string[],release:()=>{}}
  ;(globalThis as unknown as {artifactRefreshAudit:typeof state}).artifactRefreshAudit=state
  ipcMain.removeHandler(channel)
  ipcMain.handle(channel,async(...args:unknown[])=>{
   const response=await original(...args) as {ok?:boolean;data?:{artifacts?:{path:string}[]}}
   if(args[1]!=='listArtifacts'||(args[2] as {sessionId?:string})?.sessionId!==owner||!response.ok)return response
   const paths=response.data?.artifacts?.map(a=>a.path)??[]
   if(!state.captured){state.captured=true;state.oldPaths=paths;return new Promise((resolve,reject)=>{state.release=()=>{failure?reject(Error('simulated delayed transport failure')):resolve(response)}})}
   state.newPaths=paths;return response
  })
 },{owner:owner!,failure})
 try{
  await dock.getByRole('button',{name:'刷新产物',exact:true}).click()
  await expect.poll(()=>app.evaluate(()=>(globalThis as unknown as {artifactRefreshAudit:Audit}).artifactRefreshAudit.captured)).toBe(true)
  await send('SECOND_ARTIFACT: generate the second CSV.')
  const second=dock.getByRole('button',{name:'outputs/second.csv',exact:true})
  await expect(second).toBeVisible()
  await expect.poll(()=>app.evaluate(()=>(globalThis as unknown as {artifactRefreshAudit:Audit}).artifactRefreshAudit.newPaths)).toContain('outputs/second.csv')
  await app.evaluate(()=>(globalThis as unknown as {artifactRefreshAudit:Audit}).artifactRefreshAudit.release())
  // The public refresh completion is the renderer-side barrier for applying this old response.
  await expect(dock.getByRole('button',{name:'刷新产物',exact:true})).toBeEnabled()
  const visible=await second.isVisible(),staleAlert=await dock.getByRole('alert').filter({hasText:'simulated delayed transport failure'}).count()
  const snapshots=await app.evaluate(()=>{const s=(globalThis as unknown as {artifactRefreshAudit:Audit}).artifactRefreshAudit;return{oldPaths:s.oldPaths,newPaths:s.newPaths}})
  expect(readFileSync(input,'utf8')).toBe(before);expect(readFileSync(join(workspace,'outputs/first.csv'),'utf8')).toBe('x\n1\n');expect(readFileSync(join(workspace,'outputs/second.csv'),'utf8')).toBe('x\n2\n')
  writeFileSync(info.outputPath('artifact-refresh.json'),JSON.stringify({owner,failure,conditions:'real Electron/Pi write tools and original backend lists; optional explicitly simulated transport rejection',...snapshots,visible,staleAlert,filesPreserved:true,requests:dawn.requests.length},null,2))
  await dock.screenshot({path:info.outputPath('after-old-refresh.png')})
  expect(visible).toBe(true);expect(staleAlert).toBe(0)
 }finally{await app.evaluate(()=>(globalThis as unknown as {artifactRefreshAudit?:Audit}).artifactRefreshAudit?.release())}
})
