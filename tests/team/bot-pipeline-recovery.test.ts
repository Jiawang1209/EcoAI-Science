import { expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { recoverBotTeam } from '../../src/bot/recovery.js'
import { captureFileVersions } from '../../src/artifacts/task-versions.js'
import { AnalysisRouteSchema } from '../../src/protocol/analysis-route.js'
import type { TaskReceipt } from '../../src/protocol/task-contract.js'
import { recoverTeamExecution } from '../../src/team/recovery.js'
import { 团队调度器 } from '../../src/team/scheduler.js'
import { advancePipeline, startPipeline } from '../../src/team/science-pipeline.js'
import { createSciencePipelineTools } from '../../src/team/science-pipeline-tools.js'
import { 建团队, 加成员, 领取, 开始做, 结算, 写团队, 读团队 } from '../../src/team/state.js'

const route = AnalysisRouteSchema.parse({ routeId: 'route', revision: 1, updatedAt: 1, title: 'private study', goal: 'confirmed method', dataContext: [], steps: [{ id: 's', title: 'analysis', purpose: 'confirmed', inputs: ['in.csv'], outputs: ['out.csv'], dependencies: [], status: 'pending', blockers: [], cases: [], deliverables: [], execution: { state: 'not_run', note: 'pending' }, verification: { state: 'unreviewed', note: 'pending' }, needsReview: true, notes: [] }] })
const hash = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex')

async function fixture(stage: 'check' | 'analyze' | 'review') {
  const root = mkdtempSync(join(tmpdir(), 'ecoai-bot-pipeline-recovery-'))
  const workspace = join(root, 'workspace'), sessionDir = join(root, 'session')
  mkdirSync(workspace); mkdirSync(sessionDir)
  writeFileSync(join(workspace, 'in.csv'), 'x\n1\n'); writeFileSync(join(workspace, 'out.csv'), 'mean\n1\n')
  const inputs = await captureFileVersions(workspace, ['in.csv'])
  const outputs = await captureFileVersions(workspace, ['out.csv'])
  const team = 建团队({ id: 'pipeline-' + 'a'.repeat(24), name: 'study', goal: 'confirmed', captainSessionId: 'parent' })
  for (const name of ['check', 'analyze', 'review']) 加成员(team, { name, agent: `bot-${name}`, botId: name })
  startPipeline(team, 'request', { route, initialVersions: inputs, stepId: 's', inputs: ['in.csv'], outputs: ['out.csv'], members: { check: 'check', analyze: 'analyze', review: 'review' }, instructions: 'confirmed method', requireExecution: false, maxRevisions: 1 })
  for (const kind of stage === 'review' ? ['data-summary', 'model-metrics'] as const : stage === 'analyze' ? ['data-summary'] as const : []) {
    const current = team.tasks.at(-1)!, { attemptId } = 领取(team, current.id, current.assignee!)
    const receipt: TaskReceipt = { version: 1, state: 'accepted', summary: 'previous accepted fixture', deliverables: [], versions: { version: 1, inputs, outputs: kind === 'model-metrics' ? outputs : [] }, result: { summary: 'fixture', blockers: [], deliverables: [], execution: { state: 'not_run', note: 'fixture' }, verification: { state: 'unreviewed', note: 'fixture' }, data: kind === 'data-summary' ? { kind, rows: 1, columns: [{ name: 'x' }], issues: [] } : { kind, method: 'confirmed', metrics: { mean: 1 }, caveats: [] } } }
    结算(team, current.id, attemptId, { ok: true, output: 'accepted fixture', receipt }); advancePipeline(team)
  }
  const calls: { taskId: string | undefined; attemptId: string | undefined }[] = []
  const scheduler = new 团队调度器({ sessionDir, 定义: () => [], 跑: { context: { cwd: workspace, provider: 'unused', model: 'unused' }, childOf: () => { throw new Error('No child executor is authorized by this fixture') } }, onChange: () => {}, memberRunner: async request => {
    calls.push({ taskId: request.taskId, attemptId: request.team.tasks.find(t => t.id === request.taskId)?.attemptId })
    return { ok: false, output: '', error: 'Controlled stop after the resumed dispatch' }
  } })
  const directory = scheduler.dir(team.id)
  写团队(directory, team)
  const tools = createSciencePipelineTools({ sessionId: 'parent', 调度器: scheduler, 定义: () => [], 当前: { get: () => team.id, set: () => { throw new Error('Cannot change fixture owner') } }, 已知模型: async () => [], route: () => route })
  const resume = tools.find(tool => tool.name === 'resume_science_pipeline')!
  const before = { input: hash(join(workspace, 'in.csv')), output: hash(join(workspace, 'out.csv')) }
  const record: Record<string, unknown> = { root, stage, before }
  return { root, workspace, team, scheduler, directory, resume, calls, record,
    async cleanup(label: string) {
      try {
        scheduler.中止全部(team.id)
        await vi.waitFor(() => expect(scheduler.几个在跑()).toBe(0))
        record.calls = calls
        record.after = { input: hash(join(workspace, 'in.csv')), output: hash(join(workspace, 'out.csv')) }
        expect(record.after).toEqual(before)
      } finally {
        rmSync(root, { recursive: true, force: true })
        record.rootExistsAfterCleanup = existsSync(root)
        const evidence = process.env.ECOAI_BOT_PIPELINE_RECOVERY_EVIDENCE
        if (evidence) { mkdirSync(evidence, { recursive: true }); writeFileSync(join(evidence, `${label}.json`), JSON.stringify(record, null, 2)) }
      }
    },
  }
}

for (const stage of ['check', 'analyze', 'review'] as const) {
  for (const entry of ['bot-history', 'team-execution'] as const) {
    it(`recovers persisted pending ${stage} via ${entry} and resumes the same task exactly once`, async () => {
      const f = await fixture(stage)
      try {
        // New object read from a real persisted Team, as at host restart.
        const restored = 读团队(f.directory)!, previous = structuredClone(restored.tasks.slice(0, -1)), pending = structuredClone(restored.tasks.at(-1)!)
        if (entry === 'bot-history') recoverBotTeam(restored)
        recoverTeamExecution(restored); 写团队(f.directory, restored)
        f.record.recovered = f.scheduler.读(restored.id)
        expect(restored.pipeline?.status).toBe('interrupted')
        expect(restored.tasks.at(-1)).toEqual(pending)
        expect(restored.tasks.slice(0, -1)).toEqual(previous)
        const again = 读团队(f.directory)!
        expect(recoverTeamExecution(again)).toBe(false)
        await f.scheduler.踢一下(restored.id)
        expect(f.calls).toEqual([])
        const revision = restored.pipeline!.stateRevision
        expect((await f.resume.execute('stale', { stateRevision: revision + 1 })).isError).toBe(true)
        expect(f.calls).toEqual([])
        const result = await f.resume.execute('explicit-resume', { stateRevision: revision })
        f.record.resume = result
        expect(result.isError).not.toBe(true)
        await vi.waitFor(() => { expect(f.calls).toHaveLength(1); expect(f.scheduler.几个在跑()).toBe(0) })
        const final = f.scheduler.读(restored.id)
        f.record.final = final
        expect(f.calls[0]?.taskId).toBe(pending.id)
        expect(final.tasks).toHaveLength(restored.tasks.length)
        expect(final.tasks.slice(0, -1)).toEqual(previous)
        expect(final.tasks.at(-1)?.settings).toEqual(pending.settings)
        expect(final.pipeline?.status).toBe('blocked') // The fixture intentionally stops after one real dispatch.
        expect((await f.resume.execute('duplicate', { stateRevision: final.pipeline!.stateRevision })).isError).toBe(true)
        expect(f.calls).toHaveLength(1)
      } finally { await f.cleanup(`${entry}-${stage}`) }
    })
  }
}

it.each(['claimed', 'in_progress'] as const)('keeps unknown-effect protection for a persisted %s attempt', async status => {
  const f = await fixture('analyze')
  try {
    const saved = 读团队(f.directory)!, current = saved.tasks.at(-1)!, { attemptId } = 领取(saved, current.id, current.assignee!)
    if (status === 'in_progress') 开始做(saved, current.id, attemptId)
    写团队(f.directory, saved)
    const restored = 读团队(f.directory)!, previous = structuredClone(restored.tasks[0])
    recoverTeamExecution(restored); 写团队(f.directory, restored)
    f.record.recovered = restored
    expect(restored.tasks.at(-1)).toMatchObject({ status: 'failed', output: expect.stringContaining('未自动重放') })
    expect(restored.tasks.at(-1)?.attemptId).toBeUndefined()
    await f.scheduler.踢一下(restored.id); expect(f.calls).toEqual([])
    const revision = restored.pipeline!.stateRevision
    expect((await f.resume.execute('no-ack', { stateRevision: revision })).isError).toBe(true)
    expect(f.calls).toEqual([]); expect(f.scheduler.读(restored.id).tasks).toHaveLength(2)
    const result = await f.resume.execute('acknowledged', { stateRevision: revision, acknowledgeInterrupted: true })
    f.record.resume = result
    expect(result.isError).not.toBe(true)
    await vi.waitFor(() => { expect(f.calls).toHaveLength(1); expect(f.scheduler.几个在跑()).toBe(0) })
    const final = f.scheduler.读(restored.id)
    f.record.final = final
    expect(final.tasks).toHaveLength(3)
    expect(final.tasks[0]).toEqual(previous)
    expect(final.tasks[1]).toEqual(restored.tasks[1])
    expect(f.calls[0]?.taskId).not.toBe(current.id)
    expect(final.pipeline?.acknowledgedTaskIds).toEqual([current.id])
  } finally { await f.cleanup(`unknown-${status}`) }
})
