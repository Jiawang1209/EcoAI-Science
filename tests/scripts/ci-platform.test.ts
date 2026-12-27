import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parse } from 'yaml'

const ci = parse(readFileSync('.github/workflows/ci.yml', 'utf8'))
const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
type Step = { uses?: string; if?: string; run?: string; with?: Record<string, unknown> }

it('prepares Windows long paths before checkout and limits repository access', () => {
  expect(ci.permissions).toEqual({ contents: 'read' })
  const job = ci.jobs['science-ui-portability']
  expect(job.strategy.matrix.os).toEqual(['windows-latest', 'ubuntu-22.04'])
  const steps: Step[] = job.steps
  const checkout = steps.findIndex(s => s.uses?.startsWith('actions/checkout@'))
  expect(checkout).toBeGreaterThan(0)
  expect(steps.slice(0, checkout)).toContainEqual(expect.objectContaining({
    if: "runner.os == 'Windows'", run: 'git config --global core.longpaths true',
  }))
  for (const { steps } of [job, ci.jobs.test]) {
    expect(steps.find((s: Step) => s.uses?.startsWith('actions/checkout@')).with['persist-credentials']).toBe(false)
  }
})

it('uses one portable UI command on all three systems, before native installation on Mac', () => {
  const scripts = pkg.scripts
  const files = scripts['test:ui:portability'].split(' ').filter((word: string) => word.startsWith('tests/'))
  expect(files).toContain('tests/ui/shortcut-panel.test.tsx')
  expect(files).toContain('tests/ui/code-editor-state.test.ts')
  for (const file of files) expect(existsSync(file), file).toBe(true)
  const portable: Step[] = ci.jobs['science-ui-portability'].steps
  expect(portable.map(s => s.run).slice(-2)).toEqual(['npm ci --ignore-scripts', 'npm run test:ui:portability'])
  const full: Step[] = ci.jobs.test.steps
  expect(ci.jobs.test.strategy.matrix.project).toEqual(['node', 'ui'])
  const beforeInstall = full.slice(0, full.findIndex(s => s.run === 'npm ci'))
  expect(beforeInstall).toContainEqual(expect.objectContaining({
    if: "runner.os == 'macOS' && matrix.project == 'ui'",
    run: 'npm ci --ignore-scripts && npm run test:ui:portability',
  }))
  const linux = beforeInstall.find(s => s.if === "runner.os == 'Linux'")?.run
  for (const dep of ['zsh', 'libgtk-3-0', 'libnss3', 'libgbm1', 'libasound2']) expect(linux).toContain(dep)
  expect(scripts.pretest).toBe('npm run build:electron')
  expect(full.some(s => s.run?.includes('npm test -- --project'))).toBe(true)
})
