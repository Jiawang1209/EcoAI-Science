import {expect,it} from 'vitest'
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {modes,startSettingsFixture} from './start-settings-fixture.js'
const child=()=>({command:process.execPath,args:['-e',`let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const p=JSON.parse(s);require('fs').writeFileSync(require('path').join(p.cwd,'actual-child-settings.json'),JSON.stringify(p.taskSettings));console.log(JSON.stringify({type:'done',ok:true,output:JSON.stringify({summary:'done',blockers:[],deliverables:[],execution:{state:'not_run',note:'none'},verification:{state:'unreviewed',note:'none'}})}))})`]})
for(const mode of modes)it(`started metadata preserves the frozen task settings: ${mode}`,async()=>{
 const f=await startSettingsFixture(mode,child),input=readFileSync(join(f.root,'in.csv'),'utf8')
 try{
  const result=await f.tool().execute('call',f.params),meta=JSON.parse(readFileSync(join(f.run,'meta.json'),'utf8'))
  if(mode==='fresh'){expect(meta.settings.scope).toMatchObject({tier:'allow-all',access:'workspace-exec'});expect(Boolean(result.isError)).toBe(false)}
  else expect(meta.settings).toEqual(f.original)
  if(mode==='indexed-conflict'||mode==='malformed-object'){expect(result.isError).toBe(true);expect(f.spawns()).toBe(0);expect(existsSync(join(f.root,'actual-child-settings.json'))).toBe(false)}
  else{expect(f.spawns()).toBe(1);const actual=JSON.parse(readFileSync(join(f.root,'actual-child-settings.json'),'utf8'));expect(actual).toEqual(mode==='fresh'?meta.settings:f.frozen)}
  expect(readFileSync(join(f.root,'in.csv'),'utf8')).toBe(input)
 }finally{await f.close()}
})
