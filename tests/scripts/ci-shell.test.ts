import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parse } from 'yaml'

it('provisions the real zsh PTY used by the Ubuntu Node tests before running them', () => {
  const workflow = parse(readFileSync('.github/workflows/ci.yml', 'utf8'))
  const steps: { if?: string; run?: string }[] = workflow.jobs.test.steps
  const test = steps.findIndex(step => step.run?.includes('npm test'))
  expect(test).toBeGreaterThan(0)
  const setup = steps.slice(0, test).find(step => step.if === "runner.os == 'Linux'" && step.run?.includes('apt-get install'))
  expect(setup?.run).toMatch(/apt-get install\b[^&;\n]*\bzsh\b/)
})
