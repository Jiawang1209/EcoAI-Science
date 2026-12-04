import {expect,it} from 'vitest'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const run=promisify(execFile)

it('removes the actual Electron preflight profile after host exit and preserves the explicit read-only profile',async()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-live-preflight-')),scratch=join(root,'tmp'),profile=join(root,'isolated-profile')
 mkdirSync(scratch,{mode:0o700});mkdirSync(profile,{mode:0o700});writeFileSync(join(profile,'providers.yaml'),'agents: {}\n')
 try{
  await expect(run(process.execPath,['--import','tsx',resolve('scripts/evaluate-science-pipeline.ts'),'--research-current-api',join(root,'out'),profile,'not-a-catalog-provider','not-a-model'],{env:{...process.env,TMPDIR:scratch},timeout:30000})).rejects.toMatchObject({code:1,stderr:expect.stringContaining('不会自动重试')})
  expect(readFileSync(join(profile,'providers.yaml'),'utf8')).toBe('agents: {}\n')
  expect(readdirSync(profile)).toEqual(['providers.yaml'])
  expect(readdirSync(scratch).filter(name=>name.startsWith('ecoai-'))).toEqual([])
 }finally{rmSync(root,{recursive:true,force:true})}
},30000)
