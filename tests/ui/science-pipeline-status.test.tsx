import {act} from '@testing-library/react'
import {$lang} from '../../src/ui/i18n/index.js'
import {render,screen} from '@testing-library/react'
import {expect,it} from 'vitest'
import {SciencePipelineStatus} from '../../src/ui/science-pipeline-status.js'
it('shows stage, bounded revisions and route conflict without claiming scientific certification',()=>{
 render(<SciencePipelineStatus pipeline={{version:1,requestId:'r',status:'completed',stage:'review',round:1,maxRevisions:1,currentTaskId:'review',taskIds:['check','analysis','review'],stateRevision:4,startedAt:1,updatedAt:2,routeSync:'conflict',route:{routeId:'route',revision:1,stepId:'s'}}}/>)
 expect(screen.getByRole('status').textContent).toContain('审阅');expect(screen.getByRole('status').textContent).toContain('1/1');expect(screen.getByRole('status').textContent).toContain('路线版本冲突')
})

it('includes all four token fields and keeps missing field coverage explicit',()=>{
 const pipeline={version:1 as const,requestId:'r',status:'completed' as const,stage:'review' as const,round:0,maxRevisions:1,currentTaskId:'x',taskIds:['x'],stateRevision:1,startedAt:1,updatedAt:2,routeSync:'applied' as const,route:{routeId:'r',revision:1,stepId:'s'}}
 render(<SciencePipelineStatus pipeline={pipeline} tasks={[{id:'x',subject:'actual',status:'completed',dependencies:[],attempt:1,createdAt:1,updatedAt:2,observation:{elapsedMs:1,submissionAttempts:1,invalidSubmissions:0,usage:{input:1,output:2,cacheRead:3,cacheWrite:4,partial:['cacheWrite']}}}]}/>)
 expect(screen.getByRole('status').textContent).toContain('可见 token 10')
 expect(screen.getByRole('status').textContent).toContain('用量覆盖不完整')
})

it('updates pipeline chrome when the interface language changes',()=>{
 render(<SciencePipelineStatus pipeline={{version:1,requestId:'r',status:'completed',stage:'review',round:0,maxRevisions:1,currentTaskId:'r',taskIds:['r'],stateRevision:1,startedAt:1,updatedAt:2,routeSync:'pending',route:{routeId:'r',revision:1,stepId:'s'}}}/>)
 act(()=>$lang.set('en'))
 expect(screen.getByRole('status').textContent).toContain('Science pipeline:')
 expect(screen.getByRole('status').textContent).toContain('Verifying content and updating the route')
})
