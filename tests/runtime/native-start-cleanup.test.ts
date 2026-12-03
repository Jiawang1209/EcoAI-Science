import { expect, it, vi } from 'vitest'
import { NativeRuntime } from '../../src/runtime/native.js'
import type { SessionSpec, SessionHandle } from '../../src/runtime/types.js'

const spec: SessionSpec = { sessionId: 'owned-start', workspace: '/unused-fixture', sessionDir: '/unused-fixture/session', native: {provider:'deepseek',model:'deepseek-flash'} }
const coordinator = () => ({close:vi.fn(async()=>{}),disposeObservation:vi.fn()})
const controls = (close:()=>Promise<void>) => ({delivery:{close:vi.fn()},mailbox:{close}})
const turn = () => new Promise<void>(resolve=>setImmediate(resolve))
type Internals = {启动一次(spec:SessionSpec):Promise<SessionHandle>;sessions:Map<string,unknown>;orchestrations:Map<string,unknown>;orchestrationControls:Map<string,unknown>;pipelineProjections:Map<string,unknown>}
const state = () => ({session:{abort:async()=>{},dispose:vi.fn()},unsubscribe:vi.fn()})

it('failed startup closes only its captured coordinator and retains replacement ownership after awaiting',async()=>{
  const runtime=new NativeRuntime({}),inner=runtime as unknown as Internals,gate=Promise.withResolvers<void>()
  const old=coordinator(),replacement=coordinator(),oldControls=controls(()=>gate.promise),nextControls={replacement:true},nextProjection={replacement:true}
  vi.spyOn(inner,'启动一次').mockImplementation(async()=>{inner.orchestrations.set(spec.sessionId,old);inner.orchestrationControls.set(spec.sessionId,oldControls);throw Error('fixture startup failed')})
  const starting=runtime.start(spec);const rejection=expect(starting).rejects.toThrow('fixture startup failed')
  try{
    await turn();inner.orchestrations.set(spec.sessionId,replacement);inner.orchestrationControls.set(spec.sessionId,nextControls);inner.pipelineProjections.set(spec.sessionId,nextProjection)
    gate.resolve();await rejection
    expect(inner.orchestrations.get(spec.sessionId)).toBe(replacement)
    expect(inner.orchestrationControls.get(spec.sessionId)).toBe(nextControls)
    expect(inner.pipelineProjections.get(spec.sessionId)).toBe(nextProjection)
    expect(replacement.close).not.toHaveBeenCalled()
  }finally{gate.resolve();await starting.catch(()=>{});inner.orchestrations.clear();inner.orchestrationControls.clear();inner.pipelineProjections.clear()}
})

it('stop retains its barrier until complete failed-start cleanup drains, beyond raw initialization',async()=>{
  const runtime=new NativeRuntime({}),inner=runtime as unknown as Internals,gate=Promise.withResolvers<void>()
  const old=coordinator();old.close.mockImplementation(()=>gate.promise)
  vi.spyOn(inner,'启动一次').mockImplementation(async()=>{inner.orchestrations.set(spec.sessionId,old);inner.orchestrationControls.set(spec.sessionId,controls(async()=>{}));throw Error('fixture startup failed')})
  const starting=runtime.start(spec).catch(()=>{});let stopped=false;let stopping:Promise<void>|undefined
  try{
    await turn();expect(old.close).toHaveBeenCalledTimes(1)
    stopping=runtime.stop(spec.sessionId).then(()=>{stopped=true})
    await turn();expect(stopped).toBe(false)
    await expect(runtime.start(spec)).rejects.toThrow(/正在停止/)
  }finally{gate.resolve();await starting;await stopping;inner.orchestrations.clear();inner.orchestrationControls.clear()}
})

it('late stop cleanup retains replacement controls and projections rather than deleting by id',async()=>{
  const runtime=new NativeRuntime({}),inner=runtime as unknown as Internals,gate=Promise.withResolvers<void>()
  const old=coordinator(),replacement=coordinator(),nextControls={replacement:true},projection={close:vi.fn(async()=>{})},nextProjection={replacement:true}
  inner.sessions.set(spec.sessionId,state());inner.orchestrations.set(spec.sessionId,old);inner.orchestrationControls.set(spec.sessionId,controls(()=>gate.promise));inner.pipelineProjections.set(spec.sessionId,projection)
  const stopping=runtime.stop(spec.sessionId)
  try{
    await turn();inner.orchestrations.set(spec.sessionId,replacement);inner.orchestrationControls.set(spec.sessionId,nextControls);inner.pipelineProjections.set(spec.sessionId,nextProjection)
    gate.resolve();await stopping
    expect(inner.orchestrations.get(spec.sessionId)).toBe(replacement)
    expect(inner.orchestrationControls.get(spec.sessionId)).toBe(nextControls)
    expect(inner.pipelineProjections.get(spec.sessionId)).toBe(nextProjection)
    expect(replacement.close).not.toHaveBeenCalled()
  }finally{gate.resolve();await stopping;inner.orchestrations.clear();inner.orchestrationControls.clear();inner.pipelineProjections.clear()}
})

it('synchronous cleanup reentry shares one already registered stop barrier and does not dispose twice',async()=>{
  let runtime!:NativeRuntime,reentered:Promise<void>|undefined,collections=0,reentryRequested=false
  runtime=new NativeRuntime({kernels:{收:async()=>{collections++;if(!reentryRequested){reentryRequested=true;reentered=runtime.stop(spec.sessionId)}return {收了:[],没收掉:[]}}} as never})
  const inner=runtime as unknown as Internals,live=state();inner.sessions.set(spec.sessionId,live)
  const stopping=runtime.stop(spec.sessionId)
  await stopping;await reentered
  expect(collections).toBe(1);expect(reentered).toBe(stopping)
  expect(live.unsubscribe).toHaveBeenCalledTimes(1);expect(live.session.dispose).toHaveBeenCalledTimes(1)
})
