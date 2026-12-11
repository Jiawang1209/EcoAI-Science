import {expect,it} from 'vitest'
import {OPERATIONS} from '../../src/protocol/operations.js'
import {SelectionQuoteSchema} from '../../src/protocol/selection-quotes.js'

it('exposes the PDF reading and research-library host contract',()=>{
 for(const operation of ['getPdfReading','putPdfReading','readPdfRange','recognisePdfPage','translatePdfPassage','getLiteratureLibrary','transferLiteraturePapers','exportPdfReading']){
  expect(Object.hasOwn(OPERATIONS,operation),operation).toBe(true)
 }
})
it('accepts version-bound physical PDF page quotes and rejects invalid page bounds',()=>{
 const quote={id:'00000000-0000-4000-8000-000000000001',text:'Measured effect',source:{kind:'pdf',label:'Study p.2',pdf:{scope:'local:/study',path:'/study/paper.pdf',fingerprint:'a'.repeat(64),page:2}}}
 expect(SelectionQuoteSchema.safeParse(quote).success).toBe(true)
 expect(SelectionQuoteSchema.safeParse({...quote,source:{...quote.source,pdf:{...quote.source.pdf,page:0}}}).success).toBe(false)
})
