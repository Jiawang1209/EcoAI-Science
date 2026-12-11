import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {PdfReader} from '../../src/ui/pdf-reader.js'
import {PdfReadingProvider} from '../../src/ui/pdf-reading-context.js'
import type {WorkbenchClient} from '../../src/ui/client.js'

// Exercise the real reader -> page -> pointer selector and gallery components.
// jsdom lacks the PDF decoder, canvas rendering and pointer capture primitives.
vi.mock('../../src/ui/pdf-engine.js',()=>({loadPdf:(bytes:string)=>({task:{promise:Promise.resolve({numPages:2,getPage:async(pageNumber:number)=>({pageNumber,getViewport:({scale}:{scale:number})=>({width:600*scale,height:800*scale}),render:()=>({promise:Promise.resolve(),cancel:()=>{}}),streamTextContent:()=>({}),cleanup:()=>true})})},fingerprint:Promise.resolve((bytes==='other'?'b':'a').repeat(64)),destroy:async()=>{}})}))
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
  if(operation==='getPdfReading')return{revision:0,page:1,zoom:1,annotations:[]}
  if(operation==='getLiteratureLibrary')return{libraries:[{id:'chosen',name:'Chosen library'},{id:'other-library',name:'Other library'}],papers:[],figures:[]}
  if(operation==='saveLiteratureFigure'&&failSave)throw Error('Read-only mode: figure save denied')
  if(operation==='saveLiteratureFigure')return{id:'figure',...request}
  return{}
 })
 const view=(bytes='pdf',scope=source.scope)=><PdfReadingProvider client={{get} as unknown as WorkbenchClient} scope={scope} root="/project" sessionId={sessionId} onMainAsk={onMainAsk} onSideAsk={onSideAsk} onOpen={()=>{}} onError={()=>{}}><PdfReader base64={bytes} path={source.path}/></PdfReadingProvider>
 const ui=render(view())
 return{...ui,get,onMainAsk,onSideAsk,view}
}
async function openGallery(){
 await screen.findByText('阅读记录已保存')
 await waitFor(()=>expect(screen.getByRole('button',{name:'截图提问'})).toHaveProperty('disabled',false))
 fireEvent.click(screen.getByRole('button',{name:'PDF 阅读选项'}))
 fireEvent.click(screen.getByRole('menuitem',{name:'自动图库'}))
 await waitFor(()=>expect(screen.getByRole('combobox',{name:'图库所属文献库'})).toHaveProperty('value','chosen'))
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
