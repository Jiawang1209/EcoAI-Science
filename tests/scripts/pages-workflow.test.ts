import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { parse } from 'yaml'

const pages = parse(readFileSync('.github/workflows/pages.yml', 'utf8'))
const manualMain = "github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'"

it('checks the site and its EcoAI assets without publishing PRs, pushes, or release tags', () => {
  expect(Object.keys(pages.on).sort()).toEqual(['pull_request', 'workflow_dispatch'])
  expect(pages.on.pull_request.paths).toEqual(expect.arrayContaining([
    'website/**', 'README*.md', 'packaging/brand/ecoai-mark.png', 'packaging/brand/ecoai-logo.png',
  ]))
  expect(pages.permissions).toEqual({ contents: 'read' })
  expect(Object.keys(pages.jobs).sort()).toEqual(['check', 'publish'])
  expect(pages.jobs.check.permissions).toBeUndefined()
  const steps: { uses?: string; run?: string; if?: string }[] = pages.jobs.check.steps
  const commands = steps.filter(step => step.run).map(step => step.run)
  expect(commands).toEqual(['npm --prefix website ci --ignore-scripts', 'npm --prefix website test'])
  expect(steps.at(-1)).toMatchObject({
    uses: 'actions/upload-pages-artifact@v4', if: manualMain, with: { path: 'website/dist' },
  })
})

it('requires a successful check and a manual main-branch run to deploy Pages', () => {
  expect(pages.jobs.publish).toMatchObject({
    if: manualMain, needs: 'check', environment: { name: 'github-pages' },
    permissions: { pages: 'write', 'id-token': 'write' },
  })
  expect(pages.jobs.publish.steps.at(-1).uses).toMatch(/^actions\/deploy-pages@/)
})
