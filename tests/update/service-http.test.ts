import { expect, it, vi } from 'vitest'
import http from 'node:http'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { 建更新服务 } from '../../src/update/服务.js'
import { 更新管家 } from '../../src/update/检查.js'
import { 下载到 } from '../../src/update/下载.js'
import type { 更新盘面 } from '../../src/update/状态.js'

it('真实HTTP取消并清理旧流后才启动重试，完整候选包存入独占目录', async () => {
  const root = mkdtempSync(join(tmpdir(),'ecoai-update-http-'))
  const cleanup = Promise.withResolvers<void>()
  let requests=0, closed=false, calls=0
  const pending: Promise<string>[] = []
  const server=http.createServer((_req,res)=>{
    requests++
    res.writeHead(200,{'content-length':'40000'})
    if(requests===1) { res.on('close',()=>{closed=true}); res.write(Buffer.alloc(5000,1)) }
    else res.end(Buffer.alloc(40000,2))
  })
  let service: ReturnType<typeof 建更新服务> | undefined
  try {
    await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
    const url=`http://127.0.0.1:${(server.address() as {port:number}).port}/package`
    let disk:更新盘面={auto:true}
    const manager=new 更新管家({当前版本:'1.0.0',源:{查最新:async()=>({版本:'2.0.0',页面:url,资源:[{name:'EcoAI-Science-2.0.0-mac-arm64.zip',size:40000,url}]})},事实:{platform:'darwin',arch:'arm64',appPath:join(root,'synthetic.app'),可写:()=>true},读状态:()=>disk,写状态:next=>{disk=next}})
    service=建更新服务({管家:manager,读盘:()=>disk,安装器:{
      下载:(resource,progress,signal)=>{
        const invocation=++calls
        const promise=(async()=>{try{return await 下载到({资源:resource,目录:root,进度:progress,signal})}finally{if(invocation===1)await cleanup.promise}})()
        pending.push(promise);return promise
      },
      换包:async()=>{throw Error('This fixture must never install an application')},重启:()=>{throw Error('No restart allowed')},
    }})
    await service.检查(true); await service.下载()
    await vi.waitFor(()=>expect(service!.状态().状态).toMatchObject({阶段:'downloading',已下:5000}))
    service.取消(); await service.下载()
    await vi.waitFor(()=>expect(closed).toBe(true))
    expect(calls).toBe(1);expect(requests).toBe(1)
    cleanup.resolve()
    await vi.waitFor(()=>expect(service!.状态().状态.阶段).toBe('ready'))
    const state=service.状态().状态
    if(state.阶段!=='ready')throw Error('Expected ready receipt')
    expect(calls).toBe(2);expect(requests).toBe(2)
    expect(readFileSync(state.包路径)).toEqual(Buffer.alloc(40000,2))
    expect(readdirSync(root)).toHaveLength(1)
  } finally {
    cleanup.resolve();service?.取消()
    await Promise.allSettled(pending)
    server.closeAllConnections()
    await new Promise<void>(resolve=>server.close(()=>resolve()))
    rmSync(root,{recursive:true,force:true})
  }
})
