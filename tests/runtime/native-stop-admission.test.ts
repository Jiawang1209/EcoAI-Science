import { expect, it } from 'vitest'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NativeRuntime } from '../../src/runtime/native.js'
// @ts-expect-error shared deterministic localhost inference server
import { startMockInferenceServer, mockModelsJson } from '../../scripts/mock-inference-server.mjs'

it('stop revokes new turns before a synchronous owned-kernel cleanup callback can submit one',async()=>{
  const root=mkdtempSync(join(tmpdir(),'ecoai-stop-admission-')),server=await startMockInferenceServer(),modelsPath=join(root,'models.json')
  writeFileSync(modelsPath,JSON.stringify(mockModelsJson(server.url)))
  let runtime!:NativeRuntime,attempted=false,rejected:unknown
  const kernels={收:async()=>{
    if(!attempted){attempted=true;try{runtime.write('p','must not start another request during stop')}catch(error){rejected=error}}
    return {收了:[],没收掉:[]}
  }}
  runtime=new NativeRuntime({modelsPath,kernels:kernels as never,credentials:{read:async()=>({type:'api_key',key:'fixture-only'}),list:async()=>[],modify:async()=>undefined,delete:async()=>{}}})
  try{
    await runtime.start({sessionId:'p',workspace:root,sessionDir:join(root,'session'),native:{provider:'deepseek',model:'deepseek-flash'}})
    await runtime.stop('p')
    expect(attempted).toBe(true);expect(String(rejected)).toMatch(/停止/)
    expect(server.requests).toHaveLength(0)
  }finally{await runtime.stop('p');await server.close();rmSync(root,{recursive:true,force:true})}
})
