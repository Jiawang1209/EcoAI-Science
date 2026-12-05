/** Two real ZIPs: production download, replacement, backup and automatic relaunch. */
import {existsSync,mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {runPhysicalUpdate} from './rehearse-isolated-real-update.mjs'
const args=process.argv.slice(2),isolated=args[0]==='--isolated'
const [previous,next,output,flag]=isolated?args.slice(1):args
if(!previous||!next||(isolated&&!output)||(flag&&flag!=='--mismatch-package'))throw new Error('Usage: --isolated <previous.zip> <next.zip> <external-evidence-directory> [--mismatch-package]; or <previous.zip> <next.zip> for the live-key rehearsal')
if(!existsSync(previous)||!existsSync(next))throw new Error('Both input ZIP packages must exist')
let key
if(!isolated){key=((readFileSync(join(resolve(import.meta.dirname,'..'),'.env'),'utf8').match(/^DEEPSEEK_API_KEY=(.+)$/m)??[])[1]??'').trim();if(!key)throw new Error('需要 .env 里的 DEEPSEEK_API_KEY（真实 API 演练）')}
await runPhysicalUpdate({previousZip:resolve(previous),nextZip:resolve(next),evidence:isolated?output:mkdtempSync(join(tmpdir(),'ecoai-real-update-evidence-')),isolated,key,mismatchPackage:flag==='--mismatch-package'})
