import {afterEach,expect,it,vi} from 'vitest'
import * as fs from 'node:fs/promises'
vi.mock('node:fs/promises',async original=>({...await original<typeof import('node:fs/promises')>()}))
import {mkdtemp,mkdir,readFile,writeFile,rm,symlink} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash,randomUUID} from 'node:crypto'
import {PDFDocument} from 'pdf-lib'
import {PdfResearchService} from '../../src/files/pdf-research-service.js'
import {PdfReadingStore} from '../../src/files/pdf-reading.js'
import type {PdfAnnotation} from '../../src/protocol/pdf-reading.js'
import JSZip from 'jszip'
const roots:string[]=[],services:PdfResearchService[]=[]
afterEach(async()=>{vi.restoreAllMocks();await Promise.all(services.splice(0).map(service=>service.close()));await Promise.all(roots.splice(0).map(root=>rm(root,{recursive:true,force:true})))})
async function setup(){const root=await mkdtemp(join(tmpdir(),'dawn-library-'));roots.push(root);const first=join(root,'a'),second=join(root,'b');await mkdir(first);await mkdir(second);const owner={workspace:first},reading=new PdfReadingStore(join(root,'reading')),service=new PdfResearchService(join(root,'private','research.sqlite'),id=>id==='s'?owner:undefined,()=>undefined,async()=>{throw Error('No model')},reading);services.push(service);const pdf=await PDFDocument.create(),page=pdf.addPage([400,600]);page.drawText('Auxin roots',{x:40,y:500,size:16});const bytes=await pdf.save(),path=join(first,'paper.pdf');await writeFile(path,bytes);const document={scope:'local:'+first,path,fingerprint:createHash('sha256').update(bytes).digest('hex')};return{root,first,second,owner,service,api:service.advanced,reading,bytes,document}}

const mark=(id:string):PdfAnnotation=>({id,page:1,kind:'highlight',quote:'Auxin roots',rects:[[.1,.1,.4,.2]],note:id,createdAt:1})
it('applies merged annotations to previously opened PDFs without reviving a locally deleted mark after restart',async()=>{
 const {api,reading,document,root,owner,service,second}=await setup(),from=api.editLibrary({sessionId:'s',action:'create',name:'From'}),to=api.editLibrary({sessionId:'s',action:'create',name:'To'})
 await reading.write(document,0,{page:1,zoom:1,annotations:[mark('source')]})
 const a=await api.add({sessionId:'s',libraryId:from.id,document,jobId:randomUUID()})
 await reading.write(document,1,{page:1,zoom:1,annotations:[]})
 const b=await api.add({sessionId:'s',libraryId:to.id,document,jobId:randomUUID()})
 const cached=(await api.open({sessionId:'s',id:b.id})).document
 await reading.write(cached,1,{page:1,zoom:2,annotations:[mark('local')]})
 api.transfer({sessionId:'s',ids:[a.id],target:to.id,mode:'move'})
 await api.open({sessionId:'s',id:b.id})
 let value=await reading.read(cached)
 expect(value.zoom).toBe(2);expect(value.annotations.map(a=>a.note).sort()).toEqual(['local','source'])
 await reading.write(cached,value.revision,{page:value.page,zoom:value.zoom,annotations:[mark('local')]})
 await service.close();services.splice(services.indexOf(service),1)
 const reopened=new PdfResearchService(join(root,'private','research.sqlite'),id=>id==='s'?owner:undefined,()=>undefined,async()=>{throw Error('No model')},reading);services.push(reopened)
 await reopened.advanced.open({sessionId:'s',id:b.id})
 value=await reading.read(cached);expect(value.annotations.map(a=>a.note)).toEqual(['local'])
 owner.workspace=second
 const other=(await reopened.advanced.open({sessionId:'s',id:b.id})).document
 expect((await reading.read(other)).annotations.map(a=>a.note)).toEqual(['source'])
})
it('opens immutable library snapshots in another project and scopes their quotes to that project',async()=>{
 const {api,owner,first,second,document,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'A'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()});expect(api.search({sessionId:'s',libraryIds:[lib.id],query:'auxin'}).hits[0]?.paperId).toBe(paper.id)
 await writeFile(document.path,'changed original');owner.workspace=second;const opened=await api.open({sessionId:'s',id:paper.id});expect(opened.document.scope).toBe('local:'+second);expect(opened.document.path.startsWith(await import('node:fs/promises').then(fs=>fs.realpath(second)))).toBe(true);expect(await readFile(opened.document.path)).toEqual(Buffer.from(bytes));expect(await readFile(join(first,'paper.pdf'),'utf8')).toBe('changed original')
 await writeFile(opened.document.path,'local conflicting edit');await expect(api.open({sessionId:'s',id:paper.id})).rejects.toThrow('修改')
})
it('previews before importing, merges deduplicated notes, rejects changed sources and isolates preview ownership',async()=>{
 const {api,root}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Imports'}),path=join(root,'records.ris'),text='TY  - JOUR\nID  - key\nTI  - A paper\nAU  - Wang, A\nDO  - 10.1234/ABC\nN1  - note\nER  -\n';await writeFile(path,text);const preview=await api.preview({sessionId:'s',path});expect(api.get({sessionId:'s'}).papers).toEqual([])
 const result=await api.commit({sessionId:'s',token:preview.token,keys:['key'],libraryId:lib.id,attachments:false});expect(result.added).toBe(1);expect(result.papers[0]).toMatchObject({doi:'10.1234/abc',authors:['Wang, A'],notes:'note',sources:[]})
 const again=await api.preview({sessionId:'s',path});await writeFile(path,text+'changed');await expect(api.commit({sessionId:'s',token:again.token,keys:['key'],libraryId:lib.id,attachments:false})).rejects.toThrow('变化');expect(api.get({sessionId:'s'}).papers).toHaveLength(1)
 expect(()=>api.get({sessionId:'other'})).toThrow('会话')
})
it('preserves figures through independent copies and rejects symlinked materialization parents',async()=>{
 const {api,document,root,second,owner}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'A'}),dest=api.editLibrary({sessionId:'s',action:'create',name:'B'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()});const image=Buffer.from('89504e470d0a1a0a','hex').toString('base64'),figure=await api.saveFigure({sessionId:'s',libraryId:lib.id,document,page:1,rect:[.1,.1,.5,.5],image,label:'Fig.1',caption:'Roots'});api.editFigure({sessionId:'s',id:figure.id,action:'update',note:'Original note',tags:['roots']});api.transfer({sessionId:'s',ids:[paper.id],target:dest.id,mode:'copy'});const copied=api.get({sessionId:'s',libraryId:dest.id}).figures[0]!;expect(copied.imageHash).toBe(figure.imageHash);api.editFigure({sessionId:'s',id:copied.id,action:'update',note:'Copy note'});expect(api.get({sessionId:'s',libraryId:lib.id}).figures[0]!.note).toBe('Original note');expect((await api.readFigure({sessionId:'s',id:copied.id,previewOnly:true})).figure.image).toBe(image)
 owner.workspace=second;const outside=join(root,'outside');await mkdir(outside);await symlink(outside,join(second,'.dawn'));await expect(api.open({sessionId:'s',id:paper.id})).rejects.toThrow('路径');expect((await import('node:fs/promises')).readdir(outside)).resolves.toEqual([])
})
it('exports a real bilingual Word archive with source text and complete Chinese translation',async()=>{
 const {service,document,bytes,first}=await setup();service.store.saveTranslation(document,'test-model',{key:'b'.repeat(64),page:1,rect:[.1,.1,.8,.2],source:'Auxin roots',text:'生长素调节根系生长。',model:'test-model',language:'zh-CN',cached:false});const exported=await service.exportTranslation('s',document,'docx'),zip=await JSZip.loadAsync(await readFile(join(first,exported.path))),xml=await zip.file('word/document.xml')!.async('string');expect(xml).toContain('Auxin roots');expect(xml).toContain('生长素调节根系生长。');expect(xml).toContain(document.fingerprint);expect(await readFile(document.path)).toEqual(Buffer.from(bytes))
})
it('binds saved crops to the collected snapshot without rereading a replaced original PDF for each image',async()=>{
 const {api,document,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Snapshots'});await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()});await writeFile(document.path,'replaced original');const request={sessionId:'s',libraryId:lib.id,document,page:1,rect:[.1,.1,.5,.5] as [number,number,number,number],image:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGMQPeEAAAITAR7Bhb0bAAAAAElFTkSuQmCC',label:'Figure',caption:'Archived source'};const figure=await api.saveFigure(request),opened=await api.readFigure({sessionId:'s',id:figure.id});if(!('document' in opened))throw Error('Expected a materialized source');expect(await readFile(opened.document.path)).toEqual(Buffer.from(bytes));await expect(api.saveFigure({...request,document:{...document,scope:'local:/other'}})).rejects.toThrow('工作区')
})

const gate=()=>{let release!:()=>void;const promise=new Promise<void>(resolve=>{release=resolve});return{promise,release}}
it('cancels the caller-owned open job during a real project-copy write and removes the partial PDF',async()=>{
 const {api,service,document,first,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Cancel'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),jobId=randomUUID(),target=join(first,'.dawn','reading-library',paper.id,document.fingerprint+'.pdf'),entered=gate(),resume=gate(),original=fs.open
 vi.spyOn(fs,'open').mockImplementation(async(...args:Parameters<typeof fs.open>)=>{
  const handle=await original(...args)
  if(String(args[0]).endsWith(join('reading-library',paper.id,document.fingerprint+'.pdf'))&&args[1]==='wx'){
   const write=handle.write.bind(handle)
   vi.spyOn(handle,'write').mockImplementation((async(...values:unknown[])=>{const result=await Reflect.apply(write,handle,values);entered.release();await resume.promise;return result}) as typeof handle.write)
  }
  return handle
 })
 const task=api.open({sessionId:'s',id:paper.id,jobId} as Parameters<typeof api.open>[0]),outcome=task.then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 await entered.promise
 expect(await readFile(target)).toEqual(Buffer.from(bytes))
 service.cancel('s',jobId);resume.release()
 expect((await outcome).error?.message).toBe('Reading operation cancelled')
 await expect(fs.stat(target)).rejects.toMatchObject({code:'ENOENT'});expect(service.busy).toBe(false)
 expect(await readFile(document.path)).toEqual(Buffer.from(bytes))
})
it('stops after a cancelled reading lookup without writing state or confirming merge cursors',async()=>{
 const {api,service,reading,document,first}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Cancel'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),jobId=randomUUID(),entered=gate(),resume=gate(),original=reading.read.bind(reading),write=vi.spyOn(reading,'write'),ack=vi.spyOn(service.store.library,'acknowledgeReading')
 vi.spyOn(reading,'read').mockImplementationOnce(async doc=>{const current=await original(doc);entered.release();await resume.promise;return current})
 const outcome=api.open({sessionId:'s',id:paper.id,jobId} as Parameters<typeof api.open>[0]).then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 await entered.promise;service.cancel('s',jobId);resume.release()
 expect((await outcome).error?.message).toBe('Reading operation cancelled');expect(write).not.toHaveBeenCalled();expect(ack).not.toHaveBeenCalled()
 await expect(fs.stat(join(first,'.dawn','reading-library',paper.id,document.fingerprint+'.pdf'))).rejects.toMatchObject({code:'ENOENT'})
})
it.each([false,true])('retains only preexisting project copies when reading initialization fails (preexisting=%s)',async preexisting=>{
 const {api,reading,document,first,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Failure'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),target=join(first,'.dawn','reading-library',paper.id,document.fingerprint+'.pdf')
 if(preexisting)await api.open({sessionId:'s',id:paper.id})
 vi.spyOn(reading,'write').mockRejectedValueOnce(Error('reading storage unavailable'))
 // A preexisting copy already has initialized reading, so use a read failure there.
 if(preexisting)vi.spyOn(reading,'read').mockRejectedValueOnce(Error('reading storage unavailable'))
 await expect(api.open({sessionId:'s',id:paper.id})).rejects.toThrow('reading storage unavailable')
 if(preexisting)expect(await readFile(target)).toEqual(Buffer.from(bytes))
 else await expect(fs.stat(target)).rejects.toMatchObject({code:'ENOENT'})
 vi.restoreAllMocks();expect((await api.open({sessionId:'s',id:paper.id})).document.fingerprint).toBe(document.fingerprint)
})
it('cancels during a real reading temporary-file write without acknowledging or leaving a new project copy',async()=>{
 const {api,service,reading,document,first,root}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Cancel write'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),jobId=randomUUID(),entered=gate(),resume=gate(),original=fs.writeFile,ack=vi.spyOn(service.store.library,'acknowledgeReading')
 vi.spyOn(fs,'writeFile').mockImplementation(async(...args:Parameters<typeof fs.writeFile>)=>{await original(...args);if(String(args[0]).endsWith('.tmp')){entered.release();await resume.promise}})
 const outcome=api.open({sessionId:'s',id:paper.id,jobId} as Parameters<typeof api.open>[0]).then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 await entered.promise;service.cancel('s',jobId);resume.release()
 expect((await outcome).error?.message).toBe('Reading operation cancelled');expect(ack).not.toHaveBeenCalled()
 const copied={scope:document.scope,path:join(first,'.dawn','reading-library',paper.id,document.fingerprint+'.pdf'),fingerprint:document.fingerprint}
 expect((await reading.read(copied)).revision).toBe(0);await expect(fs.stat(copied.path)).rejects.toMatchObject({code:'ENOENT'});expect(await fs.readdir(join(root,'reading'))).toEqual([])
})

it('serializes same-document opens so cancelling the creator cannot delete the next successful document',async()=>{
 const {api,service,reading,document,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Concurrent opens'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),aId=randomUUID(),entered=gate(),resume=gate(),original=reading.read.bind(reading)
 vi.spyOn(reading,'read').mockImplementationOnce(async doc=>{const current=await original(doc);entered.release();await resume.promise;return current})
 const a=api.open({sessionId:'s',id:paper.id,jobId:aId}).then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 await entered.promise
 const b=api.open({sessionId:'s',id:paper.id,jobId:randomUUID()}),bOutcome=b.then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 const beforeCancel=await Promise.race([b.then(()=> 'returned'),new Promise<string>(resolve=>setTimeout(()=>resolve('waiting'),100))])
 service.cancel('s',aId);resume.release()
 const aResult=await a,bResult=await bOutcome
 expect(aResult.error?.message).toBe('Reading operation cancelled');expect(bResult.error).toBeUndefined()
 expect(beforeCancel).toBe('waiting');expect(await readFile(bResult.value!.document.path)).toEqual(Buffer.from(bytes));expect(service.busy).toBe(false)
})
it('cancels queued opens promptly without consuming work slots and releases their IDs for retry',async()=>{
 const {api,service,reading,document,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Queued opens'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),aId=randomUUID(),entered=gate(),resume=gate(),original=reading.read.bind(reading)
 vi.spyOn(reading,'read').mockImplementation(async doc=>{const current=await original(doc);entered.release();await resume.promise;return current})
 const a=api.open({sessionId:'s',id:paper.id,jobId:aId}).catch(error=>error)
 await entered.promise
 const ids=Array.from({length:4},()=>randomUUID()),waiting=ids.map(jobId=>api.open({sessionId:'s',id:paper.id,jobId}).then(value=>({value,error:undefined}),error=>({value:undefined,error})))
 // Let each opener register and resolve its workspace before cancelling a queued waiter.
 await new Promise(resolve=>setTimeout(resolve,30))
 const collection=await service.collect('s',randomUUID(),document).then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 service.cancel('s',ids[0]!)
 const cancelled=await Promise.race([waiting[0]!.then(result=>result.error?.message??'resolved'),new Promise<string>(resolve=>setTimeout(()=>resolve('still waiting'),100))])
 for(const jobId of ids)service.cancel('s',jobId)
 const allCancelled=await Promise.race([Promise.all(waiting),new Promise<undefined>(resolve=>setTimeout(()=>resolve(undefined),100))])
 // Cancelling the last queued tail must not drop the still-active creator's lock.
 const retry=api.open({sessionId:'s',id:paper.id,jobId:ids[0]!}),retryOutcome=retry.then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 const retryBeforeRelease=await Promise.race([retryOutcome.then(()=> 'returned'),new Promise<string>(resolve=>setTimeout(()=>resolve('waiting'),100))])
 service.cancel('s',aId);resume.release();await a;await Promise.all(waiting);const retried=await retryOutcome
 expect(cancelled).toBe('Reading operation cancelled');expect(allCancelled?.map(result=>result.error?.message)).toEqual(ids.map(()=> 'Reading operation cancelled'))
 expect(collection.error).toBeUndefined();expect(collection.value?.indexedPages).toBe(1);expect(retryBeforeRelease).toBe('waiting');expect(retried.error).toBeUndefined()
 expect(await readFile(retried.value!.document.path)).toEqual(Buffer.from(bytes));expect(service.busy).toBe(false)
 const queues=api as unknown as {opening:Map<string,unknown>;openJobs:Map<string,unknown>}
 await vi.waitFor(()=>{expect(queues.opening.size).toBe(0);expect(queues.openJobs.size).toBe(0)})
})

it('drains active and queued opens before closing the research database',async()=>{
 const {api,service,reading,document}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Close queued opens'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),entered=gate(),resume=gate(),original=reading.read.bind(reading)
 vi.spyOn(reading,'read').mockImplementation(async doc=>{const current=await original(doc);entered.release();await resume.promise;return current})
 const active=api.open({sessionId:'s',id:paper.id,jobId:randomUUID()}).catch(error=>error)
 await entered.promise
 const queued=api.open({sessionId:'s',id:paper.id,jobId:randomUUID()}).then(()=> 'returned',error=>error.message)
 await new Promise(resolve=>setTimeout(resolve,30))
 const close=service.close(),queuedBeforeRelease=await Promise.race([queued,new Promise<string>(resolve=>setTimeout(()=>resolve('still waiting'),100))])
 resume.release();await active;await queued;await close;services.splice(services.indexOf(service),1)
 expect(queuedBeforeRelease).toBe('Reading service closed');expect(service.busy).toBe(false)
 const queues=api as unknown as {opening:Map<string,unknown>;openJobs:Map<string,unknown>}
 await vi.waitFor(()=>{expect(queues.opening.size).toBe(0);expect(queues.openJobs.size).toBe(0)})
})

it('preserves a replacement file when an open is cancelled after materializing its own copy',async()=>{
 const {api,service,reading,document,first}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Replacement'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),jobId=randomUUID(),target=join(first,'.dawn','reading-library',paper.id,document.fingerprint+'.pdf'),entered=gate(),resume=gate(),original=reading.read.bind(reading)
 vi.spyOn(reading,'read').mockImplementationOnce(async doc=>{const current=await original(doc);entered.release();await resume.promise;return current})
 const outcome=api.open({sessionId:'s',id:paper.id,jobId}).then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 await entered.promise
 const replacement=join(first,'replacement.pdf');await writeFile(replacement,'user replacement PDF');await fs.rename(replacement,target);const identity=await fs.lstat(target)
 service.cancel('s',jobId);resume.release()
 expect((await outcome).error?.message).toBe('Reading operation cancelled')
 expect(await readFile(target,'utf8')).toBe('user replacement PDF');expect((await fs.lstat(target)).ino).toBe(identity.ino);expect(service.busy).toBe(false)
})
it('does not follow a replaced materialization parent while cleaning a cancelled open',async()=>{
 const {api,service,reading,document,first,root,bytes}=await setup(),lib=api.editLibrary({sessionId:'s',action:'create',name:'Parent replacement'}),paper=await api.add({sessionId:'s',libraryId:lib.id,document,jobId:randomUUID()}),jobId=randomUUID(),parent=join(first,'.dawn','reading-library',paper.id),name=document.fingerprint+'.pdf',entered=gate(),resume=gate(),original=reading.read.bind(reading)
 vi.spyOn(reading,'read').mockImplementationOnce(async doc=>{const current=await original(doc);entered.release();await resume.promise;return current})
 const outcome=api.open({sessionId:'s',id:paper.id,jobId}).then(value=>({value,error:undefined}),error=>({value:undefined,error}))
 await entered.promise
 const outside=join(root,'outside-copy-cleanup'),moved=parent+'-moved';await mkdir(outside);await writeFile(join(outside,name),'outside user PDF');const identity=await fs.lstat(join(outside,name))
 await fs.rename(parent,moved);await symlink(outside,parent)
 service.cancel('s',jobId);resume.release()
 expect((await outcome).error?.message).toBe('Reading operation cancelled')
 expect(await readFile(join(outside,name),'utf8')).toBe('outside user PDF');expect((await fs.lstat(join(outside,name))).ino).toBe(identity.ino)
 expect((await fs.lstat(parent)).isSymbolicLink()).toBe(true);expect(await readFile(join(moved,name))).toEqual(Buffer.from(bytes));expect(service.busy).toBe(false)
})
