import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

test('Every walkthrough step has a distinct, full-resolution PNG', () => {
  const names = ['workbench', 'workbench-dark', 'plot', 'reader', 'team', 'repair', 'delivery', 'roles']
  const hashes = new Set()
  for (const name of names) {
    const png = readFileSync(new URL('../assets/' + name + '.png', import.meta.url))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name)
    assert.ok(png.readUInt32BE(16) >= (name === 'roles' ? 240 : 1000), name)
    assert.ok(png.readUInt32BE(20) >= (name === 'roles' ? 400 : 600), name)
    hashes.add(createHash('sha256').update(png).digest('hex'))
  }
  assert.equal(hashes.size, names.length)
})
