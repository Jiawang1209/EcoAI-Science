import {expect,it} from 'vitest'
import {方案期判} from '../../src/policy/plan-mode.js'
import {讨论拒绝理由} from '../../src/policy/execution-boundary.js'
import {routeTurnDenial} from '../../src/runtime/analysis-route-evidence.js'
it('allows evidence-source discovery through read-only gates and keeps live control denied',()=>{
 const discussion=[{type:'message',message:{role:'user',content:'先别运行，只讨论'}}]
 const view=[{type:'message',message:{role:'user',content:'[analysis_route_action] {"routeId":"r","revision":1,"stepId":"s","action":"view"}\n解释步骤'}}]
 expect(方案期判('subagent_context_sources',{}, {方案期:true,已批准:[],workspace:'/w'}).kind).toBe('allow')
 expect(讨论拒绝理由('subagent_context_sources',discussion)).toBeUndefined()
 expect(routeTurnDenial('subagent_context_sources',view)).toBeUndefined()
 for(const tool of ['steer_subagent','start_subagent','write']){
  expect(方案期判(tool,{}, {方案期:true,已批准:[],workspace:'/w'}).kind).toBe('deny')
  expect(讨论拒绝理由(tool,discussion)).toBeTruthy();expect(routeTurnDenial(tool,view)).toBeTruthy()
 }
})
