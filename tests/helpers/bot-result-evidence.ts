import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
/** Opt-in external evidence only; no formal sessions, credentials or chat destinations. */
export function recordBotResultEvidence(name:string,value:unknown){
 const dir=process.env.ECOAI_BOT_RESULT_EVIDENCE
 if(dir){mkdirSync(dir,{recursive:true});writeFileSync(join(dir,name+'.json'),JSON.stringify(value,null,2)+'\n')}
}
