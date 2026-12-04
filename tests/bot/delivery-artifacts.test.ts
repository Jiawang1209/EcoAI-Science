import{expect,it}from"vitest"
import{verifiedArtifacts}from"../../src/bot/context.js"
import {join,resolve} from 'node:path'
it("只交付实际存在且属于任务工作目录的产物，缺失路径单独说明",async()=>{
 const seen:string[]=[];const result=await verifiedArtifacts("[脚本](scripts/model.py) `figures/plot.png` `missing.csv` `/etc/passwd`", "/work", async p=>{seen.push(p);return p.endsWith("model.py")})
 expect(result.artifacts).toEqual(["/work/scripts/model.py"]);expect(result.unverified).toContain("/work/missing.csv");expect(seen).not.toContain("/etc/passwd")
})
it('verifies structured receipt paths without reparsing Markdown and deduplicates text candidates',async()=>{
 const root=resolve('/work'),seen:string[]=[]
 const result=await verifiedArtifacts('`results/report.csv`',root,async path=>{seen.push(path);return !path.endsWith('missing.csv')},false,[
  'results/report.csv','results/a`b.csv','results/figure (1).png','results/missing.csv','../escape.csv','https://example.invalid/report.pdf','unknown.exe',
 ])
 expect(result.artifacts).toEqual(['report.csv','a`b.csv','figure (1).png'].map(name=>join(root,'results',name)))
 expect(result.unverified).toEqual([join(root,'results','missing.csv')])
 expect(seen).toHaveLength(4)
})
it('keeps structured remote receipt paths POSIX and rejects sibling roots before querying the server',async()=>{
 const seen:string[]=[]
 const result=await verifiedArtifacts('`existing.csv`','/remote/study',async path=>{seen.push(path);return true},true,['figures/result.svg','/remote/study-sibling/escape.csv'])
 expect(result.artifacts).toEqual(['/remote/study/existing.csv','/remote/study/figures/result.svg'])
 expect(seen).toEqual(result.artifacts)
})
it('retains an unverified structured reference when its existence check fails',async()=>{
 const root=resolve('/work')
 expect(await verifiedArtifacts('',root,async()=>{throw Error('unavailable')},false,['results/table.csv'])).toEqual({artifacts:[],unverified:[join(root,'results/table.csv')]})
})
