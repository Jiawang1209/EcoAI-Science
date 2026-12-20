import { describe, it, expect, vi } from 'vitest'
import { createCodeEditorStore, type EditorScope } from '../../src/ui/state/code-editor.js'
import { affectedSteps, updateDependencies, type AnalysisSession, type AnalysisStep } from '../../src/ui/analysis-steps.js'

function fixture() {
  const scope: EditorScope = { key: 's', owner: {sessionId:'s'}, sessionId:'s', kind:'native', label:'project' }
  const run = vi.fn(async () => ({cellId:'new-cell'}))
  const read = vi.fn(async (_:EditorScope, path:string) => ({path,text:'print(42)',version:'v1'}))
  const store = createCodeEditorStore({read,save:vi.fn(),run})
  const step = (execution:string, dependencies:string[]=[]):AnalysisStep => ({
    title:execution,execution,attempts:1,summary:'',dependencies,failed:false,stale:dependencies.length>0,
    script:execution+'.py',version:'v1',outputs:[],
  })
  const start=step('a'), next=step('b',['a']), last=step('c',['b']), other=step('d',['unrelated'])
  const steps=[start,next,last,other]
  const refresh=vi.fn(async ():Promise<readonly AnalysisStep[]> => steps)
  const api: AnalysisSession={scope,store,read:vi.fn(),interpret:vi.fn(),steps,refresh,active:()=>true}
  return {api, store, scope, run, read, refresh, start, next, last, steps}
}

describe('verified downstream analysis runs', () => {
  it('runs only stale descendants and keeps the active draft selected',async()=>{
    const {api, store, scope, run, refresh, start, next, last, steps}=fixture()
    const id=await store.openFile(scope,'a.py')
    const pending=affectedSteps(start,steps)
    expect(pending).toEqual([next,last])
    const updated={...next,execution:'b2',stale:false}
    refresh.mockResolvedValueOnce(steps).mockResolvedValueOnce([start,updated,{...last,dependencies:['b2']}])
      .mockResolvedValueOnce([start,updated,{...last,execution:'c2',stale:false}])
    await updateDependencies(api,pending)
    expect(run).toHaveBeenCalledTimes(2)
    expect(run).toHaveBeenNthCalledWith(1,scope,'python','print(42)',undefined,undefined,{inputPaths:['b.py']})
    expect(run).toHaveBeenNthCalledWith(2,scope,'python','print(42)',undefined,undefined,{inputPaths:['c.py']})
    expect(store.current(scope.key)?.id).toBe(id)
  })
  it('does not run modified scripts or overwrite dirty buffers',async()=>{
    const {api,store,scope,run,next}=fixture()
    const id=await store.openFile(scope,'b.py')
    store.edit(id,'pending edit')
    await expect(updateDependencies(api,[next])).rejects.toThrow(/下游脚本/)
    expect(store.current(scope.key)?.text).toBe('pending edit')
    expect(run).not.toHaveBeenCalled()
  })
  it('checks the disk again and stops when the owner changes',async()=>{
    const {api,run,read,next}=fixture()
    read.mockResolvedValueOnce({path:'b.py',text:'42',version:'v1'}).mockResolvedValueOnce({path:'b.py',text:'99',version:'v2'})
    await expect(updateDependencies(api,[next])).rejects.toThrow(/下游脚本/)
    api.active=()=>false
    await expect(updateDependencies(api,[next])).rejects.toThrow(/当前对话/)
    expect(run).not.toHaveBeenCalled()
  })
  it('stops on a failed intermediate step and never replays a failed dependency',async()=>{
    const {api,run,refresh,start,next,last,steps}=fixture()
    refresh.mockResolvedValueOnce(steps).mockResolvedValueOnce([start,{...next,execution:'b2',failed:true},last])
    await expect(updateDependencies(api,[next,last])).rejects.toThrow(/步骤未完成/)
    expect(run).toHaveBeenCalledTimes(1)
    refresh.mockResolvedValueOnce([{...start,failed:true},next,last])
    await expect(updateDependencies(api,[next,last])).rejects.toThrow(/步骤未完成/)
    expect(run).toHaveBeenCalledTimes(1)
  })
})
