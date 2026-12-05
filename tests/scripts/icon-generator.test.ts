import {afterEach,expect,it} from 'vitest'
import {execFile} from 'node:child_process'
import {createRequire} from 'node:module'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {Data} from 'resedit'

const run=promisify(execFile),electron=createRequire(import.meta.url)('electron')as string
const roots:string[]=[]
const outputs=['packaging/icon.png','packaging/icon.svg','packaging/icon.ico','packaging/tray-icon.png','packaging/tray-icon.svg','src/electron/tray-icon.ts']
// Both modes launch desktop Electron. Offscreen rendering does not provision
// a Linux display; a runner with DISPLAY must execute and retain all failures.
const electronIt=it.skipIf(process.platform==='linux'&&!process.env.DISPLAY)
afterEach(()=>{for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
const hash=(path:string)=>createHash('sha256').update(readFileSync(path)).digest('hex')
function fixture(windowsOnly=false){
 const root=mkdtempSync(join(tmpdir(),'ecoai-icon-generator-'));roots.push(root)
 writeFileSync(join(root,'package.json'),'{"name":"ecoai-icon-private-test","private":true,"type":"module"}')
 for(const path of [...(windowsOnly?outputs:[]),'packaging/brand/ecoai-mark.png','scripts/make-icon.mjs']){
  mkdirSync(dirname(join(root,path)),{recursive:true});copyFileSync(resolve(path),join(root,path))
 }
 mkdirSync(join(root,'src/electron'),{recursive:true})
 symlinkSync(realpathSync(resolve('node_modules')),join(root,'node_modules'),'junction')
 writeFileSync(join(root,'launch.mjs'),`
import{app,nativeImage}from'electron';import{mkdirSync,writeFileSync}from'node:fs';
const [profile,report]=process.argv.slice(2);mkdirSync(profile,{recursive:true});app.setPath('userData',profile);app.setPath('sessionData',profile);app.commandLine.appendSwitch('use-mock-keychain');app.commandLine.appendSwitch('password-store','basic');
app.on('will-quit',()=>{const image=nativeImage.createFromPath('packaging/icon.png'),bitmap=image.toBitmap();let greenPixels=0;for(let i=0;i<bitmap.length;i+=4)if(bitmap[i+3]>200&&bitmap[i+1]>bitmap[i]+15&&bitmap[i+1]>bitmap[i+2]+15)greenPixels++;writeFileSync(report,JSON.stringify({userData:app.getPath('userData'),sessionData:app.getPath('sessionData'),mockKeychain:app.commandLine.hasSwitch('use-mock-keychain'),appSize:image.getSize(),traySize:nativeImage.createFromPath('packaging/tray-icon.png').getSize(),greenPixels,cornerAlpha:bitmap[3]}))});
await import('./scripts/make-icon.mjs');
`)
 return root
}
async function generate(root:string,windowsOnly=false){
 const profile=join(root,'profile'),report=join(root,'observation.json')
 const {stdout}=await run(electron,[join(root,'launch.mjs'),profile,report,...(windowsOnly?['--windows-only']:[])],{
  cwd:root,env:{...process.env,ELECTRON_RUN_AS_NODE:undefined,TMPDIR:root,TMP:root,TEMP:root},timeout:30000,killSignal:'SIGKILL',
 })
 const observed=JSON.parse(readFileSync(report,'utf8'))
 expect(realpathSync(observed.userData)).toBe(realpathSync(profile));expect(realpathSync(observed.sessionData)).toBe(realpathSync(profile));expect(observed.mockKeychain).toBe(true)
 expect(stdout).toContain(windowsOnly?'Generated EcoAI Windows ICO':'Generated EcoAI app PNG')
 const ico=Data.IconFile.from(readFileSync(join(root,'packaging/icon.ico')))
 expect(ico.icons.map(x=>x.width||256)).toEqual([16,24,32,48,64,128,256])
 return observed
}
electronIt('full generator renders the EcoAI leaf before capture (requires DISPLAY on Linux)',{timeout:60000},async()=>{
 const root=fixture(),observed=await generate(root)
 expect(observed.appSize).toEqual({width:1024,height:1024});expect(observed.traySize).toEqual({width:36,height:36})
 expect(observed.cornerAlpha).toBe(0)
 expect(observed.greenPixels,'The app tile must include the approved green leaf, not only its pale background').toBeGreaterThan(100000)
})
electronIt('windows-only restores the approved ICO without other changes (requires DISPLAY on Linux)',{timeout:60000},async()=>{
 const root=fixture(true),before=Object.fromEntries(outputs.map(path=>[path,hash(join(root,path))]))
 writeFileSync(join(root,'packaging/icon.ico'),'stale icon fixture')
 await generate(root,true)
 expect(hash(join(root,'packaging/icon.ico'))).toBe(before['packaging/icon.ico'])
 for(const path of outputs.filter(path=>path!=='packaging/icon.ico'))expect(hash(join(root,path))).toBe(before[path])
})
