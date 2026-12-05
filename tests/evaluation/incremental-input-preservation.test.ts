import {expect,it,vi} from 'vitest'
import {mkdtempSync,readFileSync,rmSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const observed=vi.hoisted(()=>({reads:0,path:'',before:'',after:''}))
vi.mock('node:fs',async original=>{
 const fs=await original<typeof import('node:fs')>()
 return{...fs,readFileSync:(...args:Parameters<typeof fs.readFileSync>)=>{
  // Only the evaluation's own final preservation read is intercepted. The SDK,
  // child tools, file versions and scientific host checks all execute normally.
  const caller=new Error().stack?.split('\n')[2]??''
  if(String(args[0]).endsWith('/b.csv')&&caller.includes('evaluate-science-incremental.ts')&&++observed.reads===10){
   observed.path=String(args[0]);observed.before=fs.readFileSync(observed.path,'utf8')
   fs.writeFileSync(observed.path,'x\n1\n2\n3\n4\n6\n')
   observed.after=fs.readFileSync(observed.path,'utf8')
  }
  return fs.readFileSync(...args)
 }}
})
import {runScienceIncremental} from '../../scripts/evaluate-science-incremental.js'

it('rejects a late actual input change while retaining both reports and draining its private runtime',async()=>{
 const out=mkdtempSync(join(tmpdir(),'ecoai-incremental-input-report-'))
 try{
  const outcome=await runScienceIncremental(out).then(()=>({ok:true,error:''}),error=>({ok:false,error:String(error)}))
  const report=JSON.parse(readFileSync(join(out,'incremental.json'),'utf8'))
  expect(observed.reads).toBe(10)
  expect(observed.before).toBe('x\n1\n2\n3\n4\n5\n')
  expect(observed.after).toBe('x\n1\n2\n3\n4\n6\n')
  expect(report.rows).toHaveLength(10)
  expect(report.rows.every((r:{expectedBehavior:boolean;sourcePreserved:boolean})=>r.expectedBehavior&&r.sourcePreserved)).toBe(true)
  expect(report.rows.filter((r:{inputPreserved:boolean})=>!r.inputPreserved)).toMatchObject([{scenario:'temporary-environment-changed',inputPreserved:false}])
  expect(existsSync(observed.path)).toBe(false)
  expect(outcome.ok).toBe(false)
  expect(outcome.error).toContain('输入')
  const markdown=readFileSync(join(out,'incremental.md'),'utf8')
  expect(markdown).toContain('输入保留')
  expect(markdown.split('\n').find(line=>line.includes('temporary-environment-changed'))).toContain('false')
 }finally{rmSync(out,{recursive:true,force:true})}
},150_000)
