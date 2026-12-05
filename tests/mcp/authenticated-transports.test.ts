import {expect,it} from 'vitest'
import {MCP池} from '../../src/mcp/客户端.js'
import {mcpHttpFixture} from './http-fixture.js'

const required={authorization:'Bearer fixture-token','x-project-key':'fixture-project'}
it.each(['http','sse']as const)('configured credentials reach real %s initialization and tool requests',async type=>{
  const fixture=await mcpHttpFixture(type,false,required)
  const pool=new MCP池({取密:(_server,name)=>name==='Authorization'?'fixture-token':name==='X-Project-Key'?'fixture-project':undefined,起动上限毫秒:2000})
  try{
    const config={...fixture.config,headers:['Authorization','X-Project-Key']}
    const ready=await pool.备好('authenticated',config)
    expect(ready.失败).toBeUndefined();expect(ready.工具.map(tool=>tool.工具名)).toContain('echo')
    const result=await pool.调('authenticated',config,'echo',{})
    expect(result.出错了).toBe(false);expect(result.result?.structuredContent).toMatchObject({generation:1})
    expect(fixture.calls).toEqual(['echo'])
    expect(fixture.received.some(req=>req.method==='POST')).toBe(true)
    if(type==='sse')expect(fixture.received.some(req=>req.method==='GET'&&req.url==='/sse')).toBe(true)
    await pool.全关()
    for(const req of fixture.received){
      expect(req.headers.authorization).toBe(required.authorization)
      expect(req.headers['x-project-key']).toBe(required['x-project-key'])
    }
  }finally{try{await pool.全关()}finally{await fixture.close()}}
})

it.each(['http','sse']as const)('the authenticated %s fixture actually rejects missing credentials',async type=>{
  const fixture=await mcpHttpFixture(type,false,required)
  const pool=new MCP池({取密:()=>undefined,起动上限毫秒:1000})
  try{
    const result=await pool.备好('missing-auth',fixture.config)
    expect(result.失败).toBeDefined();expect(fixture.calls).toEqual([])
    expect(fixture.received.length).toBeGreaterThan(0)
    expect(fixture.received.every(req=>req.headers.authorization===undefined)).toBe(true)
  }finally{try{await pool.全关()}finally{await fixture.close()}}
})
