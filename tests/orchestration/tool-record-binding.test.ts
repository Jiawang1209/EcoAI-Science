import {expect,it} from 'vitest'
import type {SessionEntry} from '@earendil-works/pi-coding-agent'
import {bindToolRecords} from '../../src/orchestration/tool-record.js'
it('binds only one matching successful call/result in this invocation',()=>{
 const records=[{toolCallId:'read',name:'read',status:'done' as const,result:'data',input:{path:'in.csv'}}]
 const entries=[{type:'message',id:'a',message:{role:'assistant',content:[{type:'toolCall',id:'read',name:'read',arguments:{path:'in.csv'}}]}},{type:'message',id:'r',message:{role:'toolResult',toolCallId:'read',toolName:'read',content:[{type:'text',text:'data'}],isError:false}}] as SessionEntry[]
 expect(bindToolRecords(records,entries,'/owned/current.jsonl')[0]?.transcriptRef).toMatchObject({file:'current.jsonl',callEntry:'a',resultEntry:'r',payloadSha256:expect.stringMatching(/^[a-f0-9]{64}$/)})
 expect(bindToolRecords(records,[...entries,...entries],'current.jsonl')[0]?.transcriptRef).toBeUndefined()
 expect(bindToolRecords(records,[...entries].reverse(),'current.jsonl')[0]?.transcriptRef).toBeUndefined()
 expect(bindToolRecords(records,entries,undefined)[0]?.transcriptRef).toBeUndefined()
})
