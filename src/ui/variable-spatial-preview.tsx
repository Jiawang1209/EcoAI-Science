import type { VariableSample } from '../protocol/variable-sample.js'
import { t, tf } from './i18n/index.js'

export type SpatialVariableSample = VariableSample & { spatial: NonNullable<VariableSample['spatial']> }

function sourceCrs(crs: string) {
  return crs || t('未声明坐标系')
}

function VectorExtent({ boxes, crs, total }: {
  boxes: (readonly [number, number, number, number] | null)[]
  crs: string
  total: number
}) {
  const visible = boxes.flatMap((bounds, index) => bounds ? [{ bounds, index }] : [])
  if (!visible.length) return <p role="status">{t('没有有效空间值')}</p>

  // Normalize before computing differences so widely separated coordinates stay finite.
  const magnitude = Math.max(1, ...visible.flatMap(({ bounds }) => bounds.map(Math.abs)))
  const points = visible.map(({ bounds, index }) => ({
    index, bounds, xmin: bounds[0] / magnitude, ymin: bounds[1] / magnitude,
    xmax: bounds[2] / magnitude, ymax: bounds[3] / magnitude,
  }))
  const xmin = Math.min(...points.map(point => point.xmin))
  const xmax = Math.max(...points.map(point => point.xmax))
  const ymin = Math.min(...points.map(point => point.ymin))
  const ymax = Math.max(...points.map(point => point.ymax))
  const width = xmax - xmin, height = ymax - ymin
  const scale = Math.min(width ? 296 / width : Infinity, height ? 120 / height : Infinity, 1e300)
  const centerX = xmin + width / 2, centerY = ymin + height / 2

  return <figure className="variable-spatial-preview">
    <svg role="img" aria-label={t('样本要素范围')} viewBox="0 0 320 144">
      {points.map(point => {
        const x = 160 + (point.xmin - centerX) * scale
        const y = 72 + (centerY - point.ymax) * scale
        const w = (point.xmax - point.xmin) * scale
        const h = (point.ymax - point.ymin) * scale
        const label = point.bounds.join(', ')
        return w || h ? (
          <rect key={point.index} x={x} y={y} width={Math.max(w, 1)} height={Math.max(h, 1)}
            stroke="currentColor" fill="currentColor" fillOpacity={0.14}>
            <title>{label}</title>
          </rect>
        ) : (
          <circle key={point.index} cx={x} cy={y} r={3} fill="currentColor"><title>{label}</title></circle>
        )
      })}
    </svg>
    <figcaption>
      <span>{tf('前 {0} 个要素中有 {1} 个有效 · 共 {2} 个要素', boxes.length, points.length, total)}</span>
      <span>{sourceCrs(crs)}</span>
    </figcaption>
  </figure>
}

function RasterBand({ sample, crs }: { sample: VariableSample; crs: string }) {
  const values = sample.rows.flat().map(value => value === null || value.trim() === '' ? NaN : Number(value))
  const valid = values.filter(Number.isFinite)
  const width = sample.columns.length
  const height = sample.rows.length
  if (!valid.length || !width) return <p role="status">{t('没有有效空间值')}</p>
  const min = Math.min(...valid), max = Math.max(...valid)
  const magnitude = Math.max(1, Math.abs(min), Math.abs(max))
  const range = max / magnitude - min / magnitude
  return <figure className="variable-spatial-preview variable-raster-preview">
    <svg role="img" aria-label={t('首波段抽样')} viewBox={`0 0 ${width} ${height}`} shapeRendering="crispEdges">
      {values.map((value, index) => Number.isFinite(value) ? (
        <rect key={index} x={index % width} y={Math.floor(index / width)} width={1} height={1}
          fill="currentColor" opacity={range ? 0.15 + 0.85 * (value / magnitude - min / magnitude) / range : 1}>
          <title>{value}</title>
        </rect>
      ) : null)}
    </svg>
    <figcaption>
      <span>{tf('首波段 · 原始 {0} × {1} 像元，抽样 {2} × {3}', sample.width, sample.total, width, height)}</span>
      <span>{tf('样本值 {0}–{1}', min, max)} · {sourceCrs(crs)}</span>
      {valid.length < values.length ? <span>{tf('{0} 个样本像元无有效值', values.length - valid.length)}</span> : null}
    </figcaption>
  </figure>
}

export function VariableSpatialPreview({ sample }: { sample: SpatialVariableSample }) {
  const { spatial } = sample
  return spatial.kind === 'extent'
    ? <VectorExtent boxes={spatial.boxes} crs={spatial.crs} total={sample.total} />
    : <RasterBand sample={sample} crs={spatial.crs} />
}
