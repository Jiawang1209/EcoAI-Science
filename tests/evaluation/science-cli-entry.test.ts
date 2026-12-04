import {expect,it} from 'vitest'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'

const run=promisify(execFile)
it('publishes the science command with a fresh child build and no implicit env-file loading',()=>{
 const pkg=JSON.parse(readFileSync('package.json','utf8'))
 expect(pkg.scripts['evaluate:science']).toBe('npm run build:electron && tsx scripts/evaluate-science-pipeline.ts')
})
it('dispatches mode advice to the requested external directory without model requests',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-cli-entry-'))
 try{
  const {stdout}=await run(process.execPath,['--import','tsx',resolve('scripts/evaluate-science-pipeline.ts'),'--mode-advice',root],{timeout:20000})
  expect(JSON.parse(stdout.trim())).toMatchObject({destination:root,rows:12,passed:12,modelRequests:0})
  const report=JSON.parse(readFileSync(join(root,'mode-advice.json'),'utf8'))
  expect(report.rows.every((row:{passed:boolean})=>row.passed)).toBe(true)
 }finally{rmSync(root,{recursive:true,force:true})}
})
it('invalid live invocation fails before any credential host build or output creation',async()=>{
 await expect(run(process.execPath,['--import','tsx',resolve('scripts/evaluate-science-pipeline.ts'),'--research-current-api'],{timeout:20000})).rejects.toMatchObject({code:1,stderr:expect.stringContaining('不会自动重试')})
})
