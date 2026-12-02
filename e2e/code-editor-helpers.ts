import { expect, type Locator } from '@playwright/test'

/** Exercise native keyboard selection/replacement, then compare the editor-owned
 * source (including line endings), rather than contenteditable textContent. */
export async function replaceEditorSource(editor: Locator, text: string): Promise<void> {
  await editor.focus()
  await editor.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a')
  if (text) await editor.page().keyboard.insertText(text)
  else await editor.press('Backspace')
  await expect.poll(() => editor.evaluate(el => {
    const node = el as HTMLElement & { cmTile?: { root?: { view?: { state?: { sliceDoc(): string } } } } }
    return node.cmTile?.root?.view?.state?.sliceDoc()
  })).toBe(text)
}
