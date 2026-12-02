import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,render,screen,act,fireEvent} from '@testing-library/react'
import {RunOverview} from '../../src/ui/run-overview.js'
import type {WorkbenchClient} from '../../src/ui/client.js'
import type {RunOverview as Snapshot} from '../../src/protocol/run-overview.js'
import {setLang} from '../../src/ui/i18n/index.js'
afterEach(cleanup)
afterEach(() => {setLang('zh'); vi.useRealTimers()})
function deferred(){let resolve!:(s:Snapshot)=>void;const promise=new Promise<Snapshot>(r=>resolve=r);return{promise,resolve}}
const snapshot=(ownerSessionId:string):Snapshot=>({ownerSessionId,source:'live',runs:[{id:'child',kind:'subagent',label:ownerSessionId+' reader',address:['call','0'],state:'running',phase:'stopping',epoch:3,updatedAt:1}]})
it('shows settled child usage coverage and never presents an absent field as a known zero',async()=>{
 const data=snapshot('p')
 data.runs[0]!.usageTotals={coverageVersion:2,source:'host-epoch-deltas',settledEpochs:2,unknownEpochs:1,lastSettledEpoch:3,input:15,output:4,partial:['input','cacheRead','cacheWrite']}
 render(<RunOverview client={{get:vi.fn().mockResolvedValue(data)} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(screen.getByText('输入 token：15（部分已知）')).toBeTruthy()
 expect(screen.getByText('输出 token：4')).toBeTruthy()
 expect(screen.getByText('缓存读取 token：未知')).toBeTruthy()
 expect(screen.getByText('缓存写入 token：未知')).toBeTruthy()
 expect(screen.getByText(/已结算 2 轮 · 其中用量不完整 1 轮/)).toBeTruthy()
 act(()=>setLang('en'))
 expect(screen.getByText('Input tokens: 15 (partial)')).toBeTruthy()
 expect(screen.getByText('Cache read tokens: Unknown')).toBeTruthy()
 expect(screen.getByText('Cache write tokens: Unknown')).toBeTruthy()
})
it('shows real drain facts, routes transcript selection, and drops stale owner replies',async()=>{
 const a=deferred(),b=deferred(),view=vi.fn(),get=vi.fn().mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise),client={get} as unknown as WorkbenchClient
 const rendered=render(<RunOverview client={client} sessionId="a" onView={view}/>)
 rendered.rerender(<RunOverview client={client} sessionId="b" onView={view}/>)
 await act(async()=>a.resolve(snapshot('a')))
 expect(screen.queryByText('a reader')).toBeNull()
 await act(async()=>b.resolve(snapshot('b')))
 expect(screen.getByText('停止中，等待进程排空')).toBeTruthy()
 fireEvent.click(screen.getByRole('button',{name:'查看子任务过程'}))
 expect(view).toHaveBeenCalledWith('b#sub:call:0')
 rendered.unmount();expect(get).toHaveBeenCalledTimes(2)
})
it('reports read failures instead of keeping a stale success',async()=>{
 const get=vi.fn().mockRejectedValue(new Error('corrupt record'))
 render(<RunOverview client={{get} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(screen.getByRole('alert').textContent).toBe('corrupt record')
})

it('updates visible labels when the language changes without remounting the owner', async () => {
 const get=vi.fn().mockResolvedValue(snapshot('p'))
 render(<RunOverview client={{get} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(screen.getByRole('heading',{name:'运行总览'})).toBeTruthy()
 act(()=>setLang('en'))
 expect(screen.getByRole('heading',{name:'Run overview'})).toBeTruthy()
 expect(get).toHaveBeenCalledTimes(1)
})

it('drops successful data if a later refresh fails and rejects foreign owner snapshots', async () => {
 const get=vi.fn().mockResolvedValueOnce(snapshot('p')).mockRejectedValueOnce(new Error('read failed')).mockResolvedValue(snapshot('other'))
 render(<RunOverview client={{get} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(screen.getByText('p reader')).toBeTruthy()
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'刷新运行记录'})))
 expect(screen.queryByText('p reader')).toBeNull()
 expect(screen.getByRole('alert').textContent).toBe('read failed')
 await act(async()=>fireEvent.click(screen.getByRole('button',{name:'刷新运行记录'})))
 expect(screen.getByRole('alert').textContent).toBe('运行记录的会话不匹配')
 expect(screen.queryByText('other reader')).toBeNull()
})

it('cold records never claim that their persisted running state is a live process', async () => {
 const data=snapshot('p');data.source='disk';data.runs[0]!.phase='unknown'
 render(<RunOverview client={{get:vi.fn().mockResolvedValue(data)} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(screen.getByText('历史快照；当前进程状态未知')).toBeTruthy()
 expect(screen.getByText('磁盘记录只读；查看不会启动或恢复任务')).toBeTruthy()
 expect(screen.queryByText('执行中；内部等待原因未知')).toBeNull()
})

it('unsupported runtimes are explicit and do not pretend to have an empty native history', async () => {
 render(<RunOverview client={{get:vi.fn().mockResolvedValue({ownerSessionId:'p',source:'unsupported',runs:[]})} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(screen.getByText('当前运行时不支持子任务运行总览')).toBeTruthy()
 expect(screen.queryByText('这段会话暂无子任务运行记录')).toBeNull()
})

it('polls only while mounted and stops scheduling reads after the last cleanup', async () => {
 vi.useFakeTimers()
 const get=vi.fn().mockResolvedValue(snapshot('p'))
 const rendered=render(<RunOverview client={{get} as unknown as WorkbenchClient} sessionId="p"/>)
 await act(async()=>{})
 expect(get).toHaveBeenCalledTimes(1)
 await act(async()=>{await vi.advanceTimersByTimeAsync(2000)})
 expect(get).toHaveBeenCalledTimes(2)
 rendered.unmount()
 await act(async()=>{await vi.advanceTimersByTimeAsync(6000)})
 expect(get).toHaveBeenCalledTimes(2)
})
