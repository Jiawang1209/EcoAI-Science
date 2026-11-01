import { TerminalScreen } from '../../src/terminal/screen.js'
import { readyPrompt } from '../../src/terminal/commands.js'

/** Match the production prompt gate, including cursor movement, BEL and shell-specific prompt characters. */
export async function terminalReady(raw: string, cols = 100, rows = 30): Promise<boolean> {
  const screen = new TerminalScreen(cols, rows)
  try {
    screen.write(raw)
    const state = await screen.snapshot()
    return readyPrompt('shell', state.cursorPrefix, state.alternate)
  } finally { screen.dispose() }
}
