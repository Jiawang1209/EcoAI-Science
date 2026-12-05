import {afterEach,expect,it,vi} from 'vitest'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve,relative,isAbsolute,sep} from 'node:path'
import {tmpdir} from 'node:os'

const {launch,probe,stopped}=vi.hoisted(()=>({
 launch:vi.fn(),probe:vi.fn(),stopped:new Error('Launch intercepted before starting any application'),
}))
vi.mock('@playwright/test',()=>({_electron:{launch},expect:vi.fn()}))
vi.mock('node:child_process',()=>({execFileSync:probe}))
vi.mock('../../scripts/mock-inference-server.mjs',()=>({
 startMockInferenceServer:async()=>({url:'http://127.0.0.1:9',close:vi.fn()}),
 mockModelsJson:()=>({}),CANNED_REPLY:'private fixture',
}))
const roots:string[]=[]
afterEach(()=>{
 vi.unstubAllEnvs();vi.resetModules();vi.clearAllMocks()
 for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})
})
it.each(['1',undefined,'0'])('packaged smoke honors explicit mock keychain opt-in %s at the launch boundary',async value=>{
 const root=mkdtempSync(join(tmpdir(),'ecoai-packaged-launch-'));roots.push(root)
 const executable=join(root,'private-package-executable');writeFileSync(executable,'Not executed: the subprocess and launch boundaries are intercepted')
 for(const name of ['TMPDIR','TMP','TEMP'])vi.stubEnv(name,root)
 vi.stubEnv('DAWN_PACKAGED_BIN',executable);vi.stubEnv('DAWN_PACKAGED_MOCK_KEYCHAIN',value)
 launch.mockRejectedValue(stopped)
 // @ts-expect-error the public acceptance entry is JavaScript
 await expect(import('../../scripts/test-packaged.mjs')).rejects.toBe(stopped)
 expect(launch).toHaveBeenCalledTimes(1);expect(probe).toHaveBeenCalledTimes(2)
 const request=launch.mock.calls[0]![0]
 expect(request.executablePath).toBe(executable)
 expect(request.args.includes('--use-mock-keychain')).toBe(process.platform==='darwin'&&value==='1')
 const profile=resolve(request.args.find((x:string)=>x.startsWith('--user-data-dir=')).slice('--user-data-dir='.length))
 for(const path of [profile,request.env.DAWN_CONFIG,request.env.DAWN_DB,request.env.DAWN_DEFAULT_WORKSPACE]){
  const part=relative(root,path);expect(isAbsolute(part)||part==='..'||part.startsWith('..'+sep)).toBe(false)
 }
})
