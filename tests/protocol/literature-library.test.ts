import {expect,it} from 'vitest'
import {OPERATIONS,只读模式该拦} from '../../src/protocol/operations.js'
it('accepts optional caller-owned UUIDs for opening papers while preserving legacy clients and readonly protection',()=>{
 const schema=OPERATIONS.openLiteraturePaper.request,request={sessionId:'s',id:'paper'}
 expect(schema.safeParse(request).success).toBe(true)
 expect(schema.safeParse({...request,jobId:'00000000-0000-4000-8000-000000000001'}).success).toBe(true)
 expect(schema.safeParse({...request,jobId:'invalid'}).success).toBe(false)
 expect(只读模式该拦('openLiteraturePaper')).toBe(true)
})
