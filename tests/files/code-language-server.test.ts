import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { analyzeEditorCode } from '../../src/files/code-analysis.js'

it.skipIf(process.platform === 'win32')('waits for delayed diagnostics and distinguishes a server that sends none', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ecoai-late-diagnostics-'))
  try {
    await writeFile(join(root, 'pyright-langserver'), `#!${process.execPath}
let input = Buffer.alloc(0)
function send(packet) {
  const body = JSON.stringify({ jsonrpc: '2.0', ...packet })
  process.stdout.write('Content-Length: ' + Buffer.byteLength(body) + '\\r\\n\\r\\n' + body)
}
process.stdin.on('data', chunk => {
  input = Buffer.concat([input, chunk])
  for (;;) {
    const header = input.indexOf('\\r\\n\\r\\n')
    if (header < 0) return
    const start = header + 4
    const length = Number(input.toString('ascii', 0, header).split(':')[1])
    if (input.length < start + length) return
    const packet = JSON.parse(input.toString('utf8', start, start + length))
    input = input.subarray(start + length)
    if (packet.method === 'initialize') send({ id: packet.id, result: { capabilities: {} } })
    if (packet.method === 'textDocument/didOpen' && packet.params.textDocument.text === 'invalid') {
      const { uri } = packet.params.textDocument
      setTimeout(() => send({ method: 'textDocument/publishDiagnostics', params: {
        uri, version: 1, diagnostics: [{ range: { start: { line: 0, character: 0 } }, message: 'delayed diagnostic' }],
      }}), 1_600)
    }
  }
})
`, { mode: 0o700 })
    const draft = { sessionId: 'editor', language: 'python' as const, languageServer: true, line: 1, column: 0 }
    const interpreter = join(root, 'python')
    await expect(analyzeEditorCode(root, { ...draft, text: 'invalid' }, interpreter)).resolves.toMatchObject({
      diagnosticsReported: true, issues: [{ line: 1, column: 0, label: 'delayed diagnostic' }],
    })
    await expect(analyzeEditorCode(root, { ...draft, text: 'silent' }, interpreter)).resolves.toMatchObject({
      diagnosticsReported: false, issues: [],
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
