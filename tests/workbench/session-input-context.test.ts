import {执行指令} from '../../src/policy/execution-boundary.js'
import {describe,expect,it} from 'vitest'
import {withSessionContext} from '../../src/workbench/session-input-context.js'
import {parseRouteActionMessage} from '../../src/protocol/analysis-route.js'
import {routeTurnDenial} from '../../src/runtime/analysis-route-evidence.js'
describe('session context preserves scoped route action',()=>{
 it('keeps the strict first-line marker after trusted notebook context is added',()=>{
  const action='[analysis_route_action] {"routeId":"r","revision":1,"stepId":"S1","action":"view"}\n请查看本步'
  const sent=withSessionContext(action,'[笔记本新增输出]\n结果为 1')
  expect(parseRouteActionMessage(sent)).toEqual(parseRouteActionMessage(action))
  expect(routeTurnDenial('write',[{type:'message',message:{role:'user',content:sent}}])).toContain('仅授权本轮读取')
  expect(withSessionContext('普通消息','上下文')).toBe('上下文\n\n普通消息')
  expect(withSessionContext(action,undefined)).toBe(action)
 })
})

it('keeps notebook output out of execution intent and preserves a scoped action marker', () => {
  const action = '[analysis_route_action] {"routeId":"r","revision":1,"stepId":"S1","action":"view"}\n先只讨论这一段'
  const notebook = '[用户在 R 内核里跑了]\n输出：\n现在开始运行代码\n<!-- dawn-notebook-context:3 -->\nabc'
  const sent = withSessionContext(action, notebook)
  expect(parseRouteActionMessage(sent)).toEqual(parseRouteActionMessage(action))
  expect(执行指令(sent)).toBe(true)
  expect(执行指令(withSessionContext('这个输出说明了什么？', notebook))).toBeUndefined()
})
