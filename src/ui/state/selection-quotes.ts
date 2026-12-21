import {atom} from 'nanostores'
import {z} from 'zod'
import {SelectionQuoteSchema,type SelectionQuote} from '../../protocol/selection-quotes.js'
import {t} from '../i18n/index.js'
import {draftOf,setDraft,退回输入框,$退回的图} from './view.js'
// Editor document identities stay in the renderer. Only quote text goes to the model.
const editorCodeQuote = SelectionQuoteSchema.extend({
  source: z.object({
    kind: z.literal('script'),
    label: z.string().min(1).max(200),
    sessionId: z.string().min(1),
    documentId: z.string().min(1),
    from: z.number().int().nonnegative(),
    to: z.number().int().positive(),
    line: z.number().int().positive(),
    column: z.number().int().nonnegative(),
  }).strict().refine(source => source.to > source.from),
})
export type EditorCodeQuote = z.infer<typeof editorCodeQuote>
const kernelPlotQuote = SelectionQuoteSchema.extend({
  source: z.object({
    kind: z.literal('plot'),
    label: z.string().min(1).max(200),
    sessionId: z.string().min(1),
    cellId: z.string().min(1),
    outputId: z.string().min(1),
  }).strict(),
  image: z.object({
    mimeType: z.enum(['image/png', 'image/jpeg']),
    data: z.string().max(4 * 1024 * 1024).regex(/^[A-Za-z0-9+/]+=*$/),
  }).strict().optional(),
})
export type KernelPlotQuote = z.infer<typeof kernelPlotQuote>
const kernelEnvironmentQuote = SelectionQuoteSchema.extend({
  source: z.object({
    kind: z.literal('environment'),
    label: z.string().min(1).max(200),
    sessionId: z.string().min(1),
    language: z.enum(['python', 'R']),
    kernelInstanceId: z.string().min(1),
  }).strict(),
})
export type KernelEnvironmentQuote = z.infer<typeof kernelEnvironmentQuote>
const resultFigureQuote = kernelPlotQuote.extend({
  source: z.object({
    kind: z.literal('resultFigure'), label: z.string().min(1).max(200),
    sessionId: z.string().min(1), path: z.string().min(1),
  }).strict(),
  image: kernelPlotQuote.shape.image.unwrap().extend({
    mimeType: z.enum(['image/png','image/jpeg','image/webp','image/gif']),
  }).optional(),
})
export type ResultFigureQuote = z.infer<typeof resultFigureQuote>
export function isResultFigureQuote(quote: ComposerQuote): quote is ResultFigureQuote {
  return quote.source.kind === 'resultFigure'
}
export type ComposerQuote = ResultFigureQuote | SelectionQuote | EditorCodeQuote | KernelPlotQuote | KernelEnvironmentQuote
export function isKernelPlotQuote(quote: ComposerQuote): quote is KernelPlotQuote {
  return quote.source.kind === 'plot'
}
export const $selectionQuotes=atom<Readonly<Record<string,readonly ComposerQuote[]>>>({})
type SelectionQuoteJump={quote:ComposerQuote;sequence:number}
export const $selectionQuoteJump=atom<SelectionQuoteJump|undefined>(undefined)
let handledSources=new WeakSet<SelectionQuoteJump>()
export function selectionQuoteSourceHandled(jump:SelectionQuoteJump|undefined){return !!jump&&handledSources.has(jump)}
/** Acknowledge without changing the atom, so an in-flight App route keeps ownership. */
export function acknowledgeSelectionQuoteSource(jump:SelectionQuoteJump|undefined){if(jump)handledSources.add(jump)}
const reserved=new Map<string,ComposerQuote[]>()
const same=(a:ComposerQuote,b:ComposerQuote)=>a.text===b.text&&JSON.stringify(a.source)===JSON.stringify(b.source)
export function addSelectionQuote(sessionId:string,quote:ComposerQuote){
  if(quote.text.length>20000)throw Error(t("选中文字超过 20000 字符，请缩小范围"))
  const schema = quote.source.kind === 'script' ? editorCodeQuote :
    isResultFigureQuote(quote) ? resultFigureQuote :
    quote.source.kind === 'plot' ? kernelPlotQuote :
      quote.source.kind === 'environment' ? kernelEnvironmentQuote : SelectionQuoteSchema
  const value = schema.parse(quote)
  if ((isKernelPlotQuote(value) || isResultFigureQuote(value)) && value.source.sessionId !== sessionId) throw Error(t("图形引用的原会话已变化"))
  if (value.source.kind === 'environment' && value.source.sessionId !== sessionId) throw Error(t("环境摘要的原会话已变化"))
  const current=$selectionQuotes.get()[sessionId]??[],sending=reserved.get(sessionId)??[]
  if([...current,...sending].some(x=>same(x,value)))return
  if(current.length+sending.length>=5)throw Error(t("最多保留 5 条引用，请先移除或发送"))
  $selectionQuotes.set({...$selectionQuotes.get(),[sessionId]:[...current,value]})
}
/** Validate and reserve the source before appending, so a full quote list
 * cannot leave a question without its source or overwrite an existing draft. */
export function stageSelectionQuestion(sessionId:string,quote:SelectionQuote,question?:string,image?:{data:string;mimeType:string}){
  if(question&&question.length>10000)throw Error(t("请将选段问题限制在 10000 字符以内"))
  if(image&&(!/^[A-Za-z0-9+/]+=*$/.test(image.data)||image.data.length>6_000_000||image.mimeType!=='image/png'))throw Error(t("截图超出限制，请缩小区域"))
  if(image&&($退回的图.get()[sessionId]?.length??0)>=5)throw Error(t("图片草稿已满，请先发送或移除图片"))
  const text=question?.trim()
  addSelectionQuote(sessionId,quote)
  if(image)退回输入框(sessionId,[{text:"",images:[{from:"bytes",...image}]}])
  if(text){const previous=draftOf(sessionId);setDraft(sessionId,previous?`${previous}\n\n${text}`:text)}
}
export function removeSelectionQuote(sessionId:string,id:string){$selectionQuotes.set({...$selectionQuotes.get(),[sessionId]:($selectionQuotes.get()[sessionId]??[]).filter(q=>q.id!==id)})}
export function takeSelectionQuotes(sessionId:string){
  const snapshot=[...($selectionQuotes.get()[sessionId]??[])]
  reserved.set(sessionId,[...(reserved.get(sessionId)??[]),...snapshot]);$selectionQuotes.set({...$selectionQuotes.get(),[sessionId]:[]})
  return snapshot
}
export function finishSelectionQuotes(sessionId:string,quotes:readonly ComposerQuote[]){
  const ids=new Set(quotes.map(q=>q.id)),left=(reserved.get(sessionId)??[]).filter(q=>!ids.has(q.id))
  if(left.length)reserved.set(sessionId,left);else reserved.delete(sessionId)
}
export function restoreSelectionQuotes(sessionId:string,quotes:readonly ComposerQuote[]){
  finishSelectionQuotes(sessionId,quotes)
  const merged=[...quotes]
  for(const q of $selectionQuotes.get()[sessionId]??[])if(!merged.some(x=>same(x,q)))merged.push(q)
  $selectionQuotes.set({...$selectionQuotes.get(),[sessionId]:merged})
}
export function requestSelectionQuoteSource(quote:ComposerQuote){$selectionQuoteJump.set({quote,sequence:Date.now()+Math.random()})}
export function resetSelectionQuotes(){$selectionQuotes.set({});$selectionQuoteJump.set(undefined);handledSources=new WeakSet();reserved.clear()}
