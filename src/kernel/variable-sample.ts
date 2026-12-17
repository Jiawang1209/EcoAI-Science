import {
  VARIABLE_SAMPLE_COLUMNS, VARIABLE_SAMPLE_MAX_OFFSET, VARIABLE_SAMPLE_ROWS, VariableSampleSchema,
  type VariableSample, type VariableSampleRequest,
} from '../protocol/variable-sample.js'

/** Read a bounded window from a known table type. The object name is data, never shell or kernel syntax. */
export function tableExpression(language: 'python' | 'R', { name, rowOffset, columnOffset }: VariableSampleRequest): string {
  for (const offset of [rowOffset, columnOffset]) {
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > VARIABLE_SAMPLE_MAX_OFFSET) throw new RangeError('Invalid sample offset')
  }
  const rowEnd = rowOffset + VARIABLE_SAMPLE_ROWS
  const columnEnd = columnOffset + VARIABLE_SAMPLE_COLUMNS
  const key = Buffer.from(name, 'utf8')
  if (language === 'python') return `__import__('base64').b64encode(__import__('json').dumps(next(iter([
    dict(total=total,width=width,columns=columns,types=types,rows=[[format_cell(x) for x in row] for row in rows])
    for value in [globals().get(bytes.fromhex('${key.toString('hex')}').decode())]
    for library,kind in [(type(value).__module__.split('.')[0],type(value).__name__)]
    for format_cell in [lambda x: None if x is None or type(x).__name__ in ('NAType','NaTType') or
      ((type(x) is float or (type(x).__module__.split('.')[0]=='numpy' and type(x).__name__.startswith('float'))) and x!=x)
      else x[:120] if type(x) is str else str(x)[:120] if type(x) in (int,bool,float) or
      type(x).__module__=='datetime' or type(x).__name__ in ('Timestamp','Timedelta') or
      (type(x).__module__.split('.')[0]=='numpy' and type(x).__name__.startswith(('float','int','uint','datetime','timedelta')))
      else '<'+type(x).__name__+'>']
    for frame in [value.to_frame() if library=='pandas' and kind=='Series' else
      value if library in ('pandas','geopandas') and kind in ('DataFrame','GeoDataFrame') else None]
    for array in [(value[:,None] if value.ndim==1 else value if value.ndim==2 else None)
      if library=='numpy' and kind=='ndarray' else None]
    for total,width,columns,types,rows in (
      [(len(frame),len(frame.columns),[str(c)[:100] for c in chunk.columns],[str(t)[:60] for t in chunk.dtypes],
        chunk.itertuples(index=False,name=None)) for chunk in [frame.iloc[${rowOffset}:${rowEnd},${columnOffset}:${columnEnd}]]]
      if frame is not None else
      [(array.shape[0],array.shape[1],[str(i) for i in range(${columnOffset},min(array.shape[1],${columnEnd}))],
        [str(array.dtype)[:60]]*max(0,min(array.shape[1]-${columnOffset},${VARIABLE_SAMPLE_COLUMNS})),
        array[${rowOffset}:${rowEnd},${columnOffset}:${columnEnd}].tolist())] if array is not None else []
    )
  ]),None),ensure_ascii=False).encode()).decode()`.replace(/\n\s*/g,' ')

  return String.raw`local({
    key <- rawToChar(as.raw(c(${Array.from(key, octet => '0x' + octet.toString(16)).join(',')})))
    Encoding(key) <- "UTF-8"
    if (!exists(key, globalenv(), inherits=FALSE) || bindingIsActive(key, globalenv())) return("")
    value <- get(key, globalenv(), inherits=FALSE)
    if (!is.data.frame(value) && !is.matrix(value)) return("")
    total <- nrow(value)
    width <- ncol(value)
    ri <- ${rowOffset} + seq_len(max(0,min(${VARIABLE_SAMPLE_ROWS},total-${rowOffset})))
    ci <- ${columnOffset} + seq_len(max(0,min(${VARIABLE_SAMPLE_COLUMNS},width-${columnOffset})))
    if (is.matrix(value)) {
      labels <- if (is.null(colnames(value))) as.character(ci) else colnames(value)[ci]
      chunk <- as.data.frame(value[ri,ci,drop=FALSE])
      ri <- seq_along(ri)
      ci <- seq_along(ci)
    } else {
      labels <- names(value)[ci]
      chunk <- value
    }
    labels[is.na(labels)] <- ""
    types <- vapply(ci,function(j) class(chunk[[j]])[1],character(1))
    cols <- lapply(ci,function(j){
      col <- chunk[[j]]
      if (is.list(col) || is.matrix(col)) return(rep(paste0("<",class(col)[1],">"),length(ri)))
      x <- col[ri]
      text <- substr(as.character(x),1,120)
      text[is.na(x)] <- NA_character_
      text
    })
    rows <- lapply(seq_along(ri),function(i)unname(vapply(cols,function(x)x[i],character(1))))
    json <- jsonlite::toJSON(list(total=jsonlite::unbox(total),width=jsonlite::unbox(width),
      columns=substr(labels,1,100),types=substr(types,1,60),rows=rows),na="null",digits=12)
    paste(sprintf("%02x",as.integer(charToRaw(enc2utf8(json)))),collapse="")
  })`
}

export function parseTableSample(language: 'python' | 'R', raw: string | undefined): VariableSample | undefined {
  if (!raw || raw.length > 6 * 1024 * 1024) return
  const encoded = raw.trim().replace(/^\[1\]\s*/, '').replace(/^(['"])(.*)\1$/, '$2')
  if (language === 'R' ? !/^(?:[0-9a-f]{2})+$/i.test(encoded) : !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return
  try {
    const decoded = Buffer.from(encoded, language === 'python' ? 'base64' : 'hex').toString('utf8')
    const result = VariableSampleSchema.safeParse(JSON.parse(decoded))
    if (result.success) return result.data
  } catch { /* Missing object or unrecognized kernel response. */ }
}
