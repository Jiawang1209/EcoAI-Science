import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const injected=vi.hoisted(()=>({mode:'',owned:'',primary:new Error('injected copy failure'),cleanup:new Error('injected cleanup failure')}))
vi.mock('node:child_process',()=>({execFileSync:(file:string)=>{if(file==='/bin/cp')throw injected.primary;return ''}}))
vi.mock('node:fs',async original=>{
 const fs=await original<typeof import('node:fs')>();return{...fs,
  mkdtempSync:(prefix:string)=>{const dir=fs.mkdtempSync(prefix);if(prefix.includes('ecoai-handoff-isolated-'))injected.owned=dir;return dir},
  rmSync:((path:any,...args:any[])=>{if(injected.mode==='remove'&&String(path)===injected.owned)throw injected.cleanup;return(fs.rmSync as any)(path,...args)}),
  writeFileSync:((path:any,...args:any[])=>{if(injected.mode==='receipt'&&String(path).endsWith('/acceptance.json'))throw injected.cleanup;return(fs.writeFileSync as any)(path,...args)}),
 }
})
// @ts-expect-error public JavaScript rehearsal entry
import {runIsolatedHandoff} from '../../scripts/rehearse-isolated-handoff.mjs'

it.skipIf(process.platform!=='darwin').each(['remove','receipt'])('retains the primary failure when %s cleanup fails',async mode=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-handoff-errors-')),app=join(root,'owned.app')
 const paths=['Contents/MacOS/owned','Contents/Info.plist','Contents/Resources/app/dist/electron/main.js','Contents/Resources/app/dist/ui/index.html','Contents/_CodeSignature/CodeResources']
 try{
  for(const path of paths){const file=join(app,path);mkdirSync(file.slice(0,file.lastIndexOf('/')),{recursive:true});writeFileSync(file,'fixture')}
  injected.mode=mode
  const error=await runIsolatedHandoff(join(app,paths[0]!),join(root,'evidence')).then(()=>undefined,(e:unknown)=>e)
  expect(error).toBeInstanceOf(AggregateError)
  expect((error as AggregateError).errors.map((e:Error)=>e.message)).toEqual(expect.arrayContaining([injected.primary.message,injected.cleanup.message]))
  if(mode==='remove'){
   const receipt=JSON.parse(String(readFileSync(join(root,'evidence/acceptance.json'),'utf8')))
   expect(receipt.primaryError.message).toBe(injected.primary.message);expect(receipt.cleanupErrors.map((e:{message:string})=>e.message)).toContain(injected.cleanup.message)
  }
 }finally{injected.mode='';if(injected.owned)rmSync(injected.owned,{recursive:true,force:true});rmSync(root,{recursive:true,force:true})}
})
