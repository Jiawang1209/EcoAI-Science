import {
  RASTER_SAMPLE_ROWS, VARIABLE_SAMPLE_COLUMNS, VARIABLE_SAMPLE_MAX_OFFSET, VARIABLE_SAMPLE_ROWS, VariableSampleSchema,
  type VariableSample, type VariableSampleRequest,
} from '../protocol/variable-sample.js'

/** Read a bounded window from a known table type. The object name is data, never shell or kernel syntax. */
export function tableExpression(language: 'python' | 'R', { name, rowOffset, columnOffset, includeSpatial }: VariableSampleRequest): string {
  for (const offset of [rowOffset, columnOffset]) {
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > VARIABLE_SAMPLE_MAX_OFFSET) throw new RangeError('Invalid sample offset')
  }
  const rowEnd = rowOffset + VARIABLE_SAMPLE_ROWS
  const columnEnd = columnOffset + VARIABLE_SAMPLE_COLUMNS
  const key = Buffer.from(name, 'utf8')
  const pythonSpatial = includeSpatial ? `
    for raster in [library=='rasterio' and kind in ('DatasetReader','WarpedVRT') and not value.closed and value.count>0]
    for spatial in [
      dict(spatial=dict(kind='extent',crs=str(value.crs or '')[:100],boxes=[
        [float(x) for x in bounds] if all(__import__('math').isfinite(x) for x in bounds) else None
        for bounds in value.geometry.iloc[:${VARIABLE_SAMPLE_ROWS}].bounds.itertuples(index=False,name=None)
      ])) if library=='geopandas' and kind=='GeoDataFrame' else
      dict(spatial=dict(kind='raster',crs=str(value.crs or '')[:100])) if raster else {}
    ]` : 'for raster in [False] for spatial in [{}]'
  if (language === 'python') return `__import__('base64').b64encode(__import__('json').dumps(next(iter([
    dict(total=total,width=width,columns=columns,types=types,rows=[[format_cell(x) for x in row] for row in rows],**spatial)
    for value in [globals().get(bytes.fromhex('${key.toString('hex')}').decode())]
    for library,kind in [(type(value).__module__.split('.')[0],type(value).__name__)]
    ${pythonSpatial}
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
    for entries in [value if type(value) in (dict,list,tuple) else
      vars(value) if library=='sklearn' and hasattr(value,'__dict__') else None]
    for entry_value in [lambda x: __import__('json').dumps(x.tolist())[:120]
      if type(x).__module__.split('.')[0]=='numpy' and type(x).__name__=='ndarray' and
        x.ndim<=2 and x.size<=6 and x.dtype.kind in ('b','i','u','f') else x]
    for total,width,columns,types,rows in (
      [(value.height,value.width,[str(i+1) for i in range(grid.shape[1])],[str(grid.dtype)[:60]]*grid.shape[1],
        [[x if type(x) in (int,float) and __import__('math').isfinite(x) else None for x in row] for row in grid.tolist()])
        for grid in [value.read(1,out_shape=(min(value.height,${RASTER_SAMPLE_ROWS}),min(value.width,${VARIABLE_SAMPLE_COLUMNS})),masked=True)]]
      if raster else
      [(len(frame),len(frame.columns),[str(c)[:100] for c in chunk.columns],[str(t)[:60] for t in chunk.dtypes],
        chunk.itertuples(index=False,name=None)) for chunk in [frame.iloc[${rowOffset}:${rowEnd},${columnOffset}:${columnEnd}]]]
      if frame is not None else
      [(array.shape[0],array.shape[1],[str(i) for i in range(${columnOffset},min(array.shape[1],${columnEnd}))],
        [str(array.dtype)[:60]]*max(0,min(array.shape[1]-${columnOffset},${VARIABLE_SAMPLE_COLUMNS})),
        array[${rowOffset}:${rowEnd},${columnOffset}:${columnEnd}].tolist())] if array is not None else
      [(len(entries),3,['Key','Type','Value'][${columnOffset}:${columnEnd}],
        ['','',''][${columnOffset}:${columnEnd}],
        [(key_value,type(x).__name__,entry_value(x))[${columnOffset}:${columnEnd}]
          for key_value,x in __import__('itertools').islice(
            entries.items() if type(entries) is dict else enumerate(entries),${rowOffset},${rowEnd})])]
      if entries is not None else []
    )
  ]),None),ensure_ascii=False).encode()).decode()`.replace(/\n\s*/g,' ')

  const rSpatial = includeSpatial ? String.raw`
    if (inherits(value,"sf") && "sf" %in% loadedNamespaces()) {
      geometry <- sf::st_geometry(value)
      boxes <- lapply(seq_len(min(length(geometry),${VARIABLE_SAMPLE_ROWS})),function(i){
        b <- unname(as.numeric(sf::st_bbox(geometry[[i]])))
        if (length(b)==4 && all(is.finite(b)) && b[1]<=b[3] && b[2]<=b[4]) b else NULL
      })
      crs <- sf::st_crs(value)$input
      if (length(crs)!=1 || is.na(crs)) crs <- ""
      spatial <- list(kind=jsonlite::unbox("extent"),crs=jsonlite::unbox(substr(crs,1,100)),boxes=boxes)
    } else if (inherits(value,"SpatRaster") && "terra" %in% loadedNamespaces()) {
      if (terra::nlyr(value)<1 || !terra::hasValues(value)) return("")
      total <- terra::nrow(value)
      width <- terra::ncol(value)
      ri <- round(seq(1,total,length.out=min(${RASTER_SAMPLE_ROWS},total)))
      ci <- round(seq(1,width,length.out=min(${VARIABLE_SAMPLE_COLUMNS},width)))
      sampleCells <- as.vector(outer(ri-1,ci,function(r,c)r*width+c))
      vals <- terra::extract(value[[1]],sampleCells)[[1]]
      vals[!is.finite(vals)] <- NA
      grid <- matrix(as.character(vals),nrow=length(ri))
      rows <- lapply(seq_along(ri),function(i)unname(grid[i,]))
      crs <- terra::crs(value,proj=TRUE)
      spatial <- list(kind=jsonlite::unbox("raster"),crs=jsonlite::unbox(substr(crs,1,100)))
      return(encode(total,width,as.character(seq_along(ci)),rep("numeric",length(ci)),rows,spatial))
    }
  ` : ''
  return String.raw`local({
    key <- rawToChar(as.raw(c(${Array.from(key, octet => '0x' + octet.toString(16)).join(',')})))
    Encoding(key) <- "UTF-8"
    if (!exists(key, globalenv(), inherits=FALSE) || bindingIsActive(key, globalenv())) return("")
    value <- get(key, globalenv(), inherits=FALSE)
    encode <- function(total,width,columns,types,rows,spatial) {
      payload <- list(total=jsonlite::unbox(total),width=jsonlite::unbox(width),
        columns=substr(columns,1,100),types=substr(types,1,60),rows=rows)
      if (!is.null(spatial)) payload$spatial <- spatial
      json <- jsonlite::toJSON(payload,na="null",null="null",digits=12)
      paste(sprintf("%02x",as.integer(charToRaw(enc2utf8(json)))),collapse="")
    }
    spatial <- NULL
    ${rSpatial}
    total <- NULL
    rowWindow <- function(n) ${rowOffset} + seq_len(max(0,min(${VARIABLE_SAMPLE_ROWS},n-${rowOffset})))
    if (inherits(value,"lm")) {
      coefficients <- value[["coefficients"]]
      if (is.matrix(coefficients)) {
        terms <- rownames(coefficients)
        responses <- colnames(coefficients)
        total <- length(coefficients)
        ix <- rowWindow(total)
        term <- (ix-1) %% nrow(coefficients) + 1
        response <- (ix-1) %/% nrow(coefficients) + 1
        value <- data.frame(Term=if(is.null(terms)) term else terms[term],
          Response=if(is.null(responses)) response else responses[response],Estimate=unname(coefficients[ix]))
      } else {
        total <- length(coefficients)
        ix <- rowWindow(total)
        terms <- names(coefficients)
        value <- data.frame(Term=if(is.null(terms)) ix else terms[ix],Estimate=unname(coefficients[ix]))
      }
    } else if (is.list(value) && !is.data.frame(value)) {
      total <- length(value)
      ix <- rowWindow(total)
      keys <- names(value)
      columns <- lapply(ix,function(i)value[[i]])
      value <- data.frame(Key=if(is.null(keys)) ix else keys[ix],
        Type=vapply(columns,function(x)class(x)[1],character(1)),
        Value=vapply(columns,function(x){
          if(is.atomic(x) && !is.object(x) && length(x)==1) substr(as.character(x),1,120)
          else paste0("<",class(x)[1],">")
        },character(1)))
    }
    if (!is.data.frame(value) && !is.matrix(value)) return("")
    ri <- if (is.null(total)) rowWindow(nrow(value)) else seq_len(nrow(value))
    if (is.null(total)) total <- nrow(value)
    width <- ncol(value)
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
    encode(total,width,labels,types,rows,spatial)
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
