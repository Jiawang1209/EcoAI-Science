import {afterEach,expect,it,vi} from 'vitest'
import {render,cleanup,fireEvent,screen,waitFor,act} from '@testing-library/react'
import {LiteratureLibraryPanel} from '../../src/ui/literature-library-panel.js'
import {$pdfJump,PdfReadingProvider} from '../../src/ui/pdf-reading-context.js'
import type {WorkbenchClient} from '../../src/ui/client.js'
afterEach(cleanup)
async function editor(){const document={scope:'local:/project',path:'/project/a.pdf',fingerprint:'a'.repeat(64)},paper={id:'p',libraryId:'l',title:'Paper',authors:[],tags:[],notes:'',sources:[],origin:'test',updatedAt:1},get=vi.fn(async()=>({libraries:[{id:'l',name:'Library',scope:document.scope,createdAt:1}],papers:[paper],figures:[]})),client={get} as unknown as WorkbenchClient;render(<PdfReadingProvider client={client} scope={document.scope} root="/project" sessionId="s" onSideAsk={async()=>{}} onOpen={()=>{}} onError={()=>{}}><LiteratureLibraryPanel document={document} onClose={()=>{}}/></PdfReadingProvider>);await waitFor(()=>expect(screen.getByText('Paper ·')).toBeTruthy());fireEvent.click(screen.getByText('Paper ·'));await waitFor(()=>expect(screen.getByRole('textbox',{name:'作者（每行一位）'})).toBeTruthy())}
it('keeps the newline while typing the next bibliography author',async()=>{await editor();const input=screen.getByRole('textbox',{name:'作者（每行一位）'}) as HTMLTextAreaElement;fireEvent.change(input,{target:{value:'Wang, A\n'}});expect(input.value).toBe('Wang, A\n')})
it('keeps the comma while typing the next bibliography tag',async()=>{await editor();const input=screen.getByRole('textbox',{name:'标签（逗号分隔）'}) as HTMLTextAreaElement;fireEvent.change(input,{target:{value:'roots, '}});expect(input.value).toBe('roots, ')})
it('mounts only fifty of a thousand papers and creates editing controls only after expansion',async()=>{
 const document={scope:'local:/project',path:'/project/a.pdf',fingerprint:'a'.repeat(64)},papers=Array.from({length:1000},(_,id)=>({id:String(id),libraryId:'l',title:'Paper '+id,authors:[],tags:[],notes:'',sources:[],origin:'test',updatedAt:1})),client={get:async(_operation:string,request:{offset?:number;limit?:number})=>({libraries:[{id:'l',name:'Library',scope:document.scope,createdAt:1}],papers:papers.slice(request.offset??0,(request.offset??0)+(request.limit??50)),total:1000,figures:[]})} as unknown as WorkbenchClient
 const {container}=render(<PdfReadingProvider client={client} scope={document.scope} root="/project" sessionId="s" onSideAsk={async()=>{}} onOpen={()=>{}} onError={()=>{}}><LiteratureLibraryPanel document={document} onClose={()=>{}}/></PdfReadingProvider>);await waitFor(()=>expect(container.querySelectorAll('.literature-paper')).toHaveLength(50));expect(screen.queryByRole('textbox',{name:'作者（每行一位）'})).toBeNull();fireEvent.click(screen.getByRole('button',{name:'载入下一组题录'}));expect(container.querySelectorAll('.literature-paper')).toHaveLength(50);await waitFor(()=>expect(container.querySelector('.literature-metadata summary')?.textContent).toContain('Paper 50'));fireEvent.click(screen.getByRole('button',{name:'载入上一组题录'}));await waitFor(()=>expect(container.querySelector('.literature-metadata summary')?.textContent).toContain('Paper 0'))
})

it('uses the open job ID when unmounted and suppresses its late navigation',async()=>{
 $pdfJump.set(undefined)
 const document={scope:'local:/project',path:'/project/a.pdf',fingerprint:'a'.repeat(64)},paper={id:'p',libraryId:'l',title:'Paper',authors:[],tags:[],notes:'',sources:[{fingerprint:document.fingerprint,name:'a.pdf',originPath:document.path,pages:1,indexedPages:1}],origin:'test',updatedAt:1}
 let complete!:(value:{document:typeof document;label:string})=>void
 const pending=new Promise<{document:typeof document;label:string}>(resolve=>{complete=resolve}),onOpen=vi.fn(),get=vi.fn(async(operation:string)=>operation==='openLiteraturePaper'?pending:operation==='cancelPdfResearch'?{}:{libraries:[{id:'l',name:'Library',scope:document.scope,createdAt:1}],papers:[paper],total:1,figures:[]}),client={get} as unknown as WorkbenchClient
 const {unmount}=render(<PdfReadingProvider client={client} scope={document.scope} root="/project" sessionId="s" onSideAsk={async()=>{}} onOpen={onOpen} onError={()=>{}}><LiteratureLibraryPanel document={document} onClose={()=>{}}/></PdfReadingProvider>)
 await waitFor(()=>expect(screen.getByRole('button',{name:'打开馆藏 PDF'})).toBeTruthy())
 fireEvent.click(screen.getByRole('button',{name:'打开馆藏 PDF'}))
 const calls=get.mock.calls as unknown as [string,{sessionId:string;jobId?:string;id?:string}][],request=calls.find(([operation])=>operation==='openLiteraturePaper')?.[1]
 unmount()
 const cancellation=calls.find(([operation])=>operation==='cancelPdfResearch')?.[1]
 await act(async()=>{complete({document,label:'Library · Paper'});await pending})
 expect(typeof request?.jobId).toBe('string');expect(request?.jobId).toMatch(/^[0-9a-f-]{36}$/);expect(cancellation).toEqual({sessionId:'s',jobId:request!.jobId});expect(onOpen).not.toHaveBeenCalled();expect($pdfJump.get()).toBeUndefined()
})
