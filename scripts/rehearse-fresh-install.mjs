/** Current full fresh-profile rehearsal; default mode still requires a real DeepSeek key. */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { runFreshInstall } from './rehearsal-fresh-install.mjs'

const args = process.argv.slice(2), isolated = args[0] === '--isolated'
const usage = 'Usage: --isolated <packaged-executable> <external-evidence-directory> [--python <absolute-python>]\nDefault real-key mode: [--python <absolute-python>]'
const rest = isolated ? args.slice(3) : args
if ((isolated && (!args[1] || !isAbsolute(args[1]) || !args[2] || !isAbsolute(args[2]))) ||
    (rest.length && (rest.length !== 2 || rest[0] !== '--python' || !isAbsolute(rest[1] ?? '')))) {
  throw new Error(usage)
}
const python = rest[1]
if (isolated) {
  await runFreshInstall({ executable: args[1], output: args[2], python })
} else {
  const repo = resolve(import.meta.dirname, '..')
  const key = ((readFileSync(join(repo, '.env'), 'utf8').match(/^DEEPSEEK_API_KEY=(.+)$/m) ?? [])[1] ?? '').trim()
  if (!key) throw new Error('需要 .env 里的 DEEPSEEK_API_KEY（真链路）')
  const output = mkdtempSync(join(tmpdir(), 'ecoai-fresh-evidence-'))
  console.log(`Fresh rehearsal evidence: ${output}`)
  await runFreshInstall({ executable: join(repo, 'release/mac-arm64/EcoAI-Science.app/Contents/MacOS/EcoAI-Science'), output, python, isolated: false, liveKey: key })
}
