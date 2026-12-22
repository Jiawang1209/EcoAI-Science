/** Shared by the composer and disk storage; no Node dependencies. */
import { 引用令牌, 尾随标点, 粘贴标记, 扫引用 } from './mentions.js'

// Derive allowed characters from the recognition contract rather than copying it.
const 引用字符 = new RegExp(`^(?:${引用令牌.source})$`, 'u')
export function 安全文件名(名: string): string {
  let n = 名.normalize('NFC').replace(/[/\\<>:"|?*\u0000-\u001f]/g, '_').replace(/\s+/g, '_')
  n = Array.from(n, c => c !== 粘贴标记 && 引用字符.test(`@${c}`) ? c : '_').join('')
  n = n.replace(尾随标点, '_')
  return n === '' || n === '.' || n === '..' ? '_' : n
}

/** Only whole, intentional references keep queued files alive; preserve the disk-save order. */
export function 待存附件<T extends { 令牌: string }>(text: string, files: readonly T[]): T[] {
  if (!files.length) return []
  const paths = new Set(扫引用(text, { 重复: true, 包含内核快捷: true }).map(r => text.slice(r.start + 1, r.end)))
  return files.filter(f => paths.has(f.令牌))
}

/** Resolve each original occurrence before editing so prefix names cannot consume one another.
 * Same-name files retain FIFO assignment; further mentions reuse the final saved file.
 */
export function 换写附件引用(text: string, files: readonly { 令牌: string }[], paths: readonly string[]): string {
  if (paths.length !== files.length) throw new Error('附件保存结果不完整')
  const queues = new Map<string, string[]>()
  files.forEach((f, i) => {
    const queue = queues.get(f.令牌) ?? []
    queue.push(paths[i]!)
    queues.set(f.令牌, queue)
  })
  const replacements = 扫引用(text, { 重复: true, 包含内核快捷: true }).flatMap(r => {
    const queue = queues.get(text.slice(r.start + 1, r.end))
    if (!queue?.length) return []
    const path = queue.length > 1 ? queue.shift()! : queue[0]!
    return [{ ...r, path }]
  })
  for (const r of replacements.reverse()) text = text.slice(0, r.start) + '@' + r.path + text.slice(r.end)
  return text
}
