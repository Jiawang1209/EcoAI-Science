// No shell, PTY, UI or network. Compare raw stream stripping with the production screen model.
import {stripVTControlCharacters} from 'node:util'
import {TerminalScreen} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/terminal/screen.ts'
import {readyPrompt} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/terminal/commands.ts'
for(const [name,raw] of [
 ['ordinary prompt','user@host work$ \x1b[?2004h'],
 ['right prompt redraw','user@host work$ \x1b[70G130 ↵\x1b[17G'],
 ['post-prompt BEL','user@host work$ \x07'],
 ['prompt ending percent','user@host work% '],
] as const){
 const screen=new TerminalScreen(100,10);screen.write(raw);const state=await screen.snapshot()
 const stripped=stripVTControlCharacters(raw).trimEnd()
 console.log(JSON.stringify({name,rawTailHex:Buffer.from(raw.slice(-40)).toString('hex'),stripped,rawDollarPredicate:stripped.endsWith('$'),screenCursorPrefix:state.cursorPrefix,productionReady:readyPrompt('shell',state.cursorPrefix,state.alternate)}))
 screen.dispose()
}
