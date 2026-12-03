// Private, deterministic CLI protocol fixture. No account, network, installed CLI or kernels.
import {spawn} from 'node:child_process'
import {appendFileSync,existsSync,unlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'

export function run(family){
 const root=process.env.ECOAI_CLI_LIFECYCLE_ROOT
 if(!root)throw new Error('Missing private lifecycle fixture root')
 const log=entry=>appendFileSync(join(root,'events.jsonl'),JSON.stringify({...entry,family,pid:process.pid})+'\n')
 const say=event=>process.stdout.write(JSON.stringify(event)+'\n')
 let persistentJob
 const turn=async text=>{
  const active=join(root,'active'),overlap=existsSync(active)
  writeFileSync(active,String(process.pid))
  // A nested process group with inherited stdout catches both tree cleanup and pipe draining.
  const job=persistentJob??spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'inherit',detached:process.platform!=='win32'})
  if(family==='claude')persistentJob=job
  log({kind:'start',text,job:job.pid,overlap,argv:process.argv.slice(2)})
  const jobDone=family==='codex'?new Promise(resolve=>job.once('close',resolve)):undefined
  if(text==='hang')await new Promise(()=>{})
  if(text==='gate-one')await new Promise(resolve=>{const timer=setInterval(()=>{if(existsSync(join(root,'release'))){clearInterval(timer);resolve()}},10)})
  // Claude can leave tools alive between results; a model change must drain them too.
  if(family==='codex'){job.kill('SIGKILL');await jobDone}
  unlinkSync(active);log({kind:'done',text})
  const reply=`lifecycle ${family}: ${text} argv=${process.argv.slice(2).join(' ')}`
  if(family==='claude'){
   say({type:'assistant',message:{content:[{type:'text',text:reply}]}})
   say({type:'result',is_error:false,session_id:'lifecycle-claude'})
  }else{
   say({type:'thread.started',thread_id:'lifecycle-codex'})
   say({type:'item.completed',item:{type:'agent_message',text:reply}})
   say({type:'turn.completed',usage:{input_tokens:1,output_tokens:2}})
  }
 }
 if(family==='codex')void turn(process.argv.at(-1)).catch(error=>{console.error(error);process.exitCode=1})
 else{
  let buffer='';process.stdin.setEncoding('utf8')
  process.stdin.on('data',chunk=>{buffer+=chunk;let end
   while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1)
    if(line.trim())void turn(JSON.parse(line).message.content).catch(error=>{console.error(error);process.exitCode=1})
   }
  })
 }
}
