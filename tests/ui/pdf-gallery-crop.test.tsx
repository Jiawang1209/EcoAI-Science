import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import type {PDFDocumentProxy} from 'pdfjs-dist'
import {PdfGallery} from '../../src/ui/pdf-gallery.js'
import type {PdfRegion} from '../../src/ui/pdf-region-selector.js'
import {PdfReader} from '../../src/ui/pdf-reader.js'
import {$pdfJump,PdfReadingProvider} from '../../src/ui/pdf-reading-context.js'
import type {WorkbenchClient} from '../../src/ui/client.js'

// Exercise the real reader -> page -> pointer selector and gallery components.
// jsdom lacks the PDF decoder, canvas rendering and pointer capture primitives.
vi.mock('../../src/ui/pdf-engine.js',()=>({loadPdf:(bytes:string)=>({task:{promise:Promise.resolve({numPages:2,getPage:async(pageNumber:number)=>({pageNumber,getViewport:({scale}:{scale:number})=>({width:600*scale,height:800*scale}),render:()=>({promise:Promise.resolve(),cancel:()=>{}}),streamTextContent:()=>({}),cleanup:()=>true})})},fingerprint:Promise.resolve((bytes==='other'?'b':'a').repeat(64)),destroy:async()=>{}})}))
vi.mock('../../src/ui/pdf-layout-worker.ts?worker',()=>({default:class{terminate(){}postMessage(){}}}))
vi.mock('pdfjs-dist',()=>({TextLayer:class{render(){return Promise.resolve()}cancel(){}}}))
vi.mock('../../src/ui/pdf-crop.js',async original=>({...await original<typeof import('../../src/ui/pdf-crop.js')>(),cropPdfCanvas:()=> 'data:image/png;base64,Y3JvcA=='}))
const source={scope:'local:/project',path:'/project/paper.pdf',fingerprint:'a'.repeat(64)}
beforeEach(()=>{
 vi.stubGlobal('PointerEvent',MouseEvent)
 Object.defineProperty(HTMLElement.prototype,'scrollTo',{value:()=>{},configurable:true})
 Object.defineProperty(HTMLElement.prototype,'setPointerCapture',{value:()=>{},configurable:true})
})
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals()})
function mount(failSave=false,sessionId:string|undefined='s'){
 const onMainAsk=vi.fn(async()=>{}),onSideAsk=vi.fn(async()=>{})
 const get=vi.fn(async(operation:string,request:any)=>{
  if(operation==='listPdfLibrary')return{entries:[]}
  if(operation==='getPdfReading')return{revision:0,page:1,zoom:1,annotations:[]}
  if(operation==='getLiteratureLibrary')return{libraries:[{id:'chosen',name:'Chosen library'},{id:'other-library',name:'Other library'}],papers:[],figures:[]}
  if(operation==='saveLiteratureFigure'&&failSave)throw Error('Read-only mode: figure save denied')
  if(operation==='saveLiteratureFigure')return{id:'figure',...request}
  return{}
 })
 const client={get} as unknown as WorkbenchClient
 const view=(bytes='pdf',scope=source.scope,owner=sessionId,transport=client)=><PdfReadingProvider client={transport} scope={scope} root="/project" sessionId={owner} onMainAsk={onMainAsk} onSideAsk={onSideAsk} onOpen={()=>{}} onError={()=>{}}><PdfReader base64={bytes} path={source.path}/></PdfReadingProvider>
 const ui=render(view())
 return{...ui,get,onMainAsk,onSideAsk,view,client}
}
async function openGallery(expected='chosen'){
 await screen.findByText('阅读记录已保存')
 await waitFor(()=>expect(screen.getByRole('button',{name:'截图提问'})).toHaveProperty('disabled',false))
 fireEvent.click(screen.getByRole('button',{name:'PDF 阅读选项'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'自动图库'}))
 await waitFor(()=>expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value',expected))
}
async function dragRegion(){
 const selector=await screen.findByLabelText('框选 PDF 图表区域')
 vi.spyOn(selector,'getBoundingClientRect').mockReturnValue({left:0,top:0,width:600,height:800} as DOMRect)
 fireEvent.pointerDown(selector,{button:0,clientX:60,clientY:80,pointerId:1})
 fireEvent.pointerMove(selector,{clientX:300,clientY:400,pointerId:1})
 fireEvent.pointerUp(selector,{clientX:300,clientY:400,pointerId:1})
}
const writes=(get:ReturnType<typeof vi.fn>)=>get.mock.calls.filter(([operation])=>['editLiteratureLibrary','addLiteraturePdf','saveLiteratureFigure'].includes(operation))

it('collects a manual crop only after explicit save and never stages a question',async()=>{
 const {get,onMainAsk,onSideAsk}=mount();await openGallery()
 fireEvent.change(screen.getByRole('combobox',{name:'图库所属文献库'}),{target:{value:'other-library'}})
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}))
 expect(screen.queryByRole('complementary',{name:'自动文献图库'})).toBeNull()
 expect(screen.getByText('框选图表后，返回图库确认保存')).toBeTruthy()
 await dragRegion()
 expect((await screen.findByAltText('待入库框选区域')).getAttribute('src')).toBe('data:image/png;base64,Y3JvcA==')
 expect(writes(get)).toEqual([]);expect(onMainAsk).not.toHaveBeenCalled();expect(onSideAsk).not.toHaveBeenCalled()
 fireEvent.change(screen.getByRole('textbox',{name:'框选区域图注'}),{target:{value:'Manual figure'}})
 fireEvent.click(screen.getByRole('button',{name:'将框选图存入所选库'}))
 await waitFor(()=>expect(get).toHaveBeenCalledWith('saveLiteratureFigure',expect.objectContaining({sessionId:'s',libraryId:'other-library',document:source,page:1,rect:[.1,.1,.5,.5],image:'Y3JvcA==',caption:'Manual figure'})))
 await waitFor(()=>expect(screen.queryByAltText('待入库框选区域')).toBeNull())
 expect(onMainAsk).not.toHaveBeenCalled()
})
it('keeps screenshot question auto staging independent of gallery collection',async()=>{
 const {get,onMainAsk}=mount()
 await screen.findByText('阅读记录已保存')
 await waitFor(()=>expect(screen.getByRole('button',{name:'截图提问'})).toHaveProperty('disabled',false))
 fireEvent.click(screen.getByRole('button',{name:'截图提问'}));await dragRegion()
 await waitFor(()=>expect(onMainAsk).toHaveBeenCalledOnce())
 expect(onMainAsk.mock.calls[0]).toEqual([expect.objectContaining({source:expect.objectContaining({pdf:{...source,page:1,region:[.1,.1,.5,.5]}})}),undefined,{data:'Y3JvcA==',mimeType:'image/png'},expect.any(Function)])
 expect(writes(get)).toEqual([]);expect(screen.queryByAltText('待入库框选区域')).toBeNull()
})
it('cancels gallery crop on Escape and preserves the question action',async()=>{
 const {onMainAsk,get}=mount();await openGallery()
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}))
 await screen.findByLabelText('框选 PDF 图表区域')
 expect(document.activeElement).toBe(screen.getByLabelText('PDF 阅读区域'))
 fireEvent.keyDown(document.activeElement!,{key:'Escape'})
 expect(screen.queryByLabelText('框选 PDF 图表区域')).toBeNull()
 expect(screen.getByRole('button',{name:'截图提问'}).getAttribute('aria-pressed')).toBe('false')
 expect(writes(get)).toEqual([]);expect(onMainAsk).not.toHaveBeenCalled()
})
it('drops a pending gallery crop when the PDF document changes',async()=>{
 const ui=mount();await openGallery();fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion();await screen.findByAltText('待入库框选区域')
 ui.rerender(ui.view('other'))
 await waitFor(()=>expect(document.querySelector('.pdf-reader')?.getAttribute('data-fingerprint')).toBe('b'.repeat(64)))
 await openGallery()
 expect(screen.queryByAltText('待入库框选区域')).toBeNull();expect(writes(ui.get)).toEqual([])
})
it('drops a pending gallery crop when its workspace scope changes',async()=>{
 const ui=mount();await openGallery();fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion();await screen.findByAltText('待入库框选区域')
 ui.rerender(ui.view('pdf','local:/other'));await waitFor(()=>expect(screen.queryByAltText('待入库框选区域')).toBeNull())
 await openGallery();expect(screen.queryByAltText('待入库框选区域')).toBeNull();expect(writes(ui.get)).toEqual([])
})
it('keeps the pending crop and shows a read-only save error',async()=>{
 const {onMainAsk}=mount(true);await openGallery();fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion()
 fireEvent.click(await screen.findByRole('button',{name:'将框选图存入所选库'}))
 expect((await screen.findByRole('alert')).textContent).toContain('Read-only mode: figure save denied')
 expect(screen.getByAltText('待入库框选区域')).toBeTruthy();expect(onMainAsk).not.toHaveBeenCalled()
})

it('switches from gallery selection to screenshot question without leaving an overlay over the page',async()=>{
 const {onMainAsk,get}=mount();await openGallery()
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}))
 fireEvent.click(screen.getByRole('button',{name:'截图提问'}))
 expect(screen.queryByRole('complementary',{name:'自动文献图库'})).toBeNull()
 expect(screen.getByRole('button',{name:'截图提问'}).getAttribute('aria-pressed')).toBe('true')
 await dragRegion();await waitFor(()=>expect(onMainAsk).toHaveBeenCalledOnce());expect(writes(get)).toEqual([])
})


it.each(['session','client'])('clears pending crop and selected library after a %s owner change',async(change)=>{
 const ui=mount();await openGallery()
 fireEvent.change(screen.getByRole('combobox',{name:'图库所属文献库'}),{target:{value:'other-library'}})
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion()
 await screen.findByAltText('待入库框选区域')
 ui.rerender(ui.view('pdf',source.scope,change==='session'?'next':'s',change==='client'?{get:ui.get} as unknown as WorkbenchClient:ui.client))
 expect(screen.queryByAltText('待入库框选区域')).toBeNull()
 await openGallery();expect(screen.queryByAltText('待入库框选区域')).toBeNull()
 expect(writes(ui.get)).toEqual([])
})
it('cancels active gallery crop on same-PDF session switch without resetting reading position',async()=>{
 const ui=mount();await openGallery()
 fireEvent.click(screen.getByRole('button',{name:'收起文献图库'}))
 fireEvent.click(screen.getByRole('button',{name:'下一页'}))
 await openGallery();fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}))
 await screen.findByLabelText('框选 PDF 图表区域')
 ui.rerender(ui.view('pdf',source.scope,'next'))
 expect(screen.queryByLabelText('框选 PDF 图表区域')).toBeNull()
 expect(document.querySelector('.pdf-reader')?.getAttribute('data-page')).toBe('2')
 expect(ui.onMainAsk).not.toHaveBeenCalled();expect(writes(ui.get)).toEqual([])
})
it.each(['editLiteratureLibrary','addLiteraturePdf','saveLiteratureFigure'])('does not continue an old owner save held at %s',async(held)=>{
 const ui=mount(),original=ui.get.getMockImplementation()!
 let release!:(value:any)=>void
 const pending=new Promise<any>(resolve=>{release=resolve})
 ui.get.mockImplementation(async(operation,request)=>{
  if(operation===held&&request.sessionId==='s')return pending
  if(operation==='getLiteratureLibrary'&&held==='editLiteratureLibrary')return{libraries:[],papers:[],figures:[]}
  return original(operation,request)
 })
 await openGallery(held==='editLiteratureLibrary'?'':'chosen')
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion()
 fireEvent.click(await screen.findByRole('button',{name:'将框选图存入所选库'}))
 await waitFor(()=>expect(ui.get).toHaveBeenCalledWith(held,expect.objectContaining({sessionId:'s'})))
 ui.rerender(ui.view('pdf',source.scope,'next'))
 const close=screen.queryByRole('button',{name:'收起文献图库'});if(close)fireEvent.click(close)
 await openGallery(held==='editLiteratureLibrary'?'':'chosen')
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion()
 await screen.findByAltText('待入库框选区域')
 const oldCalls=ui.get.mock.calls.filter(([,request])=>request?.sessionId==='s').length
 await act(async()=>{release({id:'old-target'})})
 expect(ui.get.mock.calls.filter(([,request])=>request?.sessionId==='s')).toHaveLength(oldCalls)
 expect(screen.getByAltText('待入库框选区域')).toBeTruthy()
 expect(screen.queryByRole('alert')).toBeNull()
})
it('ignores a previous owner library refresh after a session switch',async()=>{
 const ui=mount(),original=ui.get.getMockImplementation()!
 let release!:(value:any)=>void
 const pending=new Promise<any>(resolve=>{release=resolve})
 ui.get.mockImplementation(async(operation,request)=>operation==='getLiteratureLibrary'&&request.sessionId==='s'?pending:original(operation,request))
 await screen.findByText('阅读记录已保存')
 fireEvent.click(screen.getByRole('button',{name:'PDF 阅读选项'}));fireEvent.click(screen.getByRole('menuitem',{name:'自动图库'}))
 await waitFor(()=>expect(ui.get).toHaveBeenCalledWith('getLiteratureLibrary',expect.objectContaining({sessionId:'s'})))
 ui.rerender(ui.view('pdf',source.scope,'next'))
 if(!screen.queryByRole('complementary',{name:'自动文献图库'}))await openGallery()
 else await waitFor(()=>expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','chosen'))
 await act(async()=>{release({libraries:[{id:'stale',name:'Old owner library'}],papers:[],figures:[]})})
 expect(screen.queryByRole('option',{name:'Old owner library'})).toBeNull()
 expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','chosen')
})
it.each(['自动图库','文献库管理','项目阅读资料库'])('cancels gallery crop when menu switches to %s',async(panel)=>{
 const ui=mount();await openGallery();fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}))
 await screen.findByLabelText('框选 PDF 图表区域')
 fireEvent.click(screen.getByRole('button',{name:'PDF 阅读选项'}));fireEvent.click(screen.getByRole('menuitem',{name:panel}))
 expect(screen.queryByLabelText('框选 PDF 图表区域')).toBeNull()
 fireEvent.keyDown(screen.getByLabelText('PDF 阅读区域'),{key:'Escape'})
 expect(screen.queryByRole('complementary',{name:'自动文献图库'})).toBeNull()
 await openGallery();expect(screen.queryByAltText('待入库框选区域')).toBeNull()
 expect(ui.onMainAsk).not.toHaveBeenCalled();expect(writes(ui.get)).toEqual([])
})


it('resets a still-mounted gallery owner and rejects its late refresh',async()=>{
 let release!:(value:any)=>void
 const delayed=new Promise<any>(resolve=>{release=resolve}),onMainAsk=vi.fn(async()=>{})
 const get=vi.fn(async(_operation:string,request:any)=>request.sessionId==='s'?delayed:{libraries:[{id:'new',name:'New owner library'}],papers:[],figures:[]})
 const client={get} as unknown as WorkbenchClient,doc={numPages:2} as PDFDocumentProxy
 const region:PdfRegion={page:1,rect:[.1,.1,.5,.5],image:'data:image/png;base64,Y3JvcA=='}
 const view=(owner:string)=><PdfReadingProvider client={client} scope={source.scope} root="/project" sessionId={owner} onMainAsk={onMainAsk} onSideAsk={async()=>{}} onOpen={()=>{}} onError={()=>{}}><PdfGallery doc={doc} document={source} initialRegion={region} onClose={()=>{}} onCrop={()=>{}} isVisible={()=>true}/></PdfReadingProvider>
 const ui=render(view('s'));await waitFor(()=>expect(get).toHaveBeenCalled())
 expect(screen.getByAltText('待入库框选区域')).toBeTruthy()
 ui.rerender(view('next'))
 await waitFor(()=>expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','new'))
 expect(screen.queryByAltText('待入库框选区域')).toBeNull()
 await act(async()=>{release({libraries:[{id:'old',name:'Old owner library'}],papers:[],figures:[]})})
 expect(screen.queryByRole('option',{name:'Old owner library'})).toBeNull()
 expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','new')
 expect(onMainAsk).not.toHaveBeenCalled()
})
it('stops an old automatic scan after its held library creation resolves',async()=>{
 const ui=mount(),original=ui.get.getMockImplementation()!
 let release!:(value:any)=>void
 const delayed=new Promise<any>(resolve=>{release=resolve})
 ui.get.mockImplementation(async(operation,request)=>{
  if(operation==='getLiteratureLibrary')return{libraries:[],papers:[],figures:[]}
  if(operation==='editLiteratureLibrary'&&request.sessionId==='s')return delayed
  return original(operation,request)
 })
 await openGallery('');fireEvent.click(screen.getByRole('button',{name:'从当前 PDF 生成图库'}))
 await waitFor(()=>expect(ui.get).toHaveBeenCalledWith('editLiteratureLibrary',expect.objectContaining({sessionId:'s'})))
 ui.rerender(ui.view('pdf',source.scope,'next'))
 const oldCalls=ui.get.mock.calls.filter(([,request])=>request?.sessionId==='s').length
 await act(async()=>{release({id:'created-old-library'})})
 expect(ui.get.mock.calls.filter(([,request])=>request?.sessionId==='s')).toHaveLength(oldCalls)
 expect(ui.get.mock.calls.filter(([operation])=>operation==='addLiteraturePdf'||operation==='saveLiteratureFigure')).toEqual([])
})

it('clears pending collection on Escape while retaining the current owner library choice',async()=>{
 const ui=mount();await openGallery()
 fireEvent.change(screen.getByRole('combobox',{name:'图库所属文献库'}),{target:{value:'other-library'}})
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion()
 await screen.findByAltText('待入库框选区域')
 fireEvent.keyDown(screen.getByLabelText('PDF 阅读区域'),{key:'Escape'})
 await waitFor(()=>expect(screen.queryByAltText('待入库框选区域')).toBeNull())
 expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','other-library')
 expect(ui.onMainAsk).not.toHaveBeenCalled();expect(writes(ui.get)).toEqual([])
})

it.each(['update','remove','ask','open'].flatMap(action=>['other-library','return-to-chosen','unchanged'].map(destination=>({action,destination}))))('gallery $action continuation respects library selection ($destination)',async({action,destination})=>{
 vi.stubGlobal('IntersectionObserver',class{observe(){}disconnect(){}})
 let release!:(value:any)=>void
 const pending=new Promise<any>(resolve=>{release=resolve}),onMainAsk=vi.fn(async()=>{}),jumpBefore=$pdfJump.get()
 const libraries=[{id:'chosen',name:'Chosen library'},{id:'other-library',name:'Other library'}]
 const papers=libraries.map(lib=>({id:'paper-'+lib.id,libraryId:lib.id,sources:[source]}))
 const figures=libraries.map(lib=>({id:'figure-'+lib.id,paperId:'paper-'+lib.id,page:1,rect:[.1,.1,.5,.5],fingerprint:source.fingerprint,label:lib.name+' figure',caption:lib.name+' caption',tags:[],note:''}))
 const get=vi.fn(async(operation:string,request:any)=>{
  if(operation==='getLiteratureLibrary')return{libraries,papers,figures}
  if(operation==='editLiteratureFigure'||operation==='readLiteratureFigure'&&!request.previewOnly)return pending
  return{figure:figures[0]}
 })
 const client={get} as unknown as WorkbenchClient,doc={numPages:2} as PDFDocumentProxy
 render(<PdfReadingProvider client={client} scope={source.scope} root="/project" sessionId="s" onMainAsk={onMainAsk} onSideAsk={async()=>{}} onOpen={()=>{}} onError={()=>{}}><PdfGallery doc={doc} document={source} onClose={()=>{}} onCrop={()=>{}} isVisible={()=>true}/></PdfReadingProvider>)
 await waitFor(()=>expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','chosen'))
 const card=document.querySelector('.pdf-gallery-card')!
 if(action==='update'||action==='remove')fireEvent.click(card.querySelector('summary')!)
 fireEvent.click(screen.getByRole('button',{name:action==='open'?'定位图片来源页':action==='ask'?'图片送入中间讨论':action==='remove'?'移出这张馆藏图':'更新图片资料'}))
 const held=action==='ask'||action==='open'?'readLiteratureFigure':'editLiteratureFigure'
 await waitFor(()=>expect(get).toHaveBeenCalledWith(held,expect.objectContaining({id:'figure-chosen'})))
 if(destination!=='unchanged'){
  fireEvent.change(screen.getByRole('combobox',{name:'图库所属文献库'}),{target:{value:'other-library'}})
  await waitFor(()=>expect(document.querySelector('.pdf-gallery-card')?.textContent).toContain('Other library caption'))
 }
 if(destination==='return-to-chosen'){
  fireEvent.change(screen.getByRole('combobox',{name:'图库所属文献库'}),{target:{value:'chosen'}})
  await waitFor(()=>expect(document.querySelector('.pdf-gallery-card')?.textContent).toContain('Chosen library caption'))
 }
 const before=get.mock.calls.filter(([operation])=>operation==='getLiteratureLibrary').length
 await act(async()=>{release({figure:{...figures[0],image:'Y3JvcA=='},document:source,label:'Chosen library'})})
 expect(get.mock.calls.filter(([operation])=>operation==='getLiteratureLibrary')).toHaveLength(before+(destination==='unchanged'&&(action==='update'||action==='remove')?1:0))
 expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value',destination==='other-library'?'other-library':'chosen')
 expect(onMainAsk).toHaveBeenCalledTimes(destination==='unchanged'&&action==='ask'?1:0)
 if(destination==='unchanged'&&action==='open')expect($pdfJump.get()).not.toBe(jumpBefore)
 else expect($pdfJump.get()).toBe(jumpBefore)
})

it('keeps a caption across panel changes until the restored crop is cancelled in the viewport',async()=>{
 const ui=mount();await openGallery()
 fireEvent.click(screen.getByRole('button',{name:'框选当前 PDF 图表'}));await dragRegion()
 const caption=()=>screen.getByRole('textbox',{name:'框选区域图注'}) as HTMLTextAreaElement
 fireEvent.change(caption(),{target:{value:'仅当前文档的草稿'}})
 fireEvent.click(screen.getByRole('button',{name:'收起文献图库'}))
 await openGallery()
 expect(caption().value).toBe('仅当前文档的草稿')
 fireEvent.keyDown(screen.getByLabelText('PDF 阅读区域'),{key:'Escape'})
 expect(screen.queryByAltText('待入库框选区域')).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'收起文献图库'}))
 await openGallery()
 expect(screen.queryByAltText('待入库框选区域')).toBeNull()
 expect(writes(ui.get)).toEqual([])
})
