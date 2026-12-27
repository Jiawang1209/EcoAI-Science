import { test } from 'node:test'
import { site } from '../src/frame.mjs'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const root = new URL('../../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
for (const [name, alternate] of [['README.md', 'README.en.md'], ['README.en.md', 'README.md']]) {
  test(name + ' keeps the EcoAI identity, paired language, examples and project links', () => {
    const source = read(name)
    assert.equal(source.match(/^# .+$/m)?.[0], '# EcoAI-Science v' + read('website/VERSION').trim())
    for (const required of ['(' + alternate + ')', 'packaging/brand/ecoai-logo.png', 'website/assets/workbench.png',
      'website/examples/biomass/', 'ecoai ssh', '.dawn', 'DAWN_*', 'MLAI-science',
      'github.com/Jiawang1209/DAWN-Science)', 'github.com/Jiawang1209/EcoAI-Science/releases)']) {
      assert.ok(source.includes(required), required)
    }
    const header = source.split('</div>')[0]
    assert.ok(header.includes('](website/)') || header.includes(`](${site})`))
    assert.ok(header.includes('](website/guide/index.md)') || header.includes(`](${site}guide/index.html)`))
    assert.doesNotMatch(source, /DAWN-Science\/(releases|issues)|v0\.0\.2|0\.0\.x/)
    for (const [, link] of source.matchAll(/(?:\]\(|<img src=")([^")\s]+)/g)) {
      if (!link.startsWith('https://')) assert.ok(existsSync(new URL(link.split('#')[0], root)), link)
    }
  })
}
