import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react'
import {FilesView,type FileContent} from '../../src/ui/files.js'
import {$fileTreeHeight} from '../../src/ui/state/right-dock.js'

// Exercise the real FilesView allocation and sash. Only replace PDF decoding /
// preview paint and the layout APIs absent from jsdom, with measured chrome.
vi.mock('../../src/ui/visual-file-preview.js',()=>({VisualFilePreview:({content}:{content:FileContent})=><div className={content.kind==='pdf'?'visual-preview pdf-file-preview':'visual-preview'}><header className="visual-preview-head"/>{content.kind==='pdf'?<div className="pdf-reader"><div className="pdf-reader-toolbar"/><div className="pdf-reader-body"><div className="pdf-reader-viewport"/></div><div className="pdf-reading-status"/></div>:<div className="visual-preview-stage"/>}</div>}))
vi.mock('pdfjs-dist',()=>({OPS:{}}))
const pdf:FileContent={kind:'pdf',mediaType:'application/pdf',base64:'pdf',bytes:3}
const image:FileContent={kind:'image',mediaType:'image/png',base64:'image',bytes:5}
let panelHeight:number,panelWidth:number,readerToolbarHeight:number,style:HTMLStyleElement
const observations=new Map<Element,()=>void>()
const px=(value:string)=>Number.parseFloat(value)||0
function files(){return document.querySelector<HTMLElement>('.files-view')!}
function toolbarHeight(){return Math.min(136,px(files().style.getPropertyValue('--file-toolbar-max-height'))||136)}
function footerHeight(){return document.querySelector('.files-transfers')?Math.min(200,px(files().style.getPropertyValue('--file-transfer-max-height'))):0}
function treeHeight(){return px(files().style.gridTemplateRows.split(' ')[2]??'0')}
function previewHeight(){return panelHeight-16-toolbarHeight()-footerHeight()-treeHeight()}
function viewportHeight(){return previewHeight()-146}
beforeEach(()=>{
 panelHeight=640;panelWidth=400;readerToolbarHeight=38;observations.clear()
 vi.stubGlobal('ResizeObserver',class{
  targets=new Set<Element>()
  constructor(private callback:()=>void){}
  observe(target:Element){this.targets.add(target);observations.set(target,this.callback)}
  disconnect(){for(const target of this.targets)observations.delete(target)}
 })
 $fileTreeHeight.set(600);localStorage.setItem('dawn.global.file-tree-height','600')
 style=document.createElement('style');style.textContent='*{border:0 solid;margin:0;padding:0}.files-view{row-gap:4px}.files-where{padding:8px;border-bottom:1px solid}.file-tree{margin:12px;padding:8px;border:1px solid}.file-preview{padding:12px}.visual-preview-head{margin-bottom:8px}.pdf-reader-viewport{padding:12px}'
 document.head.append(style)
 vi.spyOn(HTMLElement.prototype,'clientWidth','get').mockImplementation(function(this:HTMLElement){return this.classList.contains('files-view')?panelWidth:0})
 vi.spyOn(HTMLElement.prototype,'clientHeight','get').mockImplementation(function(this:HTMLElement){return this.classList.contains('files-view')?panelHeight:this.classList.contains('pdf-reader-viewport')?viewportHeight():0})
 vi.spyOn(HTMLElement.prototype,'getBoundingClientRect').mockImplementation(function(this:HTMLElement){
  const height=this.classList.contains('files-view')?panelHeight:this.classList.contains('files-where')?toolbarHeight():this.classList.contains('files-transfers')?footerHeight():this.classList.contains('file-tree-box')?treeHeight():this.classList.contains('file-preview')?previewHeight():this.classList.contains('pdf-reader-viewport')?viewportHeight():this.classList.contains('visual-preview-head')?44:this.classList.contains('pdf-reader-toolbar')?readerToolbarHeight:this.classList.contains('pdf-reading-status')?32:this.classList.contains('pdf-search')?40:this.classList.contains('transfer-summary')?40:this.classList.contains('transfer-scroll')?180:this.classList.contains('transfer-progress')?5:this.classList.contains('tree-row')?24:this.tagName==='BUTTON'?32:0
  const top=this.classList.contains('transfer-progress')?85:0
  return{height,width:400,top,bottom:top+height,left:0,right:400,x:0,y:top,toJSON(){return{}}} as DOMRect
 })
})
afterEach(()=>{style.remove();vi.restoreAllMocks();vi.unstubAllGlobals()})
const loadDir=vi.fn(async(path:string)=>({path,entries:[],ignored:0,omitted:0}))
function view(content:FileContent|null=pdf,wide=false,transfer=false){return <FilesView selected={content?.kind==='image'?'figure.png':'paper.pdf'} content={content??undefined} loadDir={loadDir} onSelect={()=>{}} 铺开={wide} directoryTransfers={transfer?<div className="xfer"><div className="transfer-summary"><button>任务</button></div><div className="transfer-scroll"><div className="transfer-job"><div className="transfer-progress"/></div></div></div>:undefined}/>}
async function settle(){
 for(let round=0;round<10;round++){
  const before=files().getAttribute('style')
  await act(async()=>{for(const callback of new Set(observations.values()))callback()})
  if(files().getAttribute('style')===before)return
 }
 throw Error('Layout budget did not stabilize after ten observer deliveries')
}
async function resize(height:number){panelHeight=height;await act(async()=>window.dispatchEvent(new Event('resize')));await settle()}

it('reserves real PDF chrome, padding and grid gaps when the window shrinks after a manual tree drag',async()=>{
 render(view());fireEvent.keyDown(screen.getByRole('separator',{name:'调整文件树高度'}),{key:'ArrowDown'})
 const preference=$fileTreeHeight.get(),saved=localStorage.getItem('dawn.global.file-tree-height')
 await resize(426)
 expect(viewportHeight()).toBeGreaterThanOrEqual(120)
 expect(treeHeight()).toBeGreaterThanOrEqual(66)
 expect(toolbarHeight()).toBeLessThan(136)
 expect(Number(screen.getByRole('separator').getAttribute('aria-valuemax'))).toBeLessThanOrEqual(treeHeight())
 expect($fileTreeHeight.get()).toBe(preference);expect(localStorage.getItem('dawn.global.file-tree-height')).toBe(saved)
 await resize(640);expect(treeHeight()).toBe(preference)
})
it('recomputes the PDF budget after image and loading previews change without a window resize',async()=>{
 const ui=render(view(image));await resize(426)
 ui.rerender(view(null));expect(document.querySelector('.pdf-reader')).toBeNull();ui.rerender(view())
 await waitFor(()=>expect(viewportHeight()).toBeGreaterThanOrEqual(120))
 ui.rerender(view(image));await waitFor(()=>expect(toolbarHeight()).toBe(136))
})
it('reserves new PDF search chrome inserted after the document becomes ready',async()=>{
 render(view());await resize(450)
 const search=document.createElement('form');search.className='pdf-search'
 await act(async()=>document.querySelector('.pdf-reader')!.prepend(search))
 // Extra search chrome costs 40px; it must come from the scrolling address bar.
 await waitFor(()=>expect(viewportHeight()-40).toBeGreaterThanOrEqual(120))
 expect($fileTreeHeight.get()).toBe(600)
})
it('reacts to width/sidebar and measured toolbar-height changes without a window resize, then stabilizes',async()=>{
 render(view());await resize(450)
 panelWidth=320;readerToolbarHeight=62
 const changed=observations.get(document.querySelector('.pdf-reader-toolbar')!)
 expect(changed).toBeTypeOf('function');await act(async()=>changed!());await settle()
 expect(viewportHeight()-24).toBeGreaterThanOrEqual(120)
 const settled=files().getAttribute('style')
 await act(async()=>{for(let n=0;n<4;n++)observations.get(files())!()})
 expect(files().getAttribute('style')).toBe(settled)
})
it.each(['absolute','fixed','hidden'])('does not budget %s overlay chrome or change the reading geometry',async(mode)=>{
 render(view());await resize(426)
 const settled=files().getAttribute('style'),overlay=document.createElement('div');overlay.className='pdf-search'
 if(mode==='hidden')overlay.hidden=true
 else overlay.style.position=mode
 await act(async()=>document.querySelector('.pdf-reader')!.append(overlay))
 expect(files().getAttribute('style')).toBe(settled)
})
it('still budgets visibility:hidden chrome because it retains normal-flow space',async()=>{
 render(view());await resize(450)
 const before=toolbarHeight(),search=document.createElement('form');search.className='pdf-search';search.style.visibility='hidden'
 await act(async()=>document.querySelector('.pdf-reader')!.prepend(search));await settle()
 expect(toolbarHeight()).toBe(before-40)
 expect(viewportHeight()-40).toBeGreaterThanOrEqual(120)
})
it('uses one vertical body budget in wide mode instead of adding tree and preview heights',async()=>{
 render(view(pdf,true));await resize(400)
 // PDF needs 266px, tree needs 66px. Side-by-side needs max(266,66).
 expect(toolbarHeight()).toBe(122)
})
it('keeps expanded transfers scrollable and bounds their budget while preserving the PDF and tree',async()=>{
 render(view(pdf,false,true));await resize(500)
 expect(viewportHeight()).toBeGreaterThanOrEqual(120)
 expect(treeHeight()).toBeGreaterThanOrEqual(66)
 expect(footerHeight()).toBeGreaterThanOrEqual(32)
 expect(footerHeight()).toBeLessThanOrEqual(250)
 expect(document.querySelector('.files-transfers')?.getAttribute('data-tight')).toBe('true')
 expect(screen.getByRole('button',{name:'任务'})).toBeTruthy()
})
