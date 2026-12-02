import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {parseOrchestrationState, type ChildRecord} from './store.js'
import type {OrchestrationService} from './service.js'
import type {RunOverview} from '../protocol/run-overview.js'

function project(child: ChildRecord, phase: RunOverview['runs'][number]['phase']): RunOverview['runs'][number] {
  return {id: child.id, kind: child.kind, label: child.label, address: child.address, state: child.state,
    epoch: child.epoch, updatedAt: child.updatedAt, phase, ...(child.reason ? {reason: child.reason} : {}),
    ...(child.handoffSha256 !== undefined ? {handoffSha256: child.handoffSha256} : {})}
}
export function liveRunOverview(service: OrchestrationService): RunOverview {
  return {ownerSessionId: service.store.ownerSessionId, source: 'live', runs: service.store.list().map(child => project(child, service.controlPhase(child.id)))}
}
/** Inspect raw records only. Constructing the store here would perform recovery writes. */
export function readRunOverview(sessionDir: string, ownerSessionId: string): RunOverview {
  const file = join(sessionDir, 'orchestration', 'state.json')
  if (!existsSync(file)) return {ownerSessionId, source: 'disk', runs: []}
  const state = parseOrchestrationState(JSON.parse(readFileSync(file, 'utf8')), ownerSessionId)
  return {ownerSessionId, source: 'disk', runs: state.children.map(child => project(child, 'unknown'))}
}
