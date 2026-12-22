import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createCodeEditorStore, type EditorScope } from '../../src/ui/state/code-editor.js'
import { ScriptResearchArchiveActions } from '../../src/ui/script-research-archive-actions.js'
import { $lang } from '../../src/ui/i18n/index.js'
import { beginDelivery, deliveryView } from '../../src/ui/state/delivery.js'

it('prepares validation only for the verified script and keeps ordinary delivery selection available', () => {
  beginDelivery('local-script', ['analysis.py', 'analysis.py'], true)
  expect(deliveryView('local-script')).toMatchObject({ page: 'options', selected: ['analysis.py'], mode: 'validate' })
  beginDelivery('normal', ['report.md'])
  expect(deliveryView('normal')).toMatchObject({ page: 'select', selected: ['report.md'], mode: 'organize' })
})

it('never prepares a different or changed draft while awaiting the disk read', async () => {
  const scope: EditorScope = { key: 's', owner: { sessionId: 's' }, sessionId: 's', kind: 'native', label: '本机' }
  const file = { path: '/work/script.py', text: 'print(1)', version: 'v1' }
  const read = vi.fn(async () => file)
  const store = createCodeEditorStore({ read, run: vi.fn(), save: vi.fn() })
  await store.openFile(scope, 'script.py')
  const doc = store.current('s')!
  const prepare = vi.fn()
  render(<ScriptResearchArchiveActions doc={doc} store={store} cells={[]} loadEnvironment={vi.fn()} onVerify={prepare} />)
  fireEvent.click(screen.getByRole('button', { name: '准备独立验证' }))
  store.edit(doc.id, 'print(2)')
  await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy())
  expect(prepare).not.toHaveBeenCalled()
})

it('distinguishes the English verification hint from the Save action', () => {
  const original = $lang.get()
  try {
    $lang.set('en')
    const store = createCodeEditorStore({ read: vi.fn(), run: vi.fn(), save: vi.fn() })
    const scope: EditorScope = { key: 's', owner: { sessionId: 's' }, sessionId: 's', kind: 'native', label: 'Local' }
    store.openSource(scope, 'draft', 'print(1)', 'python')
    render(<ScriptResearchArchiveActions doc={store.current('s')!} store={store} cells={[]} loadEnvironment={vi.fn()} onVerify={vi.fn()} />)
    const prepare = screen.getByRole('button', { name: 'Prepare independent verification' }) as HTMLButtonElement
    expect(prepare.disabled).toBe(true)
    expect(prepare.dataset.tooltip).toBe('Verification requires a script saved in a local project')
  } finally {
    $lang.set(original)
  }
})
