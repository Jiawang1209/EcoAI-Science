import {expect,it,vi} from 'vitest'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {跑一轮} from '../../src/team/runner.js'
import {OrchestrationStore} from '../../src/orchestration/store.js'
import {OrchestrationService} from '../../src/orchestration/service.js'
it('binds numeric stdout samples from the real team child adapter to its admitted member route',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-team-observation-')),service=new OrchestrationService(new OrchestrationStore(root,'owner')),child=service.register('team',['team','reader','g1'],'reader'),release=join(root,'release')
 const sample={type:'context_observation',sample:{version:1,availability:'available',source:'sdk-estimate',observedAt:1,provider:'member-provider',model:'member-model',usedTokens:20}}
 const script=`require('readline').createInterface({input:process.stdin}).once('line',()=>{console.log(${JSON.stringify(JSON.stringify(sample))});const timer=setInterval(()=>{if(require('fs').existsSync(${JSON.stringify(release)})){clearInterval(timer);console.log(JSON.stringify({type:'done',ok:true,output:'done'}));process.exit(0)}},5)})`
 let run:Promise<unknown>|undefined
 try{
  run=service.run(child.id,signal=>跑一轮({definition:{name:'reader',description:'reader',systemPrompt:'reader',filePath:'/fixture/reader.md'},memberName:'reader',teamId:'team',prompt:'read',systemPrompt:'reader',sessionDir:join(root,'member'),agentDir:join(root,'agent'),resume:false,provider:'member-provider',model:'member-model'}, {childOf:()=>({command:process.execPath,args:['-e',script]}),context:{cwd:root,provider:'parent-provider',model:'parent-model'},onCall:async()=>'',signal}))
  await vi.waitFor(()=>expect(service.contextObservation(child.id)).toMatchObject({current:true,sample:{ownerSessionId:'owner',childId:child.id,epoch:1,sample:{provider:'member-provider',model:'member-model',usedTokens:20}}}),{timeout:2000})
  writeFileSync(release,'done');await run;expect(service.contextObservation(child.id).current).toBe(false)
 }finally{writeFileSync(release,'done');await run;await service.close();rmSync(root,{recursive:true,force:true})}
})
