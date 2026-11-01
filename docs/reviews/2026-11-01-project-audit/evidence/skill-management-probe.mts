import Database from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/node_modules/better-sqlite3/lib/index.js'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {migrate} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/store/schema.ts'
import {ProjectStore} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/store/projects.ts'
import {SettingsStore} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/store/settings.ts'
import {SessionStore} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/store/sessions.ts'
import {RunStore} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/store/runs.ts'
import {TaskStore} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/store/tasks.ts'
import {SessionManager} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/session/manager.ts'
import {ProjectManager} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/project/manager.ts'
import {SessionTranscripts} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/workbench/events.ts'
import {FakeRuntime} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/runtime/fake.ts'
import {createWorkbenchBackend} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/workbench/backend.ts'
import {memoryCredentials} from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/tests/helpers/credentials.ts'
void (async()=>{
const temp=mkdtempSync(join(tmpdir(),'ecoai-audit-skills-')), root=join(temp,'skills'), db=new Database(':memory:')
try {
 migrate(db)
 mkdirSync(join(root,'group','nested'),{recursive:true})
 const nested=join(root,'group','nested','SKILL.md'),legacy=join(root,'legacy.md')
 writeFileSync(nested,'---\nname: nested\ndescription: Nested workflow\n---\nInstructions\n')
 writeFileSync(legacy,'---\nname: legacy\ndescription: Legacy workflow\n---\nInstructions\n')
 const registry:any={agents:{a:{kind:'native',provider:'deepseek',model:'m',capabilities:['chat']}}}
 const projectStore=new ProjectStore(db), sessionStore=new SessionStore(db), runs=new RunStore(db)
 const sessions=new SessionManager({store:sessionStore,registry,runtimes:{native:new FakeRuntime(),pty:new FakeRuntime()},workspaceRoot:temp})
 const backend:any=createWorkbenchBackend({settings:new SettingsStore(db),projects:new ProjectManager({projects:projectStore,sessions:sessionStore,runs,registry}),projectStore,runs,sessions,credentials:memoryCredentials(),registry,events:new SessionTranscripts({terminalMaxChars:10000}),tasks:new TaskStore(db),scratchRoot:join(temp,'scratch'),skills:{全局目录:root,项目目录名:'.dawn/skills'},trashItem:async p=>rmSync(p,{recursive:true,force:true})})
 console.log('list:',(await backend.listAgentSkills({})).skills.map(({name,mutable}:any)=>({name,mutable})))
 for(const [label,args] of [['nested',{filePath:nested}],['legacy',{filePath:legacy}]] as const){
  for(const [op,params] of [['listInstalledSkillFiles',args],['setSkillInvocation',{...args,mode:'off'}],['deleteSkill',args]] as const){
   try {console.log(label,op,'SUCCESS',await backend[op](params))}catch(error){console.log(label,op,'FAILED',error instanceof Error?error.message:String(error))}
  }
 }
 console.log('bulk off:',await backend.setSkillsInvocation({filePaths:[nested,legacy],mode:'off'}))
}finally{db.close();rmSync(temp,{recursive:true,force:true});console.log('temporary directory cleaned:',temp)}
})().catch(error=>{console.error(error);process.exitCode=1})
