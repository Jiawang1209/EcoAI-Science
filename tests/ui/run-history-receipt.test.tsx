import {expect,it} from 'vitest'
import {render,screen} from '@testing-library/react'
import {RunHistory} from '../../src/ui/run-explanation.js'
import {$lang} from '../../src/ui/i18n/index.js'
import type {RunOverview} from '../../src/protocol/run-overview.js'
const labels={accepted:{zh:'宿主验收通过',en:'Host accepted'},blocked:{zh:'宿主验收阻塞',en:'Host acceptance blocked'},invalid:{zh:'宿主验收未通过',en:'Host acceptance invalid'}} as const
for(const lang of ['zh','en'] as const)for(const state of ['accepted','blocked','invalid'] as const)it(`history displays the ${state} event's host acceptance in ${lang}`,()=>{
 $lang.set(lang)
 const snapshot:RunOverview={ownerSessionId:'owner',source:'disk',runs:[],history:{truncated:false,events:[{seq:1,at:1,type:'settled',childId:'child',epoch:0,receipt:state}]}}
 render(<RunHistory snapshot={snapshot}/>);expect(screen.getByText(`· ${labels[state][lang]}`)).toBeTruthy()
})
it('a current task receipt is not used to infer a missing historical event decision',()=>{
 const snapshot:RunOverview={ownerSessionId:'owner',source:'live',runs:[{id:'child',kind:'subagent',label:'worker',address:['call','0'],state:'completed',epoch:2,updatedAt:1,phase:'drained',receipt:'accepted'}],history:{truncated:false,events:[{seq:1,at:1,type:'settled',childId:'child',epoch:1}]}}
 render(<RunHistory snapshot={snapshot}/>);expect(screen.getByText('执行已结算')).toBeTruthy();expect(screen.queryByText(/宿主验收/)).toBeNull()
})
