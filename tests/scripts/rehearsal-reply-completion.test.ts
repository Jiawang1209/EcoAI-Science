import {expect,it,vi} from 'vitest'
// @ts-expect-error public rehearsal JavaScript helper
import {sendRehearsalMessage} from '../../scripts/rehearsal-ui.mjs'

it('waits for the final answer action instead of accepting a visible streaming container',async()=>{
 let finish!:()=>void,settled=false
 const final=new Promise<void>(resolve=>{finish=resolve})
 const reply={waitFor:vi.fn(async()=>{}),getByText:()=>({waitFor:async()=>{}}),getByRole:()=>({waitFor:()=>final}),locator:()=>({innerText:async()=>'OK'}),textContent:async()=>'OK'}
 const input={fill:async()=>{},press:async()=>{},filter(){return this}}
 const page={locator:(selector:string)=>selector==='.app-home'?{isVisible:async()=>false}:selector==='textarea.composer-field:visible'?input:{count:async()=>0,nth:()=>reply},getByPlaceholder:()=>{throw Error('A generated suggestion may replace the placeholder')}}
 const run=sendRehearsalMessage(page,'Reply with exactly one word: OK','OK').then(()=>{settled=true})
 try{await vi.waitFor(()=>expect(reply.waitFor).toHaveBeenCalled());expect(settled).toBe(false)}finally{finish();await run}
})
