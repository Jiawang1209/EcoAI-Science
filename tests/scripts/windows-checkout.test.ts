import { afterEach, expect, it } from 'vitest'
import { parse } from 'yaml'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'

type Step = { name?: string; uses?: string; if?: string; run?: string }
const roots: string[] = []
const build = () => parse(readFileSync('.github/workflows/release-build.yml', 'utf8'))
const workflow = () => parse(readFileSync('.github/workflows/release.yml', 'utf8'))
const command = /^git\s+config\s+--global\s+core\.longpaths\s+true$/
function bootstrap() {
  const steps = build().jobs.package.steps as Step[]
  const index = steps.findIndex(step => command.test(step.run?.trim() ?? ''))
  expect(index, 'Windows packaging needs the long-path bootstrap before checkout').toBeGreaterThanOrEqual(0)
  return { steps, index, step: steps[index]! }
}
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

it('enables long paths only for Windows before the first repository checkout', () => {
  const { steps, index, step } = bootstrap()
  const checkout = steps.findIndex(candidate => candidate.uses?.startsWith('actions/checkout@'))
  expect(checkout).toBeGreaterThan(index)
  expect(step.if).toBe("runner.os == 'Windows'")
})

it('runs the actual bootstrap with an owned global config and checks out a deep fixture', () => {
  const { step } = bootstrap()
  const root = mkdtempSync(join(tmpdir(), 'ecoai-longpath-checkout-')); roots.push(root)
  const settings = join(root, 'global.gitconfig')
  writeFileSync(settings, '[probe]\n  retained = yes\n')
  // No user/global or system Git configuration participates in this fixture.
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
    GIT_CONFIG_GLOBAL: settings, GIT_CONFIG_NOSYSTEM: '1', GIT_TERMINAL_PROMPT: '0',
  }
  const git = (...args: string[]) => {
    const result = spawnSync('git', args, { cwd: root, env, encoding: 'utf8', timeout: 10_000 })
    expect(result.error).toBeUndefined()
    expect(result.status, result.stderr).toBe(0)
    return result.stdout.trim()
  }
  const [program, ...args] = step.run!.trim().split(/\s+/)
  expect(program).toBe('git')
  git(...args)
  expect(git('config', '--global', '--get', 'core.longpaths')).toBe('true')
  expect(git('config', '--global', '--get', 'probe.retained')).toBe('yes')
  const source = join(root, 'source'), checkout = join(root, 'checkout')
  git('init', '--initial-branch=main', source)
  const relative = join(...Array.from({ length: 6 }, (_, i) => `segment-${i}-${'x'.repeat(40)}`), 'fixture.txt')
  const file = join(source, relative)
  expect(file.length).toBeGreaterThan(260)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, 'owned checkout fixture\n')
  git('-C', source, 'add', '--all')
  git('-C', source, '-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-m', 'fixture')
  git('init', '--initial-branch=main', checkout)
  git('-C', checkout, 'fetch', '--no-tags', source, 'main')
  git('-C', checkout, 'checkout', '--detach', 'FETCH_HEAD')
  expect(readFileSync(join(checkout, relative), 'utf8')).toBe('owned checkout fixture\n')
  expect(git('config', '--global', '--get', 'probe.retained')).toBe('yes')
}, 20_000)

it('retains the platform matrix, EcoAI checks and secrets-gated partial release policy', () => {
  const value = workflow(), steps = build().jobs.package.steps as Step[]
  expect(JSON.parse(build().on.workflow_call.inputs.platforms.default)).toEqual(['mac', 'win', 'linux-x64', 'linux-arm64'])
  expect(steps.find(step => step.run?.startsWith('npx electron-builder '))?.run).toMatch(/--publish never$/)
  const runs = steps.map(step => step.run)
  expect(runs).toContain('node scripts/verify-release.mjs')
  expect(steps.find(step => step.run === 'node scripts/verify-windows-branding.mjs')?.if).toBe("runner.os == 'Windows'")
  expect(runs).toContain('node scripts/test-packaged-cli.mjs')
  expect(runs).toContain('npm run test:packaged')
  expect(runs).toContain('xvfb-run --auto-servernum npm run test:packaged')
  expect(value.jobs.package.needs).toBe('secrets')
  expect(value.jobs.release.needs).toEqual(['secrets', 'package'])
  expect(value.jobs.release.if).toContain('!cancelled()')
  expect(value.jobs.release.if).toContain("needs.secrets.result == 'success'")
  expect(value.jobs.release.if).toContain("startsWith(github.ref, 'refs/tags/v')")
  expect(value.on.push.tags).toEqual(['v*'])
  expect(value.on).toHaveProperty('workflow_dispatch')
})

it('never publishes manual tag builds and retries only the missing platforms', () => {
  const { jobs } = workflow()
  expect(jobs.release.if).toContain("github.event_name == 'push'")
  expect(jobs.retry1.with.platforms).toContain('needs.release.outputs.next')
  expect(jobs.release1.if).toContain("needs.release.outputs.next != ''")
})
