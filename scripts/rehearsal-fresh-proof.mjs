import { realpathSync } from 'node:fs'

export const FRESH_KERNEL_MARKER = 'ECOAI_FRESH_KERNEL '
export const FRESH_KERNEL_CODE = 'import json, sys\nprint("ECOAI_FRESH_KERNEL " + json.dumps({"answer": 6*7, "executable": sys.executable}))'

/** Read only host-issued kernel items after this controlled successful tool, never chat text. */
export function verifyFreshKernelEvidence(items, python) {
  const index = items.findLastIndex(item => item.type === 'tool' && item.name === 'run_code' && item.input?.code?.trim() === FRESH_KERNEL_CODE)
  const tool = items[index]
  if (!tool?.id || tool.status !== 'ok' || tool.input.language !== 'python') throw new Error('Fresh rehearsal has no successful controlled Python run_code')
  const outputs = items.slice(index + 1).filter(item => item.type === 'kernelOutput' && item.language === 'python')
  if (outputs.some(item => item.output?.kind === 'error')) throw new Error('Fresh Python kernel error')
  const stdout = outputs.filter(item => item.output?.kind === 'stream' && item.output.stream === 'stdout')
  if (!stdout.length || stdout.some(item => item.output.truncated || !item.kernelInstanceId || !Number.isInteger(item.kernelRevision) || item.kernelRevision < 0)) throw new Error('Fresh rehearsal has no complete host-issued Python stdout identity')
  if (new Set(stdout.map(item => item.runId)).size !== 1 || new Set(stdout.map(item => item.kernelInstanceId)).size !== 1 || new Set(stdout.map(item => item.kernelRevision)).size !== 1) throw new Error('Fresh kernel output identity is ambiguous')
  const lines = stdout.map(item => item.output.text).join('').split(/\r?\n/).filter(line => line.startsWith(FRESH_KERNEL_MARKER))
  if (lines.length !== 1) throw new Error('Fresh rehearsal has no unique marked kernel output')
  const facts = JSON.parse(lines[0].slice(FRESH_KERNEL_MARKER.length))
  if (facts.answer !== 42) throw new Error('Fresh Python kernel did not compute 42')
  if (typeof facts.executable !== 'string' || realpathSync(facts.executable) !== realpathSync(python)) throw new Error('Fresh Python interpreter identity does not match the selected executable')
  return { answer: facts.answer, executable: realpathSync(facts.executable), toolCallId: tool.id, ...(stdout[0].runId ? { runId: stdout[0].runId } : {}), kernelInstanceId: stdout[0].kernelInstanceId, kernelRevision: stdout[0].kernelRevision }
}
