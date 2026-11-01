import { OpenAlexClient } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/literature/client.ts'
import { CrossrefClient } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/literature/crossref.ts'
import { GeoClient } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/science/geo.ts'
import { SraClient } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/science/sra.ts'
import { UniProtClient } from '/Users/liuyue/Desktop/Github_repos/EcoAI-Science/src/science/uniprot.ts'
import {writeFileSync} from 'node:fs'
const options={timeoutMs:15000}
const jobs=[['OpenAlex',()=>new OpenAlexClient(options).getByDoi('10.1038/nature12373')],['Crossref',()=>new CrossrefClient(options).search({query:'soil microbiome',limit:1})],['GEO',()=>new GeoClient(options).getByAccession('GSE318452')],['NCBI SRA',()=>new SraClient(options).getByAccession('DRX1206175')],['UniProt',()=>new UniProtClient(options).search({query:'accession:P69905',limit:1})]] as const
const results=await Promise.all(jobs.map(async([source,run])=>{const at=Date.now();try {const r=await run();return {source,success:true,elapsedMs:Date.now()-at,retrievedAt:r.retrievedAt,total:r.total,returned:r.returned,identity:r.records.map((x:any)=>x.accession??x.doi??x.id),requestUrls:(r as any).requestUrls??[(r as any).requestUrl]}} catch(e:any){return {source,success:false,elapsedMs:Date.now()-at,code:e.code,message:e.message}}}))
console.log(JSON.stringify(results,null,2));writeFileSync('/tmp/ecoai-audit-20261101-public-lookups.json',JSON.stringify({checkedAt:new Date().toISOString(),note:'Public minimal requests through production adapter defaults; no API keys, private queries or user data supplied. Network failures are not by themselves product defects.',results},null,2))
