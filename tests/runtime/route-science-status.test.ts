import { expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NativeRuntime } from '../../src/runtime/native.js'
import { captureFileVersions } from '../../src/artifacts/task-versions.js'
import { routeActionMessage, type AnalysisRouteDraft } from '../../src/protocol/analysis-route.js'
import { 建团队, 加成员, 写团队, 团队目录 } from '../../src/team/state.js'
import { startPipeline, recoverPipeline } from '../../src/team/science-pipeline.js'
import { startScienceBatch, recoverScienceBatch } from '../../src/team/science-batch.js'
import type { SessionManager } from '@earendil-works/pi-coding-agent'
// @ts-expect-error shared deterministic JavaScript inference fixture
import { mockModelsJson, startMockInferenceServer } from '../../scripts/mock-inference-server.mjs'

type Result = { isError?: boolean; content: { text?: string }[] }
type Pi = { getToolDefinition(name: string): { execute(...args: unknown[]): Promise<Result> } }
const draft = (): AnalysisRouteDraft => ({ title: 'private route', goal: 'read existing status', dataContext: [], steps: [{ id: 's', title: 'mean', purpose: 'confirmed', inputs: ['in.csv'], outputs: ['out.csv'], dependencies: [], status: 'pending', blockers: [], cases: [], deliverables: [], execution: { state: 'not_run', note: 'pending' }, verification: { state: 'unreviewed', note: 'pending' }, needsReview: true, notes: [] }] })
const hash = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex')
const text = (result: Result) => result.content.map(c => c.text ?? '').join('\n')

it.each(['view', 'search'] as const)('reads real registered science status in route %s without admitting any execution', async action => {
  const root = mkdtempSync(join(tmpdir(), 'ecoai-route-science-status-')), sessionDir = join(root, 'session'), modelsPath = join(root, 'models.json'), marker = join(root, 'child-was-started')
  const record: Record<string, unknown> = { root, action }, calls: { context: string; name: string; result: Result }[] = []
  let cleanupRuntime: NativeRuntime | undefined, cleanupServer: Awaited<ReturnType<typeof startMockInferenceServer>> | undefined
  let observedFiles: string[] = []
  try {
    const server = cleanupServer = await startMockInferenceServer()
    writeFileSync(modelsPath, JSON.stringify(mockModelsJson(server.url)))
    writeFileSync(join(root, 'in.csv'), 'x\n1\n'); writeFileSync(join(root, 'out.csv'), 'mean\n1\n')
    const childEntry = join(root, 'never-run.cjs')
    writeFileSync(childEntry, `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'unexpected');process.exit(1)`)
    const runtime = cleanupRuntime = new NativeRuntime({ checkpoints: false, provenance: false, skills: {}, subagents: {}, modelsPath, subagentChildEntry: childEntry,
      credentials: { read: async () => ({ type: 'api_key', key: 'offline-fixture' }), list: async () => [], modify: async () => {}, delete: async () => {} } })
    await runtime.start({ sessionId: 'owner', workspace: root, sessionDir, native: { provider: 'deepseek', model: 'deepseek-flash' } })
    const state = (runtime as unknown as { sessions: Map<string, { session: Pi; sessionManager: SessionManager }> }).sessions.get('owner')!
    let sequence = 0
    const call = async (context: string, name: string, args: Record<string, unknown>) => {
      const result = await state.session.getToolDefinition(name).execute(`route-status-${++sequence}`, args, undefined, undefined, undefined)
      calls.push({ context, name, result }); return result
    }
    expect((await call('setup', 'update_analysis_route', { expectedRevision: 0, route: draft() })).isError).not.toBe(true)
    const route = runtime.getAnalysisRoute('owner', sessionDir).route!
    const initialVersions = await captureFileVersions(root, ['in.csv'])
    const teams = (['pipeline', 'batch', 'foreign'] as const).map((kind, index) => {
      const team = 建团队({ id: 'pipeline-' + String(index + 1).repeat(24), name: kind, goal: 'inert saved fixture', captainSessionId: kind === 'foreign' ? 'another-owner' : 'owner' })
      for (const name of ['check', 'analyze', 'review']) 加成员(team, { name, agent: name })
      const definition = { route, initialVersions, stepId: 's', inputs: ['in.csv'], outputs: ['out.csv'], members: { check: 'check', analyze: 'analyze', review: 'review' }, instructions: 'confirmed', requireExecution: false, maxRevisions: 1 }
      if (kind === 'batch') {
        startScienceBatch(team, 'inert-batch', { id: 'tabular-ecology', version: 1, language: 'python', method: 'mean', units: 'm', missingValues: 'block' }, [{ id: 'a', label: 'A', definition }], ['summary.json', 'summary.md'])
        recoverScienceBatch(team)
      } else { startPipeline(team, 'inert-' + kind, definition); recoverPipeline(team) }
      const directory = 团队目录(sessionDir, team.id)
      写团队(directory, team)
      return { kind, team, file: join(directory, 'team.json') }
    })
    const pipeline = teams[0]!, batch = teams[1]!, foreign = teams[2]!
    const files = [join(root, 'in.csv'), join(root, 'out.csv'), ...teams.map(t => t.file)]
    observedFiles = files
    const before = Object.fromEntries(files.map(file => [file, hash(file)]))
    record.before = before
    const successful: Result[] = [], rejected: Result[] = []
    for (const context of ['ordinary', 'discussion', 'planning']) {
      if (context === 'discussion') state.sessionManager.appendMessage({ role: 'user', content: '先别运行，只讨论。', timestamp: Date.now() })
      if (context === 'planning') await runtime.setConfigOption('owner', 'dawn.plan', '1')
      state.sessionManager.appendMessage({ role: 'user', content: [{ type: 'text', text: routeActionMessage(route, 's', action) }], timestamp: Date.now() })
      for (const [name, entry] of [['science_pipeline_status', pipeline], ['science_batch_status', batch]] as const) {
        successful.push(await call(context, name, { teamId: entry.team.id }))
      }
      for (const name of ['start_science_pipeline', 'start_science_batch', 'resume_science_pipeline', 'resume_science_batch', 'cancel_science_pipeline', 'cancel_science_batch']) {
        const result = await call(context, name, { teamId: pipeline.team.id, stateRevision: 1 })
        expect(result.isError).toBe(true)
        expect(text(result)).toContain('仅授权本轮读取')
      }
      for (const [name, teamId] of [['science_pipeline_status', batch.team.id], ['science_batch_status', pipeline.team.id], ['science_pipeline_status', foreign.team.id]] as const) {
        rejected.push(await call(context, name, { teamId }))
      }
    }
    record.calls = calls
    const after = Object.fromEntries(files.map(file => [file, hash(file)]))
    record.after = after
    record.modelRequests = server.requests.length
    record.childStarted = existsSync(marker)
    expect(after).toEqual(before)
    expect(server.requests).toHaveLength(0)
    expect(existsSync(marker)).toBe(false)
    expect(successful.every(result => result.isError !== true)).toBe(true)
    for (const result of successful) expect(JSON.parse(text(result))).toMatchObject({ status: 'interrupted' })
    for (const result of rejected) { expect(result.isError).toBe(true); expect(text(result)).not.toContain('仅授权本轮读取') }
  } finally {
    try {
      await cleanupRuntime?.stop('owner')
      if (observedFiles.length) {
        record.afterStop = Object.fromEntries(observedFiles.map(file => [file, hash(file)]))
        expect(record.afterStop).toEqual(record.before)
      }
    } finally {
      try { await cleanupServer?.close() } finally {
        record.modelRequestsAfterStop = cleanupServer?.requests.length ?? 0
        record.childStartedAfterStop = existsSync(marker)
        record.calls = calls
        rmSync(root, { recursive: true, force: true })
        record.rootExistsAfterCleanup = existsSync(root)
        const evidence = process.env.ECOAI_ROUTE_SCIENCE_STATUS_EVIDENCE
        if (evidence) { mkdirSync(evidence, { recursive: true }); writeFileSync(join(evidence, `${action}.json`), JSON.stringify(record, null, 2)) }
      }
    }
  }
}, 15000)
