import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {PdfReader} from '../../src/ui/pdf-reader.js'
import {PdfFilePreview} from '../../src/ui/pdf-file-preview.js'
import {PdfReadingProvider} from '../../src/ui/pdf-reading-context.js'
import type {WorkbenchClient} from '../../src/ui/client.js'

// Keep the real reader, page, menus and reading-record hook. jsdom has no PDF
// decoder/rendering or layout; client dimensions include padding, not scrollbars.
vi.mock('../../src/ui/pdf-engine.js',()=>({loadPdf:()=>({task:{promise:Promise.resolve({numPages:2,getPage:async(pageNumber:number)=>({pageNumber,getViewport:({scale}:{scale:number})=>({width:595*scale,height:842*scale}),render:()=>({promise:Promise.resolve(),cancel:()=>{}}),streamTextContent:()=>({}),cleanup:()=>true})})},fingerprint:Promise.resolve('a'.repeat(64)),destroy:async()=>{}})}))
vi.mock('pdfjs-dist',()=>({TextLayer:class{render(){return Promise.resolve()}cancel(){}}}))
let box:{width:number;height:number},resized:()=>void
beforeEach(()=>{
 box={width:720,height:320}
 vi.spyOn(HTMLElement.prototype,'clientWidth','get').mockImplementation(function(this:HTMLElement){return this.classList.contains('pdf-reader-viewport')?box.width:0})
 vi.spyOn(HTMLElement.prototype,'clientHeight','get').mockImplementation(function(this:HTMLElement){return this.classList.contains('pdf-reader-viewport')?box.height:0})
 Object.defineProperty(HTMLElement.prototype,'scrollTo',{value:()=>{},configurable:true})
 vi.stubGlobal('ResizeObserver',class{constructor(callback:()=>void){resized=callback}observe(){}disconnect(){}})
})
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals()})
const page=()=>document.querySelector<HTMLElement>('.pdf-page')!
const width=()=>Number.parseFloat(page().style.width),height=()=>Number.parseFloat(page().style.height)
async function painted(){await waitFor(()=>expect(page()?.querySelector('canvas[role="img"][data-page]')?.getAttribute('data-rendered')).toBe('true'))}
function choose(name:string){fireEvent.click(screen.getByRole('button',{name:'PDF 阅读选项'}));fireEvent.click(screen.getByRole('menuitem',{name}))}
function mount(record={page:1,zoom:1}){
 const get=vi.fn(async(operation:string,request:any)=>operation==='getPdfReading'?{revision:0,...record,annotations:[]}:operation==='putPdfReading'?{revision:request.revision+1,...request.content}:undefined)
 const client={get} as unknown as WorkbenchClient
 const view=(expanded=false,fitContainer=true,sessionId='session')=><PdfReadingProvider client={client} scope="local:/project" root="/project" sessionId={sessionId} onSideAsk={async()=>{}} onOpen={()=>{}} onError={()=>{}}><PdfReader base64="pdf" path="/project/paper.pdf" fitContainer={fitContainer} expanded={expanded}/></PdfReadingProvider>
 const ui=render(view())
 return{...ui,view,get}
}

it('fits a collapsed file preview inside the viewport content height',async()=>{
 mount();await painted()
 expect(height()).toBeCloseTo(296)
 expect(width()).toBeLessThanOrEqual(696)
})
it('uses width while expanded and restores the contextual page default when collapsed',async()=>{
 const ui=mount();await painted()
 ui.rerender(ui.view(true));await painted();expect(width()).toBeCloseTo(696)
 ui.rerender(ui.view());await painted();expect(height()).toBeCloseTo(296)
})
it('keeps width as the default outside container previews',async()=>{
 const ui=mount();ui.rerender(ui.view(false,false));await painted()
 expect(width()).toBeCloseTo(696)
})
it('keeps the same reader and page mounted while file-preview controls expand and restore its portal',async()=>{
 render(<PdfFilePreview base64="pdf" path="paper.pdf"/>);await painted()
 fireEvent.click(screen.getByRole('button',{name:'下一页'}));await painted()
 const reader=document.querySelector('.pdf-reader'),originalPage=page()
 expect(height()).toBeCloseTo(296)
 fireEvent.click(screen.getByRole('button',{name:'展开 PDF 阅读'}));await painted()
 expect(width()).toBeCloseTo(696);expect(document.querySelector('.pdf-reader')).toBe(reader)
 expect(page()).toBe(originalPage);expect(page().dataset.page).toBe('2')
 fireEvent.click(screen.getByRole('button',{name:'还原 PDF 阅读'}));await painted()
 expect(height()).toBeCloseTo(296);expect(document.querySelector('.pdf-reader')).toBe(reader)
 expect(page()).toBe(originalPage);expect(page().dataset.page).toBe('2')
})
it.each(['适应宽度','适应整页'])('preserves an explicit %s choice across expansion and a same-PDF session change',async(name)=>{
 const ui=mount();await painted()
 choose(name);await painted()
 const chosen={width:width(),height:height()}
 ui.rerender(ui.view(true,true,'next'));await painted()
 expect(width()).toBeCloseTo(chosen.width);expect(height()).toBeCloseTo(chosen.height)
 ui.rerender(ui.view());await painted()
 expect(width()).toBeCloseTo(chosen.width);expect(height()).toBeCloseTo(chosen.height)
})
it.each([['放大 PDF',1.2],['缩小 PDF',1/1.2]] as const)('keeps the current fit basis after explicit %s',async(name,multiplier)=>{
 const ui=mount();await painted()
 choose(name);await painted();expect(height()).toBeCloseTo(296*multiplier)
 ui.rerender(ui.view(true));await painted();expect(height()).toBeCloseTo(296*multiplier)
 ui.rerender(ui.view());await painted();expect(height()).toBeCloseTo(296*multiplier)
})
it('preserves the restored reading page and zoom multiplier when the contextual default changes',async()=>{
 const ui=mount({page:2,zoom:1.5});await painted()
 await waitFor(()=>expect(page().dataset.page).toBe('2'))
 expect(height()).toBeCloseTo(296*1.5)
 ui.rerender(ui.view(true));await painted();expect(width()).toBeCloseTo(696*1.5)
 ui.rerender(ui.view(false,true,'next'));await painted()
 expect(page().dataset.page).toBe('2');expect(height()).toBeCloseTo(296*1.5)
 expect(ui.get.mock.calls.filter(([operation])=>operation==='getPdfReading')).toHaveLength(1)
})
it.each([{width:720,height:120},{width:720,height:40},{width:100,height:320},{width:20,height:20}])('fits a resized $width x $height viewport without minimum page-size overflow',async(next)=>{
 mount();await painted();choose('适应整页');await painted()
 box=next;await act(async()=>resized());await waitFor(()=>{
  expect(height()).toBeLessThanOrEqual(Math.max(1,next.height-24))
  expect(width()).toBeLessThanOrEqual(Math.max(1,next.width-24))
 })
 await painted()
 expect(width()).toBeGreaterThan(0);expect(height()).toBeGreaterThan(0)
})
