import {expect,it,vi} from 'vitest'
import {createServer} from 'node:http'
import {描述图片,视觉失败} from '../../src/runtime/vision.js'

const endpoint={baseUrl:'https://vision.invalid/v1',model:'fixture-vision',apiKey:'fixture-key'}
const images=[{data:'aGk=',mimeType:'image/png'}]

it.each([200,503])('keeps the 60000ms deadline through a stalled response body (HTTP %s)',async status=>{
  vi.useFakeTimers()
  let controller:ReadableStreamDefaultController<Uint8Array>|undefined,signal:AbortSignal|undefined,error:unknown
  const fakeFetch=(async(_url,init)=>{
    signal=init!.signal as AbortSignal
    return new Response(new ReadableStream<Uint8Array>({start(c){controller=c;signal!.addEventListener('abort',()=>c.error(new DOMException('aborted','AbortError')),{once:true})}}),{status})
  }) as typeof fetch
  const pending=描述图片(endpoint,images,undefined,fakeFetch).catch(e=>{error=e})
  try{
    await vi.advanceTimersByTimeAsync(59999)
    expect(error).toBeUndefined();expect(signal?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(signal?.aborted).toBe(true)
    expect(error).toBeInstanceOf(视觉失败)
    expect((error as Error).message).toMatch(/60s 没回话/)
    expect(vi.getTimerCount()).toBe(0)
  }finally{
    controller?.error(new Error('fixture cleanup'));await pending;vi.clearAllTimers();vi.useRealTimers()
  }
})

it('times out before headers as well and clears the deadline',async()=>{
  vi.useFakeTimers()
  let error:unknown
  const fakeFetch=((_url,init)=>new Promise((_resolve,reject)=>init!.signal!.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}))) as typeof fetch
  const pending=描述图片(endpoint,images,undefined,fakeFetch).catch(e=>{error=e})
  try{
    await vi.advanceTimersByTimeAsync(60000);await pending
    expect(error).toBeInstanceOf(视觉失败);expect((error as Error).message).toMatch(/60s 没回话/)
    expect(vi.getTimerCount()).toBe(0)
  }finally{vi.clearAllTimers();vi.useRealTimers()}
})

it.each([200,404])('clears the deadline after a complete response without changing its result (HTTP %s)',async status=>{
  vi.useFakeTimers()
  try{
    const fakeFetch=(async()=>new Response(status===200?JSON.stringify({choices:[{message:{content:'described image'}}]}):'missing model',{status})) as typeof fetch
    if(status===200)expect(await 描述图片(endpoint,images,undefined,fakeFetch)).toBe('described image')
    else await expect(描述图片(endpoint,images,undefined,fakeFetch)).rejects.toThrow(/404.*missing model/)
    expect(vi.getTimerCount()).toBe(0)
  }finally{vi.clearAllTimers();vi.useRealTimers()}
})

it.each([200,503])('real HTTP body remains cancellable by the original deadline callback after headers (HTTP %s)',async status=>{
  let bodyStarted!:()=>void
  const started=new Promise<void>(resolve=>{bodyStarted=resolve})
  let responseClosed=false
  const server=createServer((req,res)=>{
    req.resume();res.writeHead(status,{'Content-Type':status===200?'application/json':'text/plain'})
    res.flushHeaders();res.write(status===200?'{"choices":':'partial error body')
    res.on('close',()=>{responseClosed=true})
  })
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  const address=server.address();if(!address||typeof address==='string')throw Error('missing owned server port')
  const originalFetch=globalThis.fetch
  const fetchBody=(async(url,init)=>{
    const response=await originalFetch(url,init),method=status===200?'json':'text'
    const read=response[method].bind(response)
    Object.defineProperty(response,method,{value:()=>{bodyStarted();return read()}})
    return response
  }) as typeof fetch
  const schedule=vi.spyOn(globalThis,'setTimeout'),clear=vi.spyOn(globalThis,'clearTimeout')
  let pending:Promise<{value?:string;error?:unknown}>|undefined,expire:(()=>void)|undefined
  try{
    pending=描述图片({...endpoint,baseUrl:`http://127.0.0.1:${address.port}/v1`},images,undefined,fetchBody).then(value=>({value}),error=>({error}))
    const [callback,delay]=schedule.mock.calls[0]!,handle=schedule.mock.results[0]!.value
    expect(delay).toBe(60000);expire=callback as ()=>void
    schedule.mockRestore()
    await Promise.race([started,pending.then(()=>{throw Error('request ended before body reading')})])
    expect(clear.mock.calls.some(args=>args[0]===handle),'deadline must still be registered during body reading').toBe(false)
    // Exercise the actual abort callback with real HTTP; elapsed 60s is checked by the virtual-clock cases above.
    expire()
    const result=await pending
    expect(result.error).toBeInstanceOf(视觉失败)
    expect((result.error as Error).message).toMatch(/60s 没回话/)
    expect(clear.mock.calls.some(args=>args[0]===handle)).toBe(true)
    await expect.poll(()=>responseClosed).toBe(true)
  }finally{
    schedule.mockRestore();clear.mockRestore();expire?.();server.closeAllConnections();await pending
    await new Promise<void>(resolve=>server.close(()=>resolve()))
  }
})
