/** Real temporary files; optional ctime rounding models a coarse filesystem clock. No project edits. */
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import {syncBuiltinESMExports} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const bucket=Number(process.argv[2]??0), rounds=Number(process.argv[3]??20)
if(bucket){
 const coarsen=(st:any)=>{st.ctimeMs=Math.floor(st.ctimeMs/bucket)*bucket;return st}
 const syncLstat=fs.lstatSync, syncFstat=fs.fstatSync, asyncLstat=fsp.lstat, asyncOpen=fsp.open
 ;(fs as any).lstatSync=(...args:any[])=>coarsen((syncLstat as any)(...args))
 ;(fs as any).fstatSync=(...args:any[])=>coarsen((syncFstat as any)(...args))
 ;(fsp as any).lstat=async(...args:any[])=>coarsen(await(asyncLstat as any)(...args))
 ;(fsp as any).open=async(...args:any[])=>{const handle=await(asyncOpen as any)(...args),stat=handle.stat.bind(handle);handle.stat=async(...a:any[])=>coarsen(await stat(...a));return handle}
 syncBuiltinESMExports()
}
const {检查点存档}=await import('/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/project/checkpoints.ts')
const temp=fs.mkdtempSync(join(tmpdir(),'ecoai-checkpoint-race-'))
let overwritten=0
try {
 for(let i=0;i<rounds;i++){
 const ws=join(temp,String(i),'ws'),archive=join(temp,String(i),'archive');fs.mkdirSync(ws,{recursive:true})
 fs.writeFileSync(join(ws,'a.bin'),Buffer.alloc(1024*1024))
 const file=join(ws,'z.txt'),write=(s:string)=>{fs.writeFileSync(file,s);fs.utimesSync(file,1700000000,1700000000)}
 write('BASE');const ck=new 检查点存档(ws,archive);await ck.开轮('e1');write('AGNT')
 const before=fs.lstatSync(file).ctimeMs,closing=ck.收尾()
 await new Promise<void>(resolve=>setImmediate(()=>{write('USER');resolve()}))
 const after=fs.lstatSync(file).ctimeMs;await closing
 const snapshots=fs.readFileSync(join(archive,'snapshots.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line))
 const closingZ=snapshots[1]?.set['z.txt']
 const result=await new 检查点存档(ws,archive).回退({之后的用户:['e1'],在存档之前:false})
 const content=fs.readFileSync(file,'utf8');if(content!=='USER')overwritten++
 if(i<3||content!=='USER')console.log(JSON.stringify({iteration:i,ctimeBucketMs:bucket,before,after,closingZ,content,result}))
 }
 console.log(JSON.stringify({rounds,ctimeBucketMs:bucket,overwritten}))
}finally{fs.rmSync(temp,{recursive:true,force:true});console.log('temporary directory cleaned')}
