import {expect,it} from 'vitest'
import {MCP池} from '../../src/mcp/客户端.js'
import {mcpHttpFixture} from './http-fixture.js'

it('keeps requiredHeaders in the third argument when the diagnostic redirect option is enabled',async()=>{
 const fixture=await mcpHttpFixture('http',false,{'x-fixture-token':'synthetic-token'},{redirect:true})
 const pool=new MCP池({取密:()=> 'synthetic-token'})
 try{
  const unauthorized=await fetch(fixture.config.url);expect(unauthorized.status).toBe(401);await unauthorized.text()
  const result=await pool.调('authenticated-probe',{...fixture.config,headers:['x-fixture-token']},'echo',{})
  expect(result.出错了).toBe(false)
  expect(fixture.calls).toEqual(['echo'])
  expect(fixture.received.some(request=>request.url==='/redirect'&&request.headers['x-fixture-token']==='synthetic-token')).toBe(true)
  expect(fixture.received.some(request=>request.url==='/mcp'&&request.headers['x-fixture-token']==='synthetic-token')).toBe(true)
  const snapshot=fixture.snapshot();fixture.note('forced-cleanup')
  expect(snapshot.timeline.some(event=>event.event==='redirect')).toBe(true)
  expect(snapshot.timeline.some(event=>event.event==='forced-cleanup')).toBe(false)
 }finally{try{await pool.全关()}finally{await fixture.close()}}
})
