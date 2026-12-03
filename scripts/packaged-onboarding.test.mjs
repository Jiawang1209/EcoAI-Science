/** Preflight must reject unsafe output paths before any application launch. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, symlinkSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
const script=resolve('scripts/test-installation-onboarding.mjs')
for(const kind of ['ordinary-child','dotdot-prefixed-child','symlink-alias'])test(`packaged preflight protects the input bundle from ${kind} evidence paths`,{skip:process.platform!=='darwin'},()=>{
  const root=mkdtempSync(join(tmpdir(),'ecoai-onboarding-path-test-'))
  try{
    const bundle=join(root,'Fake.app'),exe=join(bundle,'Contents','MacOS','Fake')
    mkdirSync(join(bundle,'Contents','MacOS'),{recursive:true});writeFileSync(exe,'not an executable')
    let output=join(bundle,kind==='dotdot-prefixed-child'?'..evidence':'evidence'),physical=output
    if(kind==='symlink-alias'){
      const alias=join(root,'bundle-alias');symlinkSync(bundle,alias,'dir');output=join(alias,'evidence');physical=join(bundle,'evidence')
    }
    const r=spawnSync(process.execPath,[script,exe,output],{encoding:'utf8',timeout:10000})
    assert.equal(existsSync(physical),false,'preflight may not create files inside its input application')
    assert.notEqual(r.status,0);assert.match(r.stdout+r.stderr,/Evidence must be outside/)
  }finally{rmSync(root,{recursive:true,force:true})}
})
test('packaged preflight refuses an old evidence receipt without overwriting it',{skip:process.platform!=='darwin'},()=>{
  const root=mkdtempSync(join(tmpdir(),'ecoai-onboarding-receipt-test-'))
  try{
    const bundle=join(root,'Fake.app'),exe=join(bundle,'Contents','MacOS','Fake'),output=join(root,'evidence')
    mkdirSync(join(bundle,'Contents','MacOS'),{recursive:true});writeFileSync(exe,'not an executable');mkdirSync(output)
    writeFileSync(join(output,'acceptance.json'),JSON.stringify({runId:'previous',passed:true}))
    const r=spawnSync(process.execPath,[script,exe,output],{encoding:'utf8',timeout:10000})
    assert.notEqual(r.status,0);assert.match(r.stdout+r.stderr,/Evidence directory must be empty/)
    assert.deepEqual(JSON.parse(readFileSync(join(output,'acceptance.json'),'utf8')),{runId:'previous',passed:true})
  }finally{rmSync(root,{recursive:true,force:true})}
})
test('a fresh evidence directory records failed preflight before signature or source-byte errors',{skip:process.platform!=='darwin'},()=>{
  const root=mkdtempSync(join(tmpdir(),'ecoai-onboarding-receipt-test-'))
  try{
    const bundle=join(root,'Fake.app'),exe=join(bundle,'Contents','MacOS','Fake'),output=join(root,'evidence')
    mkdirSync(join(bundle,'Contents','MacOS'),{recursive:true});writeFileSync(exe,'not an executable')
    const r=spawnSync(process.execPath,[script,exe,output],{encoding:'utf8',timeout:10000})
    assert.notEqual(r.status,0);assert.equal(existsSync(join(output,'acceptance.json')),true)
    const receipt=JSON.parse(readFileSync(join(output,'acceptance.json'),'utf8'));assert.equal(receipt.passed,false);assert.equal(receipt.stage,'preflight');assert.match(receipt.runId,/^[a-f\d-]{36}$/i)
  }finally{rmSync(root,{recursive:true,force:true})}
})
