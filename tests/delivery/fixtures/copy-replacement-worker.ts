import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { DeliveryService } from '../../../src/delivery/service.js'

const root = process.argv[2]!, kind = process.argv[3]!
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')
const service = new DeliveryService({
  sessionId: 'private-copy-fixture', workspace: root, sessionDir: join(root, 'session'), skills: 'private fixture',
  ask: async () => {
    const copied = join(root, service.list()[0]!.directory, 'files/analysis/run.py')
    if (kind === 'fifo') { rmSync(copied); execFileSync('mkfifo', [copied]) }
    process.stdout.write(JSON.stringify({ phase: 'copy-ready', fifo: lstatSync(copied).isFIFO() }) + '\n')
    return { model: 'private-fixture', text: JSON.stringify({
      readme: 'Selected scripts; no execution.', interpretation: 'Selected results only.', scripts: [], gaps: [],
      steps: [{ title: 'Original step', purpose: 'Selected script', script: 'analysis/run.py', args: [], inputs: [], outputs: [] }],
    }) }
  },
})
try {
  const record = await service.create({ requestId: 'copy-fixture', name: 'Private copy fixture', paths: ['analysis/run.py', 'results/model.csv'], references: [], mode: 'organize' })
  const report = readFileSync(join(root, record.directory, '分析报告.md'), 'utf8')
  const copied = join(root, record.directory, 'files/analysis/run.py')
  process.stdout.write(JSON.stringify({
    phase: 'complete', state: record.state, gaps: record.gaps,
    reportLinksScript: report.includes('(files/analysis/run.py)'), reportLinksResult: report.includes('(files/results/model.csv)'),
    fifoPreserved: lstatSync(copied).isFIFO(), sourceSha256: hash(join(root, 'analysis/run.py')), resultSha256: hash(join(root, 'results/model.csv')),
  }) + '\n')
} finally { service.dispose() }
