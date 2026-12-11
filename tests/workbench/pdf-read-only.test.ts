import {expect,it} from 'vitest'
import {mkdtempSync,mkdirSync,rmSync,existsSync,readFileSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createWorkbenchBackend} from '../../src/workbench/backend.js'
import {WorkbenchServer} from '../../src/workbench/server.js'
import {PdfResearchStore} from '../../src/files/pdf-research-store.js'
import {memoryCredentials} from '../helpers/credentials.js'

for(const existing of [false,true])it(`read-only PDF research reads never initialize or alter storage (existing=${existing})`,async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-pdf-readonly-')),workspace=join(root,'project'),database=join(root,'pdf-research.sqlite'),dispose:(()=>unknown)[]=[]
 mkdirSync(workspace)
 if(existing){const store=new PdfResearchStore(database);void store.library;store.close()}
 const before=existsSync(database)?readFileSync(database):undefined
 const backend=createWorkbenchBackend({configPath:join(root,'providers.yaml'),readOnly:true,projects:{} as never,projectStore:{} as never,
  sessions:{get:(id:string)=>id==='s'?{sessionId:'s',workspace}:undefined}as never,runs:{}as never,registry:{agents:{}},credentials:memoryCredentials(),events:{onAnyUpdate:()=>()=>{},on回合收尾:()=>()=>{}}as never,scratchRoot:join(root,'scratch'),注册收摊:f=>dispose.push(f)})
 const responses:unknown[]=[]
 try{
  const server=new WorkbenchServer(backend,{readOnly:true})
  for(const operation of ['getLiteratureLibrary','listPdfLibrary']){
   const response=await server.handle(operation,{sessionId:'s'})
   responses.push(response)
  }
 }finally{await Promise.allSettled(dispose.map(async f=>f()))}
 try{for(const response of responses)expect(response).toMatchObject({ok:existing});expect(existsSync(database)).toBe(existing);if(before)expect(readFileSync(database)).toEqual(before);if(!existing)expect(readdirSync(root)).toEqual(['project'])}finally{rmSync(root,{recursive:true,force:true})}
})
