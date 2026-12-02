import {budgetView, initialBudget} from './budget.js'
import {projectUsageTotals} from './agent-usage-totals.js'
import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseOrchestrationState, type ChildRecord} from './store.js'
import type {OrchestrationService} from './service.js'
import type {RunOverview} from '../protocol/run-overview.js'

function project(child: ChildRecord, phase: RunOverview['runs'][number]['phase']): RunOverview['runs'][number] {
  return {id: child.id, kind: child.kind, label: child.label, address: child.address, state: child.state,
    usageTotals: projectUsageTotals(child.usageTotals), ...(child.activity?{activity:child.activity}:{}), ...(child.timing?{timing:child.timing}:{}),
    epoch: child.epoch, updatedAt: child.updatedAt, phase, ...(child.reason ? {reason: child.reason} : {}),
    ...(child.handoffSha256 !== undefined ? {handoffSha256: child.handoffSha256} : {})}
}
export function liveRunOverview(service: OrchestrationService): RunOverview {
  return {ownerSessionId: service.store.ownerSessionId, source: 'live', budget: service.budgetSnapshot(), history: service.store.history(), ...(service.observationIssue?{observationIssue:service.observationIssue}:{}), runs: service.store.list().map(child => project(child, service.controlPhase(child.id)))}
}
/** Inspect raw records only. Constructing the store here would perform recovery writes. */
export function readRunOverview(sessionDir: string, ownerSessionId: string): RunOverview {
  const file = join(sessionDir, 'orchestration', 'state.json')
  if (!existsSync(file)) return {ownerSessionId, source: 'disk', runs: []}
  const state = parseOrchestrationState(JSON.parse(readFileSync(file, 'utf8')), ownerSessionId)
  return {ownerSessionId, source: 'disk', budget: budgetView(state.budget??initialBudget(state.children)), history: {events:state.events??[],truncated:state.historyTruncated??false}, runs: state.children.map(child => project(child, 'unknown'))}
}
