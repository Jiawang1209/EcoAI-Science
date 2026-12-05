import {expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
// @ts-expect-error public JavaScript fixture
import {startRehearsalModel,rehearsalEnvironment,serializeRehearsalError} from '../../scripts/rehearsal-fixture.mjs'

it('keeps HOME and removes inherited credentials and fake-install selection',()=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-rehearsal-env-')),profile=join(root,'profile');mkdirSync(profile)
 try{
  vi.stubEnv('DEEPSEEK_API_KEY','owned-env-control');vi.stubEnv('DAWN_FAKE_UPDATE_INSTALL','1');vi.stubEnv('NODE_OPTIONS','--owned-control')
  const env=rehearsalEnvironment({root,profile,models:join(root,'models.json'),workspace:root,feedUrl:'http://127.0.0.1:1'})
  expect(env.HOME).toBe(process.env.HOME);expect(env.DEEPSEEK_API_KEY).toBeUndefined();expect(env.NODE_OPTIONS).toBeUndefined();expect(env.DAWN_FAKE_UPDATE_INSTALL).toBe('');expect(env.DAWN_CONFIG).toBe(join(profile,'providers.yaml'))
 }finally{vi.unstubAllEnvs();rmSync(root,{recursive:true,force:true})}
})
it('rejects wrong authorization and preserves final shared-server request evidence',async()=>{
 const receipt={stage:'owned-control',authorization:[]},key='owned-local-transport-control',fixture=await startRehearsalModel(receipt,key)
 try{
  const body=JSON.stringify({model:'deepseek-flash',messages:[{role:'user',content:'Owned final request evidence'}]})
  const denied=await fetch(fixture.url+'/chat/completions',{method:'POST',body});expect(denied.status).toBe(401);await denied.text()
  const allowed=await fetch(fixture.url+'/chat/completions',{method:'POST',headers:{authorization:'Bearer '+key,'content-type':'application/json'},body});expect(allowed.ok).toBe(true);await allowed.text()
 }finally{await fixture.close()}
 const result=fixture.snapshot();expect(result).toMatchObject({drained:true,authorized:1,rejected:1,chatAndAuxRequests:1,keyChecks:0,titleRequests:0});expect(result.requests[0].lastUser).toBe('Owned final request evidence')
})
it('preserves nested cleanup failures and original stack while removing the credential',()=>{
 const secret='owned-private-error-control',primary=new Error('primary '+secret),cleanup=new AggregateError([new Error('inner '+secret)],'cleanup '+secret)
 const record={primary:serializeRehearsalError(primary,secret),cleanup:serializeRehearsalError(cleanup,secret)}
 expect(record.primary.message).toContain('primary');expect(record.primary.stack).toContain('primary');expect(record.cleanup.errors[0].message).toContain('inner');expect(JSON.stringify(record)).not.toContain(secret)
})
