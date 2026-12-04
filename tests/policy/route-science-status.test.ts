import { expect, it } from 'vitest'
import { routeTurnDenial } from '../../src/runtime/analysis-route-evidence.js'

const branch = (action: 'view' | 'search') => [{ type: 'message', message: { role: 'user', content: `[analysis_route_action] {"routeId":"r","revision":1,"stepId":"s","action":"${action}"}\n读取既有科研状态` } }]
for (const action of ['view', 'search'] as const) {
  it.each(['science_pipeline_status', 'science_batch_status'])(`permits %s in a route ${action} turn`, tool => {
    expect(routeTurnDenial(tool, branch(action))).toBeUndefined()
  })
  it.each(['start_science_pipeline', 'start_science_batch', 'resume_science_pipeline', 'resume_science_batch', 'cancel_science_pipeline', 'cancel_science_batch', 'write', 'bash', 'run_code', 'start_subagent', 'steer_subagent'])(`keeps %s denied in a route ${action} turn`, tool => {
    expect(routeTurnDenial(tool, branch(action))).toBeTruthy()
  })
  it(`preserves source discovery and the controlled metadata distinction for ${action}`, () => {
    expect(routeTurnDenial('subagent_context_sources', branch(action))).toBeUndefined()
    expect(routeTurnDenial('get_analysis_route', branch(action))).toBeUndefined()
    expect(Boolean(routeTurnDenial('update_analysis_route', branch(action)))).toBe(action === 'view')
  })
}
