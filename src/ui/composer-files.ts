import { useCallback, useRef, useLayoutEffect, type RefObject } from "react"
import { 安全文件名, 待存附件, 换写附件引用 } from "../files/attachment-names.js"
import { 抠掉引用 } from "./at-file.js"
import { 扫引用 } from "../files/mentions.js"
import { 认内核快捷 } from "../kernel/shortcuts.js"
import type { ComposerFileAttachment } from "./state/view.js"

function uniqueToken(base: string, used: Set<string>) {
  const dot = base.lastIndexOf(".")
  const split = dot > 0 ? dot : base.length
  let token = base
  for (let i = 2; used.has(token) || 认内核快捷(token); i++) {
    token = base.slice(0, split) + "-" + i + base.slice(split)
  }
  used.add(token)
  return token
}

type ReturnedFiles = { text?: string | undefined; files: readonly ComposerFileAttachment[] }

// 同名或清洗后同名的文件要能单独移除。只区分草稿里的引用，落盘仍使用原名。
export function useComposerFiles(
  files: ComposerFileAttachment[],
  setFiles: (next: ComposerFileAttachment[]) => void,
  input: RefObject<HTMLTextAreaElement | null>,
  insert: (tokens: readonly string[]) => void,
) {
  // 一次粘贴可能连续给出多批文件，等不到下一次 render。
  const queue = useRef(files)
  useLayoutEffect(() => { queue.current = files }, [files])
  const update = useCallback((next: ComposerFileAttachment[]) => {
    queue.current = next
    setFiles(next)
  }, [setFiles])
  const enqueue = useCallback((inputs: readonly (File | string)[]) => {
    if (!inputs.length) return
    const next = [...queue.current]
    const used = new Set(next.map(f => f.令牌))
    for (const ref of 扫引用(input.current?.value ?? "")) used.add(ref.path)
    const tokens = inputs.map(input => {
      const path = typeof input === "string" ? input : window.dawn?.pathForFile?.(input)
      if (path) {
        const known = next.find(f => f.源路径 === path)
        if (known) return known.令牌
      }
      const 名 = (typeof input === "string" ? input.split(/[\\/]/).pop() : input.name) || "未命名"
      const 令牌 = uniqueToken(安全文件名(名), used)
      const source = typeof input === "string" ? { 源路径: input } : path ? { 源路径: path } : { file: input }
      next.push({ 名, 令牌, 字节数: typeof input === "string" ? 0 : input.size, ...source })
      return 令牌
    })
    update(next)
    insert(tokens)
  }, [input, insert, update])
  // 发送失败可能晚于下一次粘贴，逐段还原，避免旧附件占用新草稿的同名引用。
  const restore = useCallback((returned: readonly ReturnedFiles[]) => {
    const current = queue.current
    // 每段里没有绑定外部附件的 @路径 都属于项目，合并后也不能被附件占用。
    const used = new Set<string>()
    for (const { text, files } of [...returned, { text: input.current?.value, files: current }]) {
      const bound = new Set(files.map(f => f.令牌))
      for (const ref of 扫引用(text ?? "")) if (!bound.has(ref.path)) used.add(ref.path)
    }
    const assign = (file: ComposerFileAttachment) => ({ ...file, 令牌: uniqueToken(file.令牌, used) })
    const next = current.map(assign)
    const recovered: ComposerFileAttachment[] = []
    const texts = returned.map(({ text, files }) => {
      const renamed = files.map(assign)
      recovered.push(...renamed)
      return files.length ? 换写附件引用(text ?? "", files, renamed.map(f => f.令牌)) : text ?? ""
    })
    const changed = next.some((file, i) => file.令牌 !== current[i]!.令牌)
    if (recovered.length || changed) update([...recovered, ...next])
    return (draft: string) => {
      const latest = changed ? 换写附件引用(draft, current, next.map(f => f.令牌)) : draft
      return [...texts, latest].filter(value => value.trim()).join("\n\n")
    }
  }, [input, update])
  // 明确点击 × 移除最后一处引用时释放外部文件。之后再输入同名路径应引用项目文件。
  const remove = useCallback((draft: string, path: string, kind: "kernel" | "file") => {
    const text = 抠掉引用(draft, path, kind)
    if (kind === "file" && text !== draft) {
      const current = queue.current
      const matching = current.filter(f => f.令牌 === path)
      if (matching.length && !待存附件(text, matching).length) {
        update(current.filter(f => f.令牌 !== path))
      }
    }
    return text
  }, [update])
  return { update, enqueue, restore, remove }
}
