import { test } from 'node:test'
import { releases, site } from '../src/frame.mjs'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'

const guide = new URL('../guide/', import.meta.url)
const read = file => readFileSync(new URL(file, guide), 'utf8')
const files = readdirSync(guide).filter(name => name.endsWith('.md'))

test('The handbook lists each chapter exactly once and links to the English quick start', () => {
  const index = read('index.md')
  const chapters = [...index.matchAll(/^- \[.*?\]\(([\w-]+\.md)\)/gm)].map(m => m[1])
  assert.deepEqual([...chapters, 'index.md', 'quickstart-en.md'].sort(), files.sort())
  assert.match(index, /\(quickstart-en\.md\)/)
  assert.match(read('remote.md'), /ecoai ssh/)
  for (const file of files) {
    const source = read(file)
    assert.doesNotMatch(source, /DAWN-Science|DAWN Science|土壤 pH 与微生物多样性|iris 示例/)
    for (const [,link] of source.matchAll(/\]\(([^)]+)\)/g)) {
      if (link.startsWith('https://')) assert.ok(link === releases || link.startsWith(site), link)
      else assert.ok(existsSync(new URL(link, guide)), file + ' -> ' + link)
    }
  }
})

test('Field guide reports the mean and denominator from each reference table', () => {
  for (const site of ['a', 'b']) {
    const [group, n, , mean] = read('../examples/biomass/reference/' + site + '.csv').trim().split(/\r?\n/)[1].split(',')
    const row = read('biomass.md').split('\n').find(line => line.startsWith('| ' + group + ' |') && line.includes('÷'))
    assert.ok(row.includes('÷ ' + n + ' | **' + Number(mean) + ' g/m²**'), row)
  }
})
