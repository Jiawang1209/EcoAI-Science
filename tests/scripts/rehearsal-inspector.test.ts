import {expect,it} from 'vitest'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// @ts-expect-error public native rehearsal helper
import {createInspectorRPC,isOwnedNativeRoot,readNativeQuitEvidence} from '../../scripts/rehearsal-native-app.mjs'
class Socket extends EventTarget {
 readyState=1;sent:any[]=[]
 send(text:string){this.sent.push(JSON.parse(text))}
 reply(id:number,result:any){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({id,result})}))}
 close(){this.readyState=3;this.dispatchEvent(new Event('close'))}
}
it('correlates inspector replies even when they arrive out of order',async()=>{
 const socket=new Socket(),rpc=createInspectorRPC(socket,{timeoutMs:100})
 try{const a=rpc.evaluate('first'),b=rpc.evaluate('second');socket.reply(socket.sent[1].id,{result:{value:2}});socket.reply(socket.sent[0].id,{result:{value:1}});expect(await Promise.all([a,b])).toEqual([1,2])}finally{rpc.close()}
})
it('rejects pending evaluation when the inspector disconnects',async()=>{
 const socket=new Socket(),rpc=createInspectorRPC(socket,{timeoutMs:100}),pending=rpc.evaluate('pending');socket.close();await expect(pending).rejects.toThrow(/closed|disconnect/)
})
it('bounds missing inspector replies and propagates evaluation exceptions',async()=>{
 const socket=new Socket(),rpc=createInspectorRPC(socket,{timeoutMs:10})
 try{await expect(rpc.evaluate('never replies')).rejects.toThrow(/deadline|timed out/);const bad=rpc.evaluate('throws');socket.reply(socket.sent.at(-1).id,{exceptionDetails:{text:'owned evaluation failed'}});await expect(bad).rejects.toThrow('owned evaluation failed')}finally{rpc.close()}
})
it('requires the exact executable and user-data argument before controlling a root',()=>{
 const exe='/owned/EcoAI-Science.app/Contents/MacOS/EcoAI-Science',profile='/owned/private-profile'
 expect(isOwnedNativeRoot({pid:123,command:`${exe} --user-data-dir=${profile}`},exe,profile)).toBe(true)
 expect(isOwnedNativeRoot({pid:123,command:`${exe} --user-data-dir=${profile}-foreign`},exe,profile)).toBe(false)
 expect(isOwnedNativeRoot({pid:123,command:`/other/Electron --user-data-dir=${profile}`},exe,profile)).toBe(false)
 expect(isOwnedNativeRoot({pid:123,command:`${exe} --type=renderer --user-data-dir=${profile}`},exe,profile)).toBe(false)
})
it('rejects missing, foreign or failed quit evidence even when a PID no longer exists',()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-quit-evidence-')),file=join(root,'quit.json')
 try{
  expect(()=>readNativeQuitEvidence(file,123)).toThrow('without a normal quit')
  writeFileSync(file,JSON.stringify({pid:124,code:0}));expect(()=>readNativeQuitEvidence(file,123)).toThrow('own exit 0')
  writeFileSync(file,JSON.stringify({pid:123,code:1}));expect(()=>readNativeQuitEvidence(file,123)).toThrow('own exit 0')
  writeFileSync(file,JSON.stringify({pid:123,code:0}));expect(readNativeQuitEvidence(file,123)).toEqual({pid:123,code:0})
 }finally{rmSync(root,{recursive:true,force:true})}
})
