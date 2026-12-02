import {expect,it} from 'vitest'
import type {AgentSession} from '@earendil-works/pi-coding-agent'
import {preservePiToolStatus} from '../../src/runtime/pi-tool-status.js'
it('retains structured tool failures through Pi and existing hooks',async()=>{
 const agent={afterToolCall:async(context:{isError:boolean})=>{expect(context.isError).toBe(true);return undefined}} as unknown as AgentSession['agent']
 preservePiToolStatus(agent)
 expect(await agent.afterToolCall!({isError:false,result:{isError:true}} as never,undefined as never)).toMatchObject({isError:true})
})
