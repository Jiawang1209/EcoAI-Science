import { imageShortcutTarget, useImageInspection } from "./image-inspection.js"
import { useFigureMenu } from "./figure-menu.js"
import { useStore } from '@nanostores/react'
import { useContext, useLayoutEffect, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './primitives.js'
import { 关闭图标 } from './icons.js'
import { t, $lang } from './i18n/index.js'
import { KernelResultReferenceContext } from './kernel-result-reference.js'
import { kernelPlotFilename, kernelPlotSource, type KernelPlotMediaType } from './kernel-plot-model.js'

async function clipboardPng(source: string): Promise<Blob> {
  const image = new Image()
  image.src = source
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context || !canvas.width || !canvas.height) throw new Error('Image unavailable')
  context.drawImage(image, 0, 0)
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image conversion failed')), 'image/png')
  })
}

/** Shared by transcript output and the editor's conversation gallery. */
export function KernelPlotImage({ mediaType, data, imageId, outputId = imageId, cellId, caption, navigation, onBrowse, hideInlineNavigation, menuOnlyAttachment = false }: {
  hideInlineNavigation?: boolean
  menuOnlyAttachment?: boolean
  mediaType: KernelPlotMediaType
  data: string
  imageId: string
  outputId?: string | undefined
  cellId?: string | undefined
  caption?: string | undefined
  onBrowse?: ((delta: number) => void) | undefined
  navigation?: ReactNode
}) {
  useStore($lang)
  const figureMenu = useFigureMenu()
  const [expanded, setExpanded] = useState(false)
  const {zoom, setZoom, onKeyDown} = useImageInspection()
  const stage = useRef<HTMLDivElement>(null)
  const originalSize = zoom !== undefined
  const drag = useRef<{ pointerId: number; left: number; top: number } | undefined>(undefined)
  const [nearViewport, setNearViewport] = useState(false)
  const addToChat = useContext(KernelResultReferenceContext)?.plot
  const [referenceError, setReferenceError] = useState<string>()
  const [feedback, setFeedback] = useState<'exported' | 'copied' | 'copy-failed'>()
  const [copying, setCopying] = useState(false)
  const activeImage = useRef({ imageId, data, mediaType })
  activeImage.current = { imageId, data, mediaType }
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (stage.current) stage.current.scrollLeft = stage.current.scrollTop = 0
  }, [imageId])
  // Decoding large embedded images can be expensive even with native lazy loading.
  const deferred = data.length > 512 * 1024 && typeof IntersectionObserver !== 'undefined'
  useEffect(() => {
    const button = trigger.current
    if (!button || !deferred || nearViewport) return
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      setNearViewport(true)
      observer.disconnect()
    }, { rootMargin: '600px' })
    observer.observe(button)
    return () => observer.disconnect()
  }, [deferred, nearViewport])
  const ready = !deferred || nearViewport || expanded
  const source = useMemo(() => ready ? kernelPlotSource(mediaType, data) : undefined, [mediaType, data, ready])
  useEffect(() => { setFeedback(undefined); setReferenceError(undefined) }, [imageId, data, mediaType])
  useEffect(() => { if (expanded) dialog.current?.showModal() }, [expanded])
  const close = () => { dialog.current?.close(); setExpanded(false); trigger.current?.focus() }
  const exportImage = () => {
    const anchor = document.createElement('a')
    anchor.href = source ?? kernelPlotSource(mediaType, data)
    anchor.download = kernelPlotFilename(mediaType, imageId)
    document.body.append(anchor)
    try { anchor.click(); setFeedback('exported') } finally { anchor.remove() }
  }
  const exportButton = () => <Button size="sm" variant="ghost" onClick={exportImage}>{t("导出图片")}</Button>
  const copyImage = async () => {
    setCopying(true)
    setFeedback(undefined)
    const announce = (result: 'copied' | 'copy-failed') => {
      const current = activeImage.current
      if (current.imageId === imageId && current.data === data && current.mediaType === mediaType) setFeedback(result)
    }
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function') throw new Error('Clipboard unavailable')
      // Start the clipboard write in the click handler even if decoding is asynchronous.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': clipboardPng(source ?? kernelPlotSource(mediaType, data)) })])
      announce('copied')
    } catch {
      announce('copy-failed')
    } finally {
      setCopying(false)
    }
  }
  const copyButton = () => <Button size="sm" variant="ghost" disabled={copying} onClick={() => void copyImage()}>{t("复制图片")}</Button>
  const imageNotice = () => feedback && <p className="kernel-plot-notice" role={feedback === 'copy-failed' ? 'alert' : 'status'}>
    {feedback === 'exported' ? t("已发起图片导出") : feedback === 'copied' ? t("图片已复制") : t("复制失败，请导出图片")}
  </p>

  const attach = addToChat && (() => {
    setReferenceError(undefined)
    try {
      addToChat({ outputId, cellId, mediaType, data })
      if (expanded) close()
    } catch (error) {
      setReferenceError(error instanceof Error ? error.message : String(error))
    }
  })
  const referenceButton = () => !menuOnlyAttachment && attach && <Button size="sm" variant="ghost" onClick={attach}>{t("添加到对话")}</Button>
  const referenceNotice = () => referenceError && <p className="kernel-plot-notice" role="alert">{referenceError}</p>
  return <div className="kernel-plot-image" data-output-id={outputId} onKeyDown={event => {
    if (!onBrowse || event.shiftKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return
    const origin = imageShortcutTarget(event)
    if (!origin || origin.closest("dialog") !== dialog.current || origin.closest(".kernel-plot-original")) return
    event.preventDefault()
    event.stopPropagation()
    const target = stage.current ?? trigger.current
    target?.focus({ preventScroll: true })
    onBrowse(event.key === "ArrowLeft" ? -1 : 1)
  }}>
    <div className="kernel-plot-actions">{!hideInlineNavigation && navigation}{referenceButton()}{copyButton()}{exportButton()}</div>
    {!expanded ? referenceNotice() : null}
    {figureMenu.menu}
    <Button {...figureMenu.bind(attach)} ref={trigger} variant="ghost" size="inline" className="kernel-plot-trigger" aria-label={t("放大图形")} onClick={() => { setZoom(undefined); setExpanded(true) }}>
      <img className="kout-img" decoding="async" src={source} alt={t("内核输出的图")} />
    </Button>
    {!expanded ? imageNotice() : null}
    {expanded ? createPortal(<dialog ref={dialog} className="kernel-plot-dialog" onKeyDown={onKeyDown} aria-label={t("图形预览")} onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <header>
        <span>{caption ?? t("图形预览")}</span>
        <div className="kernel-plot-actions">
          {originalSize ? (
            <label className="kernel-plot-scale">
              <input className="control" type="range" min={25} max={400} step={25} value={zoom}
                aria-label={t("图形缩放比例")} aria-valuetext={zoom + '%'}
                onChange={event => setZoom(event.currentTarget.valueAsNumber)} />
              <span>{zoom}%</span>
            </label>
          ) : null}
          <Button variant="ghost" size="sm" onClick={() => setZoom(originalSize ? undefined : 100)}>{originalSize ? t("适应窗口") : t("实际尺寸")}</Button>
          {referenceButton()}
          {copyButton()}
          {exportButton()}
          <Button variant="ghost" size="icon" aria-label={t("关闭图形预览")} onClick={close}><关闭图标 /></Button>
        </div>
      </header>
      <div ref={stage} tabIndex={0} {...figureMenu.bind(attach)} className={`kernel-plot-stage${originalSize ? ' kernel-plot-original' : ''}`}
        onPointerDown={event => {
          if (!originalSize || event.button !== 0 || !event.isPrimary || !(event.target instanceof HTMLImageElement)) return
          const stage = event.currentTarget
          if (stage.scrollWidth <= stage.clientWidth && stage.scrollHeight <= stage.clientHeight) return
          drag.current = { pointerId: event.pointerId, left: event.clientX + stage.scrollLeft, top: event.clientY + stage.scrollTop }
          stage.setPointerCapture(event.pointerId)
          event.preventDefault()
        }}
        onPointerMove={event => {
          const start = drag.current
          if (!originalSize || start?.pointerId !== event.pointerId) return
          event.currentTarget.scrollLeft = start.left - event.clientX
          event.currentTarget.scrollTop = start.top - event.clientY
        }}
        onLostPointerCapture={() => { drag.current = undefined }}>
        <img decoding="async" src={source} alt={t("内核输出的图")} draggable={false} style={originalSize ? { zoom: zoom / 100 } : undefined} />
      </div>
      {referenceNotice()}
      {navigation ? <div className="kernel-plot-navigation">{navigation}</div> : null}
      {imageNotice()}
    </dialog>, document.body) : null}
  </div>
}
