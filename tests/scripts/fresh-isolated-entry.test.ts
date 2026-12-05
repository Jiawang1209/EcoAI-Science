import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {expect,it} from 'vitest'

it('validates isolated fresh arguments before reading a key file or launching the package',()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-fresh-args-'))
 try{
  let stderr=''
  try{execFileSync(process.execPath,[resolve('scripts/rehearse-fresh-install.mjs'),'--isolated'],{cwd:root,encoding:'utf8',stdio:'pipe',timeout:10000})}
  catch(error){const result=error as {status?:number;stderr?:string};expect(result.status).not.toBe(0);stderr=String(result.stderr)}
  expect(stderr).toContain('--isolated <packaged-executable> <external-evidence-directory>')
  expect(stderr).not.toContain('.env');expect(stderr).not.toContain("open '")
 }finally{rmSync(root,{recursive:true,force:true})}
})
