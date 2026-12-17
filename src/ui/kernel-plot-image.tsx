import { useStore } from '@nanostores/react'
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './primitives.js'
import { 关闭图标 } from './icons.js'
import { t, $lang } from './i18n/index.js'
import { KernelPlotReferenceContext } from './kernel-plot-reference.js'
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
export function KernelPlotImage({ mediaType, data, imageId, outputId = imageId, cellId, caption, navigation }: {
  mediaType: KernelPlotMediaType
  data: string
  imageId: string
  outputId?: string | undefined
  cellId?: string | undefined
  caption?: string | undefined
  navigation?: ReactNode
}) {
  useStore($lang)
  const [expanded, setExpanded] = useState(false)
  const [originalSize, setOriginalSize] = useState(false)
  const addToChat = useContext(KernelPlotReferenceContext)
  const [referenceError, setReferenceError] = useState<string>()
  const [feedback, setFeedback] = useState<'exported' | 'copied' | 'copy-failed'>()
  const [copying, setCopying] = useState(false)
  const activeImage = useRef({ imageId, data, mediaType })
  activeImage.current = { imageId, data, mediaType }
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const source = useMemo(() => kernelPlotSource(mediaType, data), [mediaType, data])
  useEffect(() => { setFeedback(undefined); setReferenceError(undefined) }, [imageId, data, mediaType])
  useEffect(() => { if (expanded) dialog.current?.showModal() }, [expanded])
  const close = () => { dialog.current?.close(); setExpanded(false); trigger.current?.focus() }
  const exportImage = () => {
    const anchor = document.createElement('a')
    anchor.href = source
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
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': clipboardPng(source) })])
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

  const referenceButton = () => addToChat && <Button size="sm" variant="ghost" onClick={() => {
    setReferenceError(undefined)
    try {
      addToChat({ outputId, cellId, mediaType, data })
      if (expanded) close()
    } catch (error) {
      setReferenceError(error instanceof Error ? error.message : String(error))
    }
  }}>{t("添加到对话")}</Button>
  const referenceNotice = () => referenceError && <p className="kernel-plot-notice" role="alert">{referenceError}</p>
  return <div className="kernel-plot-image" data-output-id={outputId}>
    <div className="kernel-plot-actions">{navigation}{referenceButton()}{copyButton()}{exportButton()}</div>
    {!expanded ? referenceNotice() : null}
    <Button ref={trigger} variant="ghost" size="inline" className="kernel-plot-trigger" aria-label={t("放大图形")} onClick={() => { setOriginalSize(false); setExpanded(true) }}>
      <img className="kout-img" src={source} alt={t("内核输出的图")} />
    </Button>
    {!expanded ? imageNotice() : null}
    {expanded ? createPortal(<dialog ref={dialog} className="kernel-plot-dialog" aria-label={t("图形预览")} onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === event.currentTarget) close() }}>
      <header>
        <span>{caption ?? t("图形预览")}</span>
        <div className="kernel-plot-actions">
          <Button variant="ghost" size="sm" onClick={() => setOriginalSize(value => !value)}>{originalSize ? t("适应窗口") : t("实际尺寸")}</Button>
          {referenceButton()}
          {copyButton()}
          {exportButton()}
          <Button variant="ghost" size="icon" aria-label={t("关闭图形预览")} onClick={close}><关闭图标 /></Button>
        </div>
      </header>
      <div className={`kernel-plot-stage${originalSize ? ' kernel-plot-original' : ''}`}><img src={source} alt={t("内核输出的图")} /></div>
      {referenceNotice()}
      {navigation ? <div className="kernel-plot-navigation">{navigation}</div> : null}
      {imageNotice()}
    </dialog>, document.body) : null}
  </div>
}
