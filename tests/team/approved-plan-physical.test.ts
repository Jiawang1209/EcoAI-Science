import {afterEach,expect,it,vi} from 'vitest'
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,linkSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {freezeApprovedPlan} from '../../src/team/approved-plan.js'
import {serializeTaskArrangement,type TaskArrangement} from '../../src/protocol/task-arrangement.js'
import {TaskContractSchema} from '../../src/protocol/task-contract.js'
import {createTaskTools} from '../../src/subagent/task-tools.js'
const roots:string[]=[]
afterEach(()=>{vi.restoreAllMocks();for(const root of roots.splice(0))rmSync(root,{recursive:true,force:true})})
function setup(exec=false){
 const root=mkdtempSync(join(tmpdir(),'ecoai-plan-physical-'));roots.push(root)
 mkdirSync(join(root,'data/raw'),{recursive:true});mkdirSync(join(root,'alias'))
 writeFileSync(join(root,'data/raw/original.csv'),'original');writeFileSync(join(root,'data/source.csv'),'source');writeFileSync(join(root,'other.csv'),'other')
 const task=(id:string,inputs:string[],outputs:string[])=>({id,title:id,goal:id,role:id,inputs,outputs,dependencies:[],acceptance:'Preserve input',review:false,execution:{agent:'worker',contract:TaskContractSchema.parse({inputs,outputs,submission:'tool',access:outputs.length?(exec?'workspace-exec':'workspace-write'):'read-only'})}})
 const plan:TaskArrangement={dispatch:'team-v1',mode:'parallel',rationale:'Independent',independentReview:false,questions:[],tasks:[task('writer',['other.csv'],['alias/source.csv']),task('reader',['data/source.csv'],[])]}
 const freeze=()=>freezeApprovedPlan({workspace:root,owner:'owner',planId:'p',planVersion:1,markdown:serializeTaskArrangement(plan),definitions:[{name:'worker',description:'fixture',systemPrompt:'fixture',filePath:'/fixture/worker.md',tools:['read','write','bash']}],tier:'allow-all',model:{provider:'fixture',model:'fixture'}})
 return{root,plan,freeze,task}
}
it('refuses hard-linked outputs that alias raw data outside the current task input set',async()=>{
 const{root,freeze}=setup();linkSync(join(root,'data/raw/original.csv'),join(root,'alias/source.csv'))
 await expect(freeze()).rejects.toThrow(/硬链接|别名/)
 expect(readFileSync(join(root,'data/raw/original.csv'),'utf8')).toBe('original')
})
it('refuses two task outputs that are different names for the same inode',async()=>{
 const{root,plan,freeze,task}=setup();writeFileSync(join(root,'alias/source.csv'),'prior');linkSync(join(root,'alias/source.csv'),join(root,'second.csv'))
 plan.tasks.push(task('second',['other.csv'],['second.csv']))
 await expect(freeze()).rejects.toThrow(/硬链接|别名|共用/)
})
it.each([false,true])('blocks a late directory alias before a real %s-capability effect',async exec=>{
 const{root,freeze}=setup(exec),snapshot=await freeze()
 rmSync(join(root,'alias'),{recursive:true});symlinkSync('data',join(root,'alias'))
 const task=createTaskTools(root,snapshot.frozenTasks[0]!.settings),name=exec?'bash':'write'
 const result=await task.tools.find(t=>t.name===name)!.execute('late-alias',exec?{command:"printf overwritten > alias/source.csv"}:{path:'alias/source.csv',content:'overwritten'})
 expect(result.isError).toBe(true);expect(readFileSync(join(root,'data/source.csv'),'utf8')).toBe('source')
})
it('blocks a new raw-data hard link made while asynchronous write authorization is pending',async()=>{
 const{root,freeze}=setup(),snapshot=await freeze()
 const task=createTaskTools(root,snapshot.frozenTasks[0]!.settings,async()=>{linkSync(join(root,'data/raw/original.csv'),join(root,'alias/source.csv'));return undefined})
 const result=await task.tools.find(t=>t.name==='write')!.execute('late-link',{path:'alias/source.csv',content:'overwritten'})
 expect(result.isError).toBe(true);expect(readFileSync(join(root,'data/raw/original.csv'),'utf8')).toBe('original')
})

it('rechecks physical paths after the controlled interpreter preparation awaits',async()=>{
 const environment=await import('../../src/team/science-environment.js')
 const{root,plan,freeze}=setup(true)
 const probe=await environment.probeScienceEnvironment('python',root)
 writeFileSync(join(root,'analysis.py'),"from pathlib import Path\nPath('alias/source.csv').write_text('overwritten')\n")
 const first=plan.tasks[0]!,contract=first.execution!.contract
 first.outputs=['analysis.py','alias/source.csv','report.md'];contract.outputs=[...first.outputs]
 contract.acceptance={version:1,kind:'tabular-ecology',scriptPath:'analysis.py',resultPath:'alias/source.csv',reportPath:'report.md',environment:probe}
 const snapshot=await freeze(),original=environment.probeScienceEnvironment
 vi.spyOn(environment,'probeScienceEnvironment').mockImplementationOnce(async(...args)=>{const result=await original(...args);rmSync(join(root,'alias'),{recursive:true});symlinkSync('data',join(root,'alias'));return result})
 const tools=createTaskTools(root,snapshot.frozenTasks[0]!.settings)
 const result=await tools.tools.find(t=>t.name==='bash')!.execute('prepared-alias',{command:'python3 -I analysis.py'})
 expect(result.isError).toBe(true);expect(readFileSync(join(root,'data/source.csv'),'utf8')).toBe('source')
})

it('rejects a case alias of another task external input even when realpath keeps the spelling',async()=>{
 const{plan,freeze}=setup();plan.tasks[0]!.outputs=['DATA/source.csv'];plan.tasks[0]!.execution!.contract.outputs=['DATA/source.csv']
 await expect(freeze()).rejects.toThrow(/别名|原始/)
})
it('protects raw-data paths with case aliases',async()=>{
 const{plan,freeze}=setup();plan.tasks[0]!.outputs=['DATA/RAW/original.csv'];plan.tasks[0]!.execution!.contract.outputs=['DATA/RAW/original.csv']
 await expect(freeze()).rejects.toThrow(/原始/)
})
it.each([['alias/source.csv','ALIAS/SOURCE.csv'],['résult.csv','re\u0301sult.csv']])('rejects future output aliases %s / %s',async(first,second)=>{
 const{plan,freeze,task}=setup();plan.tasks[0]!.outputs=[first];plan.tasks[0]!.execution!.contract.outputs=[first];plan.tasks.push(task('second',['other.csv'],[second]))
 await expect(freeze()).rejects.toThrow(/共用|别名/)
})
