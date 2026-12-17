import { useEffect, useRef, useState } from 'react'
import { VARIABLE_SAMPLE_COLUMNS, VARIABLE_SAMPLE_MAX_OFFSET, VARIABLE_SAMPLE_ROWS, type VariableSample } from '../protocol/variable-sample.js'
import { Button } from './primitives.js'
import { VariableSpatialPreview, type SpatialVariableSample } from './variable-spatial-preview.js'
import { t, tf } from './i18n/index.js'

const PAGE_SIZE = 20

export type LoadVariableSample = (name: string, rowOffset: number, columnOffset: number, includeSpatial?: true) => Promise<VariableSample>
type Sort = { column: number; descending: boolean }
type Position = { row: number; column: number; page: number }

const numericType = /^(?:u?int\d*|float\d*|double|numeric|integer|decimal.*)$/i

function numberValue(value: string): number {
  if (value === 'Inf') return Infinity
  if (value === '-Inf') return -Infinity
  return Number(value)
}

export function VariableTableSample({ name, spatial, load, back }: {
  name: string; spatial: boolean; load: LoadVariableSample; back: () => void
}) {
  const [position, setPosition] = useState<Position>({ row: 0, column: 0, page: 0 })
  const { row, column, page } = position
  const [result, setResult] = useState<{ row: number; column: number; sample?: VariableSample }>()
  const [preview, setPreview] = useState<SpatialVariableSample>()
  const [attributes, setAttributes] = useState(false)
  const backButton = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)
  const hasPreview = Boolean(preview)
  useEffect(() => {
    if (!hasPreview) return
    backButton.current?.focus({ preventScroll: true })
    panel.current?.scrollIntoView?.({ block: 'nearest' })
  }, [hasPreview])
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>()
  useEffect(() => {
    let active = true
    const includeSpatial = spatial && row === 0 && column === 0 ? true : undefined
    load(name, row, column, includeSpatial).then(
      sample => {
        if (!active) return
        setResult({ row, column, sample })
        if (includeSpatial) setPreview(sample.spatial ? { ...sample, spatial: sample.spatial } : undefined)
      },
      () => { if (active) setResult({ row, column }) },
    )
    return () => { active = false }
  }, [load, name, row, column, spatial])

  const current = result?.row === row && result.column === column ? result : undefined
  const sample = current?.sample
  const showPlot = preview && (preview.spatial.kind === 'raster' || !attributes)
  const needle = query.trim().toLocaleLowerCase()
  const local = Boolean(needle || sort)
  const rows = (sample?.rows ?? []).map((cells, index) => ({ cells, number: row + index + 1 }))
    .filter(item => !needle || item.cells.some(cell => cell?.toLocaleLowerCase().includes(needle)))
  if (sort && sample) {
    const numeric = numericType.test(sample.types[sort.column] ?? "")
    rows.sort((a, b) => {
      const left = a.cells[sort.column]
      const right = b.cells[sort.column]
      if (left == null) return right == null ? 0 : 1
      if (right == null) return -1
      const leftNumber = numeric ? numberValue(left) : NaN
      const rightNumber = numeric ? numberValue(right) : NaN
      const order = Number.isNaN(leftNumber) || Number.isNaN(rightNumber)
        ? left.localeCompare(right, undefined, { numeric: true })
        : Number(leftNumber > rightNumber) - Number(leftNumber < rightNumber)
      return sort.descending ? -order : order
    })
  }
  const visible = rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const nextBatch = Boolean(sample && !local && row + VARIABLE_SAMPLE_ROWS < sample.total && row + VARIABLE_SAMPLE_ROWS <= VARIABLE_SAMPLE_MAX_OFFSET)
  const setPage = (next: number) => setPosition({ ...position, page: next })
  const changeColumn = (offset: number) => {
    setQuery('')
    setSort(undefined)
    setPosition({ ...position, column: offset })
  }

  return (
    <section ref={panel} className="variable-sample" aria-label={tf('预览数据：{0}', name)}>
      <div className="variable-sample-controls">
        <Button ref={backButton} size="sm" onClick={back}>{t('返回变量列表')}</Button>
        <strong>{name}</strong>
      </div>
      {preview?.spatial.kind === 'extent' ? <div className="variable-sample-controls" role="group" aria-label={t('数据预览视图')}>
        <Button size="sm" aria-pressed={!attributes} onClick={() => setAttributes(false)}>{t('空间预览')}</Button>
        <Button size="sm" aria-pressed={attributes} onClick={() => setAttributes(true)}>{t('属性数据')}</Button>
      </div> : null}
      {showPlot ? <VariableSpatialPreview sample={preview} /> : null}
      {!showPlot && !current ? <p role="status">{t('正在读取数据预览')}</p> : null}
      {!showPlot && current && !sample ? <p role="status">{t('无法预览这个变量，请确认对象仍在当前内核中')}</p> : null}
      {!showPlot && sample ? <>
        <p className="sub" aria-live="polite">{tf('共 {0} 行、{1} 列 · 当前样本 {2} 行、{3} 列', sample.total, sample.width, sample.rows.length, sample.columns.length)}</p>
        {sample.rows.length > 0 && sample.columns.length > 0 ? <>
          <input
            className="control" type="search" aria-label={t('筛选当前样本')}
            placeholder={t('筛选当前样本')} value={query}
            onChange={event => { setQuery(event.currentTarget.value); setPage(0) }}
          />
          <div className="variable-sample-scroll" tabIndex={0} aria-label={t('数据表格')}>
            <table>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  {sample.columns.map((label, index) => (
                    <th key={index} scope="col" aria-sort={sort?.column === index ? (sort.descending ? 'descending' : 'ascending') : undefined}>
                      <Button size="inline" variant="ghost" onClick={() => {
                        setSort(sort?.column === index && sort.descending ? undefined : { column: index, descending: sort?.column === index })
                        setPage(0)
                      }}>{label || column + index + 1}</Button>
                      <small className="sub variable-sample-type">{sample.types[index]}</small>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map(item => (
                  <tr key={item.number}>
                    <th scope="row">{item.number}</th>
                    {item.cells.map((cell, index) => <td key={index} title={cell ?? undefined}>{cell ?? 'NA'}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === 0 ? <p role="status">{t('没有匹配结果')}</p> : null}
        </> : <p className="empty">{t('这个表没有可预览的数据')}</p>}
        {sample.total > 0 && sample.width > 0 ? <>
          <div className="variable-sample-controls">
            <Button size="sm" disabled={page === 0 && (row === 0 || local)} onClick={() =>
              page > 0 ? setPage(page - 1) : setPosition({ ...position, row: row - VARIABLE_SAMPLE_ROWS, page: VARIABLE_SAMPLE_ROWS / PAGE_SIZE - 1 })
            }>{t('样本上页')}</Button>
            <Button size="sm" disabled={(page + 1) * PAGE_SIZE >= rows.length && !nextBatch} onClick={() =>
              (page + 1) * PAGE_SIZE < rows.length ? setPage(page + 1) : setPosition({ ...position, row: row + VARIABLE_SAMPLE_ROWS, page: 0 })
            }>{t('样本下页')}</Button>
          </div>
          {sample.width > VARIABLE_SAMPLE_COLUMNS ? <div className="variable-sample-controls">
            <Button size="sm" disabled={column === 0} onClick={() => changeColumn(column - VARIABLE_SAMPLE_COLUMNS)}>{t('上一组列')}</Button>
            <span className="sub">{tf('第 {0}–{1} 列', column + 1, column + sample.columns.length)}</span>
            <Button size="sm" disabled={column + VARIABLE_SAMPLE_COLUMNS >= sample.width || column + VARIABLE_SAMPLE_COLUMNS > VARIABLE_SAMPLE_MAX_OFFSET} onClick={() => changeColumn(column + VARIABLE_SAMPLE_COLUMNS)}>{t('下一组列')}</Button>
          </div> : null}
          <p className="sub">{t('筛选和排序仅用于当前样本。单元格最多显示 120 个字符。')}</p>
        </> : null}
      </> : null}
    </section>
  )
}
