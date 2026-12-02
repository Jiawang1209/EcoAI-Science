import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {act,cleanup,render,screen} from '@testing-library/react'
import {TeamPanel} from '../../src/ui/team-panel.js'
import {resetAllState} from '../../src/ui/state/index.js'
import {$activeSessionId} from '../../src/ui/state/view.js'
import {$跑着的会话} from '../../src/ui/state/catalog.js'
import type {WorkbenchClient} from '../../src/ui/client.js'

beforeEach(resetAllState)
afterEach(cleanup)
it('keeps one planning surface and one overview across owner progress rerenders',async()=>{
 $activeSessionId.set('owner')
 const client={get:vi.fn(async(name:string)=>name==='getRunOverview'?{ownerSessionId:'owner',source:'live',runs:[]}:name==='getPlanningContractSource'?{revision:0}:{supported:false})} as unknown as WorkbenchClient
 const onArrange=vi.fn(async()=>{})
 const view=render(<TeamPanel client={client} onArrange={onArrange}/>)
 await act(async()=>{})
 for(let i=0;i<4;i++){
  await act(async()=>{$跑着的会话.set(new Set(i%2?[]:['owner']))})
  view.rerender(<TeamPanel client={client} onArrange={onArrange}/>)
 }
 expect(screen.getAllByRole('region',{name:'自动安排'})).toHaveLength(1)
 expect(screen.getAllByRole('region',{name:'运行总览'})).toHaveLength(1)
})
