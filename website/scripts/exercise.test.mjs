import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

for (const [group, interpreter, script] of [
  ['a', process.env.ECOAI_TEST_KERNEL_PYTHON || 'python3', ['mean.py']],
  ['b', process.env.ECOAI_TEST_RSCRIPT || 'Rscript', ['--vanilla', 'mean.R']],
]) {
  test('Reproduce site ' + group + ' in a temporary project, keeping measured zeros', t => {
    const cwd = mkdtempSync(join(tmpdir(), 'ecoai-grassland-'))
    t.after(() => rmSync(cwd, { recursive: true, force: true }))
    cpSync(resolve(import.meta.dirname, '../examples/biomass'), cwd, { recursive: true })
    const input = join(cwd, 'plots-' + group + '.csv')
    const original = readFileSync(input)
    const run = () => {
      execFileSync(interpreter, script, {cwd, timeout: 30000, stdio: 'pipe'})
      return readFileSync(join(cwd, 'results', group + '.csv'), 'utf8').trim().split(/\r?\n/)
    }
    assert.deepEqual(run(), readFileSync(join(cwd, 'reference', group + '.csv'), 'utf8').trim().split(/\r?\n/))
    assert.deepEqual(readFileSync(input), original)
    writeFileSync(input, 'biomass\n0\n10\nNA\n')
    const [name, ...values] = run()[1].split(',')
    assert.equal(name, group.toUpperCase())
    assert.deepEqual(values.map(Number), [2, 1, 5])
    writeFileSync(input, 'biomass\nNA\nNA\n')
    assert.throws(run)
  })
}
