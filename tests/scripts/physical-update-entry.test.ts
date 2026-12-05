import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {expect,it} from 'vitest'

it('describes isolated two-package arguments without opening .env or starting Electron',()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-physical-entry-'))
 try{
  let output=''
  try{execFileSync(process.execPath,[resolve('scripts/rehearse-real-update.mjs'),'--isolated'],{cwd:root,encoding:'utf8',stdio:'pipe',timeout:10000})}
  catch(error){const e=error as {stderr?:string;status?:number};expect(e.status).not.toBe(0);output=String(e.stderr)}
  expect(output).toContain('--isolated <previous.zip> <next.zip> <external-evidence-directory>')
  expect(output).not.toContain('.env')
 }finally{rmSync(root,{recursive:true,force:true})}
})
