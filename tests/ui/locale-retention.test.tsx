import { act, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { useStore } from '@nanostores/react'
import { TranscriptRow } from '../../src/ui/views.js'
import { ComposerInputSurface } from '../../src/ui/composer-input-surface.js'
import { $lang, t } from '../../src/ui/i18n/index.js'
import { EN } from '../../src/ui/i18n/en.js'

it('memoized history changes UI language while retaining the original message', () => {
  const item = { type: 'turn', id: 'user-1', who: 'user', text: '原始科研问题', final: true } as const
  render(<TranscriptRow item={item} agentId="model" nameOf={id => id} />)
  expect(screen.getByRole('button', { name: '复制我说的这段' })).toBeTruthy()
  act(() => $lang.set('en'))
  expect(screen.getByRole('button', { name: EN['复制我说的这段']! })).toBeTruthy()
  expect(screen.getByText('原始科研问题')).toBeTruthy()
})

it('a memoized composer updates labels even when its input fingerprint is unchanged', () => {
  const fingerprint = ['same draft']
  function Shell() {
    const language = useStore($lang)
    return <ComposerInputSurface language={language} fingerprint={fingerprint}><button>{t('发送')}</button></ComposerInputSurface>
  }
  render(<Shell />)
  expect(screen.getByRole('button', { name: '发送' })).toBeTruthy()
  act(() => $lang.set('en'))
  expect(screen.getByRole('button', { name: EN['发送']! })).toBeTruthy()
})
