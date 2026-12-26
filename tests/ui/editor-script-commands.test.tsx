import { expect, it, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { EditorScriptCommands } from '../../src/ui/editor-script-commands.js'

it('keeps composing Enter local and runs the filtered command after composition even with keyCode 229', () => {
  const first = vi.fn(), second = vi.fn(), close = vi.fn()
  render(<EditorScriptCommands close={close} commands={[
    {id: 'a', label: 'Alpha', run: first}, {id: 'b', label: 'Beta', run: second},
  ]} />)
  const filter = screen.getByRole('combobox', {name: '筛选编辑命令'})
  fireEvent.change(filter, {target: {value: 'missing'}})
  expect(screen.getByRole('status').textContent).toBe('没有匹配的编辑命令')
  fireEvent.keyDown(filter, {key: 'Enter'})
  fireEvent.change(filter, {target: {value: 'bet'}})
  fireEvent.compositionStart(filter)
  fireEvent.keyDown(filter, {key: 'Enter', keyCode: 229})
  fireEvent.compositionEnd(filter)
  fireEvent.keyDown(filter, {key: 'Enter', isComposing: true})
  expect(close).not.toHaveBeenCalled()
  fireEvent.keyDown(filter, {key: 'Enter', keyCode: 229})
  expect(close).toHaveBeenCalledOnce()
  expect(first).not.toHaveBeenCalled()
  expect(second).toHaveBeenCalledOnce()
})
