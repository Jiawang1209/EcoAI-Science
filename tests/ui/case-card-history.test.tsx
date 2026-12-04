import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {cleanup,render} from '@testing-library/react'
import {ConversationView} from '../../src/ui/views.js'
import {resetAllState} from '../../src/ui/state/index.js'
import type {SessionSummary,TranscriptItem} from '../../src/protocol/index.js'
const session:SessionSummary={sessionId:'history',projectId:'p',agentId:'ds-chat',kind:'native',pinned:false,sortOrder:1,state:'alive',createdAt:'2026-12-04T00:00:00Z'}
const turn=(id:string,who:'user'|'agent',text=''):TranscriptItem=>({type:'turn',id,who,text,final:true})
const tool=(id:string,cases:{case_id:string;title:string}[]):TranscriptItem=>({type:'tool',id,name:'mlai-science__search_cases',input:{},status:'ok',result:'truncated',caseResults:cases})
const a={case_id:'20261201-alpha-case',title:'Alpha diversity example'},b={case_id:'20261202-beta-case',title:'Beta diversity example'},c={case_id:'20261203-current-case',title:'Current diversity example'}
beforeEach(resetAllState)
afterEach(cleanup)
function cards(earlier:TranscriptItem[],current:TranscriptItem[],text:string,later:TranscriptItem[]=[]){
 const items=[turn('u1','user'),...earlier,turn('a1','agent'),turn('u2','user'),...current,turn('target','agent',text),...later]
 const {container}=render(<ConversationView session={session} items={items} onSend={vi.fn()} onOpenWeb={vi.fn()}/> )
 const reply=[...container.querySelectorAll('.turn.agent')].at(-1)!
 return [...reply.querySelectorAll('.case-card')].map(el=>el.textContent)
}
it('restores explicitly mentioned historical titles in reply order from structured caseResults',()=>{
 const found=cards([tool('old',[a,b])],[],`${b.title}, then ${a.title}`)
 expect(found).toHaveLength(2);expect(found[0]).toContain(b.title);expect(found[1]).toContain(a.title)
})
it('restores an explicitly mentioned unique historical ID prefix',()=>{
 expect(cards([tool('old',[a])],[],'20261201-alpha')).toEqual([expect.stringContaining(a.title)])
})
it('prefers current results and never supplements them with history',()=>{
 const found=cards([tool('old',[a])],[tool('current',[c])],`${a.case_id} and ${c.case_id}`)
 expect(found).toEqual([expect.stringContaining(c.title)])
})
it('does not read a future tool result for an earlier reply',()=>{
 expect(cards([],[],a.case_id,[tool('future',[a])])).toEqual([])
})
it('does not guess an ambiguous historical title',()=>{
 expect(cards([tool('old',[a,{...b,title:a.title}])],[],a.title)).toEqual([])
})
it('does not show unmentioned history or invented IDs',()=>{
 expect(cards([tool('old',[a,b])],[],'No specific example; 20261204-invented')).toEqual([])
})
it('does not accept a non-case tool as a source',()=>{
 expect(cards([{type:'tool',id:'fake',name:'bash',input:{},status:'ok',result:JSON.stringify(a)}],[],a.case_id)).toEqual([])
})
