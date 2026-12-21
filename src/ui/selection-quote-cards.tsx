import {Button} from './primitives.js'
import {t,tf} from './i18n/index.js'
import {kernelPlotSource} from './kernel-plot-model.js'
import {isResultFigureQuote,isKernelPlotQuote,requestSelectionQuoteSource,type ComposerQuote} from './state/selection-quotes.js'
export function SelectionQuoteCards({quotes,onRemove,disabled=false}:{quotes:readonly ComposerQuote[];onRemove:(id:string)=>void;disabled?:boolean|undefined}){
  if(!quotes.length)return null
  return <div className="selection-quote-cards" aria-label={t("待发引用")}>{quotes.map((quote,index)=><div className="selection-quote-card" key={quote.id}>
    <Button variant="ghost" size="inline" className="selection-quote-source" onClick={()=>requestSelectionQuoteSource(quote)} aria-label={tf("查看引用来源 {0}",index+1)}>{quote.source.label}</Button>
    <Button variant="ghost" size="icon" disabled={disabled} aria-label={tf("移除引用 {0}",index+1)} onClick={()=>onRemove(quote.id)}>×</Button>
    {isResultFigureQuote(quote) && quote.image ? <img className="selection-plot-thumbnail" alt={quote.source.label} src={"data:"+quote.image.mimeType+";base64,"+quote.image.data} /> : isKernelPlotQuote(quote) ? (
      quote.image ? <img className="selection-plot-thumbnail" alt={quote.source.label} src={kernelPlotSource(quote.image.mimeType, quote.image.data)} />
        : <div className="selection-quote-preview">{t("仅引用执行记录，未附图片")}</div>
    ) : <div className="selection-quote-preview" title={quote.text}>{quote.text}</div>}
  </div>)}</div>
}
