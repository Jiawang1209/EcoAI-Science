/** Current full unreadable-credential recovery; default mode still uses a real DeepSeek key. */
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {isAbsolute,join,resolve} from 'node:path'
import {runUpdateRehearsal} from './rehearsal-update.mjs'
const args=process.argv.slice(2),isolated=args[0]==='--isolated'
if((isolated&&(args.length!==3||!isAbsolute(args[1]??'')||!isAbsolute(args[2]??'')))||(!isolated&&args.length))throw new Error('Usage: --isolated <packaged-executable> <external-evidence-directory>; or no arguments for the real-key rehearsal')
if(isolated){await runUpdateRehearsal({executable:args[1],output:args[2]})}
else{
 const repo=resolve(import.meta.dirname,'..')
 const key=((readFileSync(join(repo,'.env'),'utf8').match(/^DEEPSEEK_API_KEY=(.+)$/m)??[])[1]??'').trim()
 if(!key)throw new Error('需要 .env 里的 DEEPSEEK_API_KEY（真实 API 演练）')
 const output=mkdtempSync(join(tmpdir(),'ecoai-update-evidence-'));console.log(`Update rehearsal evidence: ${output}`)
 await runUpdateRehearsal({executable:join(repo,'release/mac-arm64/EcoAI-Science.app/Contents/MacOS/EcoAI-Science'),output,isolated:false,liveKey:key})
}
