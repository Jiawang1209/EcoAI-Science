import { expect, it } from 'vitest'
import { parse } from 'yaml'
import { readFileSync } from 'node:fs'

function workflow(name: string) {
  return parse(readFileSync(`.github/workflows/${name}.yml`, 'utf8'))
}

it('只在标签推送并通过凭据检查后发布，构建作业只有读取权限', () => {
  const parent = workflow('release')
  const build = workflow('release-build')
  const review = workflow('release-publish')
  expect(parent.permissions).toEqual({ contents: 'read' })
  expect(parent.jobs.package.needs).toBe('secrets')
  expect(parent.jobs.release.if).toContain("needs.secrets.result == 'success'")
  expect(parent.jobs.release.if).toContain("github.event_name == 'push'")
  expect(review.jobs.reconcile.if).toContain("startsWith(github.ref, 'refs/tags/v')")
  expect(build.permissions).toEqual({ contents: 'read' })
  expect(build.jobs.package.strategy['fail-fast']).toBe(false)
  expect(JSON.parse(build.on.workflow_call.inputs.platforms.default)).toEqual(['mac', 'win', 'linux-x64', 'linux-arm64'])
  expect(build.jobs.package.name).toBe('installer-r${{ inputs.round }}-${{ matrix.platform }}')
  const upload = build.jobs.package.steps.find((s: { uses?: string }) => s.uses?.startsWith('actions/upload-artifact@'))
  expect(upload.with.name).toContain('${{ github.run_attempt }}-r${{ inputs.round }}-${{ matrix.platform }}')
  expect(review.jobs.reconcile.outputs.next).toBe('${{ steps.plan.outputs.next }}')
  expect(review.on.workflow_call.outputs.next.value).toBe('${{ jobs.reconcile.outputs.next }}')
})

it('三轮均由独立的 Linux 核对作业控制，只补传时跳过构建，失败后仍可核对', () => {
  const { jobs } = workflow('release')
  expect(Object.keys(jobs).filter(id => id.startsWith('retry'))).toHaveLength(3)
  for (const round of [1, 2, 3]) {
    const previous = round === 1 ? 'release' : 'release' + (round - 1)
    const retry = jobs['retry' + round]
    const review = jobs['release' + round]
    expect(retry.needs).toBe(previous)
    expect(retry.with.platforms).toContain(`needs.${previous}.outputs.next`)
    expect(retry.with.round).toBe(round)
    expect(retry.if).toContain("outputs.next != '[]'")
    expect(review.needs).toEqual([previous, 'retry' + round])
    expect(review.if).toContain('!cancelled()')
    expect(review.if).toContain(`needs.${previous}.outputs.next != ''`)
    expect(review.if).not.toContain("'[]'")
    expect(review.with.round).toBe(round)
    expect(review.permissions).toEqual({ contents: 'write', actions: 'read', checks: 'read' })
  }
})
