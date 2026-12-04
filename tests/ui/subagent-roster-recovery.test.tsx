import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { SubagentsView, type SkillLoad } from '../../src/ui/skills.js'

afterEach(cleanup)
const roster = (name: string, scope: 'project' | 'global' = 'global'): SkillLoad => ({
  agents: [{ name, description: `About ${name}`, filePath: `/${name}/agents/role.md`, from: scope, disabled: false, mutable: false }],
  problems: [], dir: `/${name}/agents`, dirs: { [scope]: `/${name}/agents` },
})

it('recovers the same mounted roster after a missing-project error and a successful new scope', async () => {
  const view = render(<SubagentsView load={async () => { throw new Error('没有这个项目：removed-project') }} />)
  await screen.findByText('没有这个项目：removed-project')
  view.rerender(<SubagentsView load={async () => roster('global-helper')} />)
  await screen.findByText('global-helper')
  expect(screen.queryByText('读不到子 agent')).toBeNull()
  expect(screen.queryByText('没有这个项目：removed-project')).toBeNull()
})

it('immediately clears the previous scope rows and directories while the new roster is pending', async () => {
  const view = render(<SubagentsView load={async () => roster('project-a', 'project')} />)
  await screen.findByText('project-a')
  expect(screen.getByText('/project-a/agents')).toBeTruthy()
  let finish!: (value: SkillLoad) => void
  view.rerender(<SubagentsView load={() => new Promise<SkillLoad>(resolve => { finish = resolve })} />)
  expect(screen.queryByText('project-a')).toBeNull()
  expect(screen.queryByText('/project-a/agents')).toBeNull()
  expect(screen.getByText('正在读子 agent')).toBeTruthy()
  await act(async () => finish(roster('global-helper')))
  await screen.findByText('global-helper')
  await waitFor(() => expect(screen.queryByText('正在读子 agent')).toBeNull())
})

it.each(['resolve', 'reject'] as const)('ignores a late %s from the old scope after a new scope succeeds', async outcome => {
  let finish!: (value: SkillLoad) => void, fail!: (error: Error) => void
  const view = render(<SubagentsView load={() => new Promise<SkillLoad>((resolve, reject) => { finish = resolve; fail = reject })} />)
  view.rerender(<SubagentsView load={async () => roster('current-helper')} />)
  await screen.findByText('current-helper')
  await act(async () => { if (outcome === 'resolve') finish(roster('stale-helper')); else fail(new Error('stale scope failed')) })
  expect(screen.getByText('current-helper')).toBeTruthy()
  expect(screen.queryByText('stale-helper')).toBeNull()
  expect(screen.queryByText('stale scope failed')).toBeNull()
  expect(screen.queryByText('读不到子 agent')).toBeNull()
})
