import {expect,it,vi} from 'vitest'
import {TerminalControl} from '../../src/terminal/control.js'
import {isTerminalReply} from '../../src/terminal/replies.js'
it.each(['\x1b[1;1R','\x1b[?1;2c','\x1b[>0;276;0c','\x1b]11;rgb:ffff/ffff/ffff\x1b\\','\x1b[1;1R\x1b[0n'])('relays a complete terminal response without altering control: %j',data=>{
 const control=new TerminalControl(),write=vi.fn()
 try{
  control.register({id:'t',pid:42,cwd:'/fixture',command:'pwsh',cols:80,rows:24,write,resize:()=>{}})
  const before=control.grant('owner','t','shell');expect(isTerminalReply(data)).toBe(true);expect(control.reply('t',data)).toBe(true)
  expect(write).toHaveBeenCalledExactlyOnceWith(data);expect(control.state('t')).toMatchObject({controlled:true,revision:before.revision})
 }finally{control.dispose()}
})
it.each(['','\x1b[1;','\x1b[1;1Recho injected\r','\x1b]11;echo injected\r\x07','\x1b]11;rgb:ffff/ffff/ffff\r\x07','echo hi','\x03','\x1b[1;1R'.repeat(1000)])('does not forward arbitrary input through the reply-only path: %j',data=>{
 const control=new TerminalControl(),write=vi.fn()
 try{control.register({id:'t',pid:42,cwd:'/fixture',command:'pwsh',cols:80,rows:24,write,resize:()=>{}});control.grant('owner','t','shell');expect(control.reply('t',data)).toBe(false);expect(write).not.toHaveBeenCalled()}finally{control.dispose()}
})
it('relays actual xterm DECRQSS cursor/protection/conformance replies',async()=>{
 const {default:headless}=await import('@xterm/headless'),terminal=new headless.Terminal({cols:80,rows:24,allowProposedApi:true})
 const control=new TerminalControl(),write=vi.fn(),replies:string[]=[]
 try{
  control.register({id:'t',pid:42,cwd:'/fixture',command:'pwsh',cols:80,rows:24,write,resize:()=>{}});const before=control.grant('owner','t','shell')
  terminal.onData(data=>replies.push(data))
  await new Promise<void>(resolve=>terminal.write('\x1bP$q q\x1b\\\x1bP$q"q\x1b\\\x1bP$q"p\x1b\\',resolve))
  expect(replies).toHaveLength(3)
  for(const data of replies)expect(control.reply('t',data)).toBe(true)
  expect(write.mock.calls.map(call=>call[0])).toEqual(replies)
  expect(control.state('t')).toMatchObject({controlled:true,revision:before.revision})
 }finally{control.dispose();terminal.dispose()}
})
