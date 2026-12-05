import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {expect,it} from 'vitest'

it('validates isolated arguments before reading .env or launching anything',()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-handoff-args-'))
 try{
  let result=''
  try{execFileSync(process.execPath,[resolve('scripts/rehearse-handoff.mjs'),'--isolated'],{cwd:root,encoding:'utf8',stdio:'pipe',timeout:10000})}
  catch(error){const e=error as {stderr?:string;status?:number};expect(e.status).not.toBe(0);result=String(e.stderr)}
  expect(result).toContain('--isolated <packaged-executable> <external-evidence-directory>')
  expect(result).not.toContain('open \'');expect(result).not.toContain('.env')
 }finally{rmSync(root,{recursive:true,force:true})}
})
