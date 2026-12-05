import {expect,it} from 'vitest'
import {createServer} from 'node:http'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {browserTools} from '../../src/tools/browser/index.js'
import {关浏览器} from '../../src/tools/browser/session.js'

// Explicit acceptance run: ECOAI_BROWSER_DOWNLOAD_LIVE=1 npx vitest run tests/tools/browser-download-live.test.ts
// Default unit/CI environments do not provision a browser; opting in must run, never silently skip on launch failure.
it.skipIf(process.env.ECOAI_BROWSER_DOWNLOAD_LIVE!=='1')('real browser Cookie download writes exact bytes and refuses external links without creating outside directories',async()=>{
  const root=mkdtempSync(join(tmpdir(),'ecoai-browser-download-live-')),ws=join(root,'workspace'),outside=join(root,'outside')
  mkdirSync(ws);mkdirSync(outside)
  const bytes=Buffer.from('name,value\n草地,42\n'),cookies:string[]=[]
  const server=createServer((req,res)=>{
    if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html','Set-Cookie':'download_token=owned; Path=/'});res.end('<title>Owned download fixture</title>');return}
    if(req.url!=='/file.csv'){res.writeHead(404);res.end();return}
    cookies.push(req.headers.cookie??'')
    if(!req.headers.cookie?.includes('download_token=owned')){res.writeHead(403);res.end('missing cookie');return}
    res.writeHead(200,{'Content-Type':'text/csv'});res.end(bytes)
  })
  try{
    await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
    const address=server.address();if(!address||typeof address==='string')throw Error('missing owned server port')
    const url=`http://127.0.0.1:${address.port}`
    type Tool={name:string;execute:(id:string,args:Record<string,unknown>)=>Promise<{isError?:boolean;content:{text?:string}[]}>}
    const tools=browserTools(ws,{off:false,browse:true,read:true,act:true,artifact:true},'download-owned') as Tool[]
    const run=(name:string,args:Record<string,unknown>)=>tools.find(t=>t.name===name)!.execute(name,args)
    expect((await run('browser_open',{url})).isError).not.toBe(true)
    expect((await run('browser_download',{url:url+'/file.csv',save_as:'nested/结果.csv'})).isError).not.toBe(true)
    expect(readFileSync(join(ws,'nested/结果.csv'))).toEqual(bytes)
    writeFileSync(join(ws,'nested/结果.csv'),'long previous content that must be truncated')
    expect((await run('browser_download',{url:url+'/file.csv',save_as:'nested/结果.csv'})).isError).not.toBe(true)
    expect(readFileSync(join(ws,'nested/结果.csv'))).toEqual(bytes)
    const protectedFile=join(outside,'protected.csv');writeFileSync(protectedFile,'preserve outside bytes')
    symlinkSync(protectedFile,join(ws,'linked.csv'))
    expect((await run('browser_download',{url:url+'/file.csv',save_as:'linked.csv'})).isError).toBe(true)
    expect(readFileSync(protectedFile,'utf8')).toBe('preserve outside bytes')
    symlinkSync(outside,join(ws,'linked-parent'),'dir')
    expect((await run('browser_download',{url:url+'/file.csv',save_as:'linked-parent/new/result.csv'})).isError).toBe(true)
    expect(existsSync(join(outside,'new'))).toBe(false)
    expect(cookies).toHaveLength(4);expect(cookies.every(cookie=>cookie.includes('download_token=owned'))).toBe(true)
  }finally{
    try{await 关浏览器()}finally{
      server.closeAllConnections();await new Promise<void>(resolve=>server.close(()=>resolve()));rmSync(root,{recursive:true,force:true})
    }
  }
},30000)
