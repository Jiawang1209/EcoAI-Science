import {readCurrentTeamSnapshot} from '../team/read-current-snapshot.js'
import {publicTaskTrace} from '../protocol/task-trace.js'
import {budgetView, initialBudget} from './budget.js'
import {projectUsageTotals} from './agent-usage-totals.js'
import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseOrchestrationState, type ChildRecord} from './store.js'
import type {OrchestrationService} from './service.js'
import type {RunOverview} from '../protocol/run-overview.js'

function project(child: ChildRecord, phase: RunOverview['runs'][number]['phase']): RunOverview['runs'][number] {
  const settled=(child.state==='completed'||child.state==='failed')&&child.resultEpoch===child.epoch&&!['queued','running','stopping'].includes(phase)
  const diagnostic=settled||child.state==='cancelled'&&child.resultEpoch===child.epoch&&!['queued','running','stopping'].includes(phase)
  return {contract:!!child.settings?.contract,...(child.resultEpoch!==undefined?{resultEpoch:child.resultEpoch}:{}),
    ...(settled&&child.result?.receipt?{taskReceipt:child.result.receipt}:{}),
    ...(diagnostic&&child.result?.trace?{trace:publicTaskTrace(child.result.trace)}:{}),
    ...(diagnostic&&child.result?.observation?{observation:child.result.observation}:{}),id: child.id, kind: child.kind, label: child.label, address: child.address, state: child.state,
    usageTotals: projectUsageTotals(child.usageTotals), ...(child.activity?{activity:child.activity}:{}), ...(child.timing?{timing:child.timing}:{}),
    epoch: child.epoch, updatedAt: child.updatedAt, phase, ...(child.reason ? {reason: child.reason} : {}),
    ...(child.handoffSha256 !== undefined ? {handoffSha256: child.handoffSha256} : {})}
}
export function liveRunOverview(service: OrchestrationService): RunOverview {
  return {ownerSessionId: service.store.ownerSessionId, source: 'live', budget: service.budgetSnapshot(), history: service.store.history(), ...(service.observationIssue?{observationIssue:service.observationIssue}:{}), runs: service.store.list().map(child => project(child, service.controlPhase(child.id)))}
}
/** Inspect raw records only. Constructing the store here would perform recovery writes. */
export function readRunOverview(sessionDir: string, ownerSessionId: string): RunOverview {
  const team=readCurrentTeamSnapshot(sessionDir,ownerSessionId)
  const file = join(sessionDir, 'orchestration', 'state.json')
  if (!existsSync(file)) return {ownerSessionId, source: 'disk', ...team, runs: []}
  const state = parseOrchestrationState(JSON.parse(readFileSync(file, 'utf8')), ownerSessionId)
  return {ownerSessionId, source: 'disk', ...team, budget: budgetView(state.budget??initialBudget(state.children)), history: {events:state.events??[],truncated:state.historyTruncated??false}, runs: state.children.map(child => project(child, 'unknown'))}
}
